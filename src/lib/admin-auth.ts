// Web Crypto API - compatible Edge Runtime (middleware) + Node.js
const SECRET = process.env.ADMIN_SESSION_SECRET || '';
const COOKIE_NAME = 'aw_admin';

async function getKey(secret: string): Promise<CryptoKey> {
 return crypto.subtle.importKey(
 'raw',
 new TextEncoder().encode(secret),
 { name: 'HMAC', hash: 'SHA-256' },
 false,
 ['sign', 'verify']
 );
}

async function sign(data: string): Promise<string> {
 if (SECRET.length < 32) throw new Error('Configuration de session absente ou insuffisante');
 const key = await getKey(SECRET);
 const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
 return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verify(data: string, signature: string): Promise<boolean> {
 const expected = await sign(data);
 if (expected.length !== signature.length) return false;
 // Comparaison en temps constant
 let diff = 0;
 for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
 return diff === 0;
}

// The retired cookie is retained only so logout can clear it from existing browsers.
export function getSessionCookieName() { return COOKIE_NAME; }

export async function isAdminLoggedIn(): Promise<boolean> {
 const { getUserSession } = await import('./user-auth');
 return (await getUserSession())?.role === 'admin';
}

// Token de validation pour les soumissions (24h)
export async function createValidationToken(data: object): Promise<string> {
 const payload = btoa(JSON.stringify({ data, exp: Date.now() + 24 * 60 * 60 * 1000 }))
 .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
 const sig = await sign(payload);
 return `${payload}.${sig}`;
}

export async function verifyValidationToken(token: string): Promise<{ data: Record<string, unknown> } | null> {
 if (SECRET.length < 32) return null;
 const [payload, sig, unexpected] = token.split('.');
 if (token.length > 8192 || !payload || !sig || unexpected !== undefined || !/^[0-9a-f]{64}$/.test(sig)) return null;
 if (!(await verify(payload, sig))) return null;
 try {
 const padded = payload.replace(/-/g, '+').replace(/_/g, '/');
 const parsed = JSON.parse(atob(padded));
 if (!Number.isFinite(parsed.exp) || Date.now() > parsed.exp) return null;
 return { data: parsed.data };
 } catch {
 return null;
 }
}

const INVITE_PREFIX = 'invite-v1';
type ModeratorInvite = { email: string; name?: string; role: 'modo'; permissions: string[]; exp: number };

export async function createModeratorInvite(data: Omit<ModeratorInvite, 'role' | 'exp'>): Promise<string> {
 const text = JSON.stringify({ ...data, role: 'modo', exp: Date.now() + 7 * 86400_000 });
 const payload = btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
 const value = `${INVITE_PREFIX}.${payload}`;
 return `${value}.${await sign(`alwasil:moderator-invitation:${value}`)}`;
}

export async function readModeratorInvite(token: string): Promise<ModeratorInvite | null> {
 if (SECRET.length < 32 || token.length > 8192) return null;
 const [version, payload, signature, extra] = token.split('.');
 if (version !== INVITE_PREFIX || !payload || !/^[A-Za-z0-9_-]+$/.test(payload) || !signature || extra !== undefined || !/^[a-f0-9]{64}$/.test(signature)) return null;
 if (!await verify(`alwasil:moderator-invitation:${version}.${payload}`, signature)) return null;
 try {
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(
   atob(payload.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  if (data.role !== 'modo' || typeof data.email !== 'string' || data.email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(data.email) ||
      !Number.isSafeInteger(data.exp) || data.exp <= Date.now() || !Array.isArray(data.permissions) ||
      data.permissions.some((permission: unknown) => typeof permission !== 'string')) return null;
  return { email: data.email, role: 'modo', name: typeof data.name === 'string' ? data.name : undefined, permissions: data.permissions, exp: data.exp };
 } catch { return null; }
}
