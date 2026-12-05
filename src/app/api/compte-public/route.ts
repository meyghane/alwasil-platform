import { NextRequest, NextResponse } from 'next/server';
import { account, config, cookie, digest, setPublicCookie, store } from '@/lib/public-accounts';
import { getPublicListingDetail } from '@/lib/public-listing-details';
import { favoritesLimit, isFavoriteId } from '@/app/favoris/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' } });

export async function GET(req: NextRequest) {
  if (!config()) return json({ available: false, signedIn: false });
  try {
    const user = await account(req);
    return user ? json({ available: true, signedIn: true, ids: user.ids }) : json({ available: true, signedIn: false });
  } catch { return json({ error: 'Synchronisation indisponible.' }, 503); }
}

export async function POST(req: NextRequest) {
  const settings = config();
  if (!settings) return json({ error: 'Synchronisation indisponible.' }, 503);
  if (req.headers.get('origin') !== settings.origin || req.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'Origine non autorisée.' }, 403);
  let body: Record<string, unknown> | null;
  try {
    const raw = await req.text();
    body = raw.length <= 2048 ? JSON.parse(raw) : null;
  } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ error: 'Requête invalide.' }, 400);
  try {
    const token = cookie(req, 'session');
    if (!token) return json({ error: 'Reconnecte-toi.' }, 401);
    const sql = store(), hash = digest(token);
    if (body.action === 'logout') {
      await sql`DELETE FROM aw_public_sessions WHERE token_hash = ${hash}`;
      const response = json({ ok: true });
      setPublicCookie(response, 'session', '', 0);
      return response;
    }
    const user = await account(req);
    if (!user) return json({ error: 'Reconnecte-toi.' }, 401);
    if (body.action === 'delete-account') {
      await sql`DELETE FROM aw_public_accounts WHERE subject = ${user.subject}
        AND EXISTS (SELECT 1 FROM aw_public_sessions WHERE subject = ${user.subject} AND token_hash = ${hash} AND expires_at > now())`;
      const response = json({ ok: true });
      setPublicCookie(response, 'session', '', 0);
      return response;
    }
    if (body.action !== 'favorite' || !isFavoriteId(body.id) || typeof body.save !== 'boolean') return json({ error: 'Requête invalide.' }, 400);
    const id = body.id.toLowerCase(), save = body.save;
    if (save && !await getPublicListingDetail(id)) return json({ error: 'Cette fiche n’est pas disponible.' }, 404);
    const [row] = await sql`UPDATE aw_public_accounts SET favorites = CASE
       WHEN NOT ${save} THEN array_remove(favorites, ${id}::uuid)
       WHEN ${id}::uuid = ANY(favorites) OR cardinality(favorites) >= ${favoritesLimit} THEN favorites
       ELSE array_prepend(${id}::uuid, favorites) END
      WHERE subject = ${user.subject} AND EXISTS (SELECT 1 FROM aw_public_sessions WHERE subject = ${user.subject}
       AND token_hash = ${hash} AND expires_at > now()) RETURNING favorites`;
    if (!row) return json({ error: 'Reconnecte-toi.' }, 401);
    const ids = row.favorites as string[];
    return save && !ids.includes(id) ? json({ error: 'Tu as atteint la limite de 48 favoris.' }, 409) : json({ ids });
  } catch { return json({ error: 'Synchronisation indisponible.' }, 503); }
}
