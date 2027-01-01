/** Explicit sandbox only for the catalogue preview; production and every
 * unrelated preview retain their existing behaviour. */
export function isolatedCataloguePreview(env:Record<string,string|undefined>=process.env):boolean {
 return env.VERCEL_ENV==='preview'&&env.ALWASIL_CATALOG_PREVIEW_ISOLATED==='true';
}
const readPaths=new Set(['/api/evenements','/api/cagnottes','/api/mosques','/api/justice','/api/communes','/api/public/site-search']);
export function isolatedPreviewAllowed(pathname:string,method:string):boolean{
 const path=pathname.replace(/\/+$/,'')||'/';
 if(path==='/admin'||path.startsWith('/admin/')||path==='/modo'||path.startsWith('/modo/'))return false;
 if(path.startsWith('/api/')||path==='/api'){
  // Chat is a deterministic catalogue search, with no writes, AI provider,
  // user tracking or other backend calls (readPublicCatalog only).
  if(path==='/api/chat'&&method==='POST')return true;
  if(method!=='GET'&&method!=='HEAD')return false;
  return readPaths.has(path)||/^\/api\/public\/items\/[a-f0-9-]{36}$/i.test(path);
 }
 return method==='GET'||method==='HEAD';
}

