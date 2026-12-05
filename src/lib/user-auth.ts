// Gestion des sessions utilisateur (admin + modo)
const SECRET = process.env.ADMIN_SESSION_SECRET || '';
const USER_COOKIE = 'aw_user';
const MAX_AGE = 60 * 60 * 8; // 8h

export type UserRole = 'admin' | 'modo';
export type Permission = 'all' | 'piscine' | 'events' | 'mosquees' | 'emploi' | 'instituts' | 'cagnottes' | 'hajj' | 'librairies' | 'psy' | 'hijama' | 'roqya';

export interface UserSession {
 id: string;
 email: string;
 role: UserRole;
 name: string;
 permissions: Permission[];
}

export interface ModoAccount {
 id: string;
 email: string;
 password: string;
 name: string;
 role: UserRole;
 permissions: Permission[];
 actif: boolean;
 createdAt?: string;
 createdBy?: string;
}

// ── Crypto (même algo que admin-auth.ts) ────────────────────────
async function getKey(): Promise<CryptoKey> {
 if (SECRET.length < 32) throw new Error('Configuration de session absente ou insuffisante');
 return crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function sign(data: string): Promise<string> {
 const key = await getKey();
 const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
 return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verifySignature(data: string, signature: string): Promise<boolean> {
 const expected = await sign(data);
 if (expected.length !== signature.length) return false;
 let diff = 0;
 for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
 return diff === 0;
}

// ── Session token ────────────────────────────────────────────────
export async function createUserToken(session: UserSession): Promise<string> {
 const payload = btoa(JSON.stringify({ ...session, ts: Date.now() }));
 const sig = await sign(payload);
 return `${payload}.${sig}`;
}

export async function verifyUserToken(token: string): Promise<UserSession | null> {
 if (SECRET.length < 32) return null;
 if (token.length > 8192) return null;
 const [payload, sig, unexpected] = token.split('.');
 if (!payload || !sig || unexpected !== undefined || !/^[0-9a-f]{64}$/.test(sig)) return null;
 if (!(await verifySignature(payload, sig))) return null;
 try {
 const data = JSON.parse(atob(payload));
 if (!Number.isFinite(data.ts) || data.ts > Date.now() || Date.now() - data.ts > MAX_AGE * 1000 || !['admin','modo'].includes(data.role)) return null;
 if (typeof data.id !== 'string' || typeof data.name !== 'string' || !normalEmail(data.email)) return null;
 if (data.role === 'admin' && !trustedAdminEmail(data.email)) return null;
 return { id: data.id, email: data.email, role: data.role, name: data.name, permissions: allowedPermissions(data.permissions) };
 } catch {
 return null;
 }
}

export async function getUserSession(): Promise<UserSession | null> {
 const { cookies } = await import('next/headers');
 const store = await cookies();
 const token = store.get(USER_COOKIE)?.value;
 if (!token) return null;
 return verifyUserToken(token);
}

export async function isUserLoggedIn(): Promise<boolean> {
 return (await getUserSession()) !== null;
}

export async function isModoOrAdmin(): Promise<boolean> {
 const session = await getUserSession();
 return session !== null && (session.role === 'admin' || session.role === 'modo');
}

export function getUserCookieName() { return USER_COOKIE; }
export function getUserMaxAge() { return MAX_AGE; }

// ── Vérification des droits ──────────────────────────────────────
export function hasPermission(session: UserSession, category: string): boolean {
 if (session.role === 'admin') return true;
 return session.permissions.includes('all') || session.permissions.includes(category as Permission);
}

// ── Charger les comptes modo depuis env MODO_ACCOUNTS ───────────
export function getModoAccountsFromEnv(): ModoAccount[] {
 try {
 const raw = process.env.MODO_ACCOUNTS;
 if (!raw) return [];
 const accounts: unknown = JSON.parse(raw);
 if (!Array.isArray(accounts)) return [];
 return accounts.filter((entry): entry is ModoAccount => Boolean(entry && typeof entry.id === 'string' && normalEmail(entry.email) && typeof entry.name === 'string' && typeof entry.password === 'string' && ['admin', 'modo'].includes(entry.role) && typeof entry.actif === 'boolean'));
 } catch {
 return [];
 }
}

// ── Charger les comptes modo depuis Apps Script ──────────────────
export async function getModoAccountsFromSheet(): Promise<ModoAccount[]> {
 const url = process.env.APPS_SCRIPT_WEBHOOK_URL;
 if (!url) return [];
 try {
 const res = await fetch(`${url}?action=listUsers`, { cache: 'no-store' });
 if (!res.ok) return [];
 const data = await res.json();
 return (data.users || []) as ModoAccount[];
 } catch {
 return [];
 }
}

// ── Hash SHA-256 (pour comparer avec les mots de passe hachés) ───
async function sha256(str: string): Promise<string> {
 const data = new TextEncoder().encode(str);
 const hash = await crypto.subtle.digest('SHA-256', data);
 return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

const permissions = new Set<Permission>(['all','piscine','events','mosquees','emploi','instituts','cagnottes','hajj','librairies','psy','hijama','roqya']);
function allowedPermissions(values: unknown): Permission[] {
 return Array.isArray(values) ? values.filter((x): x is Permission => typeof x === 'string' && permissions.has(x as Permission)) : [];
}
function normalEmail(value: unknown): string {
 if (typeof value !== 'string') return '';
 const email = value.trim().toLowerCase();
 return email.length <= 254 && /^[^\s@]+@[^\s@]+$/.test(email) ? email : '';
}
function trustedAdminEmail(value: string) {
 const email = normalEmail(value);
 return !!email && (email === normalEmail(process.env.ADMIN_EMAIL) ||
  getModoAccountsFromEnv().some(account => account.actif && account.role === 'admin' && normalEmail(account.email) === email));
}
function safeEqual(a: string, b: string): boolean {
 if (a.length !== b.length) return false;
 let delta = 0;
 for (let i = 0; i < a.length; i++) delta |= a.charCodeAt(i) ^ b.charCodeAt(i);
 return delta === 0;
}
function passwordMatches(configured: string, password: string, hashed: string): boolean {
 if (!configured) return false;
 if (/^[0-9a-f]{64}$/i.test(configured)) return safeEqual(configured.toLowerCase(), hashed);
 return safeEqual(configured, password);
}

export async function authenticateUser(email: string, password: string): Promise<UserSession | null> {
 if (SECRET.length < 32 || typeof password !== 'string' || !password || password.length > 1024) return null;
 email = normalEmail(email);
 if (!email) return null;
 const hashed = await sha256(password);
 if (email === normalEmail(process.env.ADMIN_EMAIL)) {
  return passwordMatches(process.env.ADMIN_PASSWORD || '', password, hashed)
   ? { id: 'admin', email, role: 'admin', name: 'Admin', permissions: ['all'] } : null;
 }

 const envUser = getModoAccountsFromEnv().find(u => u.actif && normalEmail(u.email) === email && passwordMatches(u.password, password, hashed));
 if (envUser) return { id: envUser.id, email, role: envUser.role, name: envUser.name, permissions: allowedPermissions(envUser.permissions) };
 if (trustedAdminEmail(email)) return null;

 // A legacy provider may authenticate moderators, but never mint an administrator session.
 const url = process.env.APPS_SCRIPT_WEBHOOK_URL;
 if (url) {
  try {
   const res = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', email, password: hashed }),
    cache: 'no-store', signal: AbortSignal.timeout(8000),
   });
   if (res.ok) {
    const data = await res.json();
    const user = data?.user;
    if (data?.success === true && user?.role === 'modo' && typeof user.id === 'string' &&
        typeof user.name === 'string' && normalEmail(user.email) === email) {
     const permissions = allowedPermissions(user.permissions).filter(value => value !== 'all');
     return { id: user.id, email, role: 'modo', name: user.name, permissions };
    }
   }
  } catch { /* Provider unavailable; do not authenticate. */ }
 }
 return null;
}
