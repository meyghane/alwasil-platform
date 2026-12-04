import assert from 'node:assert/strict';
import test from 'node:test';
import { toPublicHajjOffer, publicQuotePath, publicOfferReference } from '../src/lib/hajj-public-offer';
const id = 'a53e2277-1234-4356-8890-bdeeec792b01';
const mock = {
 id, agenceId: 'private-agency-001', type: 'omra-ramadan' as const, name: 'Private Agency special', duration: 10,
 departCities: ['Paris' as const], price: 1850, description: 'Private Agency  -  resa@agency.example',
 sourceUrl: 'https://agency.example', promo: 'Private Agency', hotelMadinah: 'Private Agency',
 includes: ['Vol', 'Transferts', 'Guide nommé Private Agency'], excludes: ['Visa'],
 departure: 'du 7 au 17 février 2027', lastVerifiedAt: '2026-12-03',
 externalReviews: [{source: 'https://fr.trustpilot.com/review/agency.example', rating: 4.7, reviewCount: 23, summary: 'Private Agency', collectedAt: '2026-11-25'}],
};
test('la référence publique est stable et distincte de l’agence', () => {
 const view = toPublicHajjOffer(mock);
 assert.ok(view);
 assert.equal(view.reference, 'AW-A53E22771234');
 assert.equal(publicOfferReference(mock.id), view.reference);
 assert.equal(publicQuotePath(view), '/contact?type=hajj-devis&offer_id='+id);
 assert.equal(view.departure, 'du 7 au 17 février 2027');
 assert.deepEqual(view.includes, ['Vol', 'Transferts']);
 assert.deepEqual(view.externalReviews[0], {source: 'Trustpilot', rating: 4.7, reviewCount: 23, collectedAt: '2026-11-25'});
 assert.doesNotMatch(JSON.stringify(view), /agency|private|agenceId|partner_id|sourceUrl|hotelMadinah/i);
});
test('les anciennes références non opaques et le texte non contrôlé ne sont pas publiés', () => {
 assert.equal(toPublicHajjOffer({...mock, id: 'private-agency-catalogue'}), null);
 const view=toPublicHajjOffer({...mock,departure:'07 février 2027 Private Agency'});
 assert.equal(view?.departure, undefined);
});



test('les champs libres ne peuvent pas devenir des informations d’agence publiques', () => {
 const view = toPublicHajjOffer({
  ...mock, name: 'Private Agency', description: 'private.test', departCities: ['Private City', 'Paris'] as unknown as typeof mock.departCities,
  departure: '2 décembre 2027 / Private Agency', sourceUrl: 'https://agency.example/book',
 });
 assert.ok(view);
 assert.deepEqual(view.departCities, ['Paris']);
 assert.equal(view.departure, undefined);
 assert.doesNotMatch(JSON.stringify(view), /agency|private|partner_id|sourceUrl/i);
});
