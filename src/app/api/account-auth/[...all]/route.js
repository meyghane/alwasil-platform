import {toNextJsHandler} from 'better-auth/next-js';
import {getPreviewAccountAuth} from '@/lib/account-auth-preview.mjs';
import {basePath, origin, safeHeaders} from '@/lib/account-auth-options.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const absent=()=>new Response(null,{status:404,headers:safeHeaders});
async function dispatch(request){
 const url=new URL(request.url);
 const session=getPreviewAccountAuth(url.origin);
 if(!session) return absent();
 const key=request.method+' '+url.pathname;
 if(![ 'GET '+basePath+'/callback/google', 'POST '+basePath+'/sign-in/social', 'POST '+basePath+'/sign-out' ].includes(key)) return absent();
 if(request.method==='POST' && request.headers.get('origin')!==origin) return new Response(null,{status:403,headers:safeHeaders});
 let forwarded=request;
 if(key.endsWith('/sign-in/social')){
  const headers=new Headers(request.headers);
  headers.delete('content-length');
  headers.set('content-type','application/json');
  forwarded=new Request(url,{method:'POST',headers,body:JSON.stringify({provider:'google',callbackURL:origin+'/mon-espace',errorCallbackURL:origin+'/mon-espace?connexion=refusee',disableRedirect:true})});
 }
 const handler=toNextJsHandler(session.auth);
 const response=await handler[request.method](forwarded);
 const headers=new Headers(response.headers);
 for(const [name,value] of Object.entries(safeHeaders)) headers.set(name,value);
 return new Response(response.body,{status:response.status,headers});
}
export const GET=dispatch;
export const POST=dispatch;
