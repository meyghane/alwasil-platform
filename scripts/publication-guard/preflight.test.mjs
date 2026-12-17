import test from 'node:test';
import assert from 'node:assert/strict';
import { planPublication, verifyPublication } from './preflight.mjs';

const id = '07000000-0000-4000-8000-000000000001';
const other = '07000000-0000-4000-8000-000000000002';
const now = '2026-12-17T13:00:00Z';
const req = { category:'event', title:'Atelier à Massy', placeKey:'venue-01', startsAt:'2026-12-20T14:00:00+01:00',
  endsAt:'2026-12-20T16:00:00+01:00', contentHash:'a'.repeat(64), sourceKey:'agenda.example:abc',
  requestId:'synthetic-01', expectedVersion:'v7', environment:'preview', synthetic:true,
  sourceVerified:true, sourceConflicted:false };
const old = { ...req, id, state:'approved' };
const cat = { environment:'preview', synthetic:true, version:'v7', complete:true, records:[] };
const plan = (r = {}, c = {}, receipts = [], environment = 'preview') => planPublication({
  now, environment, request:{ ...req, ...r }, catalog:{ ...cat, ...c }, receipts
});
test('a genuinely new verified request allows one write', () => assert.equal(plan().reason, 'create-once'));
test('an exact existing UUID updates in place, not into a duplicate', () => {
  const result = plan({ id },{ records:[old] });
  assert.equal(result.reason,'update-in-place');
  assert.equal(result.targetId,id);
});
test('normalized identity catches a likely duplicate even if source keys differ', () => {
  const result = plan({ title:'ATELIER A MASSY !', startsAt:'2026-12-20T13:00:00Z', sourceKey:'other.example:abc' },{ records:[old] });
  assert.equal(result.reason,'possible-duplicate');
  assert.deepEqual(result.matches,[id]);
});
test('same title and location at a different time with a different source is not collapsed', () => {
  assert.equal(plan({ startsAt:'2026-12-20T14:30:00Z', sourceKey:'other.example:def' },{ records:[old] }).reason,'create-once');
});
test('unknown or withdrawn targets cannot be recreated through the update path', () => {
  assert.equal(plan({ id:other },{ records:[old] }).reason,'target-missing');
  assert.equal(plan({ id },{ records:[{ ...old,state:'withdrawn' }] }).reason,'protected-status');
  assert.equal(plan({}, { records:[{ ...old,state:'withdrawn' }] }).reason,'possible-duplicate');
});
test('a stale version or an incomplete catalogue is blocked', () => {
  assert.equal(plan({}, { version:'v8' }).reason,'version-conflict');
  assert.equal(plan({}, { complete:false }).reason,'catalog-unavailable');
  assert.equal(plan({}, { records:[old,old] }).reason,'catalog-inconsistent');
});
test('a conflicting official source or expired event never reaches ready', () => {
  assert.equal(plan({ sourceConflicted:true }).reason,'source-unconfirmed');
  assert.equal(plan({ startsAt:'2026-12-16T10:00:00Z', endsAt:'2026-12-16T12:00:00Z' }).reason,'expired');
});
test('an event without a verified hour never gets a guessed identity', () => {
  assert.equal(plan({startsAt:'2026-12-20'}).reason,'identity-incomplete');
  assert.equal(plan({startsAt:'2026-12-16T10:00:00Z',endsAt:undefined}).reason,'expired');
});
test('the same applied mutation is a no-op, not a second write', () => {
  const receipts = [{ environment:'preview',requestId:req.requestId,fingerprint:plan().fingerprint }];
  assert.equal(plan({}, { version:'v8' }, receipts).reason,'already-applied');
  assert.equal(plan({ contentHash:'b'.repeat(64) },{},receipts).reason,'retry-conflict');
});
test('environments are separate and only accept their respective data class', () => {
  assert.equal(plan({ environment:'production' }).reason,'environment-mismatch');
  assert.equal(plan({ synthetic:false }).reason,'real-data-not-allowed');
  assert.equal(plan({ environment:'production' },{ environment:'production' },[],'production').reason,'synthetic-data-not-allowed');
  assert.equal(plan({ environment:'production',synthetic:false },{ environment:'production',synthetic:false },[],'production').state,'ready');
});
test('published only after three matching public surfaces', () => {
  const canonicalPath = '/fiches/'+id+'/atelier-a-massy';
  const base = { status:200, version:'v8' };
  const probes = { listing:{...base,paths:[canonicalPath]}, detail:{...base,id,canonicalPath}, sitemap:{...base,paths:[canonicalPath]} };
  assert.equal(verifyPublication({id,expectedVersion:'v8',probes}),true);
  assert.equal(verifyPublication({id,expectedVersion:'v8',probes:{...probes,detail:{...probes.detail,status:500}}}),false);
  assert.equal(verifyPublication({id,expectedVersion:'v8',probes:{...probes,sitemap:{...probes.sitemap,paths:[canonicalPath,canonicalPath]}}}),false);
  assert.equal(verifyPublication({id,expectedVersion:'v8',probes:{...probes,listing:{...probes.listing,version:'v7'}}}),false);
});
