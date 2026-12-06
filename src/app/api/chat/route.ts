import { db } from '@/db';
import { items } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { answerChat } from '@/lib/chat-search';
import { getUserSession } from '@/lib/user-auth';
import { enhancePrivateChat, PILOT_COST_NANODOLLARS } from '@/lib/chat-ai-pilot';
import { reserveChatPilotBudget } from '@/lib/chat-pilot-budget';
import { getHajjPackages } from '@/lib/db-queries';

// Public widget remains catalogue-only. The pilot is off unless explicitly enabled for the owner.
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
    const [records, packages] = await Promise.all([db.select({
    id: items.id, category: items.category, status: items.status, title: items.title,
    city: items.city, dateStart: items.dateStart, dateEnd: items.dateEnd, isSpam: items.isSpam, metadata: items.metadata,
    }).from(items).where(and(eq(items.status, 'approved'), eq(items.isSpam, false), ne(items.category, 'job'))), getHajjPackages()]);
    const publicIds = new Set(packages.map(offer => offer.id));
    return records.map(record => ({ ...record, metadata: { ...record.metadata, publicOfferVerified: record.category === 'hajj' && publicIds.has(record.id) } }));
  }, 8000, ownerPilot ? (search, questions) => enhancePrivateChat(search.matches, questions, {
    reserve: () => reserveChatPilotBudget(PILOT_COST_NANODOLLARS),
    apiKey: process.env.OPENAI_API_KEY!,
  }) : undefined);
}
