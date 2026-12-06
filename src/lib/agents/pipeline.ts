import { randomUUID } from 'node:crypto';
import { createHash } from 'node:crypto';
import { DISCOVERY_CATEGORIES, type Source, type RecordData, type RunReport } from './contracts';
import { discoverSources, searchGroundedSources, type GroundedSearchResult } from './discovery';
import { extractStructured, firstPartyEvidence, relatedOfficialPage } from './extraction';
import { assessRecord } from './policy';

export type AgentPorts = {
  sources(): Promise<Source[]>;
  fetch(url: string): Promise<string>;
  save(record: RecordData, assessment: ReturnType<typeof assessRecord>): Promise<{ id: string; duplicate: boolean; published: boolean; updated?: boolean; blocked?: string }>;
  verifyPublic(id: string, updated: boolean): Promise<boolean>;
  rollback(id: string): Promise<void>;
  flagPublicationForReview?(id: string): Promise<void>;
  finish(report: RunReport): Promise<void>;
  reserveGrounding?(): Promise<boolean>;
  search?(category: Source['category'], territory: string, departments: readonly string[], apiKey: string, timeoutMs: number): Promise<GroundedSearchResult>;
  sourceChecked?(id: string, errorCode: string | null): Promise<void>;
  rememberSource?(source: Source, department: string): Promise<string | null>;
};

type RunLimits = { slots?: number; deadline?: number; allowGrounding?: boolean };
const MIN_SEARCH_MS = 8500;
const MAX_SEARCH_MS = 20000;
const MIN_WRITE_MS = 14000;
const SEARCH_FOLLOWUP_MS = 19000;
const MAX_DIRECT_SOURCES = 2;

export async function runAgents(ports: AgentPorts, now = new Date(), runId: string = randomUUID(), savedCursor?: number, limits: RunLimits = {}): Promise<RunReport> {
  const deadline = limits.deadline ?? (Date.now() + 44000);
  const remaining = () => deadline - Date.now();
  const searchBudget = () => Math.min(MAX_SEARCH_MS, remaining() - SEARCH_FOLLOWUP_MS);
  const report: RunReport = { id: runId, startedAt: now.toISOString(), zones: [], categories: [], sources: [], added: 0, rejectionReasons: [], found: 0, published: 0, corrected: 0, duplicates: 0, rejected: 0, archived: 0, deferred: 0, errors: [], quotaReached: false, uncovered: [], actions: [], outcome: 'no_work',
    metrics: { groundingRequests: 0, groundingSucceeded: 0, searchQueries: 0, pagesAttempted: 0, pagesFetched: 0, officialPagesVerified: 0, candidates: 0, writes: 0, visiblePublications: 0 },
    cursor: { start: 0, next: 0, attemptedSlots: 0, completedSlots: 0, totalSlots: 0 },
  };
  try {
    const sourceRegistry = await ports.sources();
    const plan = discoverSources(sourceRegistry, DISCOVERY_CATEGORIES, limits.slots ?? 3, Math.floor(now.getTime()/86400000), savedCursor);
    report.uncovered = []; report.quotaReached = false;
    report.cursor = { start: plan.startCursor, next: plan.startCursor, attemptedSlots: 0, completedSlots: 0, totalSlots: plan.totalSlots };
    report.actions.push(`Registre : ${sourceRegistry.length} source(s), ${sourceRegistry.filter(s => s.enabled && s.trust === 'trusted').length} fiable(s) activée(s), ${sourceRegistry.filter(s => s.trust === 'pending' || !s.enabled).length} en attente/désactivée(s), ${plan.slots.length} créneau(x) prévu(s), ${plan.selected.length} source(s) enregistrée(s) sélectionnée(s).`);
    // Server-side web discovery uses the OpenAI Responses API only. Never
    // forward credentials between providers; ChatGPT subscription access does
    // not itself configure API usage or billing.
    const apiKey = limits.allowGrounding === false ? undefined : process.env.OPENAI_API_KEY;
    const groundingUnavailable = limits.allowGrounding === false ? 'recherche payante désactivée pour ce passage' : 'OPENAI_API_KEY absente';
    const usedUrls = new Set<string>();
    const fetchPage = async (url: string) => {
      report.metrics.pagesAttempted++;
      const html = await ports.fetch(url);
      report.metrics.pagesFetched++;
      return html;
    };
    const registerAttempt = (slot: typeof plan.slots[number]) => {
      report.cursor.attemptedSlots++;
      report.zones = [...new Set([...report.zones, ...slot.departments])];
      report.categories = [...new Set([...report.categories, slot.category])];
    };
    const processOfficialPage = async (source: Source, html: string) => {
      report.metrics.officialPagesVerified++;
      report.sources.push(source.url);
      const before = report.metrics.candidates;
      await processPage(source, html, now, deadline, ports, report);
      if (report.metrics.candidates !== before || remaining() < 5000) return;
      const related = relatedOfficialPage(html, source.url, source.category);
      if (!related || usedUrls.has(related)) return;
      usedUrls.add(related);
      try {
        const relatedHtml = await fetchPage(related);
        report.metrics.officialPagesVerified++;
        await processPage({ ...source, url: related }, relatedHtml, now, deadline, ports, report);
        report.actions.push(`${source.category} · page officielle liée consultée pour compléter l’extraction.`);
      } catch {
        report.errors.push(`${source.category} · page interne officielle inaccessible.`);
      }
    };
    for (const slot of plan.slots) {
      const label = `${slot.category} · ${slot.territory}`;
      const errorsBefore = report.errors.length;
      const candidatesBefore = report.metrics.candidates;
      const groundingBefore = report.metrics.groundingSucceeded;
      let attempted = false;
      const noteAttempt = () => { if (!attempted) { attempted = true; registerAttempt(slot); } };
      if (remaining() < 1000) {
        report.quotaReached = true;
        report.uncovered.push(`${label} : budget de temps atteint`);
        break;
      }
      const directSources = (slot.source ? [slot.source, ...slot.alternateSources] : slot.alternateSources)
        .filter((source, index, sources) =>
          !usedUrls.has(source.url) && sources.findIndex(candidate => candidate.url === source.url) === index)
        .slice(0, MAX_DIRECT_SOURCES);
      let verifiedDirect = false;
      for (const [index, source] of directSources.entries()) {
        // Keep the write window for a fallback source. A source outage is tracked
        // separately from a storage error and does not invalidate a healthy fallback.
        if (index > 0 && remaining() < MIN_WRITE_MS + 5000) break;
        noteAttempt();
        usedUrls.add(source.url);
        let sourceError: string | null = null;
        let html: string | undefined;
        try {
          html = await fetchPage(source.url);
          verifiedDirect = true;
        } catch {
          sourceError = 'source_unavailable';
          report.actions.push(`${label} : source officielle inaccessible, autre source essayée si disponible.`);
        }
        try {
          if (html !== undefined) await processOfficialPage(source, html);
          if (report.errors.length > errorsBefore) sourceError = 'partial_source';
        } catch {
          sourceError = 'source_or_storage_unavailable';
          report.errors.push(`${label} : extraction ou enregistrement indisponible.`);
        } finally {
          await ports.sourceChecked?.(source.id, sourceError);
        }
        if (report.metrics.candidates > candidatesBefore || report.quotaReached || report.errors.length > errorsBefore) break;
      }
      // Use a single durable paid attempt even on timeouts. Manual runs do not
      // request grounding; a recovered run with a prior reserve never retries it.
      const sourceProducedCandidates = report.metrics.candidates > candidatesBefore;
      if (!sourceProducedCandidates && !report.quotaReached && report.errors.length === errorsBefore) {
        if (!apiKey) {
          report.uncovered.push(`${label} : ${groundingUnavailable}, recherche web non lancée`);
        } else if (searchBudget() < MIN_SEARCH_MS) {
          report.quotaReached = true;
          report.uncovered.push(`${label} : recherche web reportée, délai insuffisant`);
        } else if (ports.reserveGrounding && !await ports.reserveGrounding()) {
          report.uncovered.push(`${label} : tentative de recherche payante déjà réservée pour ce passage`);
        } else {
          noteAttempt();
          report.metrics.groundingRequests++;
          try {
            const search = await (ports.search ?? searchGroundedSources)(slot.category, slot.territory, slot.departments, apiKey, searchBudget());
            report.metrics.groundingSucceeded++;
            report.metrics.searchQueries += search.queries.length;
            report.actions.push(`Recherche web · ${label} : ${search.queries.length} requête(s), ${search.urls.length} page(s) source à contrôler.`);
            if (!search.urls.length) report.uncovered.push(`${label} : aucune page source trouvée par la recherche web.`);
            for (const url of search.urls) {
              if (remaining() < 1000 || report.found >= 50) { report.quotaReached = true; break; }
              if (usedUrls.has(url)) continue;
              usedUrls.add(url);
              try {
                const html = await fetchPage(url);
                const evidence = firstPartyEvidence(html, url);
                if (!evidence) {
                  report.uncovered.push(`${label} : source repérée mais identité de l’éditeur non établie.`);
                  continue;
                }
                const discovered: Source = {
                  id: `web-${slot.category}-${createSourceId(url)}`, url, category: slot.category,
                  departments: [...slot.departments], trust: 'trusted', official: true,
                  evidence: `Recherche web puis vérification de la page originale : ${evidence}`,
                  enabled: true,
                };
                await processOfficialPage(discovered, html);
              } catch {
                report.errors.push(`${label} : page source ou enregistrement indisponible.`);
              }
            }
          } catch (error) {
            const detail = error instanceof Error ? error.message.slice(0, 100) : 'erreur inconnue';
            report.errors.push(`Recherche web indisponible · ${label} · ${detail}`);
            report.uncovered.push(`${label} : recherche de secours en échec`);
          }
        }
      }
      if (directSources.length && !verifiedDirect && report.metrics.groundingSucceeded === groundingBefore && report.errors.length === errorsBefore) {
        report.errors.push(`${label} : aucune des sources officielles consultées n’est accessible.`);
      }
      if (attempted && !report.quotaReached && report.errors.length === errorsBefore) {
        report.cursor.completedSlots++;
      } else {
        // There is no durable completed slot after a gap: leave it for the
        // next scheduled pass instead of advancing the cursor deceptively.
        break;
      }
    }
    report.uncovered.push('Hajj/Omra, cagnottes, santé et justice ne sont ajoutées que lorsque leurs champs de preuve et de qualité propres à la catégorie sont vérifiés ; aucun emploi n’est recherché.');
    if (report.published === 0) {
      report.actions.push('Aucune nouvelle fiche publique vérifiée pendant ce passage.');
      report.actions.push(`Diagnostic : ${report.sources.length} source(s) exécutée(s), ${report.found} fiche(s) trouvée(s), ${report.duplicates} doublon(s), ${report.rejected} rejet(s), ${report.deferred} fiche(s) différée(s).`);
    }
  } catch { report.errors.push('Passage interrompu : registre ou journal des sources indisponible.'); }
  if (report.cursor.totalSlots) report.cursor.next = (report.cursor.start + report.cursor.completedSlots) % report.cursor.totalSlots;
  if (report.quotaReached) report.actions.push('Budget de temps ou de traitement atteint : certaines vérifications sont restées incomplètes.');
  const attempted = report.cursor.attemptedSlots > 0;
  const meaningful = report.metrics.officialPagesVerified > 0 || report.metrics.groundingSucceeded > 0 || report.published > 0;
  report.outcome = report.errors.length || (report.quotaReached && attempted)
    ? meaningful ? 'partial' : 'failed'
    : report.published > 0 ? 'published' : report.cursor.completedSlots > 0 ? 'empty' : 'no_work';
  await ports.finish(report);
  return report;
}

function createSourceId(url: string): string {
  return createHash('sha256').update(url).digest('hex').slice(0, 20);
}

async function processPage(source: Source, html: string, now: Date, deadline: number, ports: AgentPorts, report: RunReport) {
  const candidates = extractStructured(html, source, now.toISOString());
  report.metrics.candidates += candidates.length;
  if (!candidates.length) report.actions.push(`${source.category} · ${new URL(source.url).hostname} : page consultée, aucune fiche assez structurée pour être candidate.`);
  for (const record of candidates) {
    if (report.found >= 50 || deadline - Date.now() < MIN_WRITE_MS) { report.quotaReached = true; return; }
    report.found++;
    let recordSource = source;
    let recordData = record;
    const discoveredSource = source.id.startsWith('web-');
    if (discoveredSource) {
      const department = record.department;
      const onlineEvent = record.category === 'evenement' && /en ligne|online|webinaire|visioconférence/i.test(`${record.format.join(' ')} ${record.description}`);
      if ((!department && !onlineEvent) || !ports.rememberSource) {
        report.deferred++;
        report.uncovered.push(`${record.category} · ${record.title} : source officielle trouvée, mais territoire précis ou enregistrement historisé indisponible`);
        continue;
      }
      recordSource = { ...source, departments: department ? [department] : [] };
    }
    let assessment = assessRecord(recordData, recordSource, false, now);
    if (assessment.decision === 'blocked') { report.rejected++; report.rejectionReasons.push(...assessment.reasons); continue; }
    if (discoveredSource && assessment.decision !== 'automatic') {
      report.deferred++;
      report.uncovered.push(`${record.category} · ${record.title} : source non inscrite, fiche incomplète ou garde-fou de publication non satisfait (${assessment.reasons.join(', ')})`);
      continue;
    }
    const links = [...new Set([
      recordData.website,
      recordData.registrationUrl,
      recordData.qualificationUrl,
      recordData.adaptationEvidence?.url,
    ].filter((url): url is string => !!url && url !== source.url))];
    let deadLink = false;
    for (const link of links) {
      report.metrics.pagesAttempted++;
      try { await ports.fetch(link); report.metrics.pagesFetched++; }
      catch { deadLink = true; report.rejectionReasons.push(`Lien public inaccessible (${new URL(link).hostname})`); break; }
    }
    if (deadLink) { report.deferred++; continue; }
    if (deadline - Date.now() < MIN_WRITE_MS) { report.quotaReached = true; report.deferred++; return; }
    if (discoveredSource) {
      const department = recordData.department;
      const qualified = await ports.rememberSource?.({ ...recordSource, departments: [department] }, department);
      if (!qualified) {
        report.deferred++;
        report.uncovered.push(`${record.category} · ${record.title} : source non ajoutée au registre (source bloquée ou conflit de catégorie)`);
        continue;
      }
      recordSource = { ...recordSource, id: qualified };
      recordData = { ...recordData, provenance: { ...recordData.provenance, sourceId: qualified } };
      assessment = assessRecord(recordData, recordSource, false, now);
      if (assessment.decision !== 'automatic') {
        report.deferred++;
        report.uncovered.push(`${record.category} · ${record.title} : requalification refusée après inscription de la source`);
        continue;
      }
    }
    if (deadline - Date.now() < MIN_WRITE_MS) { report.quotaReached = true; report.deferred++; return; }
    const saved = await ports.save(recordData, assessment);
    if (saved.blocked) {
      report.deferred++;
      report.uncovered.push(`${record.category} · ${record.title} : ${saved.blocked}`);
      continue;
    }
    if (saved.duplicate) { report.duplicates++; continue; }
    report.metrics.writes++;
    if (saved.updated) report.corrected++;
    else report.added++;
    if (!saved.published) { report.deferred++; continue; }
    let visible: boolean;
    try {
      visible = await ports.verifyPublic(saved.id, saved.updated === true);
    } catch {
      // A transport or post-write acknowledgement failure does not prove the
      // listing is absent. Leave the card intact, with its review marker.
      try { await ports.flagPublicationForReview?.(saved.id); } catch { /* The durable pending marker remains. */ }
      report.deferred++;
      report.errors.push('Visibilité non confirmée : fiche conservée et signalée à revérifier.');
      continue;
    }
    if (visible) { report.published++; report.metrics.visiblePublications++; }
    else { await ports.rollback(saved.id); report.deferred++; report.errors.push('Publication non visible lors du contrôle : remise en attente.'); }
  }
}

export function freshnessProposal(record: RecordData, reachable: boolean, now = new Date()) {
  if (record.date && record.date < now.toISOString().slice(0,10)) return { action: 'archive', reason: 'événement expiré' };
  if (!reachable) return { action: 'reverify', reason: 'source inaccessible, fermeture non confirmée' };
  if (now.getTime()-Date.parse(record.verifiedAt)>30*86400000) return { action: 'reverify', reason: 'vérification ancienne' };
  return { action: 'none', reason: 'aucune modification démontrée' };
}

