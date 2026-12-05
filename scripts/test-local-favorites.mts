import test from 'node:test';
import assert from 'node:assert/strict';
import { readFavoriteIds, changeFavorite, favoritesLimit } from '../src/app/favoris/storage.ts';

const id = 'c3d8c522-59b9-4a2a-a32d-5b075189c931';
const other = 'fc941dfa-59b9-4a2a-a32d-5b075189c931';
test('storage only accepts unique normalized ids', () => {
  assert.deepEqual(readFavoriteIds(JSON.stringify([id, id.toUpperCase(), other, { title: 'private' }, '/../', null])), [id, other]);
  assert.deepEqual(readFavoriteIds('{bad'), []);
  assert.deepEqual(readFavoriteIds(JSON.stringify(id)), []);
});
test('adding twice and removing a favorite are idempotent', () => {
  assert.deepEqual(changeFavorite([id], id, true), [id]);
  assert.deepEqual(changeFavorite([id], other, true), [other, id]);
  assert.deepEqual(changeFavorite([id, other], id, false), [other]);
  assert.deepEqual(changeFavorite([id], '../admin', true), [id]);
});
test('a malicious or overly long stored list is bounded', () => {
  const ids = Array.from({ length: 60 }, (_, i) => i.toString(16).padStart(8, '0') + '-0000-0000-0000-000000000000');
  assert.equal(readFavoriteIds(JSON.stringify(ids)).length, favoritesLimit);
  assert.equal(changeFavorite(ids.slice(0, favoritesLimit), id, true).length, favoritesLimit);
});
