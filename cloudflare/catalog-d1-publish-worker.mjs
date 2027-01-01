import {authorised,json,sha,hex,revision,headOk,recoveryOk,current,chunkTable,fetchChunk,verifyManifestRows,CHUNK_BYTES,MAX_BYTES,countFor} from './catalog-d1-common.mjs';
function database(env,kind){return kind==='public'?env.PUBLIC_CATALOG_DB:env.PRIVATE_RECOVERY_DB;}
function parseStage(path){
 const m=path.match(/^\/stage\/(public|recovery)\/([a-f0-9]{64})\/(0|[1-9][0-9]{0,2})$/);
 if(!m||Number(m[3])>=countFor(MAX_BYTES))return null;
 return {kind:m[1],digest:m[2],idx:Number(m[3])};
}
export default {async scheduled(_controller,env,ctx){
 // Optional free cron reconciliation, independent of GitHub or the laptop.
 if(typeof env.CATALOG_SYNC_TRIGGER_TOKEN!=='string'||env.CATALOG_SYNC_TRIGGER_TOKEN.length<32||!env.CATALOG_SYNC_ENDPOINT)return;
 const url=new URL(env.CATALOG_SYNC_ENDPOINT);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/api/cron/catalog-sync')return;
 ctx.waitUntil((async()=>{const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+env.CATALOG_SYNC_TRIGGER_TOKEN},redirect:'error'});if(!r.ok)throw Error('Catalogue reconciliation pending');})());
},async fetch(request,env){
 try{
  if(!authorised(request,env.CATALOG_WRITE_TOKEN))return json({error:'unauthorised'},401);
  const path=new URL(request.url).pathname,db=env.PUBLIC_CATALOG_DB;
  if(request.method==='GET'&&(path==='/head.json'||path==='/recovery.json')){
   const row=await current(db);if(!row)return json({error:'not found'},404);
   const h=JSON.parse(row.public_manifest),r=JSON.parse(row.recovery_manifest);
   if(!headOk(h)||!recoveryOk(r,h)||row.public_sha256!==h.sha256||row.recovery_sha256!==r.sha256||row.revision!==h.revision)return json({error:'invalid manifest'},503);
   return json(path==='/head.json'?h:r);
  }
  const stage=parseStage(path);
  if(stage){
   const {kind,digest,idx}=stage,storage=database(env,kind);
   if(request.method==='PUT'){
    const declared=Number(request.headers.get('content-length')),claimed=request.headers.get('x-chunk-sha256');
    if(!Number.isInteger(declared)||declared<1||declared>CHUNK_BYTES||!hex(claimed))return json({error:'invalid chunk'},400);
    const bytes=await request.arrayBuffer();
    if(bytes.byteLength!==declared||await sha(bytes)!==claimed)return json({error:'digest mismatch'},400);
    if(kind==='recovery'&&idx===0&&new TextDecoder().decode(bytes.slice(0,4))!=='AWS1')return json({error:'encrypted recovery required'},400);
    await storage.prepare('INSERT OR IGNORE INTO '+chunkTable(kind)+'(sha256,idx,chunk_sha256,byte_length,data) VALUES(?,?,?,?,?)').bind(digest,idx,claimed,declared,bytes).run();
    const meta=await storage.prepare('SELECT chunk_sha256,byte_length FROM '+chunkTable(kind)+' WHERE sha256=? AND idx=?').bind(digest,idx).first();
    if(meta?.chunk_sha256!==claimed||meta.byte_length!==declared)return json({error:'immutable conflict'},409);
    return json({sha256:claimed,byteLength:declared});
   }
   if(request.method==='GET'){
    const c=await fetchChunk(storage,kind,digest,idx);if(!c)return json({error:'not found'},404);
    return new Response(c.bytes,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'no-store','X-Chunk-Sha256':c.sha256,'Content-Length':String(c.bytes.byteLength)}});
   }
   return json({error:'method'},405);
  }
  if(path==='/prune'&&request.method==='POST'){
   const row=await current(db);if(!row)return json({error:'no current head'},409);
   const cutoff=Math.floor(Date.now()/1000)-172800;
   // A concurrent commit can only promote chunks verified less than 24h old.
   // Deleting noncurrent chunks older than 48h cannot delete its new target.
   // The current recovery digest is kept even if it is older.
   const publicDelete=await db.prepare('DELETE FROM catalog_public_chunks WHERE created_at<? AND sha256<>(SELECT public_sha256 FROM catalog_head WHERE singleton=1)').bind(cutoff).run();
   const privateDelete=await env.PRIVATE_RECOVERY_DB.prepare('DELETE FROM catalog_recovery_chunks WHERE created_at<? AND sha256<>?').bind(cutoff,row.recovery_sha256).run();
   return json({publicRemoved:publicDelete.meta?.changes??0,recoveryRemoved:privateDelete.meta?.changes??0});
  }
  if(path==='/commit'&&request.method==='POST'){
   const size=Number(request.headers.get('content-length'));if(!Number.isInteger(size)||size<1||size>8192)return json({error:'invalid manifest request'},400);
   const body=await request.json(),h=body?.head,r=body?.recovery,expected=body?.expectedHeadSha;
   if(!headOk(h)||!recoveryOk(r,h)||(expected!==null&&!hex(expected)))return json({error:'invalid manifest'},400);
   // Trusted scoped producer has already re-read every byte and checked both
   // SHA256 values. The binding independently checks complete contiguous rows
   // and length; all chunks are immutable. Reader verifies the full SHA again.
   if(!await verifyManifestRows(db,'public',h.sha256,h.byteLength)||!await verifyManifestRows(env.PRIVATE_RECOVERY_DB,'recovery',r.sha256,r.byteLength))return json({error:'incomplete staging'},409);
   const values=[h.revision,h.sha256,JSON.stringify(h),r.sha256,JSON.stringify(r)];
   const result=expected===null?
    await db.prepare('INSERT OR IGNORE INTO catalog_head(singleton,revision,public_sha256,public_manifest,recovery_sha256,recovery_manifest) VALUES(1,?,?,?,?,?)').bind(...values).run():
    await db.prepare('UPDATE catalog_head SET revision=?,public_sha256=?,public_manifest=?,recovery_sha256=?,recovery_manifest=? WHERE singleton=1 AND public_sha256=? AND (length(revision)<length(?) OR (length(revision)=length(?) AND revision<?))').bind(...values,expected,h.revision,h.revision,h.revision).run();
   if(result.meta?.changes!==1)return json({error:'head changed'},409);
   return json(h);
  }
  return json({error:'not found'},404);
 }catch{return json({error:'storage unavailable'},503);}
}};

