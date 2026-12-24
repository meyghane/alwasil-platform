import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { membershipKey, lists, requestConsent, confirmConsent, unsubscribe } from './newsletter-model.mjs';
import { backupMembership, backupDeletion } from './newsletter-sheets-backup.mjs';

const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validId=id=>typeof id==='string' && idPattern.test(id);
const validToken=token=>typeof token==='string' && tokenPattern.test(token);
const box=(secret,text)=>{
  const iv=randomBytes(12), c=createCipheriv('aes-256-gcm',secret,iv);
  return [iv,c.update(text,'utf8'),c.final(),c.getAuthTag()].map(x=>x.toString('base64url')).join('.');
};
const unbox=(secret,value)=>{
  const [iv,data,tail,tag]=value.split('.').map(x=>Buffer.from(x,'base64url'));
  const d=createDecipheriv('aes-256-gcm',secret,iv);d.setAuthTag(tag);
  return Buffer.concat([d.update(data),d.update(tail),d.final()]).toString('utf8');
};

// The store owns transactions and locks. A job contains IDs and an encrypted
// token only, never email. Provider and Sheet belong to an isolated worker.
export function newsletterService({store,secret,clock=Date.now}) {
  if (!Buffer.isBuffer(secret)||secret.length!==32) throw new Error('newsletter secret missing');
  return {
    // Pro scope must be a server-resolved verified membership; never pass
    // user-provided organization directly. No automatic enrollment.
    async request({email,list,verifiedOrganizationId=null,checked}) {
      const key=membershipKey(email,list,verifiedOrganizationId);
      if(!key||checked!==true)return false;
      const now=clock();
      return store.transact(async tx=>{
        const old=await tx.lockKey(key);
        const result=requestConsent({key,checked,now,existing:old?.record??null,source:list===lists.public?'public-footer':'authenticated-pro-settings'});
        if(!result)return false;
        if(!result.confirmationToken)return true;
        const revision=(old?.revision??0)+1;
        await tx.save(result.record,revision,null);
        await tx.enqueue({id:result.record.id,revision,kind:'confirm-email',sealed:box(secret,result.confirmationToken)});
        return true;
      });
    },
    async confirm({id,token}) {
      if(!validId(id)||!validToken(token))return false;
      return store.transact(async tx=>{
        const old=await tx.lockId(id), result=old&&confirmConsent(old.record,token,clock());
        if(!result)return false;
        const revision=old.revision+1;
        await tx.save(result.record,revision,box(secret,result.unsubscribeToken));
        await tx.enqueue({id,revision,kind:'sheet-upsert',sealed:null});
        return true;
      });
    },
    async unsubscribe({id,token}) {
      if(!validId(id)||!validToken(token))return false;
      return store.transact(async tx=>{
        const old=await tx.lockId(id), record=old&&unsubscribe(old.record,token,clock());
        if(!record)return false;
        const revision=old.revision+1;
        await tx.save(record,revision,null);
        await tx.enqueue({id,revision,kind:'sheet-upsert',sealed:null});
        return true;
      });
    },
    // Internal, verified administrative erasure only; no public endpoint.
    async eraseVerifiedMembership(id){
      if(!validId(id))return false;
      return store.transact(async tx=>{
        const old=await tx.lockId(id);
        if(!old)return false;
        await tx.erase(old.record);
        await tx.enqueue({id,revision:old.revision+1,kind:'sheet-delete',sealed:null,list:old.record.key.list});
        return true;
      });
    },
    // Provider must dedupe by the key; Sheet adapter must upsert exact ID,
    // return only after readback. Serialized membership locks prevent
    // stale external writes during concurrent transitions; retry safe.
    async deliver(job,{mailer,sheets}) {
      return store.transact(async tx=>{
        const old=await tx.lockId(job.id), current=await tx.lockJob(job);
        if(!current||current.delivered)return 'duplicate';
        if(job.kind!=='sheet-delete'&&(!old||old.revision!==job.revision)){await tx.ack(job);return 'stale';}
        const key=[job.id,job.revision,job.kind].join(':');
        if(job.kind==='confirm-email'){
          if(old.record.status!=='pending'||clock()>=old.record.confirmExpiresAt){await tx.ack(job);return 'expired';}
          await mailer.confirm({id:job.id,email:old.record.key.email,list:old.record.key.list,token:unbox(secret,current.sealed),idempotencyKey:key});
        } else if(job.kind==='sheet-upsert'){
          const data=backupMembership(old.record,clock());
          if(!data)throw new Error('invalid backup event');
          await sheets.upsert(data,key);
        } else if(job.kind==='sheet-delete'){
          if(old)throw new Error('cannot erase existing membership');
          const data=backupDeletion(job.id,current.list);
          if(!data)throw new Error('invalid deletion event');
          await sheets.remove(data,key);
        } else throw new Error('unknown outbox job');
        await tx.ack(job);return 'delivered';
      });
    }
  };
}
