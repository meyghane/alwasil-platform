import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {InstituteWorkspaceLab,publicFields,type TxPort,type VerifiedServerSession} from '../src/lib/institute-workspace-lab';
import {createInstituteWorkspaceHandlers} from '../src/lib/institute-workspace-handlers';
import {dispatchInstituteRequest} from '../src/lib/institute-workspace-http';
import {instituteSessionResolver} from '../src/lib/institute-session-resolver';
import type {DraftFields} from '../src/app/pro/apercu/InstituteWorkspaceModel';

const A='11111111-2222-4333-8444-555555555555',B='11111111-2222-4333-8444-666666666666';
const draft=(name:string):DraftFields=>({name,country:'France',location:'Test local',website:'https://example.invalid',contact:'',format:'En ligne',audience:'Adultes',subjects:'Fictif',teacher:'',trial:'',language:'',timings:'',promotions:'',price:'45 €',quota:'10',offerType:'subscription',frequency:'Mensuelle',terms:'Conditions fictives'});
const hash=(raw:string)=>createHash('sha256').update(raw).digest('hex');
const reviewer:VerifiedServerSession={subject:'reviewer-test',email:'reviewer@example.invalid',emailVerified:true,role:'reviewer'};
const path='/api/pro/institutes/';
test('real loopback HTTP: two opaque authenticated sessions, claims, persistent drafts and authoritative quotas',async()=>{
 const db=new PGlite();
 let server:ReturnType<typeof createServer>|undefined;
 try{
  for(const name of ['institute-workspace-lab.sql','institute-http-extension.sql'])await db.exec(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
  const lab=new InstituteWorkspaceLab(db as unknown as TxPort);
  const claims=[randomBytes(32).toString('base64url'),randomBytes(32).toString('base64url')];
  const sessionA=randomBytes(32).toString('base64url'),sessionB=randomBytes(32).toString('base64url'),unverified=randomBytes(32).toString('base64url');
  for(const [id,name,email,token] of [[A,'Institut A','alice@example.invalid',claims[0]],[B,'Institut B','bob@example.invalid',claims[1]]]){
   await db.query("INSERT INTO aw_pro_lab.catalog(listing_id,category,published) VALUES($1,'institute',$2::jsonb)",[id,JSON.stringify(publicFields(draft(name)))]);
   await lab.provision(id,draft(name));
   await lab.prepareClaim(reviewer,id,email,token,new Date(Date.now()+3600000));
   await db.query("INSERT INTO aw_pro_lab.offers(listing_id,offer_id,quota) VALUES($1,'course',10)",[id]);
  }
  for(const [token,id,email,verified] of [[sessionA,'alice','alice@example.invalid',true],[sessionB,'bob','bob@example.invalid',true],[unverified,'unverified','alice@example.invalid',false]]){
   await db.query("INSERT INTO aw_pro_lab.test_sessions(token_hash,subject,email,email_verified,role,expires_at) VALUES($1,$2,$3,$4,'member',now()+interval '1 hour')",[hash(String(token)),id,email,verified]);
  }
  const resolver=instituteSessionResolver(async headers=>{
   const matches=(headers.get('cookie')??'').match(/(?:^|;\s*)aw_pro_lab_session=([A-Za-z0-9_-]{43})(?:;|$)/);
   if(!matches)return null;
   const result=await db.query<{subject:string;email:string;email_verified:boolean;expires_at:Date}>("SELECT subject,email,email_verified,expires_at FROM aw_pro_lab.test_sessions WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at>now()",[hash(matches[1])]);
   const s=result.rows[0];return s?{user:{id:s.subject,email:s.email,emailVerified:s.email_verified},session:{expiresAt:s.expires_at}}:null;
  });
  let origin='';
  server=createServer(async(req,res)=>{
   try{
    const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(Buffer.from(chunk));
    const method=req.method??'GET',headers=new Headers();
    for(const [k,v] of Object.entries(req.headers))if(typeof v==='string')headers.set(k,v);
    const request=new Request(origin+req.url,{method,headers,...(method==='GET'||method==='HEAD'?{}:{body:Buffer.concat(chunks)})});
    const handlers=createInstituteWorkspaceHandlers({origin,enabled:true,repository:lab,resolveSession:resolver});
    const response=await dispatchInstituteRequest(handlers,request,new URL(request.url).pathname.slice(path.length).split('/').filter(Boolean));
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
   }catch{res.writeHead(500).end();}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const bound=server.address();assert.ok(bound&&typeof bound==='object');origin='http://127.0.0.1:'+bound.port;
  const call=(tail:string,token:string|null,method='GET',body?:unknown,requestOrigin=origin)=>fetch(origin+path+tail,{method,headers:{origin:requestOrigin,'content-type':'application/json',...(token?{cookie:'aw_pro_lab_session='+token}:{}),'x-user':'alice','x-role':'owner'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  assert.equal((await call(A,null)).status,404);
  assert.equal((await call(A,sessionA)).status,404);
  assert.equal((await call('claim',unverified,'POST',{token:claims[0]})).status,404);
  assert.equal((await call('claim',sessionB,'POST',{token:claims[0]})).status,404);
  assert.equal((await call('claim',sessionA,'POST',{token:claims[0]})).status,200);
  assert.equal((await call('claim',sessionA,'POST',{token:claims[0]})).status,404);
  assert.equal((await call('claim',sessionB,'POST',{token:claims[1]})).status,200);
  assert.equal((await call(A,randomBytes(32).toString('base64url'))).status,404);
  assert.equal((await call(A,sessionB)).status,404);
  assert.equal((await call(B,sessionA)).status,404);
  assert.equal((await call(A,sessionA,'PATCH',{version:0,draft:draft('Alice edit')},'http://evil.invalid')).status,404);
  const edit=await call(A,sessionA,'PATCH',{version:0,draft:draft('Alice edit')});assert.equal(edit.status,200);assert.equal((await edit.json()).version,1);
  assert.equal((await call(A,sessionA,'PATCH',{version:0,draft:draft('stale')})).status,409);
  assert.equal((await call(B,sessionA,'PATCH',{version:0,draft:draft('intrusion')})).status,404);
  assert.equal((await (await call(A,sessionA)).json()).draft.name,'Alice edit');
  assert.equal((await (await call(B,sessionB)).json()).draft.name,'Institut B');
  assert.equal((await lab.readPublished(A)).fields.name,'Institut A');
  const quota=A+'/offers/course',other=B+'/offers/course';
  await db.query("INSERT INTO aw_pro_lab.seat_holds(listing_id,offer_id,booking_id,status,expires_at) VALUES($1,'course','confirmed','confirmed',NULL),($1,'course','active-hold','pending',now()+interval '1 hour'),($1,'course','expired','pending',now()-interval '1 hour')",[A]);
  const capability=quota+'/capability',otherCapability=other+'/capability';
  assert.deepEqual(await (await call(capability,null)).json(),{paid:false,freeTrial:false,contact:false});
  await db.query("INSERT INTO aw_pro_lab.public_offer_settings(listing_id,offer_id,reviewed_at,payment_kind,active) VALUES($1,'course',now(),'paid',true),($2,'course',now(),'free-trial',true)",[A,B]);
  assert.deepEqual(await (await call(capability,null)).json(),{paid:false,freeTrial:false,contact:false});
  await assert.rejects(lab.assertPaidOfferAvailable(A,'course'),/unavailable/);
  assert.deepEqual(await (await call(otherCapability,null)).json(),{paid:false,freeTrial:true,contact:false});
  await db.query("INSERT INTO aw_pro_lab.stripe_capability(listing_id,connected,details_submitted,charges_enabled,payouts_enabled,verified_at) VALUES($1,true,true,true,false,now())",[A]);
  assert.equal((await (await call(capability,null)).json()).paid,false);
  await assert.rejects(lab.assertPaidOfferAvailable(A,'course'),/unavailable/);
  await db.query("UPDATE aw_pro_lab.stripe_capability SET payouts_enabled=true WHERE listing_id=$1",[A]);
  assert.equal((await (await call(capability,null)).json()).paid,true);
  await lab.assertPaidOfferAvailable(A,'course');
  assert.equal((await call(capability,sessionA,'PATCH',{paid:true})).status,404);
  assert.equal((await (await call(otherCapability,null)).json()).paid,false);
  const q=await call(quota,sessionA);assert.equal(q.status,200);assert.ok(q.headers.get('cache-control')?.includes('no-store'));
  assert.deepEqual(await q.json(),{listingId:A,offerId:'course',quota:10,revision:0,allocated:2,available:8});
  assert.equal((await call(quota,sessionB)).status,404);
  assert.equal((await call(quota,sessionA,'PATCH',{revision:0,quota:1})).status,409);
  assert.equal((await call(quota,sessionA,'PATCH',{revision:0,quota:4})).status,200);
  assert.equal((await call(quota,sessionA,'PATCH',{revision:0,quota:8})).status,409);
  assert.equal((await call(other,sessionA,'PATCH',{revision:0,quota:7})).status,404);
  assert.equal((await (await call(quota,sessionA)).json()).available,2);
  assert.equal((await (await call(other,sessionB)).json()).quota,10);
  assert.equal((await db.query('SELECT * FROM aw_pro_lab.quota_audit')).rows.length,1);
  await db.query('UPDATE aw_pro_lab.stripe_capability SET charges_enabled=false WHERE listing_id=$1',[A]);
  assert.equal((await (await call(capability,null)).json()).paid,false);
  await assert.rejects(lab.assertPaidOfferAvailable(A,'course'),/unavailable/);
  await lab.revoke(reviewer,A,'alice');assert.equal((await call(quota,sessionA)).status,404);assert.equal((await call(A,sessionA)).status,404);
  await db.query('UPDATE aw_pro_lab.test_sessions SET revoked_at=now() WHERE token_hash=$1',[hash(sessionB)]);
  assert.equal((await call(B,sessionB)).status,404);
  const off=createInstituteWorkspaceHandlers({origin,enabled:false});
  assert.equal((await dispatchInstituteRequest(off,new Request(origin+path+A),[A])).status,503);
 }finally{if(server){server.closeAllConnections();await new Promise<void>(resolve=>server!.close(()=>resolve()));}await db.close();}
});
