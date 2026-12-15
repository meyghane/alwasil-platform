import { createHash } from 'node:crypto';
import type { Event, EventCategory } from '../data/events';
import type { PublicListingDetail } from './public-listing-live';

type ListingWire = Omit<PublicListingDetail, 'updatedAt' | 'lastVerifiedAt'> & {
  updatedAt: string | null;
  lastVerifiedAt: string | null;
};

export type PublicCatalog = { version: 1; publishedAt: string; listings: ListingWire[]; events: Event[]; locations?: Record<string, { lat: number; lng: number }> };
const eventCategories = new Set<EventCategory>(['conference', 'maraude', 'cours', 'iftar', 'webinaire', 'jeunesse', 'famille', 'collecte', 'autre']);
const text = (value: unknown) => typeof value === 'string' ? value : '';
const date = (value: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(text(value)) ? text(value) : undefined;
const id = (value: unknown) => /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(text(value));
const iso = (value: Date | null) => value instanceof Date && Number.isFinite(value.getTime()) ? value.toISOString() : null;
const safeUrl = (value: unknown) => {
  try {
    const url = new URL(text(value));
    if (url.protocol !== 'https:' || url.username || url.password) return undefined;
    if ([...url.searchParams.keys()].some(key => /^(?:token|pwd|password|secret|signature|access_token)$/i.test(key))) return undefined;
    return url.href;
  } catch { return undefined; }
};

export function buildPublicCatalog(listings: PublicListingDetail[], input: Event[], now = new Date()): PublicCatalog {
  const events = input.flatMap((evt): Event[] => {
    const day = date(evt.date), endDate = date(evt.endDate);
    if (!id(evt.id) || !day || (endDate && endDate < day) || !text(evt.title).trim()) return [];
    return [{
      id: evt.id, date: day, endDate, title: text(evt.title), description: text(evt.description),
      category: eventCategories.has(evt.category) ? evt.category : 'autre',
      format: evt.format === 'enligne' || evt.format === 'hybride' ? evt.format : 'presentiel',
      timeStart: text(evt.timeStart), timeEnd: text(evt.timeEnd), city: text(evt.city), department: text(evt.department),
      location: evt.format === 'enligne' ? '' : text(evt.location),
      address: evt.format === 'enligne' ? undefined : text(evt.address),
      organizer: text(evt.organizer), registrationUrl: safeUrl(evt.registrationUrl),
      price: text(evt.price), isFree: evt.isFree === true,
      featured: evt.featured === true, imageUrl: safeUrl(evt.imageUrl),
      tags: Array.isArray(evt.tags) ? evt.tags.filter(t => typeof t === 'string').slice(0, 12) : [],
    }];
  });
  return { version: 1, publishedAt: now.toISOString(), events, listings: listings.map(row => ({
    id: row.id, category: row.category, title: row.title, city: row.city, department: row.department,
    description: row.description, address: row.address, hours: row.hours, slug: row.slug, path: row.path,
    categoryPath: row.categoryPath, categoryLabel: row.categoryLabel, categorySingular: row.categorySingular,
    actionLabel: row.actionLabel, destination: row.destination, organizer: row.organizer,
    eventFormat: row.eventFormat, date: row.date, endDate: row.endDate, timeStart: row.timeStart,
    timeEnd: row.timeEnd, price: row.price, location: row.location,
    education: row.education && {
      courses: row.education.courses, audience: row.education.audience, format: row.education.format,
      courseDetails: row.education.courseDetails, programme: safeUrl(row.education.programme),
      instagram: safeUrl(row.education.instagram), facebook: safeUrl(row.education.facebook),
    },
    fundraiser: row.fundraiser && { raised: row.fundraiser.raised, goal: row.fundraiser.goal,
      currency: row.fundraiser.currency, checkedAt: row.fundraiser.checkedAt },
    source: safeUrl(row.source) ?? '', website: safeUrl(row.website), registration: safeUrl(row.registration),
    updatedAt: iso(row.updatedAt), lastVerifiedAt: iso(row.lastVerifiedAt),
  })) };
}

export function parisDate(now: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function usableCatalog(data: PublicCatalog, now = new Date()): PublicCatalog {
  const today = parisDate(now);
  const events = data.events.filter(evt => (evt.endDate ?? evt.date) >= today);
  return { ...data, events,
    locations: Object.fromEntries(events.flatMap(evt => data.locations?.[evt.id] ? [[evt.id, data.locations[evt.id]]] : [])),
    listings: data.listings.filter(row => row.category !== 'event' || ((row.endDate ?? row.date ?? '') >= today)),
  };
}

export function hydrateListing(row: ListingWire): PublicListingDetail {
  return { ...row, updatedAt: row.updatedAt ? new Date(row.updatedAt) : null,
    lastVerifiedAt: row.lastVerifiedAt ? new Date(row.lastVerifiedAt) : null };
}

type PublishedHead = { version: 1; publishedAt: string; sha256: string };
const maxSnapshotAgeMs = 21 * 86400_000;

export function catalogHead(data: PublicCatalog): PublishedHead {
  return { version: 1, publishedAt: data.publishedAt,
    sha256: createHash('sha256').update(JSON.stringify(data)).digest('hex') };
}

function validAge(data: PublicCatalog, now: Date) {
  const age = now.getTime() - Date.parse(data.publishedAt);
  return data.version === 1 && Array.isArray(data.listings) && Array.isArray(data.events) &&
    Number.isFinite(age) && age >= 0 && age <= maxSnapshotAgeMs;
}

export async function loadPublishedCatalog(
  read: () => Promise<PublicCatalog>,
  seed: PublicCatalog | null,
  now = new Date(),
  readPublishedHead?: () => Promise<PublishedHead | null>,
) {
  try {
    const data = await read();
    if (!validAge(data, now)) throw new Error('Public catalog refresh invalid');
    return { ...usableCatalog(data, now), fallback: false };
  } catch (error) {
    // A packaged seed is not proof that it is still the latest public revision.
    // The head must come from an independent, current store, not this seed, a
    // process-local variable, or the same volatile cache as the main read.
    if (!seed || !validAge(seed, now) || !readPublishedHead) throw error;
    const verifiedHead = await readPublishedHead().catch(() => null);
    const seedHead = catalogHead(seed);
    if (!verifiedHead || verifiedHead.version !== 1 || verifiedHead.publishedAt !== seedHead.publishedAt ||
        verifiedHead.sha256 !== seedHead.sha256) throw error;
    return { ...usableCatalog(seed, now), fallback: true };
  }
}
