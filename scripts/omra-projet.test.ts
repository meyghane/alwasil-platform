import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import { OMRA_PROJECT_TYPE, validateContactFields } from '../src/lib/contact-validation';
import { toPublicOmraOffer } from '../src/lib/public-omra-offer';
import type { HajjPackage } from '../src/data/hajj';

const fixture = { nom: 'Visiteur Test', email: 'visitor@example.test', periode: 'Janvier 2027', ville_depart: 'Lyon', personnes: '3', budget: '1700', consentFollowUp: 'true' };
test('accepts a quotation-free Omra request with an indicative or unknown budget', () => {
  assert.equal(validateContactFields(OMRA_PROJECT_TYPE, fixture), null);
  assert.equal(validateContactFields(OMRA_PROJECT_TYPE, { ...fixture, budget: 'À définir' }), null);
});
test('rejects missing dates and consent, invalid group count, and undisclosed fields', () => {
  for (const fields of [{ ...fixture, periode: '' }, { ...fixture, personnes: '0' }, { ...fixture, personnes: '1.5' }, { ...fixture, consentFollowUp: 'false' }, { ...fixture, partnerId: 'private' }, { ...fixture, budget: '-1' }]) {
    assert.ok(validateContactFields(OMRA_PROJECT_TYPE, fields));
  }
});
test('public offer projection does not serialize agency details, sources, reviews or internal scores', () => {
  const privateOffer: HajjPackage = { id: 'public-ref', agenceId: 'private-agency', type: 'omra-hors-saison', name: 'Omra exemple', duration: 7, departCities: ['Lyon'], price: 1800, includes: ['Vol'], excludes: [], description: 'Exemple', sourceUrl: 'https://private.example.test', qualityScore: 50, externalReviews: [] };
  const pub = toPublicOmraOffer(privateOffer);
  assert.equal(pub.id, privateOffer.id);
  for (const key of ['agenceId','sourceUrl','qualityScore','externalReviews']) assert.equal(Object.hasOwn(pub, key), false);
});
test('public Hajj entry point links to the standalone form, without an agency id in its offer links', () => {
  const view = readFileSync(new URL('../src/app/hajj/HajjClient.tsx', import.meta.url), 'utf8');
  assert.match(view, /href="\/hajj\/projet-omra"/);
  assert.doesNotMatch(view, /partner_id|hajjAgences/);
});

// Runs the actual route function with fake NextResponse, database and mail adapters.
// Never connects to Neon/Resend. Keep the route imports one-line so the fixture can substitute them.
function contactHarness(deliveryFails = false) {
  const calls: Array<{ table: string; row: Record<string, unknown> }> = [];
  const emails: Array<Record<string, unknown>> = [];
  const env = {
    VERCEL_ENV: 'production',
    CONTACT_EMAIL: 'team-primary@example.test',
    CONTACT_TEAM_EMAIL: 'team-outlook@example.test',
    RESEND_API_KEY: 'test-key-not-used',
  };
  const db = {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }),
    insert: (table: string) => ({
      values: (row: Record<string, unknown>) => {
        calls.push({ table, row });
        return { returning: async () => [{ id: table === 'leads' ? 'lead-test' : 'submission-test' }] };
      },
    }),
    update: () => ({ set: () => ({ where: async () => {} }) }),
  };
  const globals = {
    createHash, randomUUID, validateContactFields, OMRA_PROJECT_TYPE, db,
    NextResponse: { json: Response.json.bind(Response) },
    NextRequest: Request,
    Resend: class {
      emails = { send: async (value: Record<string, unknown>) => {
        emails.push(value);
        return deliveryFails ? { error: 'test-delivery-failure' } : { data: { id: 'mail-test' } };
      } };
    },
    automationErrors: 'automation_errors', formSubmissions: 'submissions', leads: 'leads',
    leadEvents: 'lead_events', reports: 'reports',
    and: (...args: unknown[]) => args, eq: (...args: unknown[]) => args, gt: (...args: unknown[]) => args,
    getHajjPackages: async () => { throw new Error('Standalone leads must not look up an offer.'); },
    deliverRecordedEmail: async (send: () => Promise<{error?: unknown}>, fail: () => Promise<void>) => {
      const result = await send();
      if (result.error) { await fail(); return false; }
      return true;
    },
    process: { env },
    console: { error() {} },
  };
  const route = readFileSync(new URL('../src/app/api/contact/route.ts', import.meta.url), 'utf8');
  const body = stripTypeScriptTypes(route.replace(/^import .*;$/gm, '').replace('export async function POST', 'async function POST'));
  const post = new Function(...Object.keys(globals), body + '\nreturn POST;')(...Object.values(globals)) as (request: Request) => Promise<Response>;
  const submit = (body: Record<string, unknown>) => post(new Request('https://al-wasil.fr/api/contact', { method: 'POST', body: JSON.stringify(body) }));
  return { calls, emails, submit };
}

test('standalone project becomes an unassigned internal lead and acknowledges the visitor after inbox notification', async () => {
  const { calls, emails, submit } = contactHarness();
  const response = await submit({ type: OMRA_PROJECT_TYPE, fields: fixture, provenance: { page: '/hajj/projet-omra' } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, notificationSent: true });
  const lead = calls.find(call => call.table === 'leads')?.row;
  assert.ok(lead);
  assert.equal(lead.offerId, undefined);
  assert.equal(lead.partnerId, undefined);
  assert.equal(lead.source, 'omra-project');
  assert.equal(lead.travelType, 'Omra');
  assert.deepEqual(lead.qualification, { ...fixture, offerId: undefined, partnerId: undefined });
  assert.ok(calls.some(call => call.table === 'lead_events' && call.row.leadId === 'lead-test'));
  assert.equal(emails.length, 2);
  assert.deepEqual(emails[0].to, ['team-primary@example.test']);
  assert.deepEqual(emails[0].bcc, ['team-outlook@example.test']);
  assert.deepEqual(emails[1].to, [fixture.email]);
  assert.equal(emails[1].replyTo, 'team-outlook@example.test');
  assert.equal(emails[1].subject, 'Al-Wasil a bien reçu votre demande');
});

test('bad linked project writes nothing; a failed notice retains the lead without sending an acknowledgement', async () => {
  const { calls, emails, submit } = contactHarness(true);
  const bad = await submit({ type: OMRA_PROJECT_TYPE, fields: fixture, partnerId: 'private' });
  assert.equal(bad.status, 400);
  assert.equal(calls.length, 0);
  assert.equal(emails.length, 0);
  const response = await submit({ type: OMRA_PROJECT_TYPE, fields: fixture });
  assert.deepEqual(await response.json(), { ok: true, notificationSent: false });
  assert.ok(calls.some(call => call.table === 'leads'));
  assert.ok(calls.some(call => call.table === 'automation_errors'));
  assert.equal(emails.length, 1);
});
