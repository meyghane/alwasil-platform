import { isIP } from 'node:net';

// Supplemental instance-local limit; use a WAF rate limit for distributed protection.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 15;
const MAX_BUCKETS = 2048;
type Bucket = { attempts: number; expiresAt: number };
const buckets = new Map<string, Bucket>();

export function loginRetryAfter(request: Request, now = Date.now()): number {
 if (process.env.VERCEL !== '1') return 0;
 const source = request.headers.get('x-vercel-forwarded-for')?.trim() || '';
 if (!isIP(source)) return 0;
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
