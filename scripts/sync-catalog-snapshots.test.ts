import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildCatalogProjection,RAW_KEYS,type SourceRow} from '../src/lib/catalog-source-projections';
import {localPrivateStore,syncCatalogue,mergeChangedRows} from './sync-catalog-snapshots';
import {validateCandidate} from './public-catalog-publisher.mjs';

const id='11111111-1111-4111-8111-111111111111';
const id2='22222222-2222-4222-8222-222222222222';
const description='Une conférence ouverte aux familles et adultes avec informations vérifiées et accès public pour toute la communauté.';
const now=new Date('2029-01-01T10:00:00Z');
function event(overrides:Partial<SourceRow>={}): SourceRow {
 return {id,category:'event',status:'approved',isSpam:false,title:'Conférence de janvier',description,city:'Paris',department:'75',sourceUrl:'https://mosquee-paris.fr/agenda',dateStart:new Date('2029-02-01T10:00:00Z'),dateEnd:null,updatedAt:now,lastVerifiedAt:now,metadata:{subType:'event',raw:{title:'Conférence de janvier',description,date:'2029-02-01',location:'Salle de conférence',organizer:'Mosquée',registrationUrl:'https://mosquee-paris.fr/inscription',category:'conference',format:'presentiel',tags:['conférence'],internal:'never publish',extraPrivateField:'also forbidden'},futureMap:{status:'verified',latitude:48.8,longitude:2.3,precision:'address',address:'Rue de Paris'}},...overrides};
}
function databaseRow(row:SourceRow) {
 return {id:row.id,status:row.status,category:row.category,is_spam:row.isSpam,title:row.title,description:row.description,city:row.city,department:row.department,source_url:row.sourceUrl,date_start:row.dateStart?.toISOString(),date_end:row.dateEnd?.toISOString(),updated_at:row.updatedAt.toISOString(),last_verified_at:row.lastVerifiedAt?.toISOString(),metadata:row.metadata};
}
test('all surfaces contain the same public event, expiry and rejection remove everywhere',()=>{
 const x=event(); const hidden=event({id:id2,status:'pending'});
 const p=buildCatalogProjection([x,hidden],[],'1',now);
 assert.deepEqual(Object.keys(p.rawByKey).sort(),[...RAW_KEYS].sort());
 assert.equal(p.rawByKey['event:event'].length,1);
 assert.equal(p.rawByKey['event:event'][0].title,x.title);
 assert.equal(p.detailsById[id].categoryPath,'/events');
 assert.equal(p.detailsById[id].date,'2029-02-01');
 assert.equal(p.homeMapPins[0].itemId,id);
 assert.equal(p.nearbyByCategory.event[id].lat,48.8);
 assert.deepEqual(Object.keys(p.publicItemsById),[id]);
 assert.equal(JSON.stringify(p).includes('never publish'),false);
 assert.equal(JSON.stringify(p).includes('extraPrivateField'),false);
 validateCandidate(JSON.parse(JSON.stringify(p)));
 const expired=buildCatalogProjection([x],[],'2',new Date('2029-02-02T10:00:00Z'));
 assert.equal(expired.rawByKey['event:event'].length,0);
 assert.deepEqual(expired.detailsById,{});
 assert.deepEqual(expired.publicItemsById,{});
 assert.deepEqual(expired.homeMapPins,[]);
 const withdrawn=buildCatalogProjection([event({status:'rejected'})],[],'3',now);
 assert.deepEqual(withdrawn.publicItemsById,{});
});
test('sync reads full batch only on revision changes; private all-status SQLite stays aligned; public removal is reflected',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'catalog-private-test-'));
 try{
  let rev='1',batchCount=0;let rows=[databaseRow(event()),databaseRow(event({id:id2,status:'pending'}))];
  const source={revision:async()=>rev,batch:async()=>{batchCount++;return {revision:rev,rows,partners:[]};}};
  const privateStore=localPrivateStore(dir);
  let head:{revision:string,sha256:string}|null=null;
  let latest:ReturnType<typeof buildCatalogProjection>|undefined;
  const publicStore={getHead:async()=>head,publish:async(p:ReturnType<typeof buildCatalogProjection>)=>{latest=p;head={revision:p.revision,sha256:'fake'};return head;}};
  assert.equal((await syncCatalogue(source,privateStore,publicStore,1)).status,'synchronized');
  assert.equal(latest?.publicItemsById[id].id,id);
  assert.equal(await privateStore.getHead().then(h=>h?.revision),'1');
  assert.equal((await syncCatalogue(source,privateStore,publicStore,1)).status,'unchanged');
  assert.equal(batchCount,1);
  rev='2';rows=[databaseRow(event({status:'rejected'})),databaseRow(event({id:id2,title:'Updated public item'}))];
  assert.equal((await syncCatalogue(source,privateStore,publicStore,1)).status,'synchronized');
  assert.equal(latest?.publicItemsById[id],undefined);
  assert.equal(latest?.publicItemsById[id2].title,'Updated public item');
  assert.equal(await privateStore.getHead().then(h=>h?.revision),'2');
  assert.equal(batchCount,2);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('encrypted recovery is restorable, authenticated, and never needs Neon for unchanged revision',async()=>{
 const sourceDir=await mkdtemp(join(tmpdir(),'catalog-source-private-'));
 const restoreDir=await mkdtemp(join(tmpdir(),'catalog-restore-private-'));
 try{
  const a=localPrivateStore(sourceDir),b=localPrivateStore(restoreDir);
  const batch={revision:'7',rows:[databaseRow(event()),databaseRow(event({id:id2,status:'pending'}))],partners:[]};
  const key=Buffer.alloc(32,5);
  await a.publish(batch);
  const archive=await a.encryptedArchive(key);
  assert.equal(archive.bytes.includes(Buffer.from('Conférence')),false);
  await assert.rejects(b.restoreEncrypted(archive,Buffer.alloc(32,6)));
  await b.restoreEncrypted(archive,key);
  assert.deepEqual(await a.getHead().then(h=>h?.revision),await b.getHead().then(h=>h?.revision));
  let batchCount=0;
  const source={revision:async()=>batch.revision,batch:async()=>{batchCount++;return batch;}};
  const store={getHead:async()=>({revision:'7',sha256:'fake'}),getRecovery:async()=>archive,publish:async()=>{throw Error('must not republish');}};
  assert.equal((await syncCatalogue(source,b,store,1,key)).status,'unchanged');
  assert.equal(batchCount,0);
 }finally{await rm(sourceDir,{recursive:true,force:true});await rm(restoreDir,{recursive:true,force:true});}
});

test('incremental journal replaces updates, inserts new rows, deletes tombstones without full read',()=>{
 const rows=mergeChangedRows([{id:'a',title:'old'},{id:'b',title:'withdraw'}],[{item_id:'a',row:{id:'a',title:'new'}},{item_id:'b',row:null},{item_id:'c',row:{id:'c',title:'new'}}]);
 assert.deepEqual(rows,[{id:'a',title:'new'},{id:'c',title:'new'}]);
 assert.throws(()=>mergeChangedRows(rows,[{item_id:null,row:null}]),/Full refresh/);
});
