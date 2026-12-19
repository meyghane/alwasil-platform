import 'server-only';
import { emergencyHomeMapPins } from './emergency-home-map';
import { isCatalogQuotaError } from './emergency-catalog-dec14';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { items } from '@/db/schema';
import { editorialExclusionReason } from '@/lib/editorial-exclusions';
import { itemEventDate, normalizeEventDate } from '@/lib/event-dates';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import { point } from '@/lib/nearby';
import type { MapCategory, MapPin } from '@/components/home/HomeNearbyMap';

const object = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const plain = (value: unknown) => typeof value === 'string' ? value.trim() : '';

export async function getHomeMapPins(): Promise<MapPin[]> {
 try {
  const rows = await db.select({ id: items.id, category: items.category, title: items.title, city: items.city, metadata: items.metadata, start: items.dateStart, end: items.dateEnd })
   .from(items).where(and(eq(items.status, 'approved'), eq(items.isSpam, false),
    inArray(items.category, ['institute', 'event', 'pool', 'solidarity', 'library', 'health', 'justice']),
    sql`${items.metadata} #>> '{futureMap,status}' = 'verified'`)).limit(400);
  const links = await Promise.all([
   rows.some(row => row.category === 'event') ? getPublicListingLinks('event') : Promise.resolve({} as Record<string,string>),
   rows.some(row => row.category === 'library') ? getPublicListingLinks('library') : Promise.resolve({} as Record<string,string>),
   rows.some(row => row.category === 'solidarity') ? getPublicListingLinks('solidarity') : Promise.resolve({} as Record<string,string>),
   rows.some(row => row.category === 'institute') ? getPublicListingLinks('institute') : Promise.resolve({} as Record<string,string>),
  ]);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const pins: MapPin[] = [];
  for (const row of rows) {
   const meta = object(row.metadata), raw = object(meta.raw), map = object(meta.futureMap);
   if (meta.requiresEnrichment === true || object(meta.editorialExclusion).excluded === true ||
       (map.precision !== 'building' && map.precision !== 'address')) continue;
   const position = point(map.latitude, map.longitude);
   const address = plain(map.address) || plain(map.adresse) || plain(raw.address) || plain(raw.adresse);
   const city = plain(row.city) || plain(raw.city);
   const title = plain(raw.name) || plain(row.title);
   if (!position || !address || !title || editorialExclusionReason({ category: row.category, title, city, address })) continue;
   const push = (kind: MapCategory, path: string, note = '') => pins.push({
    id: row.id + ':' + kind, itemId: row.id, kind, path, title: title.slice(0, 130), city: city.slice(0, 100),
    address: address.slice(0, 220), note, ...position,
   });
   const sub = plain(meta.subType);
   if (row.category === 'institute' && (sub === 'mosquee' || raw.type === 'mosquee')) {
    push('mosques', links[3][row.id] ?? '/lieux-priere');
    if (Array.isArray(raw.courses) && raw.courses.some(course => typeof course === 'string')) push('education', links[3][row.id] ?? '/education', 'Cours annoncés par la mosquée');
   } else if (row.category === 'institute' && sub === 'institut' && raw.type !== 'en-ligne') push('education', links[3][row.id] ?? '/education');
   else if (row.category === 'event' && links[0][row.id]) {
    const start = itemEventDate(raw, row.start);
    const end = normalizeEventDate(raw.endDate ?? raw.dateEnd ?? row.end) ?? start;
    if (start && end && end >= today) {
      const note = new Date(start + 'T12:00:00Z').toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
      push('events', links[0][row.id], note);
      if (raw.category === 'maraude' && raw.solidarityType === 'maraude') push('maraudes', links[0][row.id], note);
    }
   } else if (row.category === 'pool' && sub === 'piscine') push('pools', '/piscines', 'Conditions d’accès : consulter la fiche.');
   else if (row.category === 'solidarity' && sub === 'initiative' && raw.type === 'maraude') push('maraudes', links[2][row.id] ?? '/solidarity#maraudes');
   else if (row.category === 'solidarity' && sub === 'association') push('associations', links[2][row.id] ?? '/solidarity#associations');
   else if (row.category === 'library' && links[1][row.id]) push('libraries', links[1][row.id]);
   else if (row.category === 'health' && (sub === 'psy' || sub === 'medical') && raw.verified === true) push('health', '/sante');
   else if (row.category === 'justice' && sub === 'legal_resource') push('justice', '/justice');
  }
  return pins;
 } catch (error) {
  // A quota response may occur after the other homepage loaders succeeded.
  if (isCatalogQuotaError(error)) return emergencyHomeMapPins();
  return []; // Preserve the homepage on other optional loader failures.
 }
}
