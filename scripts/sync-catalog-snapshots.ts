import {mkdir,rename,readFile,open,unlink,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID,createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {buildCatalogProjection,type SourceRow,type PartnerRow} from '../src/lib/catalog-source-projections';
import {neon} from '@neondatabase/serverless';
import {createGithubTransport} from './public-catalog-github-transport.mjs';
import {createD1Transport} from './public-catalog-d1-transport.mjs';

type ItemJSON = Record<string,unknown>;
type SourceBatch={revision:string,rows:ItemJSON[],partners:PartnerRow[]};
type Head={revision:string,sha256:string};
type Archive={revision:string,sha256:string,bytes:Buffer};
type Transport={getHead:()=>Promise<Head|null>,getRecovery?:()=>Promise<Archive|null>,publish:(candidate:ReturnType<typeof buildCatalogProjection>,opts:{expectedHeadSha:string|null,minimumItems:number,privateArchive?:Archive})=>Promise<Head>};
const date=(v:unknown)=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v):null;
function sourceRow(r:ItemJSON):SourceRow {
 return {id:String(r.id),category:r.category as SourceRow['category'],status:r.status as SourceRow['status'],isSpam:r.is_spam===true,title:String(r.title??''),description:r.description as string|null,city:r.city as string|null,department:r.department as string|null,sourceUrl:r.source_url as string|null,dateStart:date(r.date_start),dateEnd:date(r.date_end),updatedAt:date(r.updated_at)!,lastVerifiedAt:date(r.last_verified_at),metadata:r.metadata as SourceRow['metadata']};
}
export function mergeChangedRows(baseline:ItemJSON[],changes:{item_id:unknown,row:unknown}[]){
 if(changes.some(r=>r.item_id===null))throw Error('Full refresh required');
 const rows=new Map(baseline.map(r=>[String(r.id),r]));
 for(const change of changes){if(change.row)rows.set(String(change.item_id),change.row as ItemJSON);else rows.delete(String(change.item_id));}
 return [...rows.values()].sort((a,b)=>String(a.id).localeCompare(String(b.id)));
}
export function neonSource(url:string){
 const sql=neon(url);
 return {
  async revision(){const [r]=await sql`select revision::text as revision from public.catalog_source_revision where singleton=true`;if(!r?.revision)throw Error('Missing source revision');return String(r.revision);},
  async batch(since?:string,baseline?:ItemJSON[]):Promise<SourceBatch>{
   if(since&&baseline&&/^\d+$/.test(since)) {
    const [rev,changes,verified]=await sql.transaction([
     sql`select revision::text as revision from public.catalog_source_revision where singleton=true`,
     sql`with changed as (select distinct item_id from public.catalog_item_changes where revision>${since}::bigint)
      select changed.item_id, to_jsonb(i) as row from changed left join public.items i on i.id=changed.item_id`,
     sql`select id,status,email,source_url as "sourceUrl",verified_at as "verifiedAt" from public.partners where status='verified' order by id`
    ],{isolationLevel:'RepeatableRead',readOnly:true});
    const revision=String(rev[0]?.revision??'');
    if(!/^\d+$/.test(revision)||BigInt(revision)<BigInt(since))throw Error('Invalid delta source revision');
    // A TRUNCATE marker deliberately forces a new full consistent export.
    if(!changes.some(r=>r.item_id===null)){
     return {revision,rows:mergeChangedRows(baseline,changes as {item_id:unknown,row:unknown}[]),partners:verified.map(r=>({...r,verifiedAt:date(r.verifiedAt)} as PartnerRow))};
    }
   }
   // Neon HTTP transaction supports a single consistent repeatable-read snapshot.
   // Full all-status item read happens only on bootstrap, truncate, or repair.
   const [rev,rows,verified]=await sql.transaction([
    sql`select revision::text as revision from public.catalog_source_revision where singleton=true`,
    sql`select to_jsonb(i) as row from public.items i order by id`,
    sql`select id,status,email,source_url as "sourceUrl",verified_at as "verifiedAt" from public.partners where status='verified' order by id`
   ],{isolationLevel:'RepeatableRead',readOnly:true});
   const revision=String(rev[0]?.revision??'');
   if(!/^\d+$/.test(revision))throw Error('Invalid source revision');
   return {revision,rows:rows.map(r=>r.row as ItemJSON),partners:verified.map(r=>({...r,verifiedAt:date(r.verifiedAt)} as PartnerRow))};
  }
 };
}
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
async function writeSync(path:string,bytes:Buffer){
 const f=await open(path,'wx',0o600);try{await f.writeFile(bytes);await f.sync();}finally{await f.close();}
}
export function localPrivateStore(path:string){
 const dir=resolve(path);
 const manifest=join(dir,'private-head.json');
 return {
  async getHead(){
   try{
    const head=JSON.parse(await readFile(manifest,'utf8'));
    if(!/^\d+$/.test(head.revision)||!(/^[a-f0-9]{64}$/).test(head.sha256)||head.file!=='catalog-'+head.revision+'-'+head.sha256+'.sqlite')throw Error('Invalid private manifest');
    const p=join(dir,head.file);if(sha(await readFile(p))!==head.sha256)throw Error('Private snapshot checksum mismatch');
    return head as Head;
   }catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT'&&(e as NodeJS.ErrnoException).path===manifest)return null;throw e;}
  },
  async rows(){
   const h=await this.getHead();if(!h)return null;
   const db=new DatabaseSync(join(dir,'catalog-'+h.revision+'-'+h.sha256+'.sqlite'),{readOnly:true});
   try {return {revision:h.revision,rows:db.prepare('SELECT payload FROM items ORDER BY id').all().map(row=>JSON.parse(String(row.payload)) as ItemJSON)};}finally{db.close();}
  },
  async encryptedArchive(key:Buffer):Promise<Archive>{
   if(key.length!==32)throw Error('Recovery encryption key must be 32 bytes');
   const head=await this.getHead();if(!head)throw Error('Missing private snapshot');
   const data=await readFile(join(dir,'catalog-'+head.revision+'-'+head.sha256+'.sqlite'));
   const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
   cipher.setAAD(Buffer.from('alwasil-sqlite-v1:'+head.revision));
   const encrypted=Buffer.concat([cipher.update(data),cipher.final()]);
   const bytes=Buffer.concat([Buffer.from('AWS1'),iv,cipher.getAuthTag(),encrypted]);
   return {revision:head.revision,sha256:sha(bytes),bytes};
  },
  async restoreEncrypted(archive:Archive,key:Buffer){
   if(key.length!==32||sha(archive.bytes)!==archive.sha256||archive.bytes.subarray(0,4).toString()!=='AWS1'||!/^\d+$/.test(archive.revision))throw Error('Invalid recovery archive');
   const decipher=createDecipheriv('aes-256-gcm',key,archive.bytes.subarray(4,16));
   decipher.setAAD(Buffer.from('alwasil-sqlite-v1:'+archive.revision));decipher.setAuthTag(archive.bytes.subarray(16,32));
   const data=Buffer.concat([decipher.update(archive.bytes.subarray(32)),decipher.final()]);
   await mkdir(dir,{recursive:true,mode:0o700});
   if(((await stat(dir)).mode & 0o077)!==0)throw Error('Private snapshot directory permissions must be 0700');
   const lock=join(dir,'.private-publish.lock');const held=await open(lock,'wx',0o600);
   const tmp=join(dir,'.restore-'+randomUUID()+'.sqlite'), headTmp=join(dir,'.head-'+randomUUID()+'.tmp');
   try {
    const current=await this.getHead();
    if(current&&BigInt(current.revision)>BigInt(archive.revision))throw Error('Refuse older recovery archive');
    await writeSync(tmp,data);
    const db=new DatabaseSync(tmp,{readOnly:true});
    try{
     const info=db.prepare('SELECT revision,count,(SELECT count(*) FROM items) actual FROM snapshot_info').get();
     if(info?.revision!==archive.revision||info.count!==info.actual||db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok')throw Error('Restored SQLite failed integrity check');
    }finally{db.close();}
    const digest=sha(data), file='catalog-'+archive.revision+'-'+digest+'.sqlite';
    await rename(tmp,join(dir,file));
    await writeSync(headTmp,Buffer.from(JSON.stringify({revision:archive.revision,sha256:digest,file})+'\n'));
    await rename(headTmp,manifest);
    return {revision:archive.revision,sha256:digest};
   }finally{await unlink(tmp).catch(()=>{});await unlink(headTmp).catch(()=>{});await held.close();await unlink(lock);}
  },
  async publish(batch:SourceBatch){
   await mkdir(dir,{recursive:true,mode:0o700});
   // Fail rather than write recovery records to a shared/world-readable folder.
   if(((await stat(dir)).mode & 0o077)!==0)throw Error('Private snapshot directory permissions must be 0700');
   const lock=join(dir,'.private-publish.lock');const held=await open(lock,'wx',0o600);
   try {
   const old=await this.getHead();
   if(old&&BigInt(old.revision)>BigInt(batch.revision))throw Error('Private snapshot is newer than source');
   if(old?.revision===batch.revision)return old;
   const tmp=join(dir,'.catalog-'+randomUUID()+'.sqlite');
   const headTmp=join(dir,'.head-'+randomUUID()+'.tmp');
   const f=await open(tmp,'wx',0o600);await f.close();
   try{
    const db=new DatabaseSync(tmp);
    try {
     db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE items(id TEXT PRIMARY KEY, category TEXT NOT NULL, status TEXT NOT NULL, title TEXT NOT NULL, payload TEXT NOT NULL); CREATE INDEX items_category_status ON items(category,status); CREATE TABLE snapshot_info(revision TEXT NOT NULL, count INTEGER NOT NULL); BEGIN;');
     const insert=db.prepare('INSERT INTO items VALUES(?,?,?,?,?)');
     for(const r of batch.rows)insert.run(String(r.id),String(r.category),String(r.status),String(r.title),JSON.stringify(r));
     db.prepare('INSERT INTO snapshot_info VALUES(?,?)').run(batch.revision,batch.rows.length);
     db.exec('COMMIT;');
     const info=db.prepare('SELECT revision,count,(SELECT count(*) FROM items) actual FROM snapshot_info').get();
     if(info?.revision!==batch.revision||info.count!==info.actual||info.actual!==batch.rows.length||db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok')throw Error('Private SQLite verification failed');
    }finally{db.close();}
    const digest=sha(await readFile(tmp)); const file='catalog-'+batch.revision+'-'+digest+'.sqlite';
    await rename(tmp,join(dir,file));
    await writeSync(headTmp,Buffer.from(JSON.stringify({revision:batch.revision,sha256:digest,file})+'\n'));
    await rename(headTmp,manifest);
    return {revision:batch.revision,sha256:digest};
   }finally{await unlink(tmp).catch(()=>{});await unlink(headTmp).catch(()=>{});}
   }finally{await held.close();await unlink(lock);}
  }
 };
}

export async function syncCatalogue(source:{revision:()=>Promise<string>,batch:(since?:string,baseline?:ItemJSON[])=>Promise<SourceBatch>},privateStore:ReturnType<typeof localPrivateStore>,publicStore:Transport,minimumItems:number,recoveryKey?:Buffer){
 const [revision,internal,external]=await Promise.all([source.revision(),privateStore.getHead(),publicStore.getHead()]);
 if(recoveryKey&&external?.revision===revision){
  const archive=await publicStore.getRecovery?.();
  if(!archive||archive.revision!==revision)throw Error('Remote recovery missing for current revision; reconciliation required');
  if(internal?.revision!==revision)await privateStore.restoreEncrypted(archive,recoveryKey);
  return {status:'unchanged',revision};
 }
 if(internal?.revision===revision&&external?.revision===revision)return {status:'unchanged',revision};
 if(recoveryKey&&external&&(!internal||BigInt(internal.revision)<BigInt(external.revision))){
  const archive=await publicStore.getRecovery?.();
  if(!archive||archive.revision!==external.revision)throw Error('Missing matching baseline recovery');
  await privateStore.restoreEncrypted(archive,recoveryKey);
 }
 const baseline=await privateStore.rows();
 const batch=await source.batch(baseline?.revision,baseline?.rows);
 if(BigInt(batch.revision)<BigInt(revision))throw Error('Source revision moved backward');
 if(batch.rows.length<minimumItems)throw Error('Source count below minimum');
 if(external&&BigInt(external.revision)>BigInt(batch.revision))throw Error('Public snapshot newer than source');
 const projection=buildCatalogProjection(batch.rows.map(sourceRow),batch.partners,batch.revision);
 if(Object.keys(projection.publicItemsById).length<minimumItems)throw Error('Public count below minimum');
 await privateStore.publish(batch);
 const privateArchive=recoveryKey?await privateStore.encryptedArchive(recoveryKey):undefined;
 if(external?.revision!==batch.revision)await publicStore.publish(projection,{expectedHeadSha:external?.sha256??null,minimumItems,privateArchive});
 if(recoveryKey){
  const remote=await publicStore.getRecovery?.();
  if(remote?.revision!==batch.revision)throw Error('Remote recovery not synchronized');
 }
 const [verifiedPrivate,verifiedPublic,latestRev]=await Promise.all([privateStore.getHead(),publicStore.getHead(),source.revision()]);
 if(verifiedPrivate?.revision!==batch.revision||verifiedPublic?.revision!==batch.revision)throw Error('Snapshot copies disagree; sync pending');
 if(latestRev!==batch.revision)return {status:'pending-new-revision',revision:batch.revision};
 return {status:'synchronized',revision:batch.revision};
}

export async function runConfiguredCatalogueSync(env: NodeJS.ProcessEnv, privateDirectory?:string) {
 const databaseUrl=env.CATALOG_SYNC_DATABASE_URL || env.DATABASE_URL;
 const directory=privateDirectory || env.CATALOG_PRIVATE_DIRECTORY;
 if(!databaseUrl||!directory||!env.CATALOG_MIN_PUBLIC_ITEMS||!env.CATALOG_RECOVERY_KEY_HEX)throw Error('Missing sync configuration');
 const min=Number(env.CATALOG_MIN_PUBLIC_ITEMS);
 if(!Number.isSafeInteger(min)||min<1)throw Error('Invalid public count threshold');
 if(!/^[a-fA-F0-9]{64}$/.test(env.CATALOG_RECOVERY_KEY_HEX))throw Error('Invalid recovery encryption key');
 let publicStore:Transport;
 if(env.CATALOG_STORAGE_PROVIDER==='d1'){
  if(!env.CATALOG_D1_PUBLISH_BASE_URL||!env.CATALOG_D1_WRITE_TOKEN)throw Error('Missing D1 transport configuration');
  publicStore=createD1Transport({baseUrl:env.CATALOG_D1_PUBLISH_BASE_URL,token:env.CATALOG_D1_WRITE_TOKEN}) as unknown as Transport;
 }else{
  if(env.CATALOG_STORAGE_PROVIDER&&env.CATALOG_STORAGE_PROVIDER!=='github')throw Error('Unknown storage provider');
  if(!env.CATALOG_GITHUB_REPOSITORY||!env.CATALOG_GITHUB_WRITE_TOKEN)throw Error('Missing GitHub transport configuration');
  publicStore=createGithubTransport({repository:env.CATALOG_GITHUB_REPOSITORY,token:env.CATALOG_GITHUB_WRITE_TOKEN}) as unknown as Transport;
 }
 return syncCatalogue(neonSource(databaseUrl),localPrivateStore(directory),publicStore,min,Buffer.from(env.CATALOG_RECOVERY_KEY_HEX,'hex'));
}
if(process.argv[1]?.endsWith('sync-catalog-snapshots.ts')){
 runConfiguredCatalogueSync(process.env).then(result=>{console.log(JSON.stringify(result));if(result.status==='pending-new-revision')process.exitCode=2;}).catch(error=>{console.error('Catalogue synchronization pending:',error instanceof Error?error.message:'unknown error');process.exitCode=1;});
}
