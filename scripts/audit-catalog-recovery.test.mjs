import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcile, readRecoveryEntries } from './audit-catalog-recovery.mjs';
const a = '11111111-1111-1111-1111-111111111111';
const b = '22222222-2222-2222-2222-222222222222';
const p = '/fiches/' + a + '/old';
test('distinguishes renamed slug from missing record', () => {
  const r = reconcile([p], [{id:a,slug:'new'},{id:b,slug:'other'}]);
  assert.equal(r.matchedById,1); assert.equal(r.exactPaths,0);
  assert.equal(r.newRecoveryPaths.length,1); assert.equal(r.missingPaths.length,0);
});
test('rejects duplicate historical paths', () => assert.throws(() => reconcile([p,p],[])));
test('rejects malformed historical paths', () => assert.throws(() => reconcile(['bad'],[])));
test('rejects duplicate recovery IDs', () => assert.throws(() => reconcile([],[{id:a,slug:'x'},{id:a,slug:'y'}])));
test('fails closed on unknown source format', () => assert.throws(() => readRecoveryEntries('bad')));
