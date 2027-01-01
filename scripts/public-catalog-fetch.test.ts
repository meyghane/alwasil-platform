import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fetchPublicCatalog} from '../src/lib/public-catalog-fetch';

const root=new URL('https://catalog.invalid/');
const headers={Authorization:'Bearer synthetic'};
const keys=['event:event','institute:institut','library:librairie','pool:piscine','health:psy','health:hijama','health:medical','health:roqya','justice:legal_resource','solidarity:cagnotte','solidarity:initiative','solidarity:visite_malade','solidarity:voyage_humanitaire','solidarity:association','hajj:agence'];
const publishedAt='2027-01-01T10:00:00Z';
function fixture(revision:string,visible:string[]){
 const rawByKey=Object.fromEntries(keys.map(k=>[k,k==='event:event'?visible.map(id=>({id})):[]]));
 const publicItemsById=Object.fromEntries(visible.map(id=>[id,{id,title:id,categoryPath:'/events'}]));
 const bytes=Buffer.from(JSON.stringify({version:2,revision,publishedAt,rawByKey,hajjPackages:[],detailsById:{},homeMapPins:[],nearbyByCategory:{},publicItemsById}));
 const sha256=createHash('sha256').update(bytes).digest('hex');
 return {bytes,head:{version:2,revision,publishedAt,sha256,path:'snapshots/'+sha256+'.json',byteLength:bytes.length}};
}
const a=fixture('1',['retired']),b=fixture('2',['replacement']),c=fixture('3',['third']);
function scripted(responses:Response[]){
 const calls:string[]=[];
 const fetcher:typeof fetch=async(url,init)=>{calls.push(String(url));assert.equal(init?.redirect,'error');assert.equal((init?.headers as Record<string,string>).Authorization,'Bearer synthetic');assert.ok(responses.length);return responses.shift()!;};
 return {calls,fetcher};
}
const head=(x:typeof a)=>Response.json(x.head);
const payload=(x:typeof a)=>new Response(x.bytes);
const missing=()=>new Response(null,{status:404});
test('read uses exact fresh revision; withdrawal race retries and excludes retired listing',async()=>{
 const x=scripted([head(a),missing(),head(b),payload(b)]);
 const out=await fetchPublicCatalog(root,headers,x.fetcher);
 assert.equal(out.revision,'2');assert.equal(out.publicItemsById.retired,undefined);assert.ok(out.publicItemsById.replacement);
 assert.deepEqual(x.calls,[root.href+'head.json',root.href+a.head.path,root.href+'head.json',root.href+b.head.path]);
});
test('404 with same or older revision fails without stale fallback',async()=>{
 for(const next of [b,a]){
  const x=scripted([head(b),missing(),head(next)]);
  await assert.rejects(fetchPublicCatalog(root,headers,x.fetcher),/unavailable/);assert.equal(x.calls.length,3);
 }
});
test('corrupt data or upstream outage does not retry',async()=>{
 for(const result of [new Response('tampered'),new Response(null,{status:503}),new Response(null,{status:401})]){
  const x=scripted([head(a),result]);await assert.rejects(fetchPublicCatalog(root,headers,x.fetcher));assert.equal(x.calls.length,2);
 }
});
test('bounded retry never loops when successive withdrawals race',async()=>{
 const x=scripted([head(a),missing(),head(b),missing(),head(c),missing()]);
 await assert.rejects(fetchPublicCatalog(root,headers,x.fetcher),/unavailable/);assert.equal(x.calls.length,6);
});
test('malformed head and path cannot redirect credentials',async()=>{
 for(const bad of [{...a.head,path:'https://other.invalid/private'},{...a.head,revision:'not-numeric'}]){
  const x=scripted([Response.json(bad)]);await assert.rejects(fetchPublicCatalog(root,headers,x.fetcher),/Invalid public catalog head/);assert.equal(x.calls.length,1);
 }
});
