import { test } from 'node:test';
import assert from 'node:assert/strict';
import { communeOptions, communeQuery } from '../src/lib/commune-search';
import { distanceKm } from '../src/lib/nearby';

test('city names and postcodes, not free-form addresses', () => {
 assert.equal(communeQuery('  Choisy-le-Roi '), 'Choisy-le-Roi');
 assert.equal(communeQuery('  L’Haÿ-les-Roses '), 'L’Haÿ-les-Roses');
 assert.equal(communeQuery('94600'), '94600');
 for (const value of ['C', 'https://example.test', '12 rue Victor Hugo', '<script>', '0'.repeat(61)]) assert.equal(communeQuery(value), null);
});

test('same-name communes remain distinguishable; invalid points ignored', () => {
 const make = (code: string, dept: string, xy: number[]) =>
  ({ code, nom: 'Saint-Denis', codeDepartement: dept, centre: { type: 'Point', coordinates: xy } });
 const options = communeOptions([make('93066', '93', [2.35, 48.93]), make('97411', '974', [55.45, -20.88]),
  make('93066', '93', [2, 48]), make('95000', '95', [2, 500]), null]);
 assert.deepEqual(options.map(x => x.label), ['Saint-Denis (93)', 'Saint-Denis (974)']);
 const origin = options[0].center;
 assert.ok(distanceKm(origin, { lat: 48.94, lng: 2.35 }) < distanceKm(origin, { lat: 48.99, lng: 2.35 }));
});
