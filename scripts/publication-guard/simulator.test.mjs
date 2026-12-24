import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicationSimulator } from './simulator.mjs';
const a='08000000-0000-4000-8000-000000000001', b='08000000-0000-4000-8000-000000000002';
const now='2026-12-18T12:00:00Z';
const req={environment:'preview',synthetic:true,expectedVersion:'sandbox-0',requestId:'synthetic-01',category:'event',
 title:'Atelier fictif',placeKey:'lieu-test',sourceKey:'agenda.example:01',startsAt:'2026-12-20T13:00:00Z',
 endsAt:'2026-12-20T15:00:00Z',sourceVerified:true,sourceConflicted:false};
const point={ publicAddressVerified:true,precision:'building',lat:48.2,lng:2.2 };
const fields={ slug:'atelier-fictif',online:false,point };
const make=(records=[])=>createPublicationSimulator({records,now});
const stage=(sim,over={},ed=fields,id=a)=>sim.stage({request:{...req,...over},candidateId:id,fields:ed});
const apply=(sim,p)=>sim.commit(p.ticket,p.public);
test('synthetic scope cannot be promoted in production',()=>{
 assert.throws(()=>createPublicationSimulator({environment:'production',now}));
 assert.throws(()=>make([{synthetic:false}]));
 assert.equal(stage(make(),{synthetic:false}).state,'blocked');
});
test('a candidate is invisible until an exact projection and receipt are published together',()=>{
 const s=make(), p=stage(s);assert.equal(p.state,'staged');assert.equal(s.read().version,'sandbox-0');
 assert.equal(s.read().receipts.length,0); assert.equal(s.read().public.sitemap.length,0);
 assert.equal(apply(s,p).state,'applied');
 const view=s.read(); assert.equal(view.version,view.public.version);assert.equal(view.receipts.length,1);
 const path='/fiches/'+a+'/atelier-fictif';
 assert.equal(view.public.rubrics.event[0].path,path);assert.equal(view.public.details[a].path,path);
 assert.deepEqual(view.public.sitemap,[path]);assert.deepEqual(view.public.map.map(x=>x.path),[path]);
});
test('a duplicate, stale projection or missing route leaves the previous version and receipt unchanged',()=>{
 const s=make(), before=s.read();const p=stage(s);
 p.public.sitemap.push(p.public.sitemap[0]);assert.equal(apply(s,p).reason,'projection-mismatch');
 assert.deepEqual(s.read(),before);
 const q=stage(s);delete q.public.details[a];assert.equal(apply(s,q).reason,'projection-mismatch');
 const r=stage(s);r.public.version='sandbox-0';assert.equal(apply(s,r).reason,'projection-mismatch');
 assert.deepEqual(s.read(),before);
});
test('only one concurrent staged version can promote, and the same request retries safely',()=>{
 const s=make(), p=stage(s),q=stage(s,{requestId:'synthetic-02',title:'Atelier alternatif',sourceKey:'agenda.example:02'},fields,b);
 assert.equal(apply(s,p).state,'applied'); assert.equal(apply(s,q).reason,'version-conflict');
 assert.equal(stage(s).reason,'already-applied');assert.equal(stage(s,{}, {...fields,online:true}).reason,'retry-conflict');
 assert.equal(s.read().receipts.length,1);
});
test('discarded or invented tickets cannot change the active version',()=>{
 const s=make(),p=stage(s);assert.equal(s.discard(p.ticket),true);
 assert.equal(apply(s,p).reason,'candidate-missing');assert.equal(s.commit({},p.public).reason,'candidate-missing');
 assert.equal(s.read().version,'sandbox-0');
});
test('a withdrawn record stays private, and expired fixtures are omitted from all public surfaces',()=>{
 const s=make([{ ...req,id:a,slug:'atelier-fictif',state:'withdrawn' },
  { ...req,id:b,title:'Terminé',sourceKey:'agenda.example:old',startsAt:'2026-12-17T13:00:00Z',endsAt:undefined,state:'approved',slug:'termine',point }]);
 assert.equal(s.read().public.sitemap.length,0);assert.deepEqual(s.read().public.map,[]);
 assert.equal(stage(s,{id:a}).reason,'protected-status');
 assert.equal(stage(s,{},fields,b).reason,'possible-duplicate');
});
test('solidarity and education have consistent details; unverified and online pins are withheld',()=>{
 for (const cat of ['solidarity','institute']) {
   for(const ed of [{...fields,online:true},{...fields,point:{...point,publicAddressVerified:false}}]){
    const s=make(),p=stage(s,{category:cat,startsAt:undefined,endsAt:undefined},ed);
    assert.equal(apply(s,p).state,'applied');assert.equal(s.read().public.rubrics[cat][0].id,a);
    assert.equal(s.read().public.details[a].id,a);assert.equal(s.read().public.map.length,0);
   }
 }
});
test('date-only Omra stays a rubric card with no invented detail, map pin, or sitemap entry',()=>{
 const s=make();const p=stage(s,{category:'omra',startsAt:'2027-01-05',endsAt:'2027-01-10',timeZone:'Europe/Paris'},fields);
 assert.equal(apply(s,p).state,'applied');const view=s.read().public;
 assert.deepEqual(view.rubrics.omra,[{id:a,title:req.title}]);assert.deepEqual(view.details,{});
 assert.deepEqual(view.map,[]);assert.deepEqual(view.sitemap,[]);
});
test('editing preserves the original public link and rejects a slug change',()=>{
 const s=make();assert.equal(apply(s,stage(s)).state,'applied');
 const r={id:a,expectedVersion:'sandbox-1',requestId:'synthetic-02',title:'Atelier corrigé'};
 assert.equal(stage(s,r,{...fields,slug:'autre-url'}).reason,'canonical-change');
 assert.equal(apply(s,stage(s,r)).state,'applied');
 assert.equal(s.read().public.details[a].path,'/fiches/'+a+'/atelier-fictif');
});
