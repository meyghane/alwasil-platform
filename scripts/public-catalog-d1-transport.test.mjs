import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createD1Transport} from './public-catalog-d1-transport.mjs';
import readWorker from '../cloudflare/catalog-d1-read-worker.mjs';
import writeWorker from '../cloudflare/catalog-d1-publish-worker.mjs';

const readToken='R'.repeat(43),writeToken='W'.repeat(43);
const sha=b=>createHash('sha256').update(b).digest('hex');
function binding(schema){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL(schema,import.meta.url),'utf8'));
 return {db,prepare(sql){const stmt=db.prepare(sql);let params=[];return {
 bind(...values){params=values.map(v=>v instanceof ArrayBuffer?Buffer.from(v):v);return this;},
 async first(){return stmt.get(...params)??null;},
 async run(){return {meta:{changes:Number(stmt.run(...params).changes)}};}
 };}};
}
const candidate=(rev)=>({version:2,publishedAt:'2027-01-01T10:00:00Z',revision:rev,rawByKey:{'institute:institut':[{id:'x',description:'synthetic data '.repeat(12000)}]},detailsById:{},nearbyByCategory:{},publicItemsById:{x:{id:'x',title:'Synthetic public example',categoryPath:'/education'}},hajjPackages:[],homeMapPins:[]});
function archive(rev){const bytes=Buffer.concat([Buffer.from('AWS1'),Buffer.alloc(270000,Number(rev))]);return {revision:rev,bytes,sha256:sha(bytes)};}
test('D1 scoped workers and transport: multi-chunk bytes, CAS, and public never serves private or old snapshots',async()=>{
 const pub=binding('../cloudflare/catalog-public-schema.sql'),priv=binding('../cloudflare/catalog-private-schema.sql');
 const readEnv={PUBLIC_CATALOG_DB:pub,CATALOG_READ_TOKEN:readToken},writeEnv={PUBLIC_CATALOG_DB:pub,PRIVATE_RECOVERY_DB:priv,CATALOG_WRITE_TOKEN:writeToken};
 const fetcher=(url,init)=>writeWorker.fetch(new Request(url,init),writeEnv);
 const transport=createD1Transport({baseUrl:'https://writer.invalid/',token:writeToken,fetcher});
 const read=path=>readWorker.fetch(new Request('https://reader.invalid/'+path,{headers:{Authorization:'Bearer '+readToken}}),readEnv);
 try{
  assert.equal(await transport.getHead(),null);
  const a=await transport.publish(candidate('1'),{privateArchive:archive('1')});
  assert.equal((await transport.getRecovery()).sha256,archive('1').sha256);
  const head=await (await read('head.json')).json();assert.deepEqual(head,a);
  const stream=await read(a.path);assert.equal(stream.status,200);const payload=Buffer.from(await stream.arrayBuffer());assert.equal(sha(payload),a.sha256);
  assert.equal((await read('recovery.json')).status,404);
  assert.equal((await read('stage/recovery/'+archive('1').sha256+'/0')).status,404);
  assert.equal((await readWorker.fetch(new Request('https://reader.invalid/head.json'),readEnv)).status,401);
  assert.equal((await writeWorker.fetch(new Request('https://writer.invalid/head.json',{headers:{Authorization:'Bearer '+readToken}}),writeEnv)).status,401);
  assert.ok(pub.db.prepare('select count(*) n from catalog_public_chunks').get().n>1);
  assert.ok(priv.db.prepare('select count(*) n from catalog_recovery_chunks').get().n>1);
  await assert.rejects(transport.publish(candidate('2'),{expectedHeadSha:null,privateArchive:archive('2')}),/Head changed/);
  const second=await transport.publish(candidate('2'),{expectedHeadSha:a.sha256,privateArchive:archive('2')});
  assert.equal((await read(a.path)).status,404);assert.equal((await read(second.path)).status,200);
  assert.equal((await transport.getRecovery()).revision,'2');
  // Age both historic and current objects; prune must preserve current.
  pub.db.exec("UPDATE catalog_public_chunks SET created_at=unixepoch()-200000");
  priv.db.exec("UPDATE catalog_recovery_chunks SET created_at=unixepoch()-200000");
  const prune=await writeWorker.fetch(new Request('https://writer.invalid/prune',{method:'POST',headers:{Authorization:'Bearer '+writeToken}}),writeEnv);
  assert.equal(prune.status,200);assert.ok((await prune.json()).publicRemoved>0);
  assert.equal((await transport.getHead()).revision,'2');
  assert.equal((await transport.getRecovery()).revision,'2');
  await assert.rejects(transport.publish(candidate('1'),{expectedHeadSha:second.sha256,privateArchive:archive('1')}),/Stale/);
  const b=Buffer.from('not encrypted'),digest=sha(b);
  const resp=await writeWorker.fetch(new Request('https://writer.invalid/stage/recovery/'+digest+'/0',{method:'PUT',body:b,headers:{Authorization:'Bearer '+writeToken,'Content-Length':String(b.length),'X-Chunk-Sha256':digest}}),writeEnv);
  assert.equal(resp.status,400);
 }finally{pub.db.close();priv.db.close();}
});

