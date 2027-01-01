import test from 'node:test';
import assert from 'node:assert/strict';
import {synchronizeCommittedCatalogue} from '../src/lib/catalog-mutation';
test('committed mutation dispatches once; reports pending until both verified heads agree',async()=>{
 let dispatches=0;
 const ports={readRevision:async()=>'12',dispatch:async()=>{dispatches++;},getHead:async()=>({revision:'12'}),getRecovery:async()=>({revision:'11'})};
 const pending=await synchronizeCommittedCatalogue(ports);assert.equal(pending.sync,'pending');assert.equal(pending.revision,'12');assert.equal(dispatches,1);
 assert.equal((await synchronizeCommittedCatalogue({...ports,getRecovery:async()=>({revision:'12'})})).sync,'synchronized');
});
test('failed dispatch leaves committed mutation pending, never rollback or falsely acknowledged',async()=>{
 const p=await synchronizeCommittedCatalogue({readRevision:async()=>'5',dispatch:async()=>{throw Error('offline');},getHead:async()=>{throw Error('must not read');},getRecovery:async()=>null});
 assert.equal(p.sync,'pending');assert.equal(p.dispatched,false);assert.equal(p.revision,'5');
});

