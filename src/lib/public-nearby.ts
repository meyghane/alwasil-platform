import 'server-only';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { items } from '@/db/schema';
import { point, type NearbyLocations } from '@/lib/nearby';

// Only public place coordinates confirmed at venue/address level; never return
// private metadata, URLs, contacts or a centre-of-city estimate.
export async function getNearbyLocations(category: 'institute' | 'event' | 'pool' | 'solidarity', ids: string[]): Promise<NearbyLocations> {
 const publicIds = Array.from(new Set(ids.filter(id => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))));
 if (!publicIds.length) return {};
 try {
  const rows = await db.select({
   id: items.id,
   coordinate: sql<unknown>`${items.metadata}->'futureMap'`,
  }).from(items).where(and(eq(items.category, category), eq(items.status, 'approved'), eq(items.isSpam, false), inArray(items.id, publicIds)));
  const points: NearbyLocations = {};
  for (const row of rows) {
   if (!row.coordinate || typeof row.coordinate !== 'object') continue;
   const g = row.coordinate as Record<string, unknown>;
   if (g.status !== 'verified' || (g.precision !== 'building' && g.precision !== 'address')) continue;
   const p = point(g.latitude, g.longitude);
   if (p) points[row.id] = p;
  }
  return points;
 } catch {
  // Proximity is optional; the normal listing remains available.
  return {};
 }
}
