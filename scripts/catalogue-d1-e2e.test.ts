import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {syncCatalogue,localPrivateStore,mergeChangedRows} from './sync-catalog-snapshots';
import {createD1Transport} from './public-catalog-d1-transport.mjs';
import readWorker from '../cloudflare/catalog-d1-read-worker.mjs';
import writeWorker from '../cloudflare/catalog-d1-publish-worker.mjs';
import {validatePublicCatalog,validHead} from '../src/lib/public-catalog-contract';
import {POST} from '../src/app/api/cron/catalog-sync/route';

const readToken='R'.repeat(43),writeToken='W'.repeat(43);
function binding(schema:string){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL(schema,import.meta.url),'utf8'));
 return {db,prepare(query:string){const stmt=db.prepare(query);let params:Parameters<typeof stmt.get>=[];return {
 bind(...values:unknown[]){params=values.map(v=>v instanceof ArrayBuffer?Buffer.from(v):v) as Parameters<typeof stmt.get>;return this;},
 async first(){return stmt.get(...params)??null;},
 async run(){return {meta:{changes:Number(stmt.run(...params).changes)}};}
 };}};
}
const id='11111111-1111-4111-8111-111111111111',id2='22222222-2222-4222-8222-222222222222';
function row(id:string,status:string,title:string){
 const description='Un événement de test avec une description suffisamment complète pour être considéré et vérifié.';
 return {id,status,category:'event',title,description,city:'Paris',department:'75',source_url:'https://mosquee-paris.fr/agenda',date_start:'2030-01-15T10:00:00Z',date_end:null,updated_at:'2027-01-01T10:00:00Z',last_verified_at:'2027-01-01T10:00:00Z',is_spam:false,metadata:{subType:'event',raw:{title,description,date:'2030-01-15',location:'Salle',organizer:'Mosquée',registrationUrl:'https://mosquee-paris.fr/inscription',category:'conference',format:'presentiel',tags:['conférence'],internal:'never publicly disclose synthetic secret'}}};
}
test('D1 worker transport end to end: restore encrypted baseline after restart, then incremental publish and withdrawal',async()=>{
 const pub=binding('../cloudflare/catalog-public-schema.sql'),priv=binding('../cloudflare/catalog-private-schema.sql');
 const dir=await mkdtemp(join(tmpdir(),'d1-e2e-'));
 try{
  const readEnv={PUBLIC_CATALOG_DB:pub,CATALOG_READ_TOKEN:readToken},writeEnv={PUBLIC_CATALOG_DB:pub,PRIVATE_RECOVERY_DB:priv,CATALOG_WRITE_TOKEN:writeToken};
  const fetcher:typeof fetch=async(url,init)=>writeWorker.fetch(new Request(url,init),writeEnv);
  const transport=createD1Transport({baseUrl:'https://writer.invalid/',token:writeToken,fetcher}) as unknown as Parameters<typeof syncCatalogue>[2];
  const key=Buffer.alloc(32,8);let rev='1',full=0,delta=0;
  let rows:Record<string,unknown>[]=[row(id,'approved','Fiche visible'),row(id2,'pending','Fiche encore privée')];
  let changes:{item_id:unknown,row:unknown}[]=[];
  const source={revision:async()=>rev,batch:async(since?:string,baseline?:Record<string,unknown>[])=>{
   if(since&&baseline){delta++;assert.equal(baseline.length,2);return {revision:rev,rows:mergeChangedRows(baseline,changes),partners:[]};}
   full++;return {revision:rev,rows,partners:[]};
  }};
  const read=async()=>{const req=(path:string)=>new Request('https://reader.invalid/'+path,{headers:{Authorization:'Bearer '+readToken}});const h=await (await readWorker.fetch(req('head.json'),readEnv)).json();assert.ok(validHead(h));const bytes=Buffer.from(await (await readWorker.fetch(req(h.path),readEnv)).arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),h.sha256);return validatePublicCatalog(JSON.parse(bytes.toString()),h);};
  assert.equal((await syncCatalogue(source,localPrivateStore(join(dir,'first')),transport,1,key)).status,'synchronized');
  assert.equal(full,1);let p=await read();assert.ok(p.publicItemsById[id]);assert.equal(p.publicItemsById[id2],undefined);assert.equal(JSON.stringify(p).includes('synthetic secret'),false);
  // A fresh worker has no local files. Recover from D1, not a repeat full Neon query.
  const second=localPrivateStore(join(dir,'second'));
  assert.equal((await syncCatalogue(source,second,transport,1,key)).status,'unchanged');assert.equal(full,1);assert.equal((await second.rows())?.rows.length,2);
  rev='2';changes=[{item_id:id,row:row(id,'rejected','Fiche retirée')},{item_id:id2,row:row(id2,'approved','Fiche publiée')}];
  assert.equal((await syncCatalogue(source,localPrivateStore(join(dir,'third')),transport,1,key)).status,'synchronized');
  p=await read();assert.equal(p.publicItemsById[id],undefined);assert.equal(p.publicItemsById[id2].title,'Fiche publiée');assert.equal(full,1);assert.equal(delta,1);
  const archive=await transport.getRecovery?.();assert.ok(archive);assert.equal(archive.bytes.includes(Buffer.from('synthetic secret')),false);
 }finally{pub.db.close();priv.db.close();await rm(dir,{recursive:true,force:true});}
});
test('secured Vercel sync endpoint rejects anonymous or missing configuration without any Neon calls',async()=>{
 const keys=['CATALOG_SYNC_TRIGGER_TOKEN','CATALOG_STORAGE_PROVIDER','CATALOG_SYNC_DATABASE_URL'] as const;
 const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  process.env.CATALOG_SYNC_TRIGGER_TOKEN='T'.repeat(43);delete process.env.CATALOG_SYNC_DATABASE_URL;process.env.CATALOG_STORAGE_PROVIDER='d1';
  assert.equal((await POST(new Request('https://candidate.invalid/api/cron/catalog-sync',{method:'POST'}))).status,401);
  assert.equal((await POST(new Request('https://candidate.invalid/api/cron/catalog-sync',{method:'POST',headers:{Authorization:'Bearer '+process.env.CATALOG_SYNC_TRIGGER_TOKEN}}))).status,503);
 }finally{for(const k of keys){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}}
});

