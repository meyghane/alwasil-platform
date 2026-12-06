import assert from 'node:assert/strict';
import test from 'node:test';
import { findEditorialOmraDeparture, listEditorialOmraDepartures, omraDates } from '../src/lib/editorial-omra-departures.ts';

const today = new Date('2026-12-06T14:00:00Z');
test('only known public departures can be selected and each preserves its own price', () => {
  const list = listEditorialOmraDepartures(today);
  assert.equal(new Set(list.map(item => item.id)).size, 3);
  assert.deepEqual(list.map(item => item.price), [1580, 1500, 1650]);
  assert.equal(findEditorialOmraDeparture('partner-id', today), undefined);
  assert.equal(findEditorialOmraDeparture([list[0].id], today), undefined);
  assert.equal(findEditorialOmraDeparture(list[1].id, today)?.rooms?.[2].price, 1750);
  assert.match(omraDates(list[1]), /15 janvier au 23 janvier 2027/);
  assert.doesNotMatch(JSON.stringify(list), /independanceomra|tawaf\.fr|partnerId|agenceId|https:\/\//i);
});
test('departures expire at the French review deadline', () => {
  assert.equal(listEditorialOmraDepartures(new Date('2026-12-18T22:59:59Z')).length, 3);
  assert.equal(listEditorialOmraDepartures(new Date('2026-12-18T23:00:00Z')).length, 0);
});
