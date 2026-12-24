import 'server-only';
import { emergencyListings, isCatalogQuotaError, isKnownExpiredEmergencyEvent, lastPublishedListingPaths } from './emergency-catalog-dec14';

import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { items } from '@/db/schema';
import { editorialExclusionReason } from '@/lib/editorial-exclusions';
import { itemEventDate, normalizeEventDate } from '@/lib/event-dates';
import { publicationIssues } from '@/lib/publication';
import { point } from '@/lib/nearby';
import { withoutEmDashes } from '@/lib/typography';
import { publicEventPrice } from '@/lib/public-event-price';
import { emergencyAgendaCards } from './emergency-rubric-cards';
import { selectLearningSessions } from './learning-sessions';

const categories = ['event', 'library', 'solidarity', 'institute'] as const;
type ListingCategory = typeof categories[number];

const sections = {
  event: { path: '/events', label: 'Événements', singular: 'Événement' },
  library: { path: '/librairies', label: 'Librairies', singular: 'Librairie' },
  solidarity: { path: '/solidarity', label: 'Solidarité', singular: 'Solidarité' },
  institute: { path: '/education', label: 'Apprentissage', singular: 'Institut' },
} as const;

const solidarityTypes = {
  cagnotte: 'Cagnotte',
  association: 'Association',
  initiative: 'Initiative solidaire',
  visite_malade: 'Visite de malades',
  voyage_humanitaire: 'Voyage humanitaire',
} as const;
type SolidarityType = keyof typeof solidarityTypes;
const solidarityType = (value: string): value is SolidarityType =>
  Object.prototype.hasOwnProperty.call(solidarityTypes, value);

export const PUBLIC_LISTING_UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

const selectFields = {
  id: items.id, category: items.category, status: items.status, title: items.title,
  description: items.description, city: items.city, department: items.department,
  sourceUrl: items.sourceUrl, dateStart: items.dateStart, dateEnd: items.dateEnd,
  updatedAt: items.updatedAt, lastVerifiedAt: items.lastVerifiedAt, metadata: items.metadata,
};

const composeScope = () => and(eq(items.status, 'approved'), eq(items.isSpam, false), inArray(items.category, [...categories]));

function plain(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function httpsUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.') ||
      /(^|\.)(example\.(com|net|org)|example|test|localhost|invalid)$/.test(url.hostname)) return;
    return url.href;
  } catch { return; }
}

const courseNames: Record<string, string> = {
  coran: 'Coran', tajwid: 'Tajwid', arabe: 'Arabe', 'sciences-islamiques': 'Sciences islamiques',
  fiqh: 'Fiqh', aqida: 'Aqida', sirah: 'Sîra', tafsir: 'Tafsir', hadith: 'Hadith',
  enfants: 'Cours pour enfants', memorisation: 'Mémorisation du Coran',
};
const audienceNames: Record<string, string> = {
  hommes: 'Hommes', femmes: 'Femmes', enfants: 'Enfants', adultes: 'Adultes',
  adolescents: 'Adolescents', mixte: 'Mixte', convertis: 'Convertis', debutants: 'Débutants',
};
const formatNames: Record<string, string> = { presentiel: 'En présentiel', distanciel: 'À distance', hybride: 'Hybride', 'en-ligne': 'En ligne' };
const listingValues = (value: unknown) => Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
const approvedLabels = (value: unknown, labels: Record<string, string>) =>
  [...new Set(listingValues(value).map(entry => labels[slugPart(plain(entry))]).filter((entry): entry is string => typeof entry === 'string'))].slice(0, 12);
const host = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, '');
const isInstituteSource = (url: string) => {
  const name = host(url);
  return !new URL(url).port && !/\.(?:local|internal|onion)$/i.test(name) && /\.[a-z]{2,}$/.test(name) && !/(^|\.)(mosquee-proche\.com|mosquee\.autour-de-moi\.com|trouvetamosquee\.fr|mapcarta\.com|openstreetmap\.org|google\.[a-z.]+|wikipedia\.org|facebook\.com|instagram\.com|goo\.gl|bit\.ly)$/.test(name);
};
function socialProfile(value: unknown, network: 'instagram' | 'facebook'): string | undefined {
  const checked = httpsUrl(value);
  if (!checked) return;
  const url = new URL(checked);
  const domain = host(checked);
  if (url.port || (network === 'instagram' ? domain !== 'instagram.com' : !['facebook.com','m.facebook.com'].includes(domain))) return;
  if (network === 'facebook' && url.pathname === '/profile.php' && /^\d+$/.test(url.searchParams.get('id') ?? '')) {
    return url.origin + '/profile.php?id=' + url.searchParams.get('id');
  }
  if (!/^\/[\w.-]{2,100}\/?$/.test(url.pathname) ||
      /^\/(?:share|sharer|login|reels?|stories|accounts|redirect|explore|watch|help|groups)\/?$/i.test(url.pathname)) return;
  return url.origin + url.pathname;
}
function slugPart(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr')
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 100).replace(/-+$/g, '');
}

function localDate(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export type PublicListingDetail = {
  id: string;
  category: ListingCategory;
  title: string;
  city: string;
  department: string;
  description: string;
  address: string;
  hours: string;
  slug: string;
  path: string;
  categoryPath: string;
  categoryLabel: string;
  categorySingular: string;
  source: string;
  actionLabel?: string;
  destination?: string;
  website?: string;
  registration?: string;
  education?: { courses: string[]; audience: string[]; format: string[]; courseDetails: string[]; programme?: string; instagram?: string; facebook?: string };
  organizer: string;
  organizerId?: string;
  eventCategory?: string;
  registrationDeadline?: string;
  eventFormat?: 'presentiel' | 'enligne' | 'hybride';
  date?: string;
  endDate?: string;
  timeStart: string;
  timeEnd: string;
  price: string;
  location: string;
  fundraiser?: { raised?: number; goal?: number; currency: 'EUR' | 'USD' | 'GBP' | 'CHF'; checkedAt: string };
  updatedAt: Date | null;
  lastVerifiedAt: Date | null;
};

function project(row: Pick<typeof items.$inferSelect, keyof typeof selectFields>): PublicListingDetail | null {
  if (row.category !== 'event' && row.category !== 'library' && row.category !== 'solidarity' && row.category !== 'institute') return null;
  const meta = row.metadata;
  if (meta?.requiresEnrichment === true || (meta?.editorialExclusion as { excluded?: unknown } | undefined)?.excluded === true) return null;
  const sub = plain(meta?.subType);
  const isSolidarity = row.category === 'solidarity';
  const isInstitute = row.category === 'institute';
  const raw = record(meta?.raw);
  const isMosque = isInstitute && (sub === 'mosquee' || raw.type === 'mosquee');
  if (isInstitute ? !isMosque && sub !== 'institut' : isSolidarity ? !solidarityType(sub) : sub !== (row.category === 'event' ? 'event' : 'librairie')) return null;
  const title = plain(raw.title) || plain(raw.name) || plain(row.title);
  const listedCity = plain(raw.city) || plain(raw.ville) || plain(row.city);
  const scope = (isSolidarity || isInstitute) && /^(?:france(?: entière)?|national(?:e)?|international(?:e)?|en ligne)$/i.test(listedCity) ? listedCity : '';
  const city = scope ? '' : listedCity;
  const department = plain(raw.department) || plain(row.department);
  const description = plain(raw.description) || plain(row.description);
  const map = record(meta?.futureMap);
  const address = isSolidarity || isInstitute
    ? map.status === 'verified' && (map.precision === 'building' || map.precision === 'address') &&
      point(map.latitude, map.longitude) ? plain(map.address) || plain(map.adresse) : ''
    : plain(raw.address) || plain(raw.adresse);
  const site = httpsUrl(raw.website) ?? (isSolidarity && sub === 'association' ? httpsUrl(raw.url) : undefined);
  const publicSource = isInstitute ? [httpsUrl(row.sourceUrl), site].find(url => url && isInstituteSource(url)) : httpsUrl(row.sourceUrl) ?? site;
  if (isSolidarity && sub === 'cagnotte') {
    const status = plain(raw.campaignStatus).toLowerCase();
    if (status ? status !== 'active' : raw.isActive !== true) return null;
  }
  const campaign = isSolidarity && sub === 'cagnotte' ? httpsUrl(raw.campaignUrl) ?? httpsUrl(raw.cagnotteUrl) : undefined;
  const source = publicSource ?? (isSolidarity ? campaign : undefined);
  if (!title || title.length > 200 || description.length < 60 || !source || (!city && !isSolidarity && !(isInstitute && (scope || raw.type === 'en-ligne')))) return null;
  if (isInstitute && (raw.verified === false || (!row.lastVerifiedAt && raw.verified !== true))) return null;
  if (editorialExclusionReason({ category: row.category, subType: sub, type: raw.type, title, city, address })) return null;
  if (row.category === 'library' && !address && !(site && (raw.online === true || raw.type === 'en-ligne' || (Array.isArray(raw.format) && raw.format.some(s => s === 'en ligne' || s === 'vente en ligne'))))) return null;

  const date = row.category === 'event' ? itemEventDate(raw, row.dateStart) ?? undefined : undefined;
  const endDate = row.category === 'event' ? normalizeEventDate(raw.endDate ?? row.dateEnd) ?? undefined : undefined;
  if (row.category === 'event' && (!date || (endDate && endDate < date) || (endDate ?? date) < localDate() || publicationIssues(row).length)) return null;
  const slug = slugPart(city && !slugPart(title).includes(slugPart(city)) ? title + ' ' + city : title) || 'fiche';
  const section = isMosque ? { path: '/lieux-priere', label: 'Lieux de prière', singular: 'Mosquée' } : sections[row.category];
  const singular = isSolidarity && solidarityType(sub)
    ? sub === 'initiative' && raw.type === 'maraude' ? 'Maraude' : solidarityTypes[sub]
    : section.singular;
  const hours = plain(raw.horaires) || (Array.isArray(raw.hours) ? raw.hours.filter((value): value is string => typeof value === 'string').join('\n') : '');
  const price = publicEventPrice(raw.price, raw.isFree);
  const reportedReview = record(meta?.editorialReview);
  const operatorReview = record(meta?.operatorReview);
  const reviewedLinks = new Set([...listingValues(reportedReview.sources), ...listingValues(operatorReview.additionalUrls)].map(httpsUrl).filter(Boolean));
  const programmeUrl = httpsUrl(raw.courseUrl) ?? httpsUrl(raw.programmeUrl);
  const registrationUrl = httpsUrl(raw.registrationUrl);
  const sameOfficialHost = (url: string) => [publicSource, site].some(value => value && isInstituteSource(value) && host(url) === host(value));
  const approvedProgramLink = (url: string | undefined) => url && isInstituteSource(url) && (sameOfficialHost(url) || reviewedLinks.has(url)) ? url : undefined;
  const hasPublicProgram = isInstitute && raw.has_courses !== false && Boolean(row.lastVerifiedAt || approvedProgramLink(programmeUrl));
  const education: PublicListingDetail['education'] = isInstitute ? {
    courses: hasPublicProgram ? approvedLabels(raw.courses, courseNames) : [],
    audience: hasPublicProgram ? approvedLabels(raw.audience, audienceNames) : [],
    format: hasPublicProgram ? approvedLabels(raw.format, formatNames) : [],
    courseDetails: hasPublicProgram ? [...new Set(listingValues(raw.courseDetails).map(plain).filter(detail => detail.length > 0 && detail.length <= 280 && !/@|(?:\d[ .-]?){8}/.test(detail)))].slice(0, 12) : [],
    programme: hasPublicProgram ? approvedProgramLink(programmeUrl) : undefined,
    instagram: socialProfile(raw.instagramUrl ?? raw.instagram, 'instagram'),
    facebook: socialProfile(raw.facebookUrl ?? raw.facebook, 'facebook'),
  } : undefined;
  const statsDate = isSolidarity && sub === 'cagnotte' ? normalizeEventDate(raw.campaignStatsCheckedAt) : null;
  const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
  const raised = amount(raw.raised), goal = amount(raw.goal);
  const currency = raw.currency;
  const fundraiser: PublicListingDetail['fundraiser'] = statsDate && (raised !== undefined || goal !== undefined) &&
    (currency === 'EUR' || currency === 'USD' || currency === 'GBP' || currency === 'CHF') ? { raised, goal, currency, checkedAt: statsDate } : undefined;
  return {
    id: row.id, category: row.category, title, city, department, description, address, hours, slug,
    path: '/fiches/' + row.id + '/' + slug,
    categoryPath: section.path, categoryLabel: section.label, categorySingular: singular,
    source, website: isInstitute && site && !isInstituteSource(site) ? undefined : site, education, organizer: plain(raw.organizer) || plain(raw.organisateur),
    actionLabel: isSolidarity && sub === 'cagnotte' ? 'Voir la cagnotte sur le site externe' : undefined,
    destination: isSolidarity ? plain(raw.destination) || plain(raw.campaignDestination) || scope || undefined : undefined,
    registration: row.category === 'event' ? httpsUrl(raw.registrationUrl) ?? httpsUrl(raw.url)
      : isSolidarity ? campaign ?? (sub === 'cagnotte' ? source : raw.registrationVerified === true ? httpsUrl(raw.registrationUrl) : undefined)
      : hasPublicProgram ? approvedProgramLink(registrationUrl) ?? (raw.registrationVerified === true && registrationUrl && isInstituteSource(registrationUrl) ? registrationUrl : undefined) : undefined,
    organizerId: row.category === 'event' && PUBLIC_LISTING_UUID.test(plain(raw.organizerId)) ? plain(raw.organizerId) : undefined,
    eventCategory: row.category === 'event' ? plain(raw.category) : undefined,
    registrationDeadline: row.category === 'event' ? normalizeEventDate(raw.registrationDeadline) ?? undefined : undefined,
    eventFormat: row.category === 'event' && (raw.format === 'presentiel' || raw.format === 'enligne' || raw.format === 'hybride') ? raw.format : undefined,
    date, endDate, timeStart: plain(raw.timeStart), timeEnd: plain(raw.timeEnd), price,
    location: isSolidarity || isInstitute ? '' : plain(raw.location) || plain(raw.venue) || plain(raw.lieu),
    fundraiser,
    updatedAt: row.updatedAt,
    lastVerifiedAt: row.lastVerifiedAt,
  };
}

export async function getPublicListingDetail(id: string): Promise<PublicListingDetail | null> {
  if (!PUBLIC_LISTING_UUID.test(id)) return null;
  try {
    const [row] = await db.select(selectFields).from(items).where(and(composeScope(), eq(items.id, id))).limit(1);
    return row ? withoutEmDashes(project(row)) : null;
  } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    const fallback = emergencyListings().find(row => row.id === id.toLowerCase());
    if (!fallback) {
      // Do not turn a quota outage into a false 404 for an unknown or
      // merely unverified record. Only a genuinely dated, ended event is known gone.
      if (isKnownExpiredEmergencyEvent(id)) return null;
      throw error;
    }
    return withoutEmDashes(fallback);
  }
}

async function listDetails(category?: ListingCategory, organizerId?: string, learningOnly = false): Promise<PublicListingDetail[]> {
  const rows = await db.select(selectFields).from(items).where(and(composeScope(), category ? eq(items.category, category) : undefined,
    organizerId ? sql`${items.metadata}->'raw'->>'organizerId' = ${organizerId}` : undefined,
    learningOnly ? sql`${items.metadata}->'raw'->>'category' = 'cours'` : undefined));
  return rows.flatMap(row => {
    const detail = project(row);
    return detail ? [withoutEmDashes(detail)] : [];
  });
}

export async function getPublicListingLinks(category: ListingCategory): Promise<Record<string, string>> {
  try {
    return Object.fromEntries((await listDetails(category)).map(({ id, path }) => [id, path]));
  } catch { return {}; }
}

export async function getPublicListingSitemapEntries(): Promise<Array<{ url: string; lastModified?: Date }>> {
  try {
    return (await listDetails()).map(({ path, updatedAt }) => ({ url: 'https://al-wasil.fr' + path, ...(updatedAt ? { lastModified: updatedAt } : {}) }));
  } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    return lastPublishedListingPaths().map(path => ({ url: 'https://al-wasil.fr' + path }));
  }
}

// A learning session remains an event record; both entry points share its canonical path.
export async function getPublicLearningSessions(organizerId?: string): Promise<PublicListingDetail[]> {
  if (organizerId && !PUBLIC_LISTING_UUID.test(organizerId)) return [];
  let rows: PublicListingDetail[];
  try { rows = await listDetails('event', organizerId, true); }
  catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    const categories = new Map(emergencyAgendaCards().events.map(event => [event.id, event.category]));
    rows = emergencyListings('event').map(row => ({ ...row, eventCategory: categories.get(row.id) }));
  }
  return selectLearningSessions(rows, localDate(), organizerId);
}

export async function getPublicListingSearchEntries() {
  const shape = ({ title, city, categoryLabel, path }: PublicListingDetail) =>
    ({ title, context: [categoryLabel, city].filter(Boolean).join(' · '), path });
  return (await listDetails()).map(shape);
}

export function getEmergencyListingSearchEntries() {
  return emergencyListings().map(({ title, city, categoryLabel, path }) =>
    withoutEmDashes({ title, context: [categoryLabel, city].filter(Boolean).join(' · '), path }));
}
