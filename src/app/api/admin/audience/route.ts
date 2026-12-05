import { NextResponse } from 'next/server';
import { and, eq, gt, gte, ne, sql } from 'drizzle-orm';
import { db } from '@/db';
import { audienceDailyMetrics, formSubmissions, leads } from '@/db/schema';
import { isAdminLoggedIn } from '@/lib/admin-auth';

const secureHeaders = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const dayKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
export async function GET() {
  if (!(await isAdminLoggedIn())) return NextResponse.json({ error: 'Non autorisé' }, { status: 401, headers: secureHeaders });
  try {
    const cutoff = new Date(Date.now() - 29 * 86400000);
    const date = dayKey.format(cutoff);
    const since = sql`(${date}::date::timestamp at time zone 'Europe/Paris')`;
    const [metrics, forms, quotes] = await Promise.all([
      db.select({ group: audienceDailyMetrics.pageGroup, event: audienceDailyMetrics.eventType, detail: audienceDailyMetrics.detail, count: sql<number>`sum(${audienceDailyMetrics.total})::int` }).from(audienceDailyMetrics)
        .where(gte(audienceDailyMetrics.day, date)).groupBy(audienceDailyMetrics.pageGroup, audienceDailyMetrics.eventType, audienceDailyMetrics.detail),
      db.select({ count: sql<number>`count(*)::int` }).from(formSubmissions).where(and(gt(formSubmissions.createdAt, since), ne(formSubmissions.formType, 'hajj-devis'))),
      db.select({ count: sql<number>`count(*)::int` }).from(leads).where(and(gt(leads.createdAt, since), eq(leads.source, 'hajj-offer'))),
    ]);
    return NextResponse.json({ metrics, formSuccess: forms[0]?.count ?? 0, quoteSuccess: quotes[0]?.count ?? 0 }, { headers: secureHeaders });
  } catch {
    console.error('[audience] aggregate read failed');
    return NextResponse.json({ error: 'Statistiques temporairement indisponibles' }, { status: 503, headers: secureHeaders });
  }
}
