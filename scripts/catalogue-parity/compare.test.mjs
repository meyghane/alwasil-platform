import test from 'node:test';
import {strictEqual as equal, throws} from 'node:assert';
import {compareCatalogue} from './compare.mjs';
const A = '/fiches/00000000-0000-4000-8000-000000000001/fictive-a';
const B = '/fiches/00000000-0000-4000-8000-000000000002/fictive-b';
const OLD = A.replace('fictive-a', 'old-canonical');
const ok = path => ({path, status:200, canonicalPath:path, indexable:true});
const entry = (path,state='active') => ({path,state});
const run = (projection,indexedPaths,observations=[]) => compareCatalogue({projection,indexedPaths,observations});
test('public entry self-canonical, indexable and 200 passes',()=>equal(run([entry(A)],[A],[ok(A)]).allActiveVerified,true));
test('empty projection never proves completeness',()=>equal(run([],[]).allActiveVerified,false));
test('same identifier with previous slug does not count as current URL',()=>equal(run([entry(A)],[OLD],[ok(A)]).counts['canonical-mismatch'],1));
test('aliases or duplicate index entries are flagged',()=>equal(run([entry(A)],[A,OLD,A],[ok(A)]).counts['duplicate-index'],1));
test('expired 404 nevertheless present in index is a stale index entry',()=>{
  const r=run([entry(B,'expired')],[B],[{path:B,status:404}]);equal(r.counts['inactive-indexed'],1);equal(r.counts['inactive-still-served'],undefined);
});
test('unknown indexed path is not called a withdrawal',()=>equal(run([entry(A)],[A,B],[ok(A)]).counts['unknown-indexed'],1));
test('missing expected path is separate from missing HTTP sample',()=>{
  const r=run([entry(A)],[]);equal(r.counts['missing-active'],1);equal(r.counts['unchecked-active'],1);
});
test('HTTP 200 with noindex fails verification',()=>equal(run([entry(A)],[A],[{...ok(A),indexable:false}]).counts['failed-active'],1));
test('HTTP 503 on expected path fails even with sitemap match',()=>equal(run([entry(A)],[A],[{path:A,status:503}]).counts['failed-active'],1));
test('reappearing withdrawal is reported even without index entry',()=>equal(run([entry(A,'withdrawn')],[],[ok(A)]).counts['inactive-still-served'],1));
test('duplicated source identifier refuses entire comparison',()=>throws(()=>run([entry(A),entry(OLD)],[])));
test('not a local fiche path refuses entire comparison',()=>throws(()=>run([entry(A)],['https://external.test'+A])));
