import 'server-only';
import { cache } from 'react';
import { createHash } from 'node:crypto';
import { validHead, validatePublicCatalog, type PublicCatalogSnapshot } from './public-catalog-contract';
async function load():Promise<PublicCatalogSnapshot>{
 const configured=process.env.PUBLIC_CATALOG_BASE_URL;
 const token=process.env.PUBLIC_CATALOG_READ_TOKEN;
 if(!configured||!token)throw new Error('Public catalog endpoint is not configured');
 const headers: Record<string,string>={Authorization:'Bearer '+token};
 const root=new URL(configured.endsWith('/')?configured:configured+'/');
 if(root.protocol!=='https:'||root.username||root.password||root.search||root.hash)throw new Error('Invalid public catalog URL');
 // The dedicated private GitHub Contents API supports raw bytes (rather than
 // base64 JSON metadata) using this header. No credentials enter client code.
 if(root.hostname==='api.github.com'){
  headers.Accept='application/vnd.github.raw+json';
  headers['X-GitHub-Api-Version']='2022-11-28';
 }
 const headResponse=await fetch(new URL('head.json',root),{headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!headResponse.ok)throw new Error('Public catalog head unavailable');
 const head:unknown=await headResponse.json();
 if(!validHead(head))throw new Error('Invalid public catalog head');
 const response=await fetch(new URL(head.path,root),{headers,cache:'force-cache',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error('Public catalog snapshot unavailable');
 const bytes=Buffer.from(await response.arrayBuffer());
 if(bytes.length!==head.byteLength||createHash('sha256').update(bytes).digest('hex')!==head.sha256)throw new Error('Public catalog snapshot checksum mismatch');
 return validatePublicCatalog(JSON.parse(bytes.toString('utf8')),head);
}
// One revision per RSC render; immutable payloads may be cached, but never the head.
// No Neon or expired emergency fallback: publication removals remain authoritative.
export const readPublicCatalog=cache(load);
