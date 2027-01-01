// Call AFTER committed catalogue mutation. Do not retry the original write if
// this command exits nonzero; retry synchronization, then verify the revision.
import {createGithubTransport} from './public-catalog-github-transport.mjs';
export async function requestCatalogueSync({sourceRepo,ref='main',workflow='catalog-snapshot-sync.yml',dispatchToken,storage,expectedRevision,fetcher=fetch,wait=ms=>new Promise(r=>setTimeout(r,ms)),timeoutMs=120000,pollMs=5000}){
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(sourceRepo)||!/^\d+$/.test(expectedRevision)||!dispatchToken||!(/^[A-Za-z0-9_.-]+$/).test(workflow))throw Error('Missing publication sync configuration');
 const response=await fetcher('https://api.github.com/repos/'+sourceRepo+'/actions/workflows/'+workflow+'/dispatches',{
  method:'POST',headers:{Authorization:'Bearer '+dispatchToken,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify({ref})
 });
 if(response.status!==204)throw Error('Publication committed, sync pending: workflow dispatch failed ('+response.status+')');
 const deadline=Date.now()+timeoutMs;
 do {
  const h=await storage.getHead();
  if(h&&BigInt(h.revision)>=BigInt(expectedRevision)){
   const privateHead=await storage.getRecovery();
   if(privateHead?.revision===h.revision)return {status:'synchronized',revision:h.revision};
  }
  await wait(pollMs);
 }while(Date.now()<deadline);
 throw Error('Publication committed, sync pending: no verified public/private head before timeout');
}
if(process.argv[1]?.endsWith('request-catalog-sync.mjs')){
 const E=process.env;const expectedRevision=process.argv[2]||'';
 if(!E.CATALOG_SOURCE_REPOSITORY||!E.CATALOG_WORKFLOW_DISPATCH_TOKEN||!E.CATALOG_GITHUB_REPOSITORY||!E.CATALOG_GITHUB_READ_TOKEN)throw Error('Missing sync dispatch configuration');
 const storage=createGithubTransport({repository:E.CATALOG_GITHUB_REPOSITORY,token:E.CATALOG_GITHUB_READ_TOKEN});
 requestCatalogueSync({sourceRepo:E.CATALOG_SOURCE_REPOSITORY,dispatchToken:E.CATALOG_WORKFLOW_DISPATCH_TOKEN,storage,expectedRevision}).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e.message);process.exitCode=2;});
}
