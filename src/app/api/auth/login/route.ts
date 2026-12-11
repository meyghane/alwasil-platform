import { NextRequest, NextResponse } from 'next/server';
import { loginRetryAfter, sharedLoginRetryAfter } from '@/lib/auth-login-rate';
import { isCrossOriginMutation, privateResponse } from '@/lib/private-response';
import { authenticateUser, createUserToken, getUserCookieName, getUserMaxAge } from '@/lib/user-auth';

const json = <T>(body: T, init?: ResponseInit) => privateResponse(NextResponse.json(body, init));

export async function POST(req: NextRequest) {
 if (isCrossOriginMutation(req)) return json({ error: 'Origine non autorisée' }, { status: 403 });
 const retryAfter = loginRetryAfter(req);
 if (retryAfter) return json({ error: 'Trop de tentatives. Réessaie dans quelques minutes.' }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });
 let body: unknown;
 try { body = await req.json(); } catch { return json({ error: 'Requête invalide' }, { status: 400 }); }
 if (!body || typeof body !== 'object' || !('email' in body) || !('password' in body) || typeof body.email !== 'string' || typeof body.password !== 'string' || body.email.length > 254 || body.password.length > 1024) {
 return json({ error: 'Email et mot de passe invalides' }, { status: 400 });
 }
 const { email, password } = body;
 if ((process.env.ADMIN_SESSION_SECRET || '').length < 32) {
 return json({ error: 'Connexion temporairement indisponible. Contacter l’administration.' }, { status: 503 });
 }
 if (!email || !password) {
 return json({ error: 'Email et mot de passe requis' }, { status: 400 });
 }

 const sharedLimit = await sharedLoginRetryAfter(req);
 if (sharedLimit === null) return json({ error: 'Connexion temporairement indisponible. Réessaie dans quelques minutes.' }, { status: 503 });
 if (sharedLimit > 0) return json({ error: 'Trop de tentatives. Réessaie dans quelques minutes.' }, { status: 429, headers: { 'Retry-After': String(sharedLimit) } });

 const session = await authenticateUser(email, password);
 if (!session) {
 return json({ error: 'Identifiants incorrects' }, { status: 401 });
 }

 const token = await createUserToken(session);
 const res = json({ ok: true, role: session.role, name: session.name });
 res.cookies.set(getUserCookieName(), token, {
 httpOnly: true,
 secure: process.env.NODE_ENV === 'production',
 sameSite: 'lax',
 maxAge: getUserMaxAge(),
 path: '/',
 });
 return res;
}
