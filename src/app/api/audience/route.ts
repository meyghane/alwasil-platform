import { NextRequest, NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { audienceDailyMetrics } from '@/db/schema';
import { acceptsFirstPartyOrigin, MAX_ANALYTICS_BODY, parseAudienceBody } from '@/lib/analytics-ingest';

const response = (status: number) => new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store' } });
const dateKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });

async function readSmallJson(request: NextRequest): Promise<unknown> {
  const size = request.headers.get('content-length');
  if (size && Number(size) > MAX_ANALYTICS_BODY) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let total = 0;
  let body = '';
  try {
    for (;;) {
      const result = await reader.read();
      if (result.done) break;
      total += result.value.byteLength;
      if (total > MAX_ANALYTICS_BODY) { await reader.cancel(); return null; }
      body += decoder.decode(result.value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch { return null; }
}

export async function POST(request: NextRequest) {
  const serviceOrigin = process.env.VERCEL_ENV === 'production' ? 'https://al-wasil.fr' : request.nextUrl.origin;
  if (!acceptsFirstPartyOrigin(request.headers.get('origin'), serviceOrigin, request.headers.get('sec-fetch-site'))) return response(403);
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return response(415);
  const event = parseAudienceBody(await readSmallJson(request));
  if (!event) return response(400);
  const { eventType, group, detail } = event;
  try {
    await db.insert(audienceDailyMetrics).values({ day: dateKey.format(new Date()), eventType, pageGroup: group, detail, total: 1 })
      .onConflictDoUpdate({ target: [audienceDailyMetrics.day, audienceDailyMetrics.eventType, audienceDailyMetrics.pageGroup, audienceDailyMetrics.detail], set: { total: sql`${audienceDailyMetrics.total} + 1` } });
    return response(204);
  } catch {
    // Ne jamais journaliser le contexte, la requête ou la charge envoyée.
    console.error('[audience] aggregate write failed');
    return response(503);
  }
}
