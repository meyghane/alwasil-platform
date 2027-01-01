import 'server-only';
import { cache } from 'react';
import { isolatedCataloguePreview } from './catalog-preview-policy';
import { type PublicCatalogSnapshot } from './public-catalog-contract';
import { fetchPublicCatalog } from './public-catalog-fetch';
async function load():Promise<PublicCatalogSnapshot>{
 // Private server settings only. Legacy names are accepted solely on the
 // explicitly isolated preview during this rollout, never in production.
 const preview=isolatedCataloguePreview();
 const configured=process.env.CATALOG_READ_BASE_URL||(preview?process.env.PUBLIC_CATALOG_BASE_URL:undefined);
 const token=process.env.CATALOG_READ_TOKEN||(preview?process.env.PUBLIC_CATALOG_READ_TOKEN:undefined);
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
 return fetchPublicCatalog(root,headers);
}
// One revision per RSC render; immutable payloads may be cached, but never the head.
// No Neon or expired emergency fallback: publication removals remain authoritative.
export const readPublicCatalog=cache(load);
