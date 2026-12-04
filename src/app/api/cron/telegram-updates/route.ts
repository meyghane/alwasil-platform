import { neon } from '@neondatabase/serverless';
import { deliverOnce } from '@/lib/delivery-ledger';
import { telegramStore } from '@/lib/telegram-delivery';
import { moderationChatId, sendModerationText } from '@/lib/telegram-moderation';

const labels = {
  work_started: 'Travail en cours',
  work_blocked: 'Un point à débloquer',
  listing_published: 'Nouvelle fiche en ligne',
  listing_updated: 'Fiche mise à jour',
  blog_published: 'Nouvel article en ligne',
  seo_live: 'Amélioration du référencement en ligne',
  mail_contact: 'Nouvelle demande de contact. Ouvrir la boîte Al-Wasil.',
  mail_agency: 'Nouvelle réponse de prospection. Ouvrir la boîte Al-Wasil.',
  mail_inbox: 'Nouveau mail reçu. Ouvrir la boîte Al-Wasil.',
} as const;

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Non autorisé' }, { status: 401 });
  }
  const recipient = moderationChatId();
  if (!recipient || !process.env.TELEGRAM_BOT_TOKEN || !process.env.DATABASE_URL) {
    return Response.json({ error: 'Notifications non configurées' }, { status: 503 });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT o.event_key, o.kind, o.summary, o.public_path
      FROM alwasil_update_outbox o
      WHERE o.created_at > now() - interval '7 days'
      AND NOT EXISTS (
        SELECT 1 FROM telegram_deliveries d WHERE d.dedupe_key = 'update:' || o.event_key
      )
      ORDER BY o.created_at, o.event_key LIMIT 8`;
    const cutoff = Date.now() + 18000;
    let sent = 0;
    let unconfirmed = 0;
    for (const row of rows) {
      if (Date.now() >= cutoff) break;
      if (typeof row.event_key !== 'string' || typeof row.kind !== 'string' || !Object.hasOwn(labels, row.kind)) continue;
      const kind = row.kind as keyof typeof labels;
      const email = kind.startsWith('mail_');
      const detail = !email && typeof row.summary === 'string'
        ? row.summary.replace(/[\\x00-\\x1f\\x7f]/g, ' ').trim().slice(0, 240) : '';
      const path = !email && typeof row.public_path === 'string' && /^\/[a-zA-Z0-9/_-]{0,239}$/.test(row.public_path) && !row.public_path.startsWith('//')
        ? row.public_path : null;
      const text = ['Al-Wasil · ' + labels[kind], detail, path ? 'https://al-wasil.fr' + path : ''].filter(Boolean).join('\n');
      try {
        if (await deliverOnce(telegramStore(sql), {
          key: 'update:' + row.event_key,
          source: 'alwasil:activity',
          recipient,
          type: kind,
        }, () => sendModerationText(text))) sent++;
      } catch {
        unconfirmed++;
      }
    }
    return Response.json({ ok: unconfirmed === 0, sent, unconfirmed });
  } catch {
    return Response.json({ error: 'Vérifier le journal de livraison' }, { status: 503 });
  }
}
