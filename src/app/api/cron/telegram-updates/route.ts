import { neon } from '@neondatabase/serverless';
import { moderationChatId, sendModerationText, sendModerationDocument } from '@/lib/telegram-moderation';
import { buildTelegramRecap, recapKinds, type RecapEntry, type CollectorSummary } from '@/lib/telegram-update-recap';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== 'Bearer ' + secret) {
    return Response.json({ error: 'Non autorisé' }, { status: 401 });
  }
  const recipient = moderationChatId();
  if (!recipient || !process.env.TELEGRAM_BOT_TOKEN || !process.env.DATABASE_URL) {
    return Response.json({ error: 'Notifications non configurées' }, { status: 503 });
  }
  const day = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const batchKey = 'update-recap:' + day;
  try {
    const sql = neon(process.env.DATABASE_URL);
    // Claim the day and its entries in one statement. Keep the existing per-entry
    // keys so deploying or reverting this version does not resend old notifications.
    const rows = await sql.query(`
      WITH candidates AS MATERIALIZED (
        SELECT o.event_key, o.kind, o.summary, o.public_path, o.created_at
        FROM public.alwasil_update_outbox o
        WHERE o.kind = ANY($1::text[]) AND NOT EXISTS (
          SELECT 1 FROM public.telegram_deliveries d WHERE d.dedupe_key = 'update:' || o.event_key
        )
      ), claim_day AS (
        INSERT INTO public.telegram_deliveries (dedupe_key, source, recipient, notification_type)
        SELECT $2, 'alwasil:activity', $3, 'update_recap' WHERE EXISTS (SELECT 1 FROM candidates)
        ON CONFLICT (dedupe_key) DO NOTHING RETURNING dedupe_key
      ), claim_entries AS (
        INSERT INTO public.telegram_deliveries (dedupe_key, source, recipient, notification_type)
        SELECT 'update:' || c.event_key, 'alwasil:activity', $3, c.kind
        FROM candidates c CROSS JOIN claim_day
        ON CONFLICT (dedupe_key) DO NOTHING RETURNING dedupe_key
      )
      SELECT e.dedupe_key AS key, c.kind,
        CASE WHEN c.kind LIKE 'mail_%' THEN NULL ELSE c.summary END AS summary,
        CASE WHEN c.kind LIKE 'mail_%' THEN NULL ELSE c.public_path END AS path
      FROM candidates c JOIN claim_entries e ON e.dedupe_key = 'update:' || c.event_key
      ORDER BY c.created_at, c.event_key
    `, [recapKinds, batchKey, recipient]) as RecapEntry[];
    let collector: CollectorSummary | undefined;
    if (rows.length) {
      try {
        const [stats] = await sql.query(`
          SELECT count(*)::int AS passages,
            count(*) FILTER (WHERE status = 'attention'
              AND report->'metrics'->>'pagesFetched' = '0'
              AND jsonb_typeof(report->'errors') = 'array'
              AND report->'errors' <> '[]'::jsonb)::int AS interrupted,
            coalesce(sum(CASE WHEN jsonb_typeof(report->'metrics'->'pagesFetched') = 'number'
              THEN (report->'metrics'->>'pagesFetched')::int ELSE 0 END), 0)::int AS pages_read,
            coalesce(sum(CASE WHEN jsonb_typeof(report->'metrics'->'visiblePublications') = 'number'
              THEN (report->'metrics'->>'visiblePublications')::int ELSE 0 END), 0)::int AS publications
          FROM public.agent_runs
          WHERE run_key = ANY($1::text[]) AND completed_at IS NOT NULL
        `, [[`agents:${day}`, `agents:${day}:midday`, `agents:${day}:evening`]]);
        if (stats?.passages) collector = { passages: Number(stats.passages), interrupted: Number(stats.interrupted), pagesRead: Number(stats.pages_read), publications: Number(stats.publications) };
      } catch { /* Optional metrics must not delay or prevent the already claimed recap. */ }
    }
    const report = buildTelegramRecap(day, rows, collector);
    if (!report) return Response.json({ ok: true, sent: 0, entries: 0 });
    const keys = [batchKey, ...rows.map(row => row.key)];
    let result: 'sent' | 'uncertain' = 'uncertain';
    try {
      if (report.attachment) {
        await sendModerationDocument(report.text, report.attachment.filename, report.attachment.content);
      } else {
        await sendModerationText(report.text);
      }
      result = 'sent';
    } catch {
      // Telegram has no idempotency key. A timeout can mean the report was delivered.
      // Keep ambiguous entries claimed for manual reconciliation, not automatic repeats.
    }
    await sql.query(`
      UPDATE public.telegram_deliveries SET result=$1, completed_at=now(),
        error_code=CASE WHEN $1 = 'uncertain' THEN 'delivery_unconfirmed' ELSE NULL END
      WHERE dedupe_key = ANY($2::text[])
    `, [result, keys]);
    return Response.json({ ok: result === 'sent', sent: result === 'sent' ? 1 : 0, entries: rows.length });
  } catch {
    return Response.json({ error: 'Vérifier le journal de livraison' }, { status: 503 });
  }
}
