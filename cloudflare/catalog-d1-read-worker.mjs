import {authorised,json,hex,publicHead,fetchChunk,countFor} from './catalog-d1-common.mjs';

export default {async fetch(request,env){
 try {
  if(!authorised(request,env.CATALOG_READ_TOKEN))return json({error:'unauthorised'},401);
  if(request.method!=='GET')return json({error:'method'},405);
  const path=new URL(request.url).pathname;
  if(path==='/head.json'){
   const h=await publicHead(env.PUBLIC_CATALOG_DB);
   return h?json(h):json({error:'snapshot unavailable'},503);
  }
  const m=path.match(/^\/snapshots\/([a-f0-9]{64})\.json$/);
  if(!m||!hex(m[1]))return json({error:'not found'},404);
  const h=await publicHead(env.PUBLIC_CATALOG_DB);
  // Only current digest can be read, never private recovery or a historical URL.
  if(!h||h.sha256!==m[1])return json({error:'not found'},404);
  let idx=0,total=0;
  // Stream one small chunk at a time: avoid allocating/decoding a multi-MB
  // payload in one CPU-limited Worker invocation.
  const stream=new ReadableStream({async pull(controller){
   try {
    if(idx===countFor(h.byteLength)){
     if(total!==h.byteLength)throw Error('Incomplete snapshot');
     controller.close();return;
    }
    const chunk=await fetchChunk(env.PUBLIC_CATALOG_DB,'public',h.sha256,idx++);
    if(!chunk)throw Error('Missing chunk');total+=chunk.bytes.byteLength;
    controller.enqueue(chunk.bytes);
   }catch{controller.error(Error('Snapshot unavailable'));}
  }});
  return new Response(stream,{headers:{'Content-Type':'application/json; charset=utf-8','Content-Length':String(h.byteLength),'Cache-Control':'private, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
 }catch{return json({error:'snapshot unavailable'},503);}
}};

