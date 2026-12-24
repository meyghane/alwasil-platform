import {createInstituteWorkspaceHandlers} from '@/lib/institute-workspace-handlers';
import {dispatchInstituteRequest} from '@/lib/institute-workspace-http';
// Fail closed: no isolated Pro provider or datastore is configured. Never import
// catalog DATABASE_URL, preview shared admin credentials, or test session fixture.
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{workspace:string[]}>};
async function run(request:Request,{params}:Context){
 const handlers=createInstituteWorkspaceHandlers({origin:new URL(request.url).origin,enabled:false});
 return dispatchInstituteRequest(handlers,request,(await params).workspace);
}
export const GET=run;
export const PATCH=run;
export const POST=run;
