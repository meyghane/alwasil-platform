import { createHash } from 'node:crypto';
import { validHead, validatePublicCatalog, type Head, type PublicCatalogSnapshot } from './public-catalog-contract';

const numericRevision=(s:string)=>/^(0|[1-9][0-9]{0,18})$/.test(s);

// A withdrawal can advance head while an immutable archive is being read.
// Retry only when an authenticated, valid, strictly newer revision is confirmed.
// No stale fallback and no retry on integrity/auth/transport failures.
export async function fetchPublicCatalog(root:URL,headers:Record<string,string>,fetcher:typeof fetch=fetch):Promise<PublicCatalogSnapshot>{
 async function fetchHead():Promise<Head>{
  const r=await fetcher(new URL('head.json',root),{headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error('Public catalog head unavailable');
  const h:unknown=await r.json();
  if(!validHead(h)||!numericRevision(h.revision))throw new Error('Invalid public catalog head');
  return h;
 }
 let h=await fetchHead();
 for(let attempt=0;attempt<3;attempt++){
  const r=await fetcher(new URL(h.path,root),{headers,cache:'force-cache',redirect:'error',signal:AbortSignal.timeout(15000)});
  if(r.ok){
   const b=Buffer.from(await r.arrayBuffer());
   if(b.length!==h.byteLength||createHash('sha256').update(b).digest('hex')!==h.sha256)throw new Error('Public catalog snapshot checksum mismatch');
   return validatePublicCatalog(JSON.parse(b.toString('utf8')),h);
  }
  if(r.status!==404||attempt===2)throw new Error('Public catalog snapshot unavailable');
  const newer=await fetchHead();
  if(BigInt(newer.revision)<=BigInt(h.revision)||newer.sha256===h.sha256)throw new Error('Public catalog snapshot unavailable');
  h=newer;
 }
 throw new Error('Public catalog snapshot unavailable');
}
