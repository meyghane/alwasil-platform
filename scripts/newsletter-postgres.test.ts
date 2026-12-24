import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {postgresNewsletterStore} from '../src/lib/newsletter-postgres.mjs';
import {newsletterService} from '../src/lib/newsletter-service.mjs';
import {lists} from '../src/lib/newsletter-model.mjs';

test('isolated PGlite transaction and outbox with synthetic address', async()=>{
  const db=new PGlite();
  try{
    await db.exec(readFileSync(new URL('../docs/newsletter/schema-draft.sql',import.meta.url),'utf8'));
    await db.exec(readFileSync(new URL('../docs/newsletter/schema-staging-extension.sql',import.meta.url),'utf8'));
    const pool={connect:async()=>({query:(sql:string,args:unknown[])=>db.query(sql,args),release(){}})};
    const store=postgresNewsletterStore(pool);
    const svc=newsletterService({store,secret:randomBytes(32)});
    await svc.request({email:'pg-test@example.invalid',list:lists.public,verifiedOrganizationId:null,checked:true});
    await svc.request({email:'pg-test@example.invalid',list:lists.public,verifiedOrganizationId:null,checked:true});
    assert.equal((await store.jobs()).length,1);
    let mail:any;
    const adapters={mailer:{confirm:async(data:any)=>{mail=data;}},sheets:{upsert:async()=>{}}};
    await svc.deliver((await store.jobs())[0],adapters);
    assert.ok(mail.token);
    assert.equal(await svc.confirm(mail),true);
    assert.equal(await svc.confirm(mail),false);
    assert.equal((await store.jobs()).length,1);
    await svc.deliver((await store.jobs())[0],adapters);
    assert.equal((await store.jobs()).length,0);
    const result=await db.query('SELECT status, revision FROM newsletter_memberships');
    assert.deepEqual(result.rows,[{status:'active',revision:2}]);
  }finally{await db.close();}
});
