import { db } from '@/db';
import { items } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { answerChat } from '@/lib/chat-search';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import { getHajjPackages } from '@/lib/db-queries';

import { getUserSession } from '@/lib/user-auth';
import { enhancePrivateChat, PILOT_COST_NANODOLLARS } from '@/lib/chat-ai-pilot';
import { reserveChatPilotBudget } from '@/lib/chat-pilot-budget';

// The public widget is always catalogue-only. This pilot is owner-only and defaults off.
export async function POST(request: Request) {
  let ownerPilot = false;
  if (process.env.ALWASIL_CHAT_AI_OWNER_PILOT === '1' && process.env.OPENAI_API_KEY &&
      request.headers.get('sec-fetch-site') === 'same-origin' &&
      request.headers.get('origin') === new URL(request.url).origin) {
    const session = await getUserSession().catch(() => null);
    ownerPilot = session?.role === 'admin' && session.id === 'admin' &&
      session.email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase();
  }
  return answerChat(request, async () => {
    const [records, packages, instituteLinks, eventLinks] = await Promise.all([db.select({
    id: items.id, category: items.category, status: items.status, title: items.title,
    city: items.city, department: items.department, dateStart: items.dateStart, isSpam: items.isSpam, metadata: items.metadata,
    }).from(items).where(and(eq(items.status, 'approved'), eq(items.isSpam, false), ne(items.category, 'job'))), getHajjPackages(), getPublicListingLinks('institute'), getPublicListingLinks('event')]);
    const publicIds = new Set(packages.map(offer => offer.id));
    return records.map(record => ({ ...record, publicPath: record.category === 'event' ? eventLinks[record.id] : instituteLinks[record.id], metadata: { ...record.metadata, publicOfferVerified: record.category === 'hajj' && publicIds.has(record.id) } }));
  }, 8000, ownerPilot ? (search, questions) => enhancePrivateChat(search.matches, questions, {
    reserve: () => reserveChatPilotBudget(PILOT_COST_NANODOLLARS), apiKey: process.env.OPENAI_API_KEY!,
  }) : undefined);
}
