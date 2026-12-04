import 'server-only';

import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { items } from '@/db/schema';
import { editorialExclusionReason } from '@/lib/editorial-exclusions';
import { itemEventDate, normalizeEventDate } from '@/lib/event-dates';
import { publicationIssues } from '@/lib/publication';
import { point } from '@/lib/nearby';

const categories = ['event', 'library', 'solidarity'] as const;
type ListingCategory = typeof categories[number];

const sections = {
  event: { path: '/events', label: 'Événements', singular: 'Événement' },
  library: { path: '/librairies', label: 'Librairies', singular: 'Librairie' },
  solidarity: { path: '/solidarity', label: 'Solidarité', singular: 'Solidarité' },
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
  organizer: string;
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
  if (row.category !== 'event' && row.category !== 'library' && row.category !== 'solidarity') return null;
  const meta = row.metadata;
  if (meta?.requiresEnrichment === true || (meta?.editorialExclusion as { excluded?: unknown } | undefined)?.excluded === true) return null;
  const sub = plain(meta?.subType);
  const isSolidarity = row.category === 'solidarity';
  if (isSolidarity ? !solidarityType(sub) : sub !== (row.category === 'event' ? 'event' : 'librairie')) return null;
  const raw = record(meta?.raw);
  const title = plain(raw.title) || plain(raw.name) || plain(row.title);
  const listedCity = plain(raw.city) || plain(raw.ville) || plain(row.city);
  const scope = isSolidarity && /^(?:france(?: entière)?|national(?:e)?|international(?:e)?|en ligne)$/i.test(listedCity) ? listedCity : '';
  const city = scope ? '' : listedCity;
  const department = plain(raw.department) || plain(row.department);
  const description = plain(raw.description) || plain(row.description);
  const map = record(meta?.futureMap);
  const address = isSolidarity
    ? map.status === 'verified' && (map.precision === 'building' || map.precision === 'address') &&
      point(map.latitude, map.longitude) ? plain(map.address) || plain(map.adresse) : ''
    : plain(raw.address) || plain(raw.adresse);
  const site = httpsUrl(raw.website) ?? (isSolidarity && sub === 'association' ? httpsUrl(raw.url) : undefined);
  const publicSource = httpsUrl(row.sourceUrl) ?? site;
  if (isSolidarity && sub === 'cagnotte') {
    const status = plain(raw.campaignStatus).toLowerCase();
    if (status ? status !== 'active' : raw.isActive !== true) return null;
  }
  const campaign = isSolidarity && sub === 'cagnotte' ? httpsUrl(raw.campaignUrl) ?? httpsUrl(raw.cagnotteUrl) : undefined;
  const source = publicSource ?? (isSolidarity ? campaign : undefined);
  if (!title || title.length > 200 || description.length < 60 || !source || (!city && !isSolidarity)) return null;
  if (editorialExclusionReason({ category: row.category, title, city, address })) return null;
  if (row.category === 'library' && !address && !(site && (raw.online === true || raw.type === 'en-ligne' || (Array.isArray(raw.format) && raw.format.some(s => s === 'en ligne' || s === 'vente en ligne'))))) return null;

  const date = row.category === 'event' ? itemEventDate(raw, row.dateStart) ?? undefined : undefined;
  const endDate = row.category === 'event' ? normalizeEventDate(raw.endDate ?? row.dateEnd) ?? undefined : undefined;
  if (row.category === 'event' && (!date || (endDate && endDate < date) || (endDate ?? date) < localDate() || publicationIssues(row).length)) return null;
  const slug = slugPart(city && !slugPart(title).includes(slugPart(city)) ? title + ' ' + city : title) || 'fiche';
  const section = sections[row.category];
  const singular = isSolidarity && solidarityType(sub)
    ? sub === 'initiative' && raw.type === 'maraude' ? 'Maraude' : solidarityTypes[sub]
    : section.singular;
  const hours = plain(raw.horaires) || (Array.isArray(raw.hours) ? raw.hours.filter((value): value is string => typeof value === 'string').join('\n') : '');
  const price = raw.isFree === true ? 'Gratuit' : plain(raw.price);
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
    source, website: site, organizer: plain(raw.organizer) || plain(raw.organisateur),
    actionLabel: isSolidarity && sub === 'cagnotte' ? 'Voir la cagnotte sur le site externe' : undefined,
    destination: isSolidarity ? plain(raw.destination) || plain(raw.campaignDestination) || scope || undefined : undefined,
    registration: row.category === 'event' ? httpsUrl(raw.registrationUrl) ?? httpsUrl(raw.url)
      : isSolidarity ? campaign ?? (sub === 'cagnotte' ? source : raw.registrationVerified === true ? httpsUrl(raw.registrationUrl) : undefined) : undefined,
    date, endDate, timeStart: plain(raw.timeStart), timeEnd: plain(raw.timeEnd), price,
    location: isSolidarity ? '' : plain(raw.location) || plain(raw.venue) || plain(raw.lieu),
    fundraiser,
    updatedAt: row.updatedAt,
    lastVerifiedAt: row.lastVerifiedAt,
  };
}

export async function getPublicListingDetail(id: string): Promise<PublicListingDetail | null> {
  if (!PUBLIC_LISTING_UUID.test(id)) return null;
  const [row] = await db.select(selectFields).from(items).where(and(composeScope(), eq(items.id, id))).limit(1);
  return row ? project(row) : null;
}

async function listDetails(category?: ListingCategory): Promise<PublicListingDetail[]> {
  const rows = await db.select(selectFields).from(items).where(and(composeScope(), category ? eq(items.category, category) : undefined));
  return rows.flatMap(row => {
    const detail = project(row);
    return detail ? [detail] : [];
  });
}

export async function getPublicListingLinks(category: ListingCategory): Promise<Record<string, string>> {
  try {
    return Object.fromEntries((await listDetails(category)).map(({ id, path }) => [id, path]));
  } catch { return {}; }
}

export async function getPublicListingSitemapEntries(): Promise<Array<{ url: string; lastModified?: Date }>> {
  return (await listDetails()).map(({ path, updatedAt }) => ({ url: 'https://al-wasil.fr' + path, ...(updatedAt ? { lastModified: updatedAt } : {}) }));
}
