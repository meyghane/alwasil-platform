import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGithubTransport} from './public-catalog-github-transport.mjs';
function fakeGitHub({privateRepo=true}={}) {
 let seq=2, ref='0'.repeat(40);
 const blob=new Map(), trees=new Map([['1'.repeat(40),{}]]), commits=new Map([[ref,{sha:ref,tree:{sha:'1'.repeat(40)},parent:null}]]);
 let rejectNextPatch=false;
 const hash=()=>String(seq++).padStart(40,'0');
 const reply=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{'Content-Type':'application/json'}});
 return {failNextPatch(){rejectNextPatch=true;},fetcher:async(url,init={})=>{
  const u=new URL(url),p=u.pathname.replace('/repos/owner/recovery','');
  const body=init.body?JSON.parse(init.body):{};
  if(p==='')return reply({private:privateRepo,visibility:privateRepo?'private':'public'});
  if(p==='/git/ref/heads/main')return reply({object:{sha:ref}});
  if(p.startsWith('/git/commits/')&&init.method==='GET')return reply(commits.get(p.split('/').pop()));
  if(p.startsWith('/contents/')){
   const c=commits.get(u.searchParams.get('ref')); const tree=trees.get(c?.tree.sha);const content=blob.get(tree?.[p.slice('/contents/'.length)]);
   return content?new Response(content):reply({},404);
  }
  if(p==='/git/blobs') {const sha=hash();blob.set(sha,Buffer.from(body.content,'base64'));return reply({sha});}
  if(p==='/git/trees') {const sha=hash();const tree={...trees.get(body.base_tree)};body.tree.forEach(e=>tree[e.path]=e.sha);trees.set(sha,tree);return reply({sha});}
  if(p==='/git/commits'){const sha=hash();commits.set(sha,{sha,tree:{sha:body.tree},parent:body.parents[0]});return reply({sha});}
  if(p==='/git/refs/heads/main'){
   assert.equal(body.force,false);
   if(rejectNextPatch){rejectNextPatch=false;return reply({},422);}
   if(commits.get(body.sha).parent!==ref)return reply({},422);
   ref=body.sha;return reply({object:{sha:ref}});
  }
  throw Error('Unexpected mocked route '+p);
 }};
}
const candidate=(revision)=>({version:2,publishedAt:'2027-01-01T10:00:00Z',revision,rawByKey:{'institute:institut':[]},detailsById:{},nearbyByCategory:{},publicItemsById:{x:{id:'x',title:'Test',categoryPath:'/education'}},hajjPackages:[],homeMapPins:[]});
function archive(revision){const bytes=Buffer.from('ciphertext-fixture:'+revision);return {revision,bytes,sha256:createHash('sha256').update(bytes).digest('hex')};}
test('repository privacy gate, atomic current head with encrypted recovery, stale ref failure',async()=>{
 const privateApi=fakeGitHub();
 const t=createGithubTransport({repository:'owner/recovery',token:'fake',fetcher:privateApi.fetcher});
 assert.equal(await t.getHead(),null);
 const h=await t.publish(candidate('1'),{privateArchive:archive('1')});
 assert.equal(h.revision,'1');
 assert.equal((await t.getRecovery()).sha256,archive('1').sha256);
 await assert.rejects(t.publish(candidate('2'),{expectedHeadSha:null,privateArchive:archive('2')}),/Head changed/);
 privateApi.failNextPatch();
 await assert.rejects(t.publish(candidate('2'),{expectedHeadSha:h.sha256,privateArchive:archive('2')}),/422/);
 assert.equal((await t.getHead()).revision,'1');
 assert.equal((await t.getRecovery()).revision,'1');
 const second=await t.publish(candidate('2'),{expectedHeadSha:h.sha256,privateArchive:archive('2')});
 assert.equal(second.revision,'2');
 assert.equal((await t.getRecovery()).revision,'2');
 const publicApi=fakeGitHub({privateRepo:false});
 const unsafe=createGithubTransport({repository:'owner/recovery',token:'fake',fetcher:publicApi.fetcher});
 await assert.rejects(unsafe.publish(candidate('1'),{}),/non-private/);
});
