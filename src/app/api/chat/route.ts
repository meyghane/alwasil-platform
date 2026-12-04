import { db } from '@/db';
import { items } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { answerChat } from '@/lib/chat-search';
import { getHajjPackages } from '@/lib/db-queries';
import { toPublicHajjOffer } from '@/lib/hajj-public-offer';

// Factual directory search: no visitor data or factual prose sent to a model.
export async function POST(request: Request) {
  return answerChat(request, async () => {
    const [records, packages] = await Promise.all([db.select({
    id: items.id, category: items.category, status: items.status, title: items.title,
    city: items.city, dateStart: items.dateStart, isSpam: items.isSpam, metadata: items.metadata,
    }).from(items).where(and(eq(items.status, 'approved'), eq(items.isSpam, false), ne(items.category, 'job'))), getHajjPackages()]);
    const publicOffers = new Map(packages.map(toPublicHajjOffer).filter(view => view !== null).map(view => [view.id, view] as const));
    return records.flatMap(record => {
      if (record.category !== 'hajj') return [record];
      const offer = publicOffers.get(record.id);
      if (!offer) return [];
      return [{ ...record, title: offer.name, city: offer.departCities[0] ?? null, metadata: { publicOfferVerified: true } }];
    });
  });
}
