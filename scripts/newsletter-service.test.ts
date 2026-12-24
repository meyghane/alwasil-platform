import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newsletterService} from '../src/lib/newsletter-service.mjs';
import {lists} from '../src/lib/newsletter-model.mjs';
import {randomBytes,createDecipheriv} from 'node:crypto';

function fixture(){
  let records=new Map(),jobs=new Map(),tail=Promise.resolve(),now=Date.now(),failAck=false;
  const mk=j=>[j.id,j.revision,j.kind].join(':');
  const store={transact(work){
    const run=tail.then(async()=>{
      const r=structuredClone(records),q=structuredClone(jobs);
      const tx={
        lockId:async id=>r.get(id),
        lockKey:async key=>[...r.values()].find(x=>JSON.stringify(x.record.key)===JSON.stringify(key)),
        save:async(record,revision,sealed)=>{r.set(record.id,{record,revision,sealed});},
        erase:async record=>{r.delete(record.id);},
        enqueue:async job=>{if(!q.has(mk(job)))q.set(mk(job),{...job,delivered:false});},
        lockJob:async job=>q.get(mk(job)),
        ack:async job=>{if(failAck){failAck=false;throw new Error('simulated ack failure');}q.set(mk(job),{...q.get(mk(job)),delivered:true,sealed:null});}
      };
      const result=await work(tx);records=r;jobs=q;return result;
    });tail=run.catch(()=>{});return run;
  }};
  const secret=randomBytes(32),service=newsletterService({store,secret,clock:()=>now});
  const mails=new Map(),sheets=new Map();
  const adapters={mailer:{confirm:async data=>{mails.set(data.idempotencyKey,data);}},sheets:{upsert:async data=>{sheets.set(data.key,data);},remove:async data=>{sheets.delete(data.key);}}};
  const request=overrides=>service.request({email:'tester@example.invalid',list:lists.public,checked:true,...overrides});
  return {service,request,adapters,mails,sheets,records:()=>records,jobs:()=>[...jobs.values()],advance:ms=>{now+=ms;},failNextAck:()=>{failAck=true;},secret};
}
test('concurrent requests dedupe; double opt-in before sheet; failed ack retries safely',async()=>{
  const f=fixture();
  await Promise.all([f.request({}),f.request({email:' TESTER@example.invalid '})]);
  assert.equal(f.records().size,1);assert.equal(f.jobs().length,1);
  const job=f.jobs()[0];assert.equal(f.sheets.size,0);assert.equal(f.mails.size,0);
  f.failNextAck();await assert.rejects(f.service.deliver(job,f.adapters));
  assert.equal(await f.service.deliver(job,f.adapters),'delivered');
  assert.equal(await f.service.deliver(job,f.adapters),'duplicate');assert.equal(f.mails.size,1);
  const mail=[...f.mails.values()][0];
  assert.equal(await f.service.confirm({id:mail.id,token:'a'.repeat(43)}),false);
  assert.equal(await f.service.confirm(mail),true);
  assert.equal(await f.service.confirm(mail),false);
  const sheet=f.jobs().find(j=>j.kind==='sheet-upsert');
  assert.equal(await f.service.deliver(sheet,f.adapters),'delivered');
  assert.equal(f.sheets.get(mail.id).cells[2],'active');
  assert.equal(f.sheets.get(mail.id).tab,'Particuliers '+String.fromCharCode(8211)+' B2C');
});
test('separate lists, expired token, stale job, source and consent',async()=>{
  const f=fixture();
  assert.equal(await f.request({checked:false}),false);
  assert.equal(await f.request({list:lists.pro}),false);
  await f.request({});
  await f.request({list:lists.pro,verifiedOrganizationId:'00000000-0000-4000-8000-000000000001'});
  assert.equal(f.records().size,2);
  const [pub,pro]=f.jobs();
  await f.service.deliver(pub,f.adapters);
  await f.service.deliver(pro,f.adapters);
  const p=[...f.mails.values()].find(x=>x.list===lists.public);
  const b=[...f.mails.values()].find(x=>x.list===lists.pro);
  assert.equal(await f.service.confirm({id:b.id,token:p.token}),false);
  assert.equal(await f.service.confirm(b),true);
  f.advance(49*3600000);
  assert.equal(await f.service.confirm(p),false);
  await f.request({});
  assert.equal(f.jobs().filter(x=>x.kind==='confirm-email').length,3);
  assert.equal(await f.service.deliver(pub,f.adapters),'duplicate');
  await f.service.deliver(f.jobs().find(x=>x.kind==='sheet-upsert'),f.adapters);
  assert.equal(f.sheets.get(b.id).tab,'Organismes '+String.fromCharCode(8211)+' B2B');
});

test('unsubscribe scope, stale sync and erasure',async()=>{
  const f=fixture();await f.request({});
  await f.service.deliver(f.jobs()[0],f.adapters);
  const mail=[...f.mails.values()][0];await f.service.confirm(mail);
  const sealed=f.records().get(mail.id).sealed;
  const [iv,data,tail,tag]=sealed.split('.').map(x=>Buffer.from(x,'base64url'));
  const decipher=createDecipheriv('aes-256-gcm',f.secret,iv);decipher.setAuthTag(tag);
  const token=Buffer.concat([decipher.update(data),decipher.update(tail),decipher.final()]).toString();
  assert.equal(await f.service.unsubscribe({id:mail.id,token}),true);
  assert.equal(await f.service.unsubscribe({id:mail.id,token}),false);
  const [_,active,unsub]=f.jobs();
  assert.equal(await f.service.deliver(active,f.adapters),'stale');
  assert.equal(await f.service.deliver(unsub,f.adapters),'delivered');
  assert.equal(f.sheets.get(mail.id).cells[2],'unsubscribed');
  assert.equal(await f.service.eraseVerifiedMembership(mail.id),true);
  assert.equal(f.records().size,0);
  assert.equal(await f.service.deliver(f.jobs().at(-1),f.adapters),'delivered');
  assert.equal(f.sheets.size,0);
});
