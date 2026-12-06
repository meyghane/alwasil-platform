import { isIP } from 'node:net';
import { createHmac } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

// Supplemental instance-local limit; use a WAF rate limit for distributed protection.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 15;
const MAX_BUCKETS = 2048;
type Bucket = { attempts: number; expiresAt: number };
const buckets = new Map<string, Bucket>();

function trustedSource(request: Request): string | null {
 if (process.env.VERCEL !== '1') return null;
 const source = request.headers.get('x-vercel-forwarded-for')?.trim() || '';
 return isIP(source) ? source : null;
}

export function loginRetryAfter(request: Request, now = Date.now()): number {
 const source = trustedSource(request);
 if (!source) return 0;
 let bucket = buckets.get(source);
 if (!bucket || bucket.expiresAt <= now) {
  if (buckets.size >= MAX_BUCKETS) for (const [key, value] of buckets) {
   if (value.expiresAt <= now) buckets.delete(key);
  }
  if (!bucket && buckets.size >= MAX_BUCKETS) return 0;
  bucket = { attempts: 0, expiresAt: now + WINDOW_MS };
  buckets.set(source, bucket);
 }
 if (bucket.attempts >= MAX_ATTEMPTS) return Math.ceil((bucket.expiresAt - now) / 1000);
 bucket.attempts += 1;
 return 0;
}

// Enable on Vercel only after applying the additive migration and checking the preview login.
// Returns null when the configured protection cannot run, so a failed shared guard cannot be bypassed.
export async function sharedLoginRetryAfter(request: Request): Promise<number | null> {
 if (process.env.STAFF_SHARED_LOGIN_RATE !== '1') return 0;
 const source = trustedSource(request);
 const secret = process.env.ADMIN_SESSION_SECRET || '';
 const databaseUrl = process.env.DATABASE_URL;
 if (!source || secret.length < 32 || !databaseUrl) return null;
 const bucket = createHmac('sha256', secret).update('alwasil:staff-login-rate:').update(source).digest('hex');

 try {
  const sql = neon(databaseUrl, { fetchOptions: { signal: AbortSignal.timeout(2500) } });
  // Increment atomically, sharing the same window across both sign-in routes and every instance.
  // Leave the active bucket out of best-effort batch pruning of older pseudonymous rows.
  const [row] = await sql`
   WITH prune AS (
    DELETE FROM staff_login_rate WHERE bucket IN (
     SELECT bucket FROM staff_login_rate
     WHERE expires_at < now() - interval '1 hour' AND bucket <> ${bucket}
     ORDER BY expires_at LIMIT 100
    )
   ), attempt AS (
    INSERT INTO staff_login_rate (bucket, attempts, expires_at)
    VALUES (${bucket}, 1, now() + interval '10 minutes')
    ON CONFLICT (bucket) DO UPDATE SET
     attempts = CASE WHEN staff_login_rate.expires_at <= now() THEN 1 ELSE least(staff_login_rate.attempts + 1, ${MAX_ATTEMPTS + 1}) END,
     expires_at = CASE WHEN staff_login_rate.expires_at <= now() THEN excluded.expires_at ELSE staff_login_rate.expires_at END
    RETURNING attempts, expires_at
   )
   SELECT CASE WHEN attempts > ${MAX_ATTEMPTS} THEN greatest(1, ceil(extract(epoch FROM expires_at - now())))::integer ELSE 0 END AS retry_after FROM attempt
  `;
  return typeof row?.retry_after === 'number' && row.retry_after >= 0 ? row.retry_after : null;
 } catch {
  return null;
 }
}
