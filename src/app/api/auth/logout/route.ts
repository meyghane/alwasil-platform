import { NextResponse } from 'next/server';
import { getSessionCookieName } from '@/lib/admin-auth';
import { getUserCookieName } from '@/lib/user-auth';
import { isCrossOriginMutation, privateJson, privateResponse } from '@/lib/private-response';

export function POST(request: Request) {
 if (isCrossOriginMutation(request)) return privateJson({ error: 'Origine non autorisée' }, { status: 403 });
 const response = privateResponse(NextResponse.json({ ok: true }));
 for (const name of [getUserCookieName(), getSessionCookieName()]) {
  response.cookies.set(name, '', { path: '/', httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 0 });
 }
 return response;
}
