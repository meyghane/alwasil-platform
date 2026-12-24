import test from 'node:test';
import assert from 'node:assert/strict';
import {preProvision,canEditWorkspace,kidNoorSource,kidNoorWorkspace,kidNoorDraft,projectDraft,offerCTA,paidCommission,type Workspace} from '../src/app/pro/apercu/InstituteWorkspaceModel';

test('stable preprovision, without member or invitation',()=>{
 assert.equal(kidNoorWorkspace.id,kidNoorSource.listingId);
 assert.deepEqual(kidNoorWorkspace.members,[]);
 assert.equal(kidNoorWorkspace.lifecycle,'unclaimed');
 assert.deepEqual(preProvision(kidNoorSource,kidNoorWorkspace),kidNoorWorkspace);
 assert.equal(canEditWorkspace(kidNoorWorkspace,kidNoorWorkspace.id,'fake-subject'),false);
});
test('verified principal scoped to own active workspace only',()=>{
 const a:Workspace={...kidNoorWorkspace,lifecycle:'active',members:[{subject:'a',role:'owner',verified:true,active:true}]};
 const secondId='11111111-2222-4333-8444-555555555555';
 const b:Workspace={...preProvision({...kidNoorSource,listingId:secondId,publicPath:'/fiches/'+secondId+'/demo'}),lifecycle:'active',members:[{subject:'b',role:'editor',verified:true,active:true}]};
 assert.equal(canEditWorkspace(a,a.id,'a'),true);
 assert.equal(canEditWorkspace(a,b.id,'a'),false);
 assert.equal(canEditWorkspace(b,b.id,'a'),false);
 assert.equal(canEditWorkspace(b,b.id,'b'),true);
 assert.equal(canEditWorkspace(a,a.id,null),false);
 assert.equal(canEditWorkspace({...a,members:[{...a.members[0],verified:false}]},a.id,'a'),false);
 assert.equal(canEditWorkspace({...a,members:[{...a.members[0],active:false}]},a.id,'a'),false);
 assert.throws(()=>preProvision(kidNoorSource,b));
});
test('projection follows editable fields, no assumed commercial terms',()=>{
 const p=projectDraft({...kidNoorDraft,name:'Edited title',quota:'',price:''});
 assert.equal(p.title,'Edited title');assert.equal(p.quota,'Non défini');assert.equal(p.price,'À confirmer');
 assert.equal(p.cta,'Je m’abonne');
 assert.equal(projectDraft({...kidNoorDraft,offerType:'trial'}).cta,'2 cours d’essai gratuits');
 assert.equal(offerCTA('oneoff'),'Réserver ma place');
 assert.ok(!JSON.stringify(p).includes('commission'));
});
test('commission only on confirmed paid installments, not free trial',()=>{
 assert.equal(paidCommission(10000,'confirmed','subscription'),500);
 assert.equal(paidCommission(10000,'confirmed','oneoff'),500);
 assert.equal(paidCommission(10000,'pending','subscription'),0);
 assert.equal(paidCommission(10000,'refunded','subscription'),0);
 assert.equal(paidCommission(0,'confirmed','trial'),0);
 assert.equal(paidCommission(10000,'confirmed','trial'),0);
 assert.throws(()=>paidCommission(-100,'confirmed','oneoff'));
});
