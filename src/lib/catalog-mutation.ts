import { neon } from '@neondatabase/serverless';
import { createGithubTransport } from '../../scripts/public-catalog-github-transport.mjs';

export type CatalogueSyncState = { sync: 'synchronized'|'pending'; revision?: string; dispatched: boolean; message: string };
type Head = {revision:string};
type MutationPorts = { readRevision():Promise<string>; dispatch():Promise<void>; getHead():Promise<Head|null>; getRecovery():Promise<Head|null> };
const pending=(revision?:string,dispatched=false):CatalogueSyncState=>({sync:'pending',revision,dispatched,message:'Modification enregistrée. Synchronisation du catalogue et de la sauvegarde en attente. Ne pas répéter la modification.'});
/** Called only after committed items/partners mutations. Failure is never a
 * rollback instruction. Publication is confirmed only when both durable heads
 * have reached the committed revision; the journal reconciles failed dispatches.
 */
export async function synchronizeCommittedCatalogue(ports:MutationPorts, waitForHead=true):Promise<CatalogueSyncState>{
 let revision:string|undefined,dispatched=false;
 try{
  revision=await ports.readRevision();
  if(!/^(0|[1-9][0-9]*)$/.test(revision))return pending();
  await ports.dispatch();dispatched=true;
  if(waitForHead){
   const head=await ports.getHead();
   if(head&&BigInt(head.revision)>=BigInt(revision)){
    const recovery=await ports.getRecovery();
    if(recovery?.revision===head.revision)return {sync:'synchronized',revision:head.revision,dispatched,message:'Catalogue et sauvegarde vérifiés.'};
   }
  }
 }catch{/* committed write remains journaled; never expose tokens or raw errors */}
 return pending(revision,dispatched);
}
/** Runtime configuration contains only restricted server credentials. Public
 * readers never import this module. No env configuration means pending, not
 * a falsely successful publication. Each handler dispatches once per batch.
 */
export async function afterCatalogueMutation(waitForHead=false):Promise<CatalogueSyncState>{
 const E=process.env;
 if(!E.DATABASE_URL||!E.CATALOG_SOURCE_REPOSITORY||!E.CATALOG_WORKFLOW_DISPATCH_TOKEN||!E.CATALOG_GITHUB_REPOSITORY||!E.CATALOG_GITHUB_READ_TOKEN)return pending();
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(E.CATALOG_SOURCE_REPOSITORY))return pending();
 try {
 const boundedFetch:typeof fetch=(input,init)=>fetch(input,{...init,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3500)});
 const storage=createGithubTransport({repository:E.CATALOG_GITHUB_REPOSITORY,token:E.CATALOG_GITHUB_READ_TOKEN,fetcher:boundedFetch});
 const sql=neon(E.DATABASE_URL,{fetchOptions:{signal:AbortSignal.timeout(2500)}});
 return synchronizeCommittedCatalogue({
  async readRevision(){const [r]=await sql`select revision::text as revision from public.catalog_source_revision where singleton=true`;return String(r?.revision??'');},
  async dispatch(){const response=await boundedFetch('https://api.github.com/repos/'+E.CATALOG_SOURCE_REPOSITORY+'/actions/workflows/catalog-snapshot-sync.yml/dispatches',{
   method:'POST',headers:{Authorization:'Bearer '+E.CATALOG_WORKFLOW_DISPATCH_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify({ref:'main'})
  });if(response.status!==204)throw new Error('Catalogue workflow unavailable');},
  getHead:()=>storage.getHead(),
  getRecovery:()=>storage.getRecovery(),
 },waitForHead);
 }catch{return pending();}
}

