import {createHash} from 'node:crypto';
import {validateCandidate} from './public-catalog-publisher.mjs';
import {CHUNK_BYTES,headOk,recoveryOk,countFor,hex} from '../cloudflare/catalog-d1-common.mjs';

const encode=x=>Buffer.from(JSON.stringify(x)+'\n','utf8');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function createD1Transport({baseUrl,token,fetcher=fetch}){
 const base=new URL(baseUrl.endsWith('/')?baseUrl:baseUrl+'/');
 if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||typeof token!=='string'||token.length<32)throw Error('Invalid D1 transport configuration');
 async function request(path,{method='GET',body,headers={},allowMissing=false}={}){
  const r=await fetcher(new URL(path,base),{method,headers:{Authorization:'Bearer '+token,...headers},body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
  if(allowMissing&&r.status===404)return null;
  if(!r.ok)throw Error('D1 transport '+method+' failed ('+r.status+')');
  return r;
 }
 async function manifest(path){const r=await request(path,{allowMissing:true});return r?await r.json():null;}
 async function bytes(kind,meta){
  const parts=[];
  for(let i=0;i<countFor(meta.byteLength);i+=4){
   const subset=await Promise.all(Array.from({length:Math.min(4,countFor(meta.byteLength)-i)},(_,j)=>i+j).map(async idx=>{
    const r=await request('stage/'+kind+'/'+meta.sha256+'/'+idx);
    const b=Buffer.from(await r.arrayBuffer());
    if(sha(b)!==r.headers.get('x-chunk-sha256'))throw Error('Chunk checksum mismatch');
    return b;
   }));parts.push(...subset);
  }
  const b=Buffer.concat(parts);
  if(b.length!==meta.byteLength||sha(b)!==meta.sha256)throw Error('D1 object checksum mismatch');
  return b;
 }
 async function getHead(){
  const h=await manifest('head.json');
  if(!h)return null;if(!headOk(h))throw Error('Invalid D1 public manifest');
  const b=await bytes('public',h);const candidate=JSON.parse(b.toString('utf8'));
  if(candidate.version!==2||candidate.revision!==h.revision||candidate.publishedAt!==h.publishedAt)throw Error('D1 public content mismatch');
  return h;
 }
 async function getRecovery(){
  const h=await manifest('head.json'),r=await manifest('recovery.json');
  if(!h&&!r)return null;
  if(!headOk(h)||!recoveryOk(r,h))throw Error('D1 heads changed or invalid');
  return {...r,bytes:await bytes('recovery',r)};
 }
 async function stage(kind,b,digest){
  for(let i=0;i<countFor(b.length);i+=4){
   await Promise.all(Array.from({length:Math.min(4,countFor(b.length)-i)},(_,j)=>i+j).map(async idx=>{
    const chunk=b.subarray(idx*CHUNK_BYTES,(idx+1)*CHUNK_BYTES),checksum=sha(chunk);
    const r=await request('stage/'+kind+'/'+digest+'/'+idx,{method:'PUT',body:chunk,headers:{'Content-Type':'application/octet-stream','Content-Length':String(chunk.length),'X-Chunk-Sha256':checksum}});
    const report=await r.json();if(report.sha256!==checksum||report.byteLength!==chunk.length)throw Error('Invalid stage acknowledgement');
   }));
  }
 }
 return {getHead,getRecovery,async publish(candidate,{expectedHeadSha=null,minimumItems=1,privateArchive}={}){
  validateCandidate(candidate,{minimumItems});
  const old=await getHead();
  if((old?.sha256??null)!==expectedHeadSha)throw Error('Head changed, retry fresh source');
  const b=encode(candidate),digest=sha(b);
  if(old?.sha256===digest)return old;
  if(old&&BigInt(candidate.revision)<=BigInt(old.revision))throw Error('Stale/conflicting revision');
  if(!privateArchive||!Buffer.isBuffer(privateArchive.bytes)||privateArchive.bytes.subarray(0,4).toString()!=='AWS1'||privateArchive.revision!==candidate.revision||!hex(privateArchive.sha256)||sha(privateArchive.bytes)!==privateArchive.sha256)throw Error('Matching encrypted recovery required');
  const head={version:2,sha256:digest,publishedAt:candidate.publishedAt,revision:candidate.revision,path:'snapshots/'+digest+'.json',byteLength:b.length};
  const recovery={revision:candidate.revision,sha256:privateArchive.sha256,byteLength:privateArchive.bytes.length};
  if(!headOk(head)||!recoveryOk(recovery,head))throw Error('Snapshot too large or invalid');
  await Promise.all([stage('public',b,digest),stage('recovery',privateArchive.bytes,recovery.sha256)]);
  // Read every chunk back before exposing either projection.
  await Promise.all([bytes('public',head),bytes('recovery',recovery)]);
  const body=JSON.stringify({head,recovery,expectedHeadSha});
  const res=await request('commit',{method:'POST',body,headers:{'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))}});
  const confirmed=await res.json();
  if(!headOk(confirmed)||confirmed.sha256!==head.sha256||confirmed.revision!==head.revision)throw Error('D1 commit acknowledgement mismatch');
  // Cleanup is optional and cannot invalidate a verified committed head.
  // Never claim a failed cleanup means the already committed write failed.
  try{await request('prune',{method:'POST'});}catch{/* monitored by reconciliation */}
  return confirmed;
 }};
}

