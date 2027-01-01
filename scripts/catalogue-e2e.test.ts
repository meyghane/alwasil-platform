import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {syncCatalogue,localPrivateStore,mergeChangedRows} from './sync-catalog-snapshots';
import {synchronizeCommittedCatalogue} from '../src/lib/catalog-mutation';
import {publishCandidate} from './public-catalog-publisher.mjs';
import {validatePublicCatalog,validHead} from '../src/lib/public-catalog-contract';
test('committed insert/update/withdrawal dispatches journal worker and both on-disk recovery and public reader follow the revision',async()=>{
 const pg=new PGlite(),dir=await mkdtemp(join(tmpdir(),'catalog-e2e-'));
 try{
  await pg.exec("CREATE TABLE public.items(id uuid PRIMARY KEY,status text,category text,title text,description text,city text,department text,source_url text,date_start timestamptz,date_end timestamptz,updated_at timestamptz,last_verified_at timestamptz,is_spam boolean,metadata jsonb); CREATE TABLE public.partners(id uuid PRIMARY KEY,status text);");
  await pg.exec(await readFile(new URL('../docs/catalog-source-revision.sql',import.meta.url),'utf8'));
  const privateStore=localPrivateStore(join(dir,'private')),directory=join(dir,'public');
  const id='11111111-1111-4111-8111-111111111111', id2='22222222-2222-4222-8222-222222222222';
  const description='Un événement de test avec une description suffisamment complète pour être considéré et vérifié.';
  const date='2030-01-15';
  const add=async(id:string,title:string,status:string)=>pg.query("INSERT INTO items VALUES($1,$2,'event',$3,$4,'Paris','75','https://mosquee-paris.fr/agenda',$5,NULL,now(),now(),false,$6)",[id,status,title,description,date,JSON.stringify({subType:'event',raw:{title,description,date,location:'Salle',organizer:'Mosquée',registrationUrl:'https://mosquee-paris.fr/inscription',category:'conference',format:'presentiel',tags:['conférence'],internal:'secret de test'}})]);
  const revision=async()=>String((await pg.query('SELECT revision FROM catalog_source_revision')).rows[0].revision);
  let fullReads=0,deltaReads=0;
  const source={revision,async batch(since?:string,baseline?:Record<string,unknown>[]){
   const rev=await revision();
   if(since&&baseline){deltaReads++;const changes=(await pg.query('SELECT distinct c.item_id,to_jsonb(i) row FROM catalog_item_changes c LEFT JOIN items i ON i.id=c.item_id WHERE c.revision>$1::bigint',[since])).rows as {item_id:unknown,row:unknown}[];return {revision:rev,rows:mergeChangedRows(baseline,changes),partners:[]};}
   fullReads++;return {revision:rev,rows:(await pg.query('SELECT to_jsonb(i) row FROM items i')).rows.map(r=>r.row as Record<string,unknown>),partners:[]};
  }};
  let remoteRecovery:{revision:string,sha256:string,bytes:Buffer}|null=null;
  const publicStore={async getHead(){try{return JSON.parse(await readFile(join(directory,'head.json'),'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}},async getRecovery(){return remoteRecovery;},async publish(p:Parameters<typeof publishCandidate>[0],opts:{expectedHeadSha:string|null,minimumItems:number,privateArchive?:typeof remoteRecovery}){
   const head=await publishCandidate(p,{...opts,directory});remoteRecovery=opts.privateArchive??null;return head;
  }};
  const key=Buffer.alloc(32,9);
  const postCommit=()=>synchronizeCommittedCatalogue({readRevision:revision,dispatch:async()=>{await syncCatalogue(source,privateStore,publicStore,1,key);},getHead:publicStore.getHead,getRecovery:publicStore.getRecovery});
  const readPublic=async()=>{const h=await publicStore.getHead();assert.ok(validHead(h));const bytes=await readFile(join(directory,h.path));assert.equal(createHash('sha256').update(bytes).digest('hex'),h.sha256);return validatePublicCatalog(JSON.parse(bytes.toString()),h);};
  await add(id,'Fiche publique','approved');await add(id2,'Fiche interne','pending');
  assert.equal((await postCommit()).sync,'synchronized');let p=await readPublic();
  assert.ok(p.publicItemsById[id]);assert.equal(p.publicItemsById[id2],undefined);assert.equal(JSON.stringify(p).includes('secret de test'),false);
  assert.equal((await privateStore.rows())?.rows.length,2);
  await pg.query("UPDATE items SET title='Fiche éditée',metadata=jsonb_set(metadata,'{raw,title}','\"Fiche éditée\"') WHERE id=$1",[id]);
  await pg.query("UPDATE items SET status='approved' WHERE id=$1",[id2]);
  assert.equal((await postCommit()).sync,'synchronized');p=await readPublic();assert.equal(p.publicItemsById[id].title,'Fiche éditée');assert.ok(p.publicItemsById[id2]);
  await pg.query("UPDATE items SET status='rejected' WHERE id=$1",[id]);
  assert.equal((await postCommit()).sync,'synchronized');p=await readPublic();assert.equal(p.publicItemsById[id],undefined);assert.equal(p.detailsById[id],undefined);
  assert.equal(p.rawByKey['event:event'].some(r=>r.id===id),false);assert.equal((await privateStore.rows())?.rows.length,2);
  assert.equal(fullReads,1);assert.equal(deltaReads,2);
 }finally{await pg.close();await rm(dir,{recursive:true,force:true});}
});

