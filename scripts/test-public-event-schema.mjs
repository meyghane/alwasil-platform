import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { eventPresentation, eventStructuredData } from '../src/lib/public-event-schema.ts';

const today = '2026-12-19';
const corbeil = {
  id: '3555e783-29d0-4cd2-92b0-aca6e2c866cf', category: 'event', eventFormat: 'presentiel',
  title: 'Le temps est une amana', path: '/fiches/sample/corbeil', description: 'Séminaire animé par MySakinahGoal.',
  date: '2026-12-25', timeStart: 'après Asr', timeEnd: 'Maghrib', lastVerifiedAt: new Date(today),
  location: 'Chapiteau de la mosquée', city: 'Corbeil-Essonnes', address: '2 avenue du Général de Gaulle, 91100 Corbeil-Essonnes',
  organizer: 'Association Culturelle des Musulmans de Corbeil Essonnes', price: 'À partir de 5 €',
  registration: 'https://www.helloasso.com/associations/acmce/evenements/seminaire?source=example',
};
const schema = changes => eventStructuredData({ ...corbeil, ...changes }, today);
test('verified case emits all five provider fields', () => {
  const x = schema({});
  assert.equal(x.eventStatus, 'https://schema.org/EventScheduled');
  assert.equal(x.organizer.name, corbeil.organizer);
  assert.equal(x.performer.name, 'MySakinahGoal');
  assert.equal(x.image.length, 3);
  assert.deepEqual(x.offers, { '@type': 'Offer', url: 'https://www.helloasso.com/associations/acmce/evenements/seminaire', price: 5, priceCurrency: 'EUR' });
  assert.equal(x.startDate, '2026-12-25');
  assert.equal(x.offers.availability, undefined);
});
test('a normal venue or social link is not a ticket nor an organizer URL', () => {
  for (const registration of ['https://www.helloasso.com/associations/acmce', 'https://www.helloasso.com/associations/acmce/collectes/event', 'https://www.instagram.com/event', 'https://helloasso.com.evil.org/associations/a/evenements/b', 'https://me:password@helloasso.com/associations/a/evenements/b', 'http://helloasso.com/associations/a/evenements/b']) {
    assert.equal(schema({ registration }).offers, undefined);
  }
  assert.equal(schema({}).organizer.url, undefined);
});
test('unknown, ambiguous or non-EUR prices do not create an offer', () => {
  for (const price of ['', 'Entrée libre', 'Sur inscription', '5 à 15 €', '5 € enfant / 10 € adulte', '10 CHF']) assert.equal(schema({ price }).offers, undefined);
  assert.equal(schema({ price: '7,50 €' }).offers.price, 7.5);
});
test('explicit free tickets are zero; free walk-in is not ticket sales', () => {
  assert.equal(schema({ price: 'Gratuit' }).offers.price, 0);
  assert.equal(schema({ price: 'Gratuit', registration: undefined }).isAccessibleForFree, true);
  assert.equal(schema({ price: 'Gratuit', registration: undefined }).offers, undefined);
});
test('expired registration does not announce a ticket', () => {
  assert.equal(schema({ registrationDeadline: '2026-12-18' }).offers, undefined);
  assert.equal(schema({ registrationDeadline: '2026-12-19' }).offers.price, 5);
});
test('no borrowed image, performer or organizer on another event', () => {
  const x = schema({ id: 'new-id', organizer: '' });
  for (const key of ['image','performer','organizer']) assert.equal(x[key], undefined);
  assert.equal(eventPresentation({ ...corbeil, date: '2027-12-25' }), undefined);
  assert.equal(schema({ description: 'Intervenant pas encore annoncé.' }).performer, undefined);
});
test('online, closed, expired and incomplete details keep the original guard', () => {
  for (const change of [{eventFormat:'enligne'}, {title:'Événement annulé'}, {address:''}, {city:'Massy'}, {date:'2026-12-18'}, {lastVerifiedAt:null}, {category:'institute'}]) assert.equal(schema(change), null);
});
test('confirmed clock preserves Paris offset and unknown clock stays date only', () => {
  assert.equal(schema({ timeStart: '15h30' }).startDate, '2026-12-25T15:30:00+01:00');
  assert.equal(schema({ date: '2027-06-25', timeStart: '15h30' }).startDate, '2027-06-25T15:30:00+02:00');
});

test('the public detail page renders JSON-LD and its matching editorial image', () => {
  const page = readFileSync(new URL('../src/app/fiches/[id]/[slug]/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /eventStructuredData\(listing\)/);
  assert.match(page, /type="application\/ld\+json"[^\n]*JSON\.stringify\(eventSchema\)/);
  assert.match(page, /\/images\/events\/[^\n]*16x9\.webp/);
});
test('all images referenced by the two reviewed events exist as crawlable static WebP assets', () => {
  const massy = {
    ...corbeil, id: 'b3ae6150-7140-42dc-975d-275bebd9f9ee', date: '2027-01-03',
    city: 'Massy', address: '123 avenue de Paris, 91300 Massy', location: 'Mosquée de Massy',
    description: 'Journée de récitation du Coran pour femmes.',
  };
  for (const listing of [corbeil, massy]) {
    const markup = eventStructuredData(listing, today);
    assert.equal(markup.image.length, 3);
    for (const address of markup.image) {
      const url = new URL(address);
      assert.equal(url.origin, 'https://al-wasil.fr');
      const data = readFileSync(new URL('../public' + url.pathname, import.meta.url));
      assert.equal(data.toString('ascii', 0, 4), 'RIFF');
      assert.equal(data.toString('ascii', 8, 12), 'WEBP');
      assert.ok(data.length < 150_000);
    }
  }
});
