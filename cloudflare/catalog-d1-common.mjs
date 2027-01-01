// Cloudflare Workers binding-compatible, no API-account token in runtime.
export const CHUNK_BYTES=131072;
export const MAX_BYTES=24*1024*1024;
export const hex=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
export const revision=value=>typeof value==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(value);
export const lengthOk=value=>Number.isSafeInteger(value)&&value>=1&&value<=MAX_BYTES;
export const countFor=n=>Math.ceil(n/CHUNK_BYTES);
export const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function authorised(request,token){
 if(typeof token!=='string'||token.length<32)return false;
 const a=request.headers.get('authorization')??'',b='Bearer '+token;
 if(a.length!==b.length)return false;
 let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
 return diff===0;
}
export async function sha(bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
export function headOk(h){
 return h&&h.version===2&&revision(h.revision)&&hex(h.sha256)&&h.path==='snapshots/'+h.sha256+'.json'&&lengthOk(h.byteLength)&&typeof h.publishedAt==='string'&&Number.isFinite(Date.parse(h.publishedAt))&&Object.keys(h).every(k=>['version','revision','sha256','path','byteLength','publishedAt'].includes(k));
}
export function recoveryOk(r,h){
 return r&&revision(r.revision)&&r.revision===h.revision&&hex(r.sha256)&&lengthOk(r.byteLength)&&Object.keys(r).every(k=>['revision','sha256','byteLength'].includes(k));
}
export async function current(db){
 return db.prepare('SELECT revision,public_sha256,public_manifest,recovery_sha256,recovery_manifest FROM catalog_head WHERE singleton=1').first();
}
export async function publicHead(db){
 const row=await db.prepare('SELECT public_manifest FROM catalog_head WHERE singleton=1').first();
 if(!row)return null;
 const h=JSON.parse(row.public_manifest);if(!headOk(h))throw Error('Invalid public manifest');return h;
}
export function chunkTable(kind){if(kind==='public')return 'catalog_public_chunks';if(kind==='recovery')return 'catalog_recovery_chunks';throw Error('Invalid chunk kind');}
export function chunkBytes(value){return value instanceof ArrayBuffer?new Uint8Array(value):Uint8Array.from(value);}
export async function fetchChunk(db,kind,digest,idx){
 const row=await db.prepare('SELECT chunk_sha256,byte_length,data FROM '+chunkTable(kind)+' WHERE sha256=? AND idx=?').bind(digest,idx).first();
 if(!row)return null;
 const bytes=chunkBytes(row.data);
 if(bytes.byteLength!==row.byte_length||!hex(row.chunk_sha256))throw Error('Invalid immutable chunk');
 return {bytes,sha256:row.chunk_sha256};
}
export async function verifyManifestRows(db,kind,digest,byteLength){
 const row=await db.prepare('SELECT count(*) n,sum(byte_length) bytes,min(idx) first,max(idx) last,min(created_at) oldest FROM '+chunkTable(kind)+' WHERE sha256=?').bind(digest).first();
 const n=countFor(byteLength);
 return row?.n===n&&row.bytes===byteLength&&row.first===0&&row.last===n-1&&row.oldest>=Math.floor(Date.now()/1000)-86400;
}

