import { revalidatePath } from 'next/cache';
import { runAgents } from '@/lib/agents/pipeline';
import { boundedAgentDb, registeredSources, saveAgentRecord, rollbackInvisible, saveAgentReport, claimRun, recordSourceCheck, existingRun, lastDiscoveryCursor, rememberQualifiedSource, reserveGrounding, confirmAgentPublication, flagInterruptedPublications, flagPublicationForReview } from '@/lib/agents/store';
import { fetchOfficialPage } from '@/lib/agents/security';
import { deliverOnce } from '@/lib/delivery-ledger';
import { telegramStore } from '@/lib/telegram-delivery';
import { moderationChatId, sendModerationText } from '@/lib/telegram-moderation';
import { reviewAgentFreshness } from '@/lib/agents/freshness';

export async function handleAgents(request: Request, phase: 'morning' | 'midday' | 'evening') {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return Response.json({ error: 'Non autorisé' }, { status: 401 });
  const now = new Date();
  const workDeadline = now.getTime() + 42000;
  const reportDeadline = now.getTime() + 51000;
  try {
    const params = new URL(request.url).searchParams;
    const manual = params.get('manual') === '1';
    if (manual && phase !== 'morning') return Response.json({ error: 'Passage inconnu' }, { status: 400 });
    const dateParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const date = `${dateParts.find(part => part.type === 'year')?.value}-${dateParts.find(part => part.type === 'month')?.value}-${dateParts.find(part => part.type === 'day')?.value}`;
    const key = `agents:${date}${manual ? ':manual' : phase === 'morning' ? '' : `:${phase}`}`;
    const workDb = () => boundedAgentDb(workDeadline);
    const lease = await claimRun(key, workDb());
    if (!lease) {
      const prior = await existingRun(key, workDb());
      const busy = !prior || prior.status === 'running';
      return Response.json({ ok: !busy, alreadyRun: !!prior, status: busy ? 'busy' : (prior?.status ?? 'unknown'), outcome: prior?.outcome ?? null }, busy ? { status: 409, headers: { 'Retry-After': '120' } } : { status: 200 });
    }
    const { id } = lease;
    const recovered = await flagInterruptedPublications(lease, workDb());
    const cursor = await lastDiscoveryCursor(workDb());
    const publicChanges = new Set<string>();
    const report = await runAgents({
      sources: () => registeredSources(workDb()),
      fetch: url => fetchOfficialPage(url, Math.min(5000, Math.max(1, workDeadline - Date.now() - 1000))),
      save: (record, assessment) => saveAgentRecord(record, assessment, workDb(), lease),
      reserveGrounding: () => reserveGrounding(lease, workDb()),
      sourceChecked: (sourceId, code) => recordSourceCheck(sourceId, code, boundedAgentDb(reportDeadline), lease),
      rememberSource: (source, department) => rememberQualifiedSource(source, department, workDb(), lease),
      async verifyPublic(itemId) {
        const deadline = Math.min(reportDeadline - 4000, Date.now() + 6500);
        const read = (url: string) => fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(Math.max(1, deadline - Date.now())) });
        for (const path of ['/', '/education', '/events', '/solidarity', '/librairies', '/piscines', '/lieux-priere', '/hajj', '/sante', '/justice', '/api/justice', '/api/mosques', `/api/public/items/${itemId}`]) revalidatePath(path);
        const response = await read(`https://al-wasil.fr/api/public/items/${itemId}`);
        if (response.status === 404 || response.status === 410) return false;
        if (!response.ok) throw new Error('Public API unavailable');
        const visibleItem = await response.json() as { id?: string; categoryPath?: string };
        if (visibleItem.id !== itemId || !visibleItem.categoryPath) throw new Error('Public API returned an unexpected listing');
        let includedByClientApi = false;
        if (visibleItem.categoryPath === '/justice') {
          const listing = await read('https://al-wasil.fr/api/justice');
          if (!listing.ok) throw new Error('Public directory API unavailable');
          const resources = await listing.json() as Array<{ id?: string }>;
          if (!Array.isArray(resources)) throw new Error('Public directory API returned an unexpected list');
          includedByClientApi = resources.some(resource => resource.id === itemId);
        }
        const page = await read(`https://al-wasil.fr${visibleItem.categoryPath}`);
        if (page.status === 404 || page.status === 410) return false;
        if (!page.ok) throw new Error('Public listing page unavailable');
        const rendered = await page.text();
        // Justice hydrates its resource grid from the public directory API.
        const displayed = includedByClientApi || rendered.includes(`data-item-id="${itemId}"`) || rendered.includes(`data-item-id='${itemId}'`);
        if (displayed) await confirmAgentPublication(itemId, lease, boundedAgentDb(reportDeadline));
        if (displayed && /^\/[a-z-]+$/.test(visibleItem.categoryPath)) publicChanges.add(visibleItem.categoryPath);
        return displayed;
      },
      flagPublicationForReview: itemId => flagPublicationForReview(itemId, lease, boundedAgentDb(reportDeadline)),
      rollback: itemId => rollbackInvisible(itemId, boundedAgentDb(reportDeadline), lease),
      finish: async report => {
        if (recovered > 0) report.actions.push(`Reprise : ${recovered} fiche(s) sans contrôle de visibilité ont été marquées à revérifier, sans les retirer.`);
        if (lease.attempt > 1) report.actions.push(`Reprise d’un passage interrompu (tentative ${lease.attempt}).`);
        // Optional read-only checks finish before the single fenced report.
        if (!manual && phase === 'morning' && Date.now() < now.getTime() + 31500) {
          try { report.actions.push(...await reviewAgentFreshness(4000)); } catch { /* Optional. */ }
        }
        await saveAgentReport(report, lease, boundedAgentDb(reportDeadline + 3000));
      },
    }, now, id, cursor, { slots: 1, deadline: workDeadline, allowGrounding: !manual });

    // Report verified public changes only. A dry run is not an alert.
    const recipient = report.published > 0 ? moderationChatId() : null;
    if (recipient) {
      const count = report.published;
      const message = [
        `Al-Wasil · Mise à jour du ${date.split('-').reverse().join('/')}`,
        count === 1 ? '1 fiche ajoutée ou actualisée, vérifiée sur le site.' : `${count} fiches ajoutées ou actualisées, vérifiées sur le site.`,
        ...Array.from(publicChanges, path => `https://al-wasil.fr${path}`),
      ].join('\n');
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          deliverOnce(telegramStore(), { key: `report:${recipient}:${id}`, source: 'agent:report', recipient, type: 'daily_report' }, () => sendModerationText(message)),
          new Promise<void>(resolve => { timer = setTimeout(resolve, 4500); }),
        ]);
      } catch { /* Telegram does not determine persistence of the collector. */ }
      finally { clearTimeout(timer); }
    }
    return Response.json({ ok: report.outcome === 'published' || report.outcome === 'empty', status: report.outcome === 'published' || report.outcome === 'empty' ? 'complete' : 'attention', outcome: report.outcome, report });
  } catch { return Response.json({ error: 'Veille indisponible. Vérifier le journal administrateur.' }, { status: 503 }); }
}
