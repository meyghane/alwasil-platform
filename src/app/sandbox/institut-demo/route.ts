import { NextResponse } from 'next/server';
import { timingSafeEqual, randomBytes } from 'node:crypto';

export const dynamic = 'force-dynamic';

const TEST_BRANCH = 'feat/institut-paiement-sandbox';
const HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://checkout.stripe.com https://accounts.stripe.com",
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

const PLATFORM = 'acct_1UqGK3BfOJQheInA';
const VERSION = '2026-12-16.endive';
const MARKER = 'aw-institut-demo-v1';
const ROUTE = '/sandbox/institut-demo';
const CANONICAL = 'https://alwasil-platform-git-feat-institut-paiement-sandbox-meyghane.vercel.app';

function preview() {
  return process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === TEST_BRANCH;
}
function publishableTestKey() { const key=process.env.STRIPE_PUBLISHABLE_KEY || ''; return /^pk_test_[A-Za-z0-9]+$/.test(key) ? key : null; }
function ready() {
  return /^sk_test_[A-Za-z0-9]+$/.test(process.env.STRIPE_SECRET_KEY || '') &&
    (process.env.AW_INSTITUTE_SANDBOX_OPERATOR_TOKEN || '').length >= 32;
}
function result(message: string, status = 200) {
  return new NextResponse(message, {status, headers: {...HEADERS, 'Content-Type': 'text/plain; charset=utf-8'}});
}
function allowedOrigin(req: Request): string | null {
  const origin = req.headers.get('origin');
  if (!origin) return null;
  const deployment = process.env.VERCEL_URL;
  const allowed = [CANONICAL, ...(deployment && /^[a-z0-9-]+\.vercel\.app$/.test(deployment) ? ['https://' + deployment] : [])];
  return allowed.includes(origin) && new URL(req.url).origin === origin ? origin : null;
}
function authorized(input: unknown) {
  const expected = process.env.AW_INSTITUTE_SANDBOX_OPERATOR_TOKEN;
  if (typeof input !== 'string' || !expected || input.length !== expected.length) return false;
  const a = Buffer.from(input), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a,b);
}

class StripeFailure extends Error {
  constructor(public safeCode: string) { super('Stripe request failed'); }
}
async function stripe(path: string, options: {body?: object | URLSearchParams; account?: string; idem?: string} = {}) {
  const key = process.env.STRIPE_SECRET_KEY || '';
  if (!preview() || !ready() || !/^sk_test_[A-Za-z0-9]+$/.test(key)) throw new StripeFailure('sandbox_disabled');
  const headers: Record<string,string> = {Authorization:'Bearer '+key,'Stripe-Version':VERSION};
  if (options.account) headers['Stripe-Account'] = options.account;
  if (options.idem) headers['Idempotency-Key'] = options.idem;
  const form = options.body instanceof URLSearchParams;
  if (options.body) headers['Content-Type'] = form ? 'application/x-www-form-urlencoded' : 'application/json';
  let response: Response;
  try { response = await fetch('https://api.stripe.com'+path,{method:options.body?'POST':'GET', headers,body:options.body?(form?options.body as URLSearchParams:JSON.stringify(options.body)):undefined,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)}); }
  catch { throw new StripeFailure('stripe_network_error'); }
  const data = await response.json().catch(()=>null);
  if (!response.ok) {
    const code = data?.error?.code;
    throw new StripeFailure(typeof code==='string' && /^[a-z0-9_]{1,100}$/.test(code) ? code : 'stripe_http_'+response.status);
  }
  if (!data || data.livemode === true) throw new StripeFailure('invalid_or_live_response');
  return data;
}

async function identify() {
  const account = await stripe('/v1/account');
  if (account.id !== PLATFORM) throw new StripeFailure('wrong_platform_account');
  const balance = await stripe('/v1/balance');
  if (balance.livemode !== false) throw new StripeFailure('sandbox_not_verified');
}
async function demoAccount() {
  const list = await stripe('/v2/core/accounts?limit=20');
  if (!Array.isArray(list.data) || list.next_page_url) throw new StripeFailure('account_list_not_complete');
  if (list.data.some((a: {livemode?:boolean})=>a.livemode!==false)) throw new StripeFailure('account_list_not_test');
  const matching = list.data.filter((a: {metadata?:Record<string,string>})=>a.metadata?.aw_demo === MARKER);
  if (matching.length>1) throw new StripeFailure('duplicate_demo_accounts');
  if(!matching.length) return null;
  const account = matching[0];
  if (!/^acct_[A-Za-z0-9]+$/.test(account.id) || account.id===PLATFORM || account.display_name!=='Institut Démo Al-Wasil') throw new StripeFailure('unverified_demo_account');
  return account.id as string;
}
function redirectStripe(value: unknown, hostname: string) {
  if (typeof value!=='string') throw new StripeFailure('missing_redirect');
  const url = new URL(value);
  if (url.protocol!=='https:' || url.hostname!==hostname || url.username || url.password || url.port) throw new StripeFailure('invalid_redirect');
  return new NextResponse(null,{status:303,headers:{...HEADERS,Location:url.href}});
}

export async function POST(req: Request) {
  if (!preview() || !ready()) return result('Introuvable',404);
  const origin = allowedOrigin(req);
  if(!origin) return result('Accès non autorisé',403);
  if (!(req.headers.get('content-type')||'').startsWith('application/x-www-form-urlencoded')) return result('Requête invalide',400);
  const size = Number(req.headers.get('content-length'));
  if(!Number.isInteger(size)||size<1||size>4096) return result('Requête invalide',400);
  const form = await req.formData().catch(()=>null);
  if(!form || !authorized(form.get('operator'))) return result('Accès non autorisé',403);
  const action = form.get('action');
  if(!['verify','create','onboard','checkout'].includes(String(action))) return result('Requête invalide',400);
  try {
    await identify();
    if(action==='verify') return result('Connexion Stripe Test vérifiée. Identifiant plateforme et mode test confirmés. Aucun objet créé.');
    let acct = await demoAccount();
    if(action==='create') {
      if(acct) return result('Compte fictif déjà présent : '+acct+'. Aucun doublon créé.');
      const token = form.get('account_token');
      if (!publishableTestKey() || typeof token !== 'string' || !/^accttok_[A-Za-z0-9]{10,180}$/.test(token)) return result('Générez d’abord le jeton Stripe Test du compte fictif dans le navigateur.',400);
      const account = await stripe('/v2/core/accounts',{idem:'aw-institut-demo-account-token-v1-'+token.slice(-16),body:{
        account_token:token,
        identity:{country:'FR'},
        configuration:{merchant:{capabilities:{card_payments:{requested:true}}}},
        defaults:{responsibilities:{fees_collector:'stripe',losses_collector:'stripe'}},
        dashboard:'full',metadata:{aw_demo:MARKER},
        include:['configuration.merchant','identity','defaults']
      }});
      if(account.livemode!==false||!/^acct_[A-Za-z0-9]+$/.test(account.id)||account.id===PLATFORM||account.display_name!=='Institut Démo Al-Wasil'||account.metadata?.aw_demo!==MARKER||account.dashboard!=='full'||account.defaults?.responsibilities?.fees_collector!=='stripe'||account.defaults?.responsibilities?.losses_collector!=='stripe') throw new StripeFailure('account_response_not_verified');
      return result('Compte fictif Stripe Test créé : '+account.id+'. Retournez à la fiche, puis ouvrez l’inscription Stripe.');
    }
    if(!acct) return result('Créez d’abord le compte Institut Démo.',409);
    const account = await stripe('/v2/core/accounts/'+acct+'?include[]=configuration.merchant&include[]=identity&include[]=defaults');
    if(account.livemode!==false||account.id!==acct||account.metadata?.aw_demo!==MARKER||account.dashboard!=='full'||account.defaults?.responsibilities?.fees_collector!=='stripe'||account.defaults?.responsibilities?.losses_collector!=='stripe'||account.identity?.country!=='FR') throw new StripeFailure('demo_account_not_verified');
    if(action==='onboard') {
      const link = await stripe('/v2/core/account_links',{idem:'aw-institut-demo-onboard-'+Math.floor(Date.now()/60000),body:{account:acct,use_case:{type:'account_onboarding',account_onboarding:{configurations:['merchant'],return_url:origin+ROUTE,refresh_url:origin+ROUTE}}}});
      if(link.livemode!==false||link.account!==acct) throw new StripeFailure('onboarding_response_not_verified');
      return redirectStripe(link.url,'accounts.stripe.com');
    }
    const legacy = await stripe('/v1/accounts/'+acct);
    if(legacy.id!==acct||legacy.charges_enabled!==true||account.configuration?.merchant?.capabilities?.card_payments?.status!=='active') return result('Inscription Stripe Test à terminer. Le paiement reste désactivé.',409);
    const body = new URLSearchParams({
      mode:'payment','payment_method_types[0]':'card','line_items[0][price_data][currency]':'eur',
      'line_items[0][price_data][unit_amount]':String(OFFER.amount),
      'line_items[0][price_data][product_data][name]':OFFER.title,
      'line_items[0][quantity]':'1',
      'payment_intent_data[application_fee_amount]':String(fee),
      'payment_intent_data[metadata][aw_demo]':MARKER,'metadata[aw_demo]':MARKER,
      success_url:origin+ROUTE+'?return=checkout',cancel_url:origin+ROUTE
    });
    const session = await stripe('/v1/checkout/sessions',{body, account:acct, idem:'aw-institut-demo-checkout-v1'});
    if(session.livemode!==false||!/^cs_test_[A-Za-z0-9]+$/.test(session.id)||session.amount_total!==OFFER.amount||session.currency!=='eur'||session.mode!=='payment'||session.status!=='open') throw new StripeFailure('checkout_response_not_verified');
    return redirectStripe(session.url,'checkout.stripe.com');
  } catch(e) {
    if(e instanceof StripeFailure&&e.safeCode==='account_token_required')return result('Stripe exige un Account Token pour ce compte basé en France. Le parcours de collecte Stripe autorisé doit être raccordé avant de créer le compte connecté. Aucun paiement confirmé.',409);
    return result('Test bloqué : '+(e instanceof StripeFailure?e.safeCode:'unexpected_error')+'. Aucun paiement confirmé.',409);
  }
}

export function GET() {
  if (!preview()) return result('Introuvable',404);
  const nonce = randomBytes(18).toString('base64');
  const pk = publishableTestKey();
  const checkout = ready()
    ? '<form method="post" action="/sandbox/institut-demo"><p class="muted">Accès opérateur privé. Aucun débit réel. Utilisez les données et la carte de test Stripe uniquement.</p><label for="operator">Code opérateur de test (pas la clé Stripe)</label><input id="operator" name="operator" type="password" required autocomplete="off" minlength="32"><button class="button" name="action" value="verify">Vérifier la connexion</button><input type="hidden" name="account_token" value=""><button class="button" name="action" value="create">Créer le compte démo (token Stripe Test)</button><p id="token-status" class="muted" role="status">Le jeton ne contient que le nom de démonstration ; aucune identité légale ou acceptation de contrat n’est renseignée ici.</p><button class="button" name="action" value="onboard">Ouvrir l’inscription Stripe Test</button><button class="button" name="action" value="checkout">Réserver mes cours (Stripe Test)</button></form>'
    : '<button class="button" disabled>Réserver mes cours (test indisponible)</button><p class="muted">La configuration Stripe Test et le code opérateur ne sont pas complets. Aucun paiement ne peut être lancé.</p>';
  const tokenScript = ready() && pk ? `<script nonce="${nonce}">(() => {const form=document.querySelector('form'), button=form?.querySelector('button[value=create]'), status=document.getElementById('token-status'), token=form?.querySelector('[name=account_token]'); if(!form||!button||!status||!token)return;form.addEventListener('submit',async e=>{if(e.submitter!==button||token.value)return;e.preventDefault();button.disabled=true;status.textContent='Génération du token Stripe Test…';try{const response=await fetch('https://api.stripe.com/v2/core/account_tokens',{method:'POST',headers:{Authorization:'Bearer '+${JSON.stringify(pk)},'Stripe-Version':'2026-12-16.endive','Content-Type':'application/json'},body:JSON.stringify({display_name:'Institut Démo Al-Wasil'}),credentials:'omit',cache:'no-store',redirect:'error'});const data=await response.json();if(!response.ok||data.livemode!==false||data.used!==false||!/^accttok_[A-Za-z0-9]{10,180}$/.test(data.id))throw Error();token.value=data.id;button.disabled=false;form.requestSubmit(button);}catch{token.value='';status.textContent='Stripe n’a pas généré le jeton test. Aucun compte n’a été créé. Vérifiez la clé publique ou l’accès navigateur.';button.disabled=false;}});})();</script>` : ready() ? `<script nonce="${nonce}">(()=>{const b=document.querySelector('button[value=create]');if(b)b.disabled=true;const s=document.getElementById('token-status');if(s)s.textContent='Clé publique Stripe Test absente : création du token indisponible.';})();</script>` : '';
  return new NextResponse(`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Institut Démo - test de paiement | Al-Wasil</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f5fb;color:#24183b;font-family:system-ui,sans-serif;line-height:1.55}main{max-width:1000px;margin:auto;padding:24px 18px 56px}.banner{background:#24183b;color:white;border-radius:16px;padding:clamp(20px,5vw,44px);margin:0 0 24px}.badge{display:inline-block;font-size:.8rem;font-weight:700;background:#ecff58;color:#24183b;padding:5px 11px;border-radius:20px}h1{font-size:clamp(1.65rem,4vw,2.55rem);line-height:1.2}h2{font-size:1.2rem;margin-top:0}h3{font-size:1rem}.grid{display:grid;gap:20px;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}section{background:white;border:1px solid #e2d7f5;border-radius:12px;padding:24px}.price{font-size:2rem;font-weight:750;margin:8px 0}.total{border-top:1px solid #e2d7f5;padding-top:12px}.breakdown{display:flex;justify-content:space-between;gap:18px;margin:12px 0}.muted{color:#5a4e6d;font-size:.88rem}.button{display:block;width:100%;background:#7652ca;color:#fff;border:none;border-radius:8px;padding:12px;font:inherit;font-weight:700;text-decoration:none;text-align:center}.button{margin-top:9px}input{width:100%;padding:10px;border:1px solid #e2d7f5;border-radius:8px;font:inherit;margin-top:6px}.button:disabled{background:#d9d1e7;color:#4a4056}.button:focus-visible{outline:3px solid #24183b;outline-offset:4px}.warning{margin-top:24px;background:#f0ebfa;border-radius:10px;padding:16px}@media(max-width:680px){.grid{grid-template-columns:1fr}section{padding:18px}}
</style></head><body><main><header class="banner"><span class="badge">AL-WASIL · ENVIRONNEMENT DE TEST</span><h1>Institut Démo - test de paiement</h1><p>Fiche et organisme entièrement fictifs. Aucun cours réel ne peut être acheté ici.</p></header>
<div class="grid"><section><h2>Découvrir la formule</h2><h3>${OFFER.title}</h3><p>Parcours fictif de quatre séances en ligne, créé uniquement pour vérifier le paiement et la répartition.</p><ul><li>Inscription unique, sans renouvellement automatique</li><li>Adultes, niveau débutant</li><li>Durée indicative : quatre semaines</li></ul><p class="warning">Aucune inscription réelle, aucun compte élève, aucune notification envoyée.</p></section>
<section><h2>Réserver mes cours</h2><p class="price">100,00 €</p><p>Décomposition attendue du paiement de test :</p><div class="breakdown"><span>Commission Al-Wasil (5 %)</span><strong>${(fee/100).toFixed(2).replace('.',',')} €</strong></div><div class="breakdown"><span>Part institut avant frais Stripe</span><strong>${(balance/100).toFixed(2).replace('.',',')} €</strong></div><div class="breakdown total"><span>Total</span><strong>100,00 €</strong></div><p class="muted">Montants théoriques. Frais Stripe distincts. Aucune répartition n’est encore attestée par cette page.</p>${checkout}</section></div>
</main>${tokenScript}</body></html>`, { headers: { ...HEADERS, 'Content-Security-Policy': HEADERS['Content-Security-Policy'] + `; script-src 'nonce-${nonce}'; connect-src https://api.stripe.com`, 'Content-Type': 'text/html; charset=utf-8' } });
}
