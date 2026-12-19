import test from 'node:test';
import assert from 'node:assert/strict';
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
