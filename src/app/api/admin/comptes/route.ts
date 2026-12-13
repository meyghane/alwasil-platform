// GET /api/admin/comptes → liste tous les comptes modo
// POST /api/admin/comptes → crée un compte modo
// PATCH /api/admin/comptes → met à jour un compte (droits, actif)
// DELETE /api/admin/comptes → désactive un compte

import { NextRequest, NextResponse } from 'next/server';
import { getModoAccountsFromEnv, ModoAccount, Permission } from '@/lib/user-auth';
import { isAdminLoggedIn, readModeratorInvite } from '@/lib/admin-auth';
import { isCrossOriginMutation } from '@/lib/private-response';

const APPS_URL = process.env.APPS_SCRIPT_WEBHOOK_URL || '';

async function sha256(value: string): Promise<string> {
 const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
 return Array.from(new Uint8Array(hash)).map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function GET() {
 if (!(await isAdminLoggedIn())) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

 // Comptes depuis env var (test)
 const envAccounts = getModoAccountsFromEnv();

 // Comptes depuis Apps Script (Sheet "Comptes")
 let sheetAccounts: ModoAccount[] = [];
 if (APPS_URL) {
 try {
 const res = await fetch(`${APPS_URL}?action=listUsers`, { cache: 'no-store' });
 if (res.ok) {
 const data = await res.json();
 sheetAccounts = data.users || [];
 }
 } catch { /* Apps Script indisponible */ }
 }

 // Fusionner (sheet en priorité, env en fallback)
 const allAccounts = [...sheetAccounts, ...envAccounts.filter(e => !sheetAccounts.find(s => s.email === e.email))];
 // Masquer les mots de passe
 const safe = allAccounts.map(({ password: _p, ...rest }) => rest);
 return NextResponse.json({ comptes: safe });
}

export async function POST(req: NextRequest) {
 if (isCrossOriginMutation(req)) return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 });
 const body = await req.json().catch(() => null);
 if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
 const admin = await isAdminLoggedIn();
 const inviteData = !admin && typeof body._inviteToken === 'string' ? await readModeratorInvite(body._inviteToken) : null;
 if (!admin && !inviteData) return NextResponse.json({ error: 'Invitation invalide ou expirée' }, { status: 401 });

 const email = inviteData?.email || body.email;
 const password = body.password;
 const name = inviteData?.name || body.name;
 const role = inviteData?.role || body.role;
 if (role && role !== 'modo') return NextResponse.json({ error: 'Seuls les comptes de modération peuvent être créés ici.' }, { status: 400 });
 const permissions = inviteData?.permissions || body.permissions;
 if (typeof email !== 'string' || !email || typeof password !== 'string' || !password || typeof name !== 'string' || !name) return NextResponse.json({ error: 'Champs requis manquants' }, { status: 400 });

 const newAccount: ModoAccount = {
 id: `modo-${Date.now()}`,
 email,
 password: /^[a-f0-9]{64}$/i.test(password) ? password.toLowerCase() : await sha256(password),
 name,
 role: 'modo',
 permissions: (Array.isArray(permissions) ? permissions.filter(value => typeof value === 'string' && value !== 'all').slice(0, 20) : []) as Permission[],
 actif: true,
 createdAt: new Date().toISOString(),
 createdBy: 'admin',
 };

 if (APPS_URL) {
 try {
 const response = await fetch(APPS_URL, {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ action: 'createUser', user: newAccount }),
 });
 const result = await response.json().catch(() => null);
 if (!response.ok || !result?.success) return NextResponse.json({ error: result?.error || 'Le compte n’a pas pu être enregistré.' }, { status: 502 });
 } catch { return NextResponse.json({ error: 'Le service de comptes est indisponible.' }, { status: 503 }); }
 } else {
  return NextResponse.json({ error: 'Le stockage des comptes n’est pas configuré.' }, { status: 503 });
 }

 return NextResponse.json({ ok: true, user: { ...newAccount, password: undefined } });
}

export async function PATCH(req: NextRequest) {
 if (isCrossOriginMutation(req)) return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 });
 if (!(await isAdminLoggedIn())) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

 const body = await req.json().catch(() => null);
 if (!body || typeof body !== 'object' || (body.role && body.role !== 'modo')) return NextResponse.json({ error: 'Compte de modération invalide' }, { status: 400 });
 if (APPS_URL) {
 try {
 await fetch(APPS_URL, {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ ...body, action: 'updateUser' }),
 });
 } catch { /* Apps Script indisponible */ }
 }
 return NextResponse.json({ ok: true });
}
