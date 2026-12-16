import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emergencyListings, lastPublishedListingPaths } from '../src/lib/emergency-catalog-dec14';

const start = new Date('2026-12-31T23:00:00Z'); // 1 January, 00:00 Paris.
const quotaReset = new Date('2027-01-01T00:00:00Z');
const lastSecond = new Date('2027-01-02T22:59:59Z');
const stop = new Date('2027-01-02T23:00:00Z');
const bridgedIds = new Set([
  'ecd5e689-e6ba-4757-a2ad-e9b34b498b09',
  '778b6502-d519-4634-9511-fca22b96a321',
  'a0fb1e3a-ddd2-4319-b517-436934bfab1a',
  'cedb146c-5242-433a-a33f-6e6a185069a2',
  '06c190f8-efa7-4b19-bb03-09aa9622508f',
  '3354417a-2e2b-4d6f-a21f-3d47e0d68c93',
  'cab4557d-2f35-44cb-b7ca-843a79ce6011',
]);

test('only the explicit permanent entries bridge the Paris cutoff', () => {
  const before = emergencyListings(undefined, new Date(start.getTime() - 1000));
  const during = emergencyListings(undefined, start);
  const undated = during.filter(row => row.date === undefined);
  assert.deepEqual(new Set(undated.map(row => row.id)), bridgedIds);
  assert(during.every(row => before.some(previous => previous.id === row.id)));
  assert.deepEqual(during, emergencyListings(undefined, quotaReset));
  assert(undated.every(row => emergencyListings(undefined, lastSecond).some(active => active.id === row.id)));
  assert(!emergencyListings(undefined, stop).some(row => bridgedIds.has(row.id)));
});

test('the sitemap includes only the canonical paths of bridged resources', () => {
  const paths = lastPublishedListingPaths(start);
  const rows = emergencyListings(undefined, start).filter(row => bridgedIds.has(row.id));
  for (const row of rows) {
    assert.deepEqual(paths.filter(path => path.split('/')[2] === row.id), [row.path]);
  }
  assert(!lastPublishedListingPaths(stop).some(path => bridgedIds.has(path.split('/')[2])));
});

test('the bridge does not restore the expired Pontault campaign or expired events', () => {
  const isPontault = (path: string) => path.includes('future-mosquee-de-pontault-combault-acquisition-du-terrain');
  assert(!lastPublishedListingPaths(start).some(isPontault));
  const eventPaths = emergencyListings('event', start);
  for (const row of eventPaths) assert(row.endDate && row.endDate >= '2027-01-01');
});
