import { createHash, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { db } from '@/db';
import { automationErrors, formSubmissions, leadEvents, leads, reports } from '@/db/schema';
import { and, eq, gt } from 'drizzle-orm';
import { OMRA_PROJECT_TYPE, validateContactFields } from '@/lib/contact-validation';
import { findEditorialOmraDeparture, omraDates } from '@/lib/editorial-omra-departures';
import { getHajjPackages } from '@/lib/db-queries';
import { deliverRecordedEmail } from '@/lib/email-delivery';

const FORM_TYPES = new Set(['initiative', 'evenement', 'cagnotte', 'librairie', 'revendiquer-librairie', 'piscine', 'correction', 'question-juridique', 'hajj-devis', 'avis', 'mosquee', 'suggestion', 'annonceur', 'general', OMRA_PROJECT_TYPE]);
const MAX_FIELDS = 40;

type ContactBody = {
  type?: unknown;
  fields?: unknown;
  offerId?: unknown;
  editorialDeparture?: unknown;
  partnerId?: unknown;
  honeypot?: unknown;
  provenance?: { page?: unknown; campaign?: unknown; referrer?: unknown; utm?: unknown };
};

function clean(value: unknown, max = 2000): string {
  return typeof value === 'string' ? value.replace(/[\u2012\u2013\u2014]/g, ' - ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
}
function hash(value: string): string { return createHash('sha256').update(value).digest('hex'); }
function clientIp(req: NextRequest): string {
  return (req.headers.get('x-forwarded-for')?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as ContactBody;
    const type = clean(body.type, 40);
    const fields = body.fields && typeof body.fields === 'object' && !Array.isArray(body.fields) ? body.fields as Record<string, unknown> : null;
    if (!FORM_TYPES.has(type) || !fields || Object.keys(fields).length > MAX_FIELDS) return NextResponse.json({ error: 'Formulaire invalide.' }, { status: 400 });
    if (clean(body.honeypot)) return NextResponse.json({ ok: true });
    const originalError = validateContactFields(type, fields);
    if (originalError) return NextResponse.json({ error: originalError }, { status: 400 });
    const requestedOfferId = clean(body.offerId, 80);
    if (type === OMRA_PROJECT_TYPE && (body.offerId !== undefined || body.partnerId !== undefined)) {
      return NextResponse.json({ error: 'Un projet Omra ne doit pas référencer une offre ou une agence.' }, { status: 400 });
    }
    const editorialDeparture = type === OMRA_PROJECT_TYPE ? findEditorialOmraDeparture(body.editorialDeparture) : undefined;
    if (body.editorialDeparture !== undefined && !editorialDeparture) {
      return NextResponse.json({ error: 'Ce départ n’est plus disponible. Rechargez la page ou envoyez un projet général.' }, { status: 422 });
    }
    const selectedOffer = type === 'hajj-devis' && requestedOfferId ? (await getHajjPackages()).find(offer => offer.id === requestedOfferId) : undefined;
    if (type === 'hajj-devis' && requestedOfferId && !selectedOffer) return NextResponse.json({ error: 'Cette offre n’est plus disponible. Recharge la page ou envoie une demande générale.' }, { status: 422 });
    if (type === 'hajj-devis' && body.partnerId && (!selectedOffer || clean(body.partnerId, 80) !== selectedOffer.agenceId)) return NextResponse.json({ error: 'Agence non vérifiée pour cette offre.' }, { status: 422 });

    const normalized = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, clean(value)]));
    if (type === OMRA_PROJECT_TYPE) {
      for (const key of ['offerId', 'partnerId', 'editorialDeparture', 'depart_selectionne']) delete normalized[key];
      if (editorialDeparture) normalized.depart_selectionne = 'Omra depuis ' + editorialDeparture.airport + ' · ' + omraDates(editorialDeparture);
    }
    const email = clean(normalized.email, 240);
    const validationError = validateContactFields(type, normalized);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

    const ipHash = hash(clientIp(req));
    // Une même personne doit pouvoir envoyer une nouvelle demande si son
    // projet change. Le fingerprint ne doit donc pas dépendre uniquement de
    // l'email : sinon tous les formulaires avec message vide sont fusionnés.
    const fingerprint = hash([
      type,
      editorialDeparture?.id ?? requestedOfferId,
      email.toLowerCase(),
      clean(normalized.nom).toLowerCase(),
      clean(normalized.phone).replace(/\D/g, ''),
      clean(normalized.type).toLowerCase(),
      clean(normalized.budget).toLowerCase(),
      clean(normalized.ville_depart || normalized.depart).toLowerCase(),
      clean(normalized.titre).toLowerCase(),
      clean(normalized.message).toLowerCase(),
      ...(type === OMRA_PROJECT_TYPE ? [clean(normalized.periode).toLowerCase(), clean(normalized.personnes)] : []),
    ].join('|'));
    const recent = new Date(Date.now() - 30 * 60 * 1000);
    const [duplicate] = await db.select({ id: formSubmissions.id }).from(formSubmissions).where(and(eq(formSubmissions.fingerprint, fingerprint), gt(formSubmissions.createdAt, recent))).limit(1);
    if (duplicate) return NextResponse.json({ error: 'Cette demande a déjà été reçue récemment.' }, { status: 409 });
    const [recentIp] = await db.select({ id: formSubmissions.id }).from(formSubmissions).where(and(eq(formSubmissions.ipHash, ipHash), gt(formSubmissions.createdAt, new Date(Date.now() - 30 * 1000)))).limit(1);
    if (recentIp) return NextResponse.json({ error: 'Merci de patienter avant une nouvelle demande.' }, { status: 429 });

    const provenance = body.provenance || {};
    const rawUtm = provenance.utm && typeof provenance.utm === 'object' ? provenance.utm as Record<string, unknown> : {};
    const utm = Object.fromEntries(Object.entries(rawUtm).filter(([key, value]) => key.startsWith('utm_') && typeof value === 'string').map(([key, value]) => [key, clean(value, 160)]));
    const [submission] = await db.insert(formSubmissions).values({ fingerprint, formType: type, ipHash, page: clean(provenance.page, 240), campaign: clean(provenance.campaign, 160), referrer: clean(provenance.referrer, 500), utm }).returning({ id: formSubmissions.id });

    let leadId: string | undefined;
    if (type === 'correction') {
      await db.insert(reports).values({ type, page: clean(normalized.page, 120) || undefined, element: clean(normalized.element, 240) || undefined, message: clean(normalized.correction, 2000) || clean(normalized.message, 2000) || undefined, email: email || undefined });
    }
    if (type === 'hajj-devis' || type === OMRA_PROJECT_TYPE) {
      // Les anciennes cartes utilisent encore des identifiants lisibles comme
      // « pkg6 »/« a5 ». Ils ne sont pas des UUID Neon : on ne les injecte pas
      // dans les colonnes relationnelles, mais on conserve l’offre dans
      // qualification pour garder la traçabilité de la demande.
      const legacyOfferId = editorialDeparture?.id ?? requestedOfferId;
      const legacyPartnerId = selectedOffer?.agenceId || '';
      // Les colonnes offer_id et partner_id sont textuelles pour conserver les
      // anciennes cartes (pkg1, a1, db-hajj-...). Ne pas les convertir en
      // UUID : cela supprimait le rattachement de l’offre au ticket.
      const ticketReference = `AW-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`;
      const [lead] = await db.insert(leads).values({ ticketReference, offerId: legacyOfferId || undefined, partnerId: legacyPartnerId || undefined, name: clean(normalized.nom, 120), email, phone: clean(normalized.phone, 40) || undefined, travelType: type === OMRA_PROJECT_TYPE ? 'Omra' : clean(normalized.type, 80), qualification: { ...normalized, offerId: legacyOfferId || undefined, partnerId: legacyPartnerId || undefined }, source: type === OMRA_PROJECT_TYPE ? 'omra-project' : 'hajj-offer', utm, consentFollowUp: true }).returning({ id: leads.id });
      leadId = lead.id;
      await db.insert(leadEvents).values({ leadId, event: 'created', actor: 'public_form', payload: { submissionId: submission.id, page: clean(provenance.page, 240) } });
    }

    const to = process.env.CONTACT_EMAIL?.trim() || 'meyghvne@gmail.com';
    const teamEmail = process.env.VERCEL_ENV === 'production' ? process.env.CONTACT_TEAM_EMAIL?.trim() : undefined;
    const bcc = teamEmail && teamEmail.toLowerCase() !== to.toLowerCase() ? [teamEmail] : undefined;
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.RESEND_FROM_EMAIL || 'Al-Wasil <contact@al-wasil.fr>';
    const text = `Nouvelle soumission Al-Wasil - ${type}\n${JSON.stringify(normalized, null, 2)}\nPage: ${clean(provenance.page, 240) || 'non renseignée'}`;
    const notificationSent = await deliverRecordedEmail(async () => {
      if (!apiKey) return { error: 'missing_email_configuration' };
      return new Resend(apiKey).emails.send({ from, to: [to], ...(bcc ? { bcc } : {}), subject: `[Al-Wasil] Nouvelle soumission : ${type}${leadId ? ` - ${leadId}` : ''}`, text, replyTo: email || undefined });
    }, async () => {
      await db.insert(automationErrors).values({ stage: 'contact_email', code: 'send_failed' });
      await db.update(formSubmissions).set({ status: 'email_failed', errorCode: 'send_failed' }).where(eq(formSubmissions.id, submission.id));
      console.error('[contact] email delivery failed');
    });
    if (notificationSent && apiKey && teamEmail && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
        && ![to, teamEmail].some(address => address.toLowerCase() === email.toLowerCase())) {
      await deliverRecordedEmail(() => new Resend(apiKey).emails.send({
        from,
        to: [email],
        replyTo: teamEmail,
        subject: 'Al-Wasil a bien reçu votre demande',
        text: 'Bonjour,\n\nMerci d’avoir contacté Al-Wasil. Votre demande a bien été reçue par notre équipe. Si vous avez un complément à nous transmettre, vous pouvez répondre directement à ce message.\n\nL’équipe Al-Wasil',
      }), async () => {
        await db.insert(automationErrors).values({ stage: 'contact_acknowledgement', code: 'send_failed' });
        console.error('[contact] acknowledgement delivery failed');
      });
    }
    return NextResponse.json({ ok: true, notificationSent });
  } catch (error) {
    console.error('[contact] request failed:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Impossible de traiter la demande pour le moment.' }, { status: 500 });
  }
}
