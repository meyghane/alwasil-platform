import {createHash} from 'node:crypto';
import {validateCandidate} from './public-catalog-publisher.mjs';

const encode=x=>Buffer.from(JSON.stringify(x)+'\n','utf8');
const digest=b=>createHash('sha256').update(b).digest('hex');
const hex=/^[a-f0-9]{40,64}$/;
function assertRepo(repo){if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo))throw Error('Invalid repository');}
export function createGithubTransport({repository,branch='main',token,fetcher=fetch}) {
 assertRepo(repository);
 if(!token||!/^[A-Za-z0-9_.-]+$/.test(branch))throw Error('Missing token or invalid branch');
 const base='https://api.github.com/repos/'+repository;
 async function call(path,method='GET',body,accept='application/vnd.github+json') {
  const r=await fetcher(base+path,{method,headers:{Authorization:'Bearer '+token,Accept:accept,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok) {const error=new Error('GitHub catalogue request failed: '+method+' '+r.status);error.status=r.status;throw error;}
  return accept.includes('.raw+')?Buffer.from(await r.arrayBuffer()):r.json();
 }
 async function assertPrivate() {
  const repo=await call('');
  if(repo.private!==true||repo.visibility!=='private')throw Error('Refuse non-private catalogue storage');
 }
 async function readRef(){const ref=await call('/git/ref/heads/'+branch);const commit=await call('/git/commits/'+ref.object.sha);if(!hex.test(commit.sha)||!hex.test(commit.tree.sha))throw Error('Malformed Git head');return {commit:commit.sha,tree:commit.tree.sha};}
 async function readFileAt(path,commit){return call('/contents/'+path+'?ref='+commit,'GET',undefined,'application/vnd.github.raw+json');}
 async function current(ref) {
  let b;try{b=await readFileAt('head.json',ref.commit);}catch(e){if(e.status===404)return null;throw e;}
  const h=JSON.parse(b);
  if(h.version!==2||!/^\d+$/.test(h.revision)||!/^([a-f0-9]{64})$/.test(h.sha256)||h.path!=='snapshots/'+h.sha256+'.json')throw Error('Malformed current catalogue head');
  const bytes=await readFileAt(h.path,ref.commit);
  if(bytes.length!==h.byteLength||digest(bytes)!==h.sha256)throw Error('Current snapshot integrity failure');
  return h;
 }
 async function blob(bytes){const r=await call('/git/blobs','POST',{encoding:'base64',content:bytes.toString('base64')});if(!hex.test(r.sha))throw Error('Invalid blob response');return r.sha;}
 return {async publish(candidate,{expectedHeadSha=null,minimumItems=1,privateArchive}) {
  validateCandidate(candidate,{minimumItems}); await assertPrivate();
  const baseRef=await readRef(); const old=await current(baseRef);
  if((old?.sha256??null)!==expectedHeadSha)throw Error('Head changed, retry fresh source');
  const bytes=encode(candidate),sha256=digest(bytes);
  if(old?.sha256===sha256)return old;
  if(old&&BigInt(candidate.revision)<=BigInt(old.revision))throw Error('Stale/conflicting revision');
  const head={version:2,sha256,publishedAt:candidate.publishedAt,revision:candidate.revision,path:'snapshots/'+sha256+'.json',byteLength:bytes.length};
  const snapshotBlob=await blob(bytes),headBlob=await blob(encode(head));
  const entries=[{path:head.path,mode:'100644',type:'blob',sha:snapshotBlob},{path:'head.json',mode:'100644',type:'blob',sha:headBlob}];
  if(privateArchive) {
   if(privateArchive.revision!==candidate.revision || !Buffer.isBuffer(privateArchive.bytes) || digest(privateArchive.bytes)!==privateArchive.sha256)throw Error('Private recovery archive does not match public revision');
   const recoveryPath='recovery/'+candidate.revision+'.enc';
   const recovery={revision:candidate.revision,sha256:privateArchive.sha256,path:recoveryPath,byteLength:privateArchive.bytes.length};
   entries.push({path:recoveryPath,mode:'100644',type:'blob',sha:await blob(privateArchive.bytes)},{path:'recovery/head.json',mode:'100644',type:'blob',sha:await blob(encode(recovery))});
  }
  const tree=await call('/git/trees','POST',{base_tree:baseRef.tree,tree:entries});
  const commit=await call('/git/commits','POST',{message:'Publish catalogue revision '+candidate.revision,tree:tree.sha,parents:[baseRef.commit]});
  // Verify new commit by SHA before changing the branch. If another writer
  // won the race, non-force update rejects non-fast-forward commit.
  const readback=await current({commit:commit.sha});
  if(!readback||readback.sha256!==sha256)throw Error('New commit readback integrity failure');
  if(privateArchive) {
   const verified=await readFileAt('recovery/'+candidate.revision+'.enc',commit.sha);
   if(digest(verified)!==privateArchive.sha256)throw Error('Private archive readback integrity failure');
  }
  await call('/git/refs/heads/'+branch,'PATCH',{sha:commit.sha,force:false});
  return head;
 },async getHead(){await assertPrivate();return current(await readRef());},async getRecovery(){
  await assertPrivate();const ref=await readRef();const head=await current(ref);if(!head)return null;
  let m;try{m=JSON.parse(await readFileAt('recovery/head.json',ref.commit));}catch(e){if(e.status===404)return null;throw e;}
  if(m.revision!==head.revision||m.path!=='recovery/'+m.revision+'.enc'||!/^([a-f0-9]{64})$/.test(m.sha256))throw Error('Invalid recovery manifest');
  const bytes=await readFileAt(m.path,ref.commit);
  if(bytes.length!==m.byteLength||digest(bytes)!==m.sha256)throw Error('Recovery archive integrity failure');
  return {...m,bytes};
 }};
}
