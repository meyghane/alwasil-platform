// Plain text only. Keep Unicode letters, accents and emoji.
const labels = {
  work_started: 'Travaux lancés',
  work_blocked: 'Points à débloquer',
  listing_published: 'Lots d’ajouts',
  listing_updated: 'Lots de mises à jour',
  blog_published: 'Articles publiés',
  seo_live: 'Améliorations du référencement',
  mail_contact: 'Demandes de contact',
  mail_agency: 'Réponses des agences',
  mail_inbox: 'Autres mails utiles',
} as const;

export const recapKinds = Object.keys(labels);
type Kind = keyof typeof labels;
export type RecapEntry = { key: string; kind: Kind; summary: unknown; path: unknown };

export function cleanRecapText(value: unknown): string {
  if (typeof value !== 'string') return '';
  // Escape sequences represent actual control characters, not the printable letters x and f.
  return Array.from(value.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f]/g, ' ').replace(/\s+/g, ' ').trim())
    .slice(0, 240).join('');
}

export type CollectorSummary = { passages: number; interrupted: number; pagesRead: number; publications: number };

export function buildTelegramRecap(day: string, entries: RecapEntry[], collector?: CollectorSummary) {
  const groups = new Map<Kind, RecapEntry[]>();
  for (const entry of entries) {
    if (!Object.hasOwn(labels, entry.kind)) continue;
    const group = groups.get(entry.kind) ?? [];
    group.push(entry);
    groups.set(entry.kind, group);
  }
  if (!groups.size) return null;
  const header = 'Al-Wasil · Récap du ' + day.split('-').reverse().join('/');
  const counters: string[] = [];
  const sections: string[] = [];
  let hasMail = false;
  for (const [kind, label] of Object.entries(labels) as [Kind, string][]) {
    const group = groups.get(kind);
    if (!group?.length) continue;
    const heading = label + ' : ' + group.length;
    counters.push(heading);
    if (kind.startsWith('mail_')) {
      hasMail = true;
      continue;
    }
    const bullets = group.map(entry => {
      const detail = cleanRecapText(entry.summary);
      const path = typeof entry.path === 'string' && /^\/[a-zA-Z0-9/_-]{0,239}$/.test(entry.path) &&
        !entry.path.startsWith('//') && !/^\/(?:admin|api|account)(?:\/|$)/.test(entry.path)
        ? 'https://al-wasil.fr' + entry.path : '';
      const origin = /^update:listing:veille:/.test(entry.key) ? 'Veille autonome · '
        : /^update:listing:agenda-posters:/.test(entry.key) ? 'Affiches transmises · ' : '';
      return '• ' + origin + (detail || path || 'Mise à jour enregistrée') + (detail && path ? '\n  ' + path : '');
    });
    sections.push([heading, ...bullets].join('\n'));
  }
  const foundChanges = groups.has('listing_published') || groups.has('listing_updated');
  const collectorLine = collector
    ? `Collecteur du site : ${collector.passages} passage(s), ${collector.pagesRead} page(s) lue(s), ${collector.publications} publication(s) vérifiée(s)${collector.interrupted ? `, ${collector.interrupted} passage(s) sans source lue après une erreur` : ''}.`
    : '';
  const overview = [header, '', ...counters,
    ...(foundChanges ? ['Les totaux des lots ne sont pas des nombres de fiches.'] : []),
    ...(collectorLine ? ['', collectorLine] : []),
    ...(hasMail ? ['', 'Pour les mails, ouvre la boîte Outlook Al-Wasil.'] : [])].join('\n');
  const full = [overview, ...sections].join('\n\n');
  return full.length <= 4000
    ? { text: full, attachment: null }
    : { text: overview + '\n\nLe détail complet est dans le fichier joint.', attachment: { filename: 'al-wasil-recap-' + day + '.txt', content: full } };
}
