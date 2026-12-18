import test from 'node:test';
import assert from 'node:assert/strict';
import { searchEntries } from '../src/lib/site-search';

const kid = { title: 'KidNoor Global Online Academy : cours de Coran en ligne', path: '/fiches/188da733-6777-45bd-951b-7a825c5ca12a/kidnoor-global-online-academy-cours-de-coran-en-ligne', context: 'Apprentissage' };
const mosque = { title: 'Mosquée An-Noor', path: '/fiches/two/mosquee-an-noor', context: 'Lieux de prière · Créteil' };

test('Noor finds the user’s actual KidNoor example by a substring', () => {
  assert.ok(searchEntries([kid, mosque], 'Noor').includes(kid));
  assert.deepEqual(searchEntries([mosque, kid], 'kid noor'), [kid]);
});
test('accents, word order, and context', () => {
  assert.deepEqual(searchEntries([kid, mosque], 'creteil mosquee'), [mosque]);
});
test('unique internal links only, with bounded output', () => {
  assert.deepEqual(searchEntries([kid, kid, { ...kid, path: '//outside.fr' }, mosque], 'kidnoor', 1), [kid]);
  assert.deepEqual(searchEntries([kid], 'n'), []);
});
