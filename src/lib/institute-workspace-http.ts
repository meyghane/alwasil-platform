import {createInstituteWorkspaceHandlers} from './institute-workspace-handlers';
type Handlers=ReturnType<typeof createInstituteWorkspaceHandlers>;
// Single dispatch contract used by the Next route and by the isolated HTTP lab.
export function dispatchInstituteRequest(handlers:Handlers,request:Request,parts:string[]){
 if(parts.length===1&&parts[0]==='claim'&&request.method==='POST')return handlers.claim(request);
 if(parts.length===1&&request.method==='GET')return handlers.GET(request,parts[0]);
 if(parts.length===1&&request.method==='PATCH')return handlers.PATCH(request,parts[0]);
 if(parts.length===2&&parts[1]==='ticketing'&&request.method==='GET')return handlers.getTicketing(request,parts[0]);
 if(parts.length===2&&parts[1]==='ticketing'&&request.method==='PATCH')return handlers.patchTicketing(request,parts[0]);
 if(parts.length===4&&parts[1]==='offers'&&parts[3]==='capability'&&request.method==='GET')return handlers.capability(request,parts[0],parts[2]);
 if(parts.length===3&&parts[1]==='offers'&&request.method==='GET')return handlers.getQuota(request,parts[0],parts[2]);
 if(parts.length===3&&parts[1]==='offers'&&request.method==='PATCH')return handlers.patchQuota(request,parts[0],parts[2]);
 return Promise.resolve(new Response(JSON.stringify({error:'not_found'}),{status:404,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Content-Type':'application/json'}}));
}
