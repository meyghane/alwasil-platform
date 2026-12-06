export type ChatRecord = {
  id: string; category: string; status: string; title: string; city: string | null;
  department?: string | null; publicPath?: string;
  dateStart: Date | null; isSpam: boolean; metadata: Record<string, unknown> | null;
};
const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const routes: Record<string, string> = { event: '/events', institute: '/education', solidarity: '/solidarity', hajj: '/hajj', health: '/sante', library: '/librairies', pool: '/piscines' };
const label = (value: string) => value.replace(/[\[\]<>\r\n]/g, ' ').slice(0, 200);

type ChatCategory = { key: string; category: string; route: string; title: string; words: RegExp };
const categories: ChatCategory[] = [
  { key: 'event', category: 'event', route: routes.event, title: 'Événements', words: /\b(?:evenements?|conferences?|iftars?|rencontres?|sorties?|agenda)\b/ },
  { key: 'mosque', category: 'institute', route: '/lieux-priere', title: 'Mosquées', words: /\b(?:mosquees?|masjids?|prieres?)\b/ },
  { key: 'institute', category: 'institute', route: routes.institute, title: 'Instituts et cours', words: /\b(?:instituts?|cours|arabe|coran|tajwid|ecoles?)\b/ },
  { key: 'solidarity', category: 'solidarity', route: routes.solidarity, title: 'Solidarité', words: /\b(?:solidarite|cagnottes?|benevol\w*|maraudes?|associations?)\b/ },
  { key: 'hajj', category: 'hajj', route: routes.hajj, title: 'Hajj et Omra', words: /\b(?:hajj|hadj|omra)\b/ },
  { key: 'health', category: 'health', route: routes.health, title: 'Santé', words: /\b(?:psy\w*|hijama|sante)\b/ },
  { key: 'library', category: 'library', route: routes.library, title: 'Librairies', words: /\blibrair(?:ie|ies)\b/ },
  { key: 'pool', category: 'pool', route: routes.pool, title: 'Piscines', words: /\b(?:piscines?|burkini)\b/ },
];

const cityKey = (value: string) => normalize(value).replace(/[\p{Pd}'’]/gu, ' ').replace(/\s+/g, ' ').trim();

const departments: Record<string, string> = {
  '75': 'Paris', '77': 'Seine-et-Marne', '78': 'Yvelines', '91': 'Essonne',
  '92': 'Hauts-de-Seine', '93': 'Seine-Saint-Denis', '94': 'Val-de-Marne', '95': 'Val-d’Oise',
};
type Scope = { key: string; label: string; kind: 'city' | 'department' | 'region' };

function readScope(question: string, cities: Map<string, string>): Scope | null | undefined {
  const clean = cityKey(question).replace(/[?!.,;:]+$/g, '').trim();
  if (/^(?:(?:et |plutot )?partout(?: en france)?|(?:et )?dans toute la france|en france|sans filtre(?: de ville)?|toutes les villes)$/.test(clean)
      || (/\b(?:dans toute la france|partout en france|en france)$/.test(clean) && !/\b(?:pres de|autour de|a proximite de)\b/.test(clean))) return null;

  const code = /(?:^(?:le\s+)?|\b(?:dans|sur|pour)\s+(?:(?:le|la)\s+)?(?:dep(?:artement)?\s+)?|\b(?:departement|dep)\s+)(0[1-9]|[1-8][0-9]|9[0-5]|97[1-6]|2[ab])\b/.exec(clean)?.[1]?.toUpperCase();
  if (code) return { key: code, label: departments[code] ? departments[code] + ' (' + code + ')' : 'département ' + code, kind: 'department' };
  const namedDepartment = Object.entries(departments).find(([key, name]) =>
    key !== '75' && new RegExp('(?:^|\\b)' + cityKey(name) + '(?:$|\\b)').test(clean));
  if (namedDepartment) return { key: namedDepartment[0], label: namedDepartment[1] + ' (' + namedDepartment[0] + ')', kind: 'department' };
  if (/\bile de france\b/.test(clean)) return { key: 'idf', label: 'Île-de-France', kind: 'region' };
  if (cities.has(clean)) return { key: clean, label: cities.get(clean)!, kind: 'city' };
  const near = /\b(?:pres de|autour de|a proximite de|dans la ville de|sur la commune de|dans le secteur de)\s+([a-z][a-z ]{1,60})/.exec(clean);
  const at = /(?<!\by )\b(?:a|au|aux)\s+(?:la ville de\s+)?([a-z][a-z ]{1,60})/.exec(clean);
  const locality = (near || at)?.[1]?.trim();
  if (!locality || /^(?:venir|confirmer|jour|voir|faire|noter|savoir|distance|domicile|quoi|pas|rien|des|du|un|une)\b/.test(locality)) return undefined;
  const known = [...cities.keys()].filter(city => locality === city || locality.startsWith(city + ' ')).sort((a, b) => b.length - a.length)[0];
  const tail = locality.split(/\s+(?:ce week end|cette semaine|aujourd hui|demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|en decembre|en janvier|en fevrier|en mars|en avril|en mai|en juin)\b/)[0].trim();
  const key = known && (tail === known || categories.some(category => category.words.test(tail.slice(known.length))) || /^\s+(?:pour|qui|avec|sans|gratuit|ce|cette|plutot|en ligne)\b/.test(tail.slice(known.length))) ? known : tail;
  return { key, label: cities.get(key) || key.replace(/\b[a-z]/g, first => first.toUpperCase()), kind: 'city' };
}

type Criteria = { audience?: 'enfants' | 'adultes' | 'adolescents' | 'femmes' | 'hommes'; topics?: string[]; when?: 'today' | 'tomorrow' | 'weekend'; free?: true };
const normalizedTerms = (value: unknown) => (Array.isArray(value) ? value : [value]).flatMap(v => typeof v === 'string' ? [cityKey(v)] : []);
const topicLabels: Record<string, string> = { coran:'Coran', arabe:'arabe', tajwid:'tajwid', tafsir:'tafsir', memorisation:'mémorisation', sirah:'sîra', aqida:'aqida', fiqh:'fiqh', hadith:'hadith' };
function readCriteria(query: string, previous: Criteria): Criteria {
  const criteria: Criteria = /\b(?:sans filtre|peu importe|tous les publics)\b/.test(query) ? {} : {...previous};
  if (/\b(?:enfants?|ma fille|mon fils|les petits)\b/.test(query)) criteria.audience = 'enfants';
  else if (/\b(?:adolescents?|ados?|mon ado)\b/.test(query)) criteria.audience = 'adolescents';
  else if (/\b(?:pour (?:les )?femmes?|feminin(?:es?)?)\b/.test(query)) criteria.audience = 'femmes';
  else if (/\b(?:pour (?:les )?hommes?|masculin(?:s)?)\b/.test(query)) criteria.audience = 'hommes';
  else if (/\badultes?\b/.test(query)) criteria.audience = 'adultes';
  const topics = Object.keys(topicLabels).filter(key => new RegExp('\\b' + (key === 'sirah' ? 'sirah?' : key) + '\\b').test(query));
  if (topics.length) criteria.topics = topics;
  if (/\bdemain\b/.test(query)) criteria.when = 'tomorrow';
  else if (/\baujourd hui\b/.test(query)) criteria.when = 'today';
  else if (/\b(?:ce |le |du )?week ?end\b/.test(query)) criteria.when = 'weekend';
  if (/\b(?:pas (?:forcement|obligatoirement|besoin que ce soit)|peu importe (?:le )?prix)\b/.test(query)) delete criteria.free;
  else if (/\b(?:gratuit(?:s|e|es)?|sans payer|sans frais)\b/.test(query)) criteria.free = true;
  return criteria;
}
function parisDay(now: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit' }).format(now);
}
function dayRange(today: string, when: Criteria['when']): [string, string] | undefined {
  if (!when) return;
  const start = new Date(today + 'T12:00:00Z');
  const toISO = (day: Date) => day.toISOString().slice(0, 10);
  if (when === 'tomorrow') start.setUTCDate(start.getUTCDate() + 1);
  if (when !== 'weekend') return [toISO(start), toISO(start)];
  const weekday = start.getUTCDay();
  if (weekday !== 0) start.setUTCDate(start.getUTCDate() + ((6 - weekday + 7) % 7));
  const end = new Date(start);
  if (weekday !== 0) end.setUTCDate(end.getUTCDate() + 1);
  return [toISO(start), toISO(end)];
}
function audienceMatches(raw: Record<string, unknown>, metadata: Record<string, unknown> | null, criteria: Criteria) {
  if (!criteria.audience) return true;
  return normalizedTerms(metadata?.audience ?? raw.audience ?? raw.cours_audience)
    .some(term => term === criteria.audience || (criteria.audience === 'adolescents' && /^(?:ados|pre adolescents)$/.test(term)));
}

export function retrievePublicChat(question: string, records: ChatRecord[], now = new Date(), priorUserQuestions: string[] = []) {
  const cities = new Map<string, string>();
  for (const { city } of records) if (city?.trim()) cities.set(cityKey(city), city.trim());
  let scope: ReturnType<typeof readScope>;
  let selection: ChatCategory[] = [];
  let criteria: Criteria = {};

  // Rebuild state from the bounded user turns already sent by the widget;
  // never infer the next location from an assistant reply or its result cities.
  for (const message of [...priorUserQuestions, question]) {
    const query = cityKey(message);
    const nextScope = readScope(message, cities);
    if (nextScope !== undefined) scope = nextScope;
    const requested = categories.filter(category => category.words.test(query));
    if (/^(?:et )?tout\b/.test(query) || /\b(?:toutes les categories|un peu de tout)\b/.test(query)) selection = categories;
    else if (requested.length) {
      if (selection.length && !selection.some(current => requested.includes(current))) criteria = {};
      selection = requested;
    }
    criteria = readCriteria(query, criteria);
  }
  if (!selection.length && scope) selection = categories;
  if (!selection.length) return {matches: [], text: 'Donne-moi une ville ou un département, et je te montre les fiches Al-Wasil disponibles.'};

  const today = parisDay(now);
  const dates = dayRange(today, criteria.when);
  const localMatches = (group: ChatCategory) => records.filter(record => {
    if (record.status !== 'approved' || record.isSpam || record.category !== group.category || record.metadata?.requiresEnrichment === true) return false;
    if ((record.metadata?.editorialExclusion as { excluded?: unknown } | null)?.excluded === true) return false;
    const department = record.department?.trim().toUpperCase() ?? '';
    if (scope?.kind === 'city' && cityKey(record.city || '') !== scope.key) return false;
    if (scope?.kind === 'department' && department !== scope.key) return false;
    if (scope?.kind === 'region' && !Object.hasOwn(departments, department)) return false;
    const raw = (record.metadata?.raw || {}) as Record<string, unknown>;
    if (group.category === 'institute' && (raw.type === 'mosquee' || record.metadata?.subType === 'mosquee') !== (group.key === 'mosque')) return false;
    if ((group.category === 'institute' || group.category === 'event') && !audienceMatches(raw, record.metadata, criteria)) return false;
    if (group.category === 'institute' && criteria.topics?.length) {
      const topics = normalizedTerms(raw.courses);
      if (!criteria.topics.every(topic => topics.includes(topic))) return false;
    }
    if (group.category === 'event') {
      if (criteria.free && raw.isFree !== true && record.metadata?.isFree !== true) return false;
      const date = record.dateStart ? parisDay(record.dateStart) : String(raw.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || (dates && (date < dates[0] || date > dates[1]))) return false;
    }
    return group.category !== 'hajj' || record.metadata?.publicOfferVerified === true;
  });
  const courseLabels: Record<string, string> = {
    coran: 'Coran', arabe: 'arabe', tajwid: 'tajwid', memorisation: 'mémorisation du Coran',
    'sciences-islamiques': 'sciences islamiques', fiqh: 'fiqh', aqida: 'aqida',
    sirah: 'sîra', tafsir: 'tafsir', hadith: 'hadith',
  };
  const courseSummary = (group: ChatCategory, record: ChatRecord) => {
    if (group.category !== 'institute' || !/^\/fiches\/[a-z0-9/-]+$/.test(record.publicPath ?? '')) return '';
    const raw = record.metadata?.raw as { courses?: unknown; has_courses?: unknown } | undefined;
    if (raw?.has_courses === false || !Array.isArray(raw?.courses)) return '';
    const knownCourses = [...new Set(raw.courses.flatMap(course =>
      typeof course === 'string' && Object.hasOwn(courseLabels, course) ? [courseLabels[course]] : []
    ))].slice(0, 4);
    return knownCourses.length ? ' : ' + knownCourses.join(', ') : '';
  };
  const resultLine = (group: ChatCategory, record: ChatRecord) =>
    '• [' + label(record.title) + '](' + (group.category === 'hajj' ? '/hajj/offres/' + encodeURIComponent(record.id) : /^\/fiches\/[a-z0-9/-]+$/.test(record.publicPath ?? '') ? record.publicPath : group.route) + ')' + (record.city ? ' (' + label(record.city) + ')' : '') + courseSummary(group, record);
  const grouped = selection.length > 1;
  const groups = selection.map(group => ({group, subset: localMatches(group)
      .sort((a, b) => group.key === 'institute'
        ? Number(/\binstitut\b/.test(normalize(b.title))) - Number(/\binstitut\b/.test(normalize(a.title))) : 0)
      .slice(0, grouped ? 2 : 5)}));
  const matches = groups.flatMap(({group, subset}) => subset.map(record => ({record, section: group.title, route: group.route})));
  const results = groups.flatMap(({group, subset}) =>
    subset.length ? [...(grouped ? [group.title + ' :'] : []), ...subset.map(record => resultLine(group, record))] : []);
  const where = scope ? ' pour ' + label(scope.label) : '';
  const onlyEvents = selection.every(group => group.category === 'event');
  const onlyLearning = selection.every(group => group.category === 'institute');
  const filtered = Boolean(((onlyEvents || onlyLearning) && criteria.audience) || (onlyLearning && criteria.topics?.length) || (onlyEvents && (dates || criteria.free)));
  const note = onlyLearning && (dates || criteria.free) 
    ? '\nLes dates demandées ou la gratuité des cours ne sont pas confirmées par cette recherche : vérifie la fiche avant de te déplacer.'
    : '';
  if (!results.length) return {matches, text: 'Je n’ai pas trouvé de fiche publique fiable' + where + (filtered ? ' qui confirme ces critères' : '') + (scope
    ? '. Tu peux choisir une autre catégorie ou élargir explicitement la zone.'
    : '. Précise une ville ou consulte les rubriques du site.')};
  return {matches, text: (filtered ? 'Voici ce que j’ai trouvé pour ces critères' : 'Voici les fiches disponibles') + where + ' :\n' + results.join('\n')
    + (scope?.kind === 'city' ? '\nJe n’affiche ici que les fiches de la commune indiquée.' : '') + note};
}

export function searchPublicRecords(question: string, records: ChatRecord[], now = new Date(), priorUserQuestions: string[] = []): string {
  return retrievePublicChat(question, records, now, priorUserQuestions).text;
}

export async function answerChat(request: Request, load: () => Promise<ChatRecord[]>, timeoutMs = 8000, pilot?: (search: ReturnType<typeof retrievePublicChat>, questions: string[]) => Promise<string | null>): Promise<Response> {
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: 'Message invalide.' }, { status: 400 }); }
  const messages = body && typeof body === 'object' && 'messages' in body ? body.messages : null;
  if (!Array.isArray(messages) || !messages.length || messages.length > 30 || messages.some(m => !m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 2000)) {
    return Response.json({ error: 'Message invalide ou trop long.' }, { status: 400 });
  }
  const question = messages.at(-1);
  if (question.role !== 'user' || !question.content.trim()) return Response.json({ error: 'Précise ta recherche.' }, { status: 400 });
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const records = await Promise.race([load(), new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('timeout')), timeoutMs); })]);
    const previous = messages.slice(0, -1).filter(message => message.role === 'user').map(message => message.content as string);
    const search = retrievePublicChat(question.content, records, new Date(), previous);
    const enhanced = pilot && search.matches.length ? await pilot(search, [...previous, question.content]).catch(() => null) : null;
    return Response.json({ text: enhanced ?? search.text }, {headers: {'Cache-Control': 'private, no-store'}});
  } catch {
    return Response.json({ error: 'La recherche est momentanément indisponible. Consulte les rubriques du site ou réessaie dans quelques instants.' }, { status: 503 });
  } finally { clearTimeout(timeout); }
}
