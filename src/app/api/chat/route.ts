import { db } from '@/db';
import { items } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { answerChat } from '@/lib/chat-search';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import { getHajjPackages } from '@/lib/db-queries';

// Factual directory search: no visitor data or factual prose sent to a model.
export async function POST(request: Request) {
  return answerChat(request, async () => {
    const [records, packages, instituteLinks, eventLinks] = await Promise.all([db.select({
    id: items.id, category: items.category, status: items.status, title: items.title,
    city: items.city, department: items.department, dateStart: items.dateStart, isSpam: items.isSpam, metadata: items.metadata,
    }).from(items).where(and(eq(items.status, 'approved'), eq(items.isSpam, false), ne(items.category, 'job'))), getHajjPackages(), getPublicListingLinks('institute'), getPublicListingLinks('event')]);
    const publicIds = new Set(packages.map(offer => offer.id));
    return records.map(record => ({ ...record, publicPath: record.category === 'event' ? eventLinks[record.id] : instituteLinks[record.id], metadata: { ...record.metadata, publicOfferVerified: record.category === 'hajj' && publicIds.has(record.id) } }));
  });
}
