import test from 'node:test';
import assert from 'node:assert/strict';
import {validHead,validatePublicCatalog,type Head} from '../src/lib/public-catalog-contract';
const hash='a'.repeat(64);
const head:Head={version:2,sha256:hash,publishedAt:'2027-01-01T10:00:00Z',revision:'r1',path:'snapshots/'+hash+'.json',byteLength:100};
const groups=['event:event','institute:institut','library:librairie','pool:piscine','health:psy','health:hijama','health:medical','health:roqya','justice:legal_resource','solidarity:cagnotte','solidarity:initiative','solidarity:visite_malade','solidarity:voyage_humanitaire','solidarity:association','hajj:agence'];
const catalog=()=>({version:2,publishedAt:head.publishedAt,revision:head.revision,rawByKey:Object.fromEntries(groups.map(key=>[key,[]])),hajjPackages:[],detailsById:{},publicItemsById:{},homeMapPins:[],nearbyByCategory:{}});
test('head must address the exact immutable digest',()=>{assert.equal(validHead(head),true);assert.equal(validHead({...head,path:'../head.json'}),false);assert.equal(validHead({...head,byteLength:999999999}),false)});
test('complete projections can have genuine empty categories',()=>{assert.equal(validatePublicCatalog(catalog(),head).revision,'r1')});
test('reject stale, partial, or job projections',()=>{assert.throws(()=>validatePublicCatalog({...catalog(),revision:'r0'},head));const partial=catalog();delete partial.rawByKey['event:event'];assert.throws(()=>validatePublicCatalog(partial,head));assert.throws(()=>validatePublicCatalog({...catalog(),rawByKey:{...catalog().rawByKey,'job:job_offer':[]}},head))});
test('reject removed or fabricated detail links',()=>{assert.throws(()=>validatePublicCatalog({...catalog(),detailsById:{id:{id:'id',title:'title',path:'/fiches/id/title'}}},head))});

import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
test('all public catalogue entry points have no runtime import path into Neon',()=>{
 const roots=['src/app/page.tsx','src/app/education/page.tsx','src/app/events/page.tsx','src/app/fiches/[id]/[slug]/page.tsx','src/app/hajj/page.tsx','src/app/hajj/offres/[id]/page.tsx','src/app/librairies/page.tsx','src/app/lieux-priere/page.tsx','src/app/piscines/page.tsx','src/app/sante/page.tsx','src/app/solidarity/page.tsx','src/app/sitemap.ts','src/app/api/cagnottes/route.ts','src/app/api/evenements/route.ts','src/app/api/justice/route.ts','src/app/api/mosques/route.ts','src/app/api/chat/route.ts','src/app/api/public/site-search/route.ts','src/app/api/public/items/[id]/route.ts'];
 const visited=new Set<string>();
 const traverse=(filename:string,chain:string[])=>{
  if(visited.has(filename))return;visited.add(filename);
  assert.ok(!/\/src\/db\//.test(filename),'Neon import: '+[...chain,filename].join(' -> '));
  const content=readFileSync(filename,'utf8');
  for(const match of content.matchAll(/(?:^|\n)\s*(?:import(?!\s+type\b)|export(?!\s+type\b))\s+(?:(?:[^;]*?\sfrom\s*)?)[\x27\x22]([^\x27\x22]+)[\x27\x22]/g)){
   const spec=match[1];if(!spec.startsWith('@/')&&!spec.startsWith('.'))continue;
   const base=spec.startsWith('@/')?resolve('src',spec.slice(2)):resolve(dirname(filename),spec);
   const target=[base+'.ts',base+'.tsx',base+'/index.ts',base+'/index.tsx'].find(existsSync);
   if(target)traverse(target,[...chain,filename]);
  }
 };
 roots.forEach(root=>traverse(resolve(root),[]));
});
test('a withdrawn item cannot remain in any page group or map',()=>{
 const fixture=catalog();fixture.rawByKey['event:event'].push({id:'removed'} as never);
 assert.throws(()=>validatePublicCatalog(fixture,head));
 assert.throws(()=>validatePublicCatalog({...catalog(),homeMapPins:[{itemId:'removed'}]},head));
 assert.throws(()=>validatePublicCatalog({...catalog(),nearbyByCategory:{event:{removed:{lat:48,lng:2}}}},head));
 assert.throws(()=>validatePublicCatalog({...catalog(),hajjPackages:[{id:'removed'}]},head));
});
