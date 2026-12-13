// POST /api/admin/inviter
// Génère un lien d'invitation sécurisé (valable 7 jours) et envoie par email
// Le modo clique, choisit son mot de passe → compte créé automatiquement

import { NextRequest, NextResponse } from 'next/server';
import { createModeratorInvite, isAdminLoggedIn, readModeratorInvite } from '@/lib/admin-auth';
import { isCrossOriginMutation } from '@/lib/private-response';
import { Resend } from 'resend';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://al-wasil.fr';

export async function POST(req: NextRequest) {
 if (isCrossOriginMutation(req)) return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 });
 if (!(await isAdminLoggedIn())) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

 const body = await req.json().catch(() => null);
 if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
 const { email, name, role, permissions } = body;
 if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email) || (role && role !== 'modo') ||
    (name !== undefined && (typeof name !== 'string' || name.length > 120))) {
  return NextResponse.json({ error: 'Invitation de modération invalide' }, { status: 400 });
 }
 const apiKey = process.env.RESEND_API_KEY?.trim();
 if (!apiKey) return NextResponse.json({ error: 'Envoi des invitations non configuré.' }, { status: 503 });

 const token = await createModeratorInvite({ email, name, permissions: Array.isArray(permissions) ? permissions.filter((value: unknown) => typeof value === 'string' && value !== 'all').slice(0, 20) : [] });
 const htmlEntities: Record<string, string> = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
 const escapedName = name?.replace(/[&<>"']/g, (c: string) => htmlEntities[c] || c);
 const inviteUrl = `${BASE_URL}/modo/invitation?token=${encodeURIComponent(token)}`;

 // Envoyer l'email d'invitation
 const result = await new Resend(apiKey).emails.send({
 from: process.env.RESEND_FROM_EMAIL || 'Al-Wasil <contact@al-wasil.fr>',
 to: email,
 subject: `[Al-Wasil] Tu as été invité(e) à rejoindre l'équipe de modération`,
 html: `
 <div style="font-family:sans-serif;max-width:520px;margin:0 auto">
 <div style="background:linear-gradient(135deg,#3b0764,#1e0545);padding:28px;border-radius:14px 14px 0 0;text-align:center">
 <div style="color:white;font-size:1.5rem;font-weight:900;letter-spacing:-0.02em">Al-Wasil</div>
 <div style="color:rgba(196,181,253,0.7);font-size:0.85rem;margin-top:4px">الواصل</div>
 </div>
 <div style="padding:28px;border:1px solid #fdfbf0;border-top:none;border-radius:0 0 14px 14px;background:white">
 <h2 style="color:#0f0225;font-size:1.1rem;margin:0 0 12px">Bienvenue dans l'équipe !</h2>
 <p style="color:#374151;font-size:0.9rem;line-height:1.7;margin:0 0 20px">
 ${escapedName ? `<strong>${escapedName}</strong>, tu` : 'Tu'} as été invité(e) à rejoindre l'équipe de modération d'<strong>Al-Wasil</strong>.<br>
 Rôle : <strong style="color:#c9973a">Modérateur</strong>
 </p>
 <div style="text-align:center;margin:24px 0">
 <a href="${inviteUrl}" style="display:inline-block;background:linear-gradient(135deg,#c9973a,#8a6025);color:white;padding:14px 36px;border-radius:12px;text-decoration:none;font-weight:700;font-size:0.95rem">
 Rejoindre l'équipe →
 </a>
 </div>
 <div style="background:#fdfbf0;border-radius:10px;padding:14px;margin-top:8px">
 <p style="margin:0;font-size:0.78rem;color:#6b7280;line-height:1.6">
 Tu vas choisir ton mot de passe à la première connexion.<br>
 Ce lien expire dans <strong>7 jours</strong>.
 </p>
 </div>
 </div>
 </div>
 `,
 }).catch(() => null);
 if (!result || result.error) return NextResponse.json({ error: 'L’invitation n’a pas pu être envoyée.' }, { status: 502 });

 return NextResponse.json({ ok: true, inviteUrl });
}

// GET : vérifier/décoder un token d'invitation
export async function GET(req: NextRequest) {
 const token = req.nextUrl.searchParams.get('token');
 if (!token) return NextResponse.json({ error: 'Token manquant' }, { status: 400 });

 try {
 const data = await readModeratorInvite(token);
 if (!data) return NextResponse.json({ error: 'Lien invalide ou expiré' }, { status: 400 });

 return NextResponse.json({ ok: true, email: data.email, name: data.name, role: data.role, permissions: data.permissions });
 } catch {
 return NextResponse.json({ error: 'Token invalide' }, { status: 400 });
 }
}
