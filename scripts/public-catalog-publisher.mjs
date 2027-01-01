import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, unlink, open } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const isObject = x => Boolean(x && typeof x === 'object' && !Array.isArray(x));
const requiredObjects = ['rawByKey','detailsById','nearbyByCategory','publicItemsById'];
const requiredArrays = ['hajjPackages','homeMapPins'];
const optional = ['listings','events','locations','linksById','learningSessionsById','searchEntries','sitemapEntries'];
const allowed = new Set(['version','publishedAt','revision',...requiredObjects,...requiredArrays,...optional]);
const isRevision = x => typeof x === 'string' && /^(0|[1-9][0-9]*)$/.test(x);
const forbidden = /^(metadata|raw|private|internal|password|secret|accessToken|refreshToken|apiKey|token|paymentIntent|stripeCustomerId|ownerId|userId|emailPrivate|moderatorNotes|agentNotes|sourcePayload)$/i;
function inspect(x, location='root') {
  if (Array.isArray(x)) { x.forEach((v,i)=>inspect(v,location+'.'+i)); return; }
  if (!isObject(x)) {
    if (typeof x === 'string' && /^(https?:|postgres(?:ql)?:)/i.test(x)) {
      let u; try { u=new URL(x); } catch { throw Error('Invalid URL at '+location); }
      if (!['https:','http:'].includes(u.protocol) || u.username || u.password ||
        [...u.searchParams.keys()].some(k=>/token|secret|password|signature|api.?key|access.?key/i.test(k))) throw Error('Unsafe URL at '+location);
    }
    return;
  }
  for(const [key,val] of Object.entries(x)) {
    if (forbidden.test(key) || ['__proto__','constructor','prototype'].includes(key)) throw Error('Forbidden field at '+location+'.'+key);
    inspect(val,location+'.'+key);
  }
}
/** This validates a candidate assembled by an explicitly allowlisted projection.
 * It cannot itself certify that arbitrary free text is suitable for publication.
 */
export function validateCandidate(x, {minimumItems = 1}={}) {
  if (!isObject(x) || x.version!==2 || !isRevision(x.revision) ||
      typeof x.publishedAt!=='string' || !Number.isFinite(Date.parse(x.publishedAt)) ||
      Object.keys(x).some(k=>!allowed.has(k))) throw Error('Invalid v2 snapshot envelope');
  for(const key of requiredObjects) if(!isObject(x[key])) throw Error('Missing object '+key);
  for(const key of requiredArrays) if(!Array.isArray(x[key])) throw Error('Missing array '+key);
  for(const [key,rows] of Object.entries(x.rawByKey)) {
    if(!Array.isArray(rows) || !key.includes(':')) throw Error('Invalid raw surface '+key);
    const ids=new Set();
    for(const row of rows) {
      if(!isObject(row)) throw Error('Invalid row in '+key);
      if(row.id) { if(ids.has(row.id)) throw Error('Duplicate id in '+key); ids.add(row.id); }
    }
  }
  const publicIds = Object.keys(x.publicItemsById);
  if(publicIds.length<minimumItems) throw Error('Public count below expected minimum');
  for(const [id,row] of Object.entries(x.publicItemsById)) {
    if(!isObject(row) || id!==row.id || typeof row.title!=='string'|| !row.title.trim() || typeof row.categoryPath!=='string') throw Error('Invalid public item '+id);
    if(Object.keys(row).some(k=>!['id','title','categoryPath'].includes(k))) throw Error('Unexpected public item field '+id);
  }
  for(const id of Object.keys(x.detailsById)) if (!Object.hasOwn(x.publicItemsById,id)) throw Error('Unlisted detail '+id);
  inspect(x);
  return x;
}
function encode(value) { return Buffer.from(JSON.stringify(value)+'\n','utf8'); }
async function readHead(dir) {
  try {
    const raw=await readFile(join(dir,'head.json')); const head=JSON.parse(raw);
    if(head.version!==2 || !isRevision(head.revision) || !/^[a-f0-9]{64}$/.test(head.sha256) ||
       head.path!=='snapshots/'+head.sha256+'.json' || !Number.isSafeInteger(head.byteLength) || head.byteLength<1) throw Error('Existing head malformed; refuse overwrite');
    const bytes=await readFile(join(dir,head.path));
    if(bytes.length!==head.byteLength || sha(bytes)!==head.sha256) throw Error('Existing head content mismatch; refuse overwrite');
    return head;
  } catch(e) { if(e.code==='ENOENT' && e.path===join(dir,'head.json')) return null; throw e; }
}
async function syncedWrite(path,bytes) {
  const file=await open(path,'wx',0o644);
  try { await file.writeFile(bytes); await file.sync(); } finally { await file.close(); }
}
/** Local single-filesystem implementation. Remote object stores must implement
 * immutable create + conditional head update (CAS); do not emulate CAS with a
 * blind PUT. Only point a production reader here after remote durability tests.
 */
export async function publishCandidate(candidate,{directory,expectedHeadSha=null,minimumItems=1}) {
  validateCandidate(candidate,{minimumItems});
  const dir=resolve(directory); await mkdir(join(dir,'snapshots'),{recursive:true});
  const lock=join(dir,'.publish.lock'); const fh=await open(lock,'wx',0o600);
  try {
    const previous=await readHead(dir);
    if((previous?.sha256??null)!==expectedHeadSha) throw Error('Head changed; re-read and rebuild from fresh source');
    const bytes=encode(candidate), digest=sha(bytes);
    if(previous?.sha256===digest) return previous;
    if(previous && BigInt(candidate.revision)<=BigInt(previous.revision)) throw Error('Stale or conflicting revision');
    const path='snapshots/'+digest+'.json';
    try { await syncedWrite(join(dir,path),bytes); }
    catch(e) { if(e.code!=='EEXIST')throw e; }
    const verified=await readFile(join(dir,path));
    if(verified.length!==bytes.length || sha(verified)!==digest) throw Error('Immutable snapshot failed readback');
    const head={version:2,sha256:digest,publishedAt:candidate.publishedAt,revision:candidate.revision,path,byteLength:bytes.length};
    const temp=join(dir,'.head-'+randomUUID()+'.tmp');
    try { await syncedWrite(temp,encode(head)); await rename(temp,join(dir,'head.json')); }
    finally { await unlink(temp).catch(e=>{if(e.code!=='ENOENT')throw e;}); }
    return head;
  } finally { await fh.close(); await unlink(lock); }
}
