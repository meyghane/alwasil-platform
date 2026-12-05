import { NextRequest, NextResponse } from 'next/server';
import { config, cookie, digest, newSession, opaque, publicAccountPath, setPublicCookie } from '@/lib/public-accounts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };

export async function GET(req: NextRequest) {
  const settings = config();
  if (!settings) return NextResponse.json({ error: 'Connexion indisponible.' }, { status: 503, headers });
  const action = req.nextUrl.pathname.split('/').pop();
  const back = (error?: string) => {
    const target = new URL('/favoris', settings.origin);
    if (error) target.searchParams.set('connexion', error);
    return NextResponse.redirect(target, { headers });
  };
  if (action !== 'retour') return NextResponse.json({ error: 'Introuvable.' }, { status: 404, headers });
  const state = cookie(req, 'state'), verifier = cookie(req, 'verifier'), nonce = cookie(req, 'nonce');
  const code = req.nextUrl.searchParams.get('code');
  const cleanup = (error?: string) => {
    const response = back(error);
    for (const key of ['state', 'verifier', 'nonce']) setPublicCookie(response, key, '', 0);
    return response;
  };
  if (!state || !verifier || !nonce || !code || code.length > 2048 || req.nextUrl.searchParams.get('state') !== state) return cleanup('echec');
  try {
    const { google } = await import('googleapis');
    const redirect = settings.origin + publicAccountPath + '/retour';
    const oauth = new google.auth.OAuth2(settings.clientId, settings.clientSecret, redirect);
    const { tokens } = await oauth.getToken({ code, codeVerifier: verifier, redirect_uri: redirect });
    if (!tokens.id_token) return cleanup('echec');
    const ticket = await oauth.verifyIdToken({ idToken: tokens.id_token, audience: settings.clientId });
    const claims = ticket.getPayload() as (ReturnType<typeof ticket.getPayload> & { nonce?: string });
    if (!claims?.sub || claims.nonce !== nonce) return cleanup('echec');
    // Keep only an app-specific external subject key, not name/email/tokens.
    const token = await newSession('google:' + digest(claims.sub));
    const response = cleanup();
    setPublicCookie(response, 'session', token);
    return response;
  } catch { return cleanup('echec'); }
}

export async function POST(req: NextRequest) {
  const settings = config();
  if (!settings) return NextResponse.json({ error: 'Connexion indisponible.' }, { status: 503, headers });
  if (!req.nextUrl.pathname.endsWith('/connexion') || req.headers.get('origin') !== settings.origin) {
    return NextResponse.json({ error: 'Origine non autorisée.' }, { status: 403, headers });
  }
  try {
    const data = await req.formData();
    if (data.get('consent') !== 'favoris-v1') return NextResponse.json({ error: 'Accord nécessaire.' }, { status: 400, headers });
  } catch { return NextResponse.json({ error: 'Requête invalide.' }, { status: 400, headers }); }
  {
    const state = opaque(), verifier = opaque(), nonce = opaque();
    const target = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    target.search = new URLSearchParams({
      client_id: settings.clientId, redirect_uri: settings.origin + publicAccountPath + '/retour',
      response_type: 'code', scope: 'openid', state, nonce, code_challenge_method: 'S256',
      code_challenge: Buffer.from(digest(verifier), 'hex').toString('base64url'), prompt: 'select_account',
    }).toString();
    const response = NextResponse.redirect(target, { status: 303, headers });
    setPublicCookie(response, 'state', state, 600);
    setPublicCookie(response, 'verifier', verifier, 600);
    setPublicCookie(response, 'nonce', nonce, 600);
    return response;
  }

}
