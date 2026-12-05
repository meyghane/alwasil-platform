import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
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
