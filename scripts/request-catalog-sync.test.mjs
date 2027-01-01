import test from 'node:test';
import assert from 'node:assert/strict';
import {requestCatalogueSync} from './request-catalog-sync.mjs';
test('ack only when the two durable revisions agree',async()=>{
 let polls=0;const storage={getHead:async()=>({revision:'12'}),getRecovery:async()=>({revision:++polls>1?'12':'11'})};
 const r=await requestCatalogueSync({sourceRepo:'owner/repo',dispatchToken:'fake',storage,expectedRevision:'12',fetcher:async()=>new Response(null,{status:204}),wait:async()=>{},timeoutMs:1000});
 assert.deepEqual(r,{status:'synchronized',revision:'12'});
 assert.equal(polls,2);
});
test('refuse acknowledgement after dispatch failure',async()=>{
 await assert.rejects(requestCatalogueSync({sourceRepo:'owner/repo',dispatchToken:'fake',storage:{},expectedRevision:'12',fetcher:async()=>new Response(null,{status:403})}),/sync pending/);
});
