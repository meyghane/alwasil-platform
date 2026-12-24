import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const TEST_BRANCH = 'feat/institut-paiement-sandbox';
const HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
};

const OFFER = Object.freeze({
  id: 'aw-sandbox-institut-demo-v1',
  title: 'Cours de démonstration',
  currency: 'eur',
  amount: 10000,
  platformBasisPoints: 500,
  mode: 'payment',
});

const fee = Math.floor(OFFER.amount * OFFER.platformBasisPoints / 10000);
const balance = OFFER.amount - fee;

// Contract for a future server-only Connect integration:
// create a PaymentIntent/Checkout Session from OFFER, never from client input;
// verify an explicitly approved test connected account and livemode === false,
// require the exact offer id, currency and amount. Set application_fee_amount
// to fee when making the destination charge, or use the agreed Connect charge
// type. A verified Stripe event, not a browser return, can confirm payment.
// Verify raw-body signature and reject live events, wrong destination, wrong
// currency/amount/offer/fee. Deduplicate event and payment intent IDs in a
// durable isolated store before provisioning access. No secret/store here.

function verifiedTestLink(): string | null {
  // A real test Payment Link can be supplied ONLY after independent Stripe
  // verification of amount, account, livemode=false and commission. This
  // preview does not create or confirm payments, and a test link's format is
  // a safety guard, not proof of its configuration.
  const link = process.env.AW_INSTITUTE_SANDBOX_VERIFIED_TEST_LINK;
  if (!link || process.env.AW_INSTITUTE_SANDBOX_LINK_APPROVED !== 'true') return null;
  if (!/^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+$/.test(link)) return null;
  return link;
}

export function GET() {
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== TEST_BRANCH) {
    return new NextResponse('Introuvable', { status: 404, headers: HEADERS });
  }
  const link = verifiedTestLink();
  const checkout = link
    ? `<a class="button" href="${link}" target="_blank" rel="noopener noreferrer">Tester le paiement sur Stripe</a><p class="muted">Carte de test uniquement. Aucun débit réel. Le résultat se vérifie dans Stripe Test, pas sur cette fiche.</p>`
    : '<button class="button" disabled>Réserver mes cours (test indisponible)</button><p class="muted">La fiche est prête. Le lien Stripe Test n’est pas encore vérifié et activé. Aucun paiement ne peut être lancé depuis cet aperçu.</p>';
  return new NextResponse(`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Institut Démo - test de paiement | Al-Wasil</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f5fb;color:#24183b;font-family:system-ui,sans-serif;line-height:1.55}main{max-width:1000px;margin:auto;padding:24px 18px 56px}.banner{background:#24183b;color:white;border-radius:16px;padding:clamp(20px,5vw,44px);margin:0 0 24px}.badge{display:inline-block;font-size:.8rem;font-weight:700;background:#ecff58;color:#24183b;padding:5px 11px;border-radius:20px}h1{font-size:clamp(1.65rem,4vw,2.55rem);line-height:1.2}h2{font-size:1.2rem;margin-top:0}h3{font-size:1rem}.grid{display:grid;gap:20px;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}section{background:white;border:1px solid #e2d7f5;border-radius:12px;padding:24px}.price{font-size:2rem;font-weight:750;margin:8px 0}.total{border-top:1px solid #e2d7f5;padding-top:12px}.breakdown{display:flex;justify-content:space-between;gap:18px;margin:12px 0}.muted{color:#5a4e6d;font-size:.88rem}.button{display:block;width:100%;background:#7652ca;color:#fff;border:none;border-radius:8px;padding:12px;font:inherit;font-weight:700;text-decoration:none;text-align:center}.button:disabled{background:#d9d1e7;color:#4a4056}.button:focus-visible{outline:3px solid #24183b;outline-offset:4px}.warning{margin-top:24px;background:#f0ebfa;border-radius:10px;padding:16px}@media(max-width:680px){.grid{grid-template-columns:1fr}section{padding:18px}}
</style></head><body><main><header class="banner"><span class="badge">AL-WASIL · ENVIRONNEMENT DE TEST</span><h1>Institut Démo - test de paiement</h1><p>Fiche et organisme entièrement fictifs. Aucun cours réel ne peut être acheté ici.</p></header>
<div class="grid"><section><h2>Découvrir la formule</h2><h3>${OFFER.title}</h3><p>Parcours fictif de quatre séances en ligne, créé uniquement pour vérifier le paiement et la répartition.</p><ul><li>Inscription unique, sans renouvellement automatique</li><li>Adultes, niveau débutant</li><li>Durée indicative : quatre semaines</li></ul><p class="warning">Aucune inscription réelle, aucun compte élève, aucune notification envoyée.</p></section>
<section><h2>Réserver mes cours</h2><p class="price">100,00 €</p><p>Décomposition attendue du paiement de test :</p><div class="breakdown"><span>Commission Al-Wasil (5 %)</span><strong>${(fee/100).toFixed(2).replace('.',',')} €</strong></div><div class="breakdown"><span>Part institut avant frais Stripe</span><strong>${(balance/100).toFixed(2).replace('.',',')} €</strong></div><div class="breakdown total"><span>Total</span><strong>100,00 €</strong></div><p class="muted">Montants théoriques. Frais Stripe distincts. Aucune répartition n’est encore attestée par cette page.</p>${checkout}</section></div>
</main></body></html>`, { headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8' } });
}
