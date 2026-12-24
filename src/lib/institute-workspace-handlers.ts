import { InstituteWorkspaceLab, WorkspaceAccessError, type VerifiedServerSession } from './institute-workspace-lab';

type SessionResolver=(request:Request)=>Promise<VerifiedServerSession|null>;
const PRIVATE={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','Content-Type':'application/json; charset=utf-8'};
const response=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:PRIVATE});
function errorResponse(error:unknown){
 if(error instanceof WorkspaceAccessError)return response({not_found:404,invalid:400,conflict:409,unavailable:503}[error.code],{error:error.code});
 return response(503,{error:'unavailable'});
}
async function body(request:Request){
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')||!request.body)throw new WorkspaceAccessError('invalid');
 const reader=request.body.getReader();let size=0,parts:Uint8Array[]=[];
 try{while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>22000){await reader.cancel();throw new WorkspaceAccessError('invalid');}parts.push(chunk.value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}
 try{const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data as Record<string,unknown>;}catch{throw new WorkspaceAccessError('invalid');}
}
export function createInstituteWorkspaceHandlers(options:{repository?:InstituteWorkspaceLab;resolveSession?:SessionResolver;origin:string;enabled:boolean}){
 // This factory is server-only by use; no Next route exports it. The integration must
 // bind it to a verified Better Auth server session and an isolated preview database.
 // Runtime configuration is currently deliberately absent.
 async function principal(request:Request){
  if(!options.enabled||!options.repository||!options.resolveSession)throw new WorkspaceAccessError('unavailable');
  const session=await options.resolveSession(request);
  if(!session||!session.emailVerified)throw new WorkspaceAccessError('not_found');
  return {session,repository:options.repository};
 }
 function mutationOrigin(request:Request){
  if(request.headers.get('origin')!==options.origin||new URL(request.url).origin!==options.origin)throw new WorkspaceAccessError('not_found');
 }
 return {
  async GET(request:Request,listingId:string){
   try{if(request.method!=='GET')return response(405,{error:'method_not_allowed'});const {repository,session}=await principal(request);
    return response(200,await repository.readDraft(session,listingId));}catch(e){return errorResponse(e);}
  },
  async PATCH(request:Request,listingId:string){
   try{if(request.method!=='PATCH')return response(405,{error:'method_not_allowed'});mutationOrigin(request);const {repository,session}=await principal(request);
    const data=await body(request);if(Object.keys(data).sort().join(',')!=='draft,version'||typeof data.version!=='number')throw new WorkspaceAccessError('invalid');
    return response(200,await repository.editDraft(session,listingId,data.version,data.draft));}catch(e){return errorResponse(e);}
  },
  async getQuota(request:Request,listingId:string,offerId:string){
   try{if(request.method!=='GET')return response(405,{error:'method_not_allowed'});const {repository,session}=await principal(request);
    return response(200,await repository.readQuota(session,listingId,offerId));}catch(e){return errorResponse(e);}
  },
  async patchQuota(request:Request,listingId:string,offerId:string){
   try{if(request.method!=='PATCH')return response(405,{error:'method_not_allowed'});mutationOrigin(request);const {repository,session}=await principal(request);
    const data=await body(request);if(Object.keys(data).sort().join(',')!=='quota,revision'||typeof data.quota!=='number'||typeof data.revision!=='number')throw new WorkspaceAccessError('invalid');
    return response(200,await repository.setQuota(session,listingId,offerId,data.revision,data.quota));}catch(e){return errorResponse(e);}
  },
  async getTicketing(request:Request,listingId:string){
   try{if(request.method!=='GET')return response(405,{error:'method_not_allowed'});const {repository,session}=await principal(request);
    return response(200,await repository.readTicketing(session,listingId));}catch(e){return errorResponse(e);}
  },
  async patchTicketing(request:Request,listingId:string){
   try{if(request.method!=='PATCH')return response(405,{error:'method_not_allowed'});mutationOrigin(request);const {repository,session}=await principal(request);
    const data=await body(request);const keys=Object.keys(data).sort().join(',');if(!['enabled,revision','confirmOff,enabled,revision'].includes(keys)||typeof data.enabled!=='boolean'||typeof data.revision!=='number'||('confirmOff' in data&&typeof data.confirmOff!=='boolean'))throw new WorkspaceAccessError('invalid');
    return response(200,await repository.setTicketing(session,listingId,data.revision,data.enabled,data.confirmOff===true));}catch(e){return errorResponse(e);}
  },
  async capability(request:Request,listingId:string,offerId:string){
   try{if(request.method!=='GET')return response(405,{error:'method_not_allowed'});if(!options.enabled||!options.repository)throw new WorkspaceAccessError('unavailable');
    return response(200,await options.repository.publicOfferCapability(listingId,offerId));}
   catch(e){return errorResponse(e);}
  },
  async claim(request:Request){
   try{if(request.method!=='POST')return response(405,{error:'method_not_allowed'});mutationOrigin(request);const {repository,session}=await principal(request);
    const data=await body(request);if(Object.keys(data).join(',')!=='token'||typeof data.token!=='string')throw new WorkspaceAccessError('invalid');
    return response(200,await repository.acceptClaim(session,data.token));}catch(e){return errorResponse(e);}
  },
 };
}
