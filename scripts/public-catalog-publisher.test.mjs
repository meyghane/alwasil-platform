import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validateCandidate,publishCandidate} from './public-catalog-publisher.mjs';
function sample(revision='1'){return {version:2,publishedAt:'2027-01-01T10:00:00Z',revision,rawByKey:{'institute:institut':[{id:'x',name:'Test'}]},detailsById:{x:{id:'x'}},nearbyByCategory:{},publicItemsById:{x:{id:'x',title:'Test',categoryPath:'/education'}},hajjPackages:[],homeMapPins:[]};}
test('candidate rejects leaked fields, wrong version and duplicates',()=>{
 assert.throws(()=>validateCandidate({...sample(),version:1}));
 const x=sample(); x.detailsById.x.internal='private'; assert.throws(()=>validateCandidate(x),/Forbidden/);
 const y=sample(); y.rawByKey['institute:institut'].push({id:'x'}); assert.throws(()=>validateCandidate(y),/Duplicate/);
 const z=sample(); z.detailsById.x.url='https://example.test/?access_token=secret'; assert.throws(()=>validateCandidate(z),/Unsafe/);
 assert.throws(()=>validateCandidate(sample(),{minimumItems:2}),/minimum/);
});
test('atomic head, idempotency, stale CAS, stale revision, readback',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'catalog-test-'));
 try {
  const a=await publishCandidate(sample(),{directory}); 
  assert.equal(a.revision,'1');
  assert.deepEqual(JSON.parse(await readFile(join(directory,'head.json'))),a);
  assert.deepEqual(await publishCandidate(sample(),{directory,expectedHeadSha:a.sha256}),a);
  await assert.rejects(publishCandidate(sample('2'),{directory}),/Head changed/);
  const b=await publishCandidate(sample('2'),{directory,expectedHeadSha:a.sha256});
  await assert.rejects(publishCandidate(sample('1'),{directory,expectedHeadSha:b.sha256}),/Stale/);
  assert.deepEqual(JSON.parse(await readFile(join(directory,'head.json'))),b);
  assert.deepEqual(JSON.parse(await readFile(join(directory,a.path))),sample());
  await writeFile(join(directory,b.path),'corrupted');
  await assert.rejects(publishCandidate(sample('3'),{directory,expectedHeadSha:b.sha256}),/mismatch/);
 }finally{await rm(directory,{recursive:true,force:true});}
});
