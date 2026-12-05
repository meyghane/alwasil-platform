import 'server-only';

import { createHash, randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { NextRequest, NextResponse } from 'next/server';

export const publicAccountPath = '/api/compte-public';
const https = process.env.NODE_ENV === 'production';
const name = (key: string) => (https ? '__Host-' : '') + 'aw_client_' + key;
const sessionLifetime = 60 * 60 * 24 * 30;
const opaquePattern = /^[a-zA-Z0-9_-]{43}$/;
export const opaque = () => randomBytes(32).toString('base64url');
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const store = () => neon(process.env.DATABASE_URL!);

export function config() {
  const { PUBLIC_ACCOUNT_ORIGIN, PUBLIC_GOOGLE_OAUTH_ID, PUBLIC_GOOGLE_OAUTH_SECRET, PUBLIC_ACCOUNTS_ENABLED } = process.env;
  if (PUBLIC_ACCOUNTS_ENABLED !== 'true' || !PUBLIC_ACCOUNT_ORIGIN || !PUBLIC_GOOGLE_OAUTH_ID || !PUBLIC_GOOGLE_OAUTH_SECRET) return null;
  try {
    const url = new URL(PUBLIC_ACCOUNT_ORIGIN);
    if (url.origin !== PUBLIC_ACCOUNT_ORIGIN || (url.protocol !== 'https:' && !(url.hostname === 'localhost' && !https))) return null;
    return { origin: url.origin, clientId: PUBLIC_GOOGLE_OAUTH_ID, clientSecret: PUBLIC_GOOGLE_OAUTH_SECRET };
  } catch { return null; }
}

export function cookie(req: NextRequest, key: string) {
  const value = req.cookies.get(name(key))?.value;
  return value && opaquePattern.test(value) ? value : null;
}

export function setPublicCookie(response: NextResponse, key: string, value: string, maxAge = sessionLifetime) {
  response.cookies.set(name(key), value, { httpOnly: true, secure: https, sameSite: 'lax', path: '/', maxAge });
}

export async function account(req: NextRequest) {
  const token = cookie(req, 'session');
  if (!token) return null;
  const [row] = await store()`SELECT subject, favorites FROM aw_public_accounts JOIN aw_public_sessions USING (subject)
     WHERE token_hash = ${digest(token)} AND expires_at > now()`;
  return row ? { subject: String(row.subject), ids: row.favorites as string[] } : null;
}

export async function newSession(subject: string) {
  const token = opaque(), sql = store();
  await sql.transaction([
    sql`INSERT INTO aw_public_accounts(subject, consent_version) VALUES (${subject}, 'favoris-v1') ON CONFLICT DO NOTHING`,
    sql`DELETE FROM aw_public_sessions WHERE subject = ${subject} AND expires_at <= now()`,
    sql`INSERT INTO aw_public_sessions(token_hash, subject, expires_at) VALUES (${digest(token)}, ${subject}, now() + interval '30 days')`
  ]);
  return token;
}
