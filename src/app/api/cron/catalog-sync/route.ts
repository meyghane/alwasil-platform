import {timingSafeEqual} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runConfiguredCatalogueSync} from '../../../../../scripts/sync-catalog-snapshots';

export const runtime='nodejs';
export const maxDuration=300;
let ongoing:Promise<{status:string,revision:string}>|null=null;
function authorized(request:Request,token:string|undefined){
 if(!token||token.length<32)return false;
 const a=Buffer.from(request.headers.get('authorization')??''),b=Buffer.from('Bearer '+token);
 return a.length===b.length&&timingSafeEqual(a,b);
}
async function run(){
 const dir=await mkdtemp(join(tmpdir(),'alwasil-catalog-'));
 try {return await runConfiguredCatalogueSync(process.env,dir);}
 finally {await rm(dir,{recursive:true,force:true});}
}
export async function POST(request:Request){
 if(!authorized(request,process.env.CATALOG_SYNC_TRIGGER_TOKEN))return Response.json({error:'Non autorisé'},{status:401,headers:{'Cache-Control':'no-store'}});
 // Do not silently use the source owner role or a different provider.
 if(process.env.CATALOG_STORAGE_PROVIDER!=='d1'||!process.env.CATALOG_SYNC_DATABASE_URL)return Response.json({status:'pending',error:'Synchronisation non configurée'},{status:503,headers:{'Cache-Control':'no-store'}});
 try{
  if(!ongoing)ongoing=run().finally(()=>{ongoing=null;});
  const result=await ongoing;
  return Response.json(result,{status:result.status==='pending-new-revision'?202:200,headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({status:'pending',error:'Synchronisation en attente'},{status:503,headers:{'Cache-Control':'no-store'}});
 }
}

