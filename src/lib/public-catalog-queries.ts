import 'server-only';
import { readPublicCatalog } from './public-catalog-snapshot';

import type { Event } from '@/data/events';
import type { Institut } from '@/data/institutes';
import type { Librairie } from '@/data/librairies';
import type {
  PraticienPsy,
  PraticienHijama,
  PraticienMedical,
  PraticienRoqya,
} from '@/data/sante';
import type {
  Cagnotte,
  Initiative,
  VisiteMalade,
  VoyageHumanitaire,
  Association,
} from '@/data/solidarity';
import type { HajjAgence, HajjPackage } from '@/data/hajj';

type Category = 'event' | 'job' | 'solidarity' | 'institute' | 'health' | 'library' | 'pool' | 'hajj' | 'justice';

// Read only the sanitized public projection; never query the source database.
export async function getRaw<T>(category: Category, subType: string, _strict = false): Promise<T[]> {
  const snapshot = await readPublicCatalog();
  const key = category + ':' + subType;
  if (!Object.hasOwn(snapshot.rawByKey, key)) throw new Error('Public catalog projection missing: ' + key);
  return snapshot.rawByKey[key] as T[];
}

export async function getEvents(strict = false) {
  const rows = (await getRaw<Event>('event', 'event', strict)).filter((event) => event.id !== 'ici-dj-lyss-2026');
  return rows;
}
export const getInstituts = (strict = false) => getRaw<Institut>('institute', 'institut', strict);
export async function getLibrairies(strict = false): Promise<Librairie[]> {
  const rows = await getRaw<Record<string, unknown>>('library', 'librairie', strict);
  const specialties: Array<[RegExp, Librairie['specialites'][number]]> = [
    [/coran|tafs[iî]r/i, 'coran-tafsir'], [/hadith/i, 'hadith'], [/fiqh|jurisprudence/i, 'fiqh'],
    [/arabe/i, 'arabe'], [/jeunesse|enfant/i, 'enfants'], [/histoire|biographie/i, 'histoire-islam'],
    [/spiritualit[eé]|foi|croyance/i, 'spiritualite'], [/fran[cç]ais/i, 'livres-francais'],
    [/v[eê]tement/i, 'vetements'], [/accessoire/i, 'accessoires'], [/parfum|huile/i, 'parfums-huiles'],
  ];
  return rows.map((row) => {
    const formats = Array.isArray(row.format) ? row.format.filter((value): value is string => typeof value === 'string') : [];
    const tags = Array.isArray(row.tags) ? row.tags.filter((value): value is string => typeof value === 'string') : [];
    const evidenceText = [row.description, ...tags].filter((value): value is string => typeof value === 'string').join(' ');
    const specialites = specialties.filter(([pattern]) => pattern.test(evidenceText)).map(([, value]) => value);
    const hours = Array.isArray(row.hours) ? row.hours.filter((value): value is string => typeof value === 'string').join('\n') : '';
    const address = typeof row.address === 'string' ? row.address : typeof row.adresse === 'string' ? row.adresse : '';
    const city = typeof row.ville === 'string' ? row.ville : typeof row.city === 'string' ? row.city : '';
    const online = formats.some((value) => /en ligne|vente en ligne|boutique en ligne/i.test(value));
    const physical = formats.some((value) => /boutique|retrait en boutique|physique/i.test(value));
    return {
      id: String(row.id || ''), name: String(row.name || row.title || ''),
      type: online && physical ? 'mixte' : online ? 'en-ligne' : 'physique',
      description: String(row.description || ''), adresse: address, ville: city,
      department: String(row.department || ''), horaires: String(row.horaires || hours),
      phone: typeof row.phone === 'string' ? row.phone : undefined,
      website: typeof row.website === 'string' ? row.website : undefined,
      maps: typeof row.maps === 'string' ? row.maps : undefined,
      specialites, langues: Array.isArray(row.langues) ? row.langues.filter((value): value is string => typeof value === 'string') : [],
      tags, online, livraison: row.livraison === true, featured: row.featured === true,
    } satisfies Librairie;
  });
}
export const getPsyProfiles = () => getRaw<PraticienPsy>('health', 'psy');
export const getHijamaProfiles = () => getRaw<PraticienHijama>('health', 'hijama');
export const getMedicalProfiles = () => getRaw<PraticienMedical>('health', 'medical');
export const getRoqyaProfiles = () => getRaw<PraticienRoqya>('health', 'roqya');
// Do not turn an unavailable justice enum/table into a convincing empty list.
// The public API must surface a database failure as 503 so callers can tell it
// apart from a category with no published resources.
export const getLegalResources = () => getRaw<Record<string, unknown>>('justice', 'legal_resource', true);
function officialInstagramUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) ||
        url.username || url.password || url.port || !/^\/[A-Za-z0-9._]{1,30}\/?$/.test(url.pathname)) return;
    return 'https://www.instagram.com/' + url.pathname.replace(/^\/+|\/+$/g, '') + '/';
  } catch { return; }
}

export async function getCagnottes(strict = false) {
  // A public fundraiser needs an explicit active state. Missing deadlines or
  // counters are not evidence that a campaign is still running.
  const rows = await getRaw<Cagnotte>('solidarity', 'cagnotte', strict);
  return rows.filter((row) => row.isActive === true || row.campaignStatus === 'active')
    .map(row => ({ ...row, instagramUrl: officialInstagramUrl(row.instagramUrl) }));
}
export async function getInitiatives() {
  // A past date is not evidence of a new occurrence; never generate one from prose.
  const [initiatives, events] = await Promise.all([
    getRaw<Initiative>('solidarity', 'initiative'),
    getRaw<Record<string, unknown>>('event', 'event'),
  ]);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  // One event, one canonical page, also shown in Solidarité when explicitly classified.
  const crossListed = events.filter(row => row.solidarityType === 'maraude' && row.category === 'maraude' &&
    typeof row.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.date >= today)
    .map((row): Initiative => ({
      id: String(row.id), type: 'maraude', title: String(row.title), description: String(row.description),
      organizer: String(row.organizer ?? ''), city: String(row.city ?? ''), department: String(row.department ?? ''),
      nextDate: String(row.date), recurring: false, imageKeyword: 'volunteer food distribution',
      tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
      contactUrl: typeof row.contactUrl === 'string' ? row.contactUrl : undefined,
    }));
  return [...initiatives.map(row => ({ ...row, instagramUrl: officialInstagramUrl(row.instagramUrl) })), ...crossListed];
}
export const getVisiteMalades = () => getRaw<VisiteMalade>('solidarity', 'visite_malade');
export const getVoyagesHumanitaires = () =>
  getRaw<VoyageHumanitaire>('solidarity', 'voyage_humanitaire');
function verifiedAssociationLogoUrl(row: Record<string, unknown>): string | undefined {
  if (row.officialLogoVerified !== true || typeof row.officialLogoUrl !== 'string') return;
  try {
    const url = new URL(row.officialLogoUrl);
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(host) ||
        /(?:^|\.)(?:localhost|local|internal|test|invalid|example)$/i.test(host) ||
        (!/\.(?:png|webp|jpe?g|avif)$/i.test(url.pathname) && url.href !== 'https://www.alm-asso.fr/logo.svg')) return;
    return url.href;
  } catch { return; }
}

export async function getAssociations(): Promise<Association[]> {
  const rows = await getRaw<Record<string, unknown>>('solidarity', 'association');
  const domains: Association['domaine'][] = ['humanitaire', 'social', 'education', 'sante', 'droits', 'jeunesse'];
  return rows.map((row) => ({
    id: String(row.id || ''),
    name: String(row.name || row.title || ''),
    description: String(row.description || ''),
    domaine: domains.includes(row.domaine as Association['domaine']) ? row.domaine as Association['domaine'] : 'social',
    url: String(row.url || row.website || row.sourceUrl || ''),
    officialLogoUrl: verifiedAssociationLogoUrl(row),
    instagramUrl: officialInstagramUrl(row.instagramUrl),
    city: typeof row.city === 'string' ? row.city : typeof row.ville === 'string' ? row.ville : undefined,
    department: typeof row.department === 'string' ? row.department : typeof row.departement === 'string' ? row.departement : undefined,
    national: row.national === true,
    logoEmoji: typeof row.logoEmoji === 'string' ? row.logoEmoji : '',
    tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
  }));
}
export async function getHajjAgences() {
  return getRaw<HajjAgence>('hajj', 'agence');
}
export async function getHajjPackages(_strict = false): Promise<HajjPackage[]> {
  return (await readPublicCatalog()).hajjPackages;
}
