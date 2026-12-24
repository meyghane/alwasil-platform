import test from 'node:test';
import assert from 'node:assert/strict';
import { lists, membershipKey, requestConsent, confirmConsent, unsubscribe, maySendNewsletter } from '../src/lib/newsletter-model.mjs';

const a = '12345678-1234-1234-1234-123456789abc';
const b = '12345678-1234-1234-1234-123456789abd';
const pub = membershipKey('  TEST@example.invalid ', lists.public);
const pro = membershipKey('test@example.invalid', lists.pro, a);
const otherPro = membershipKey('test@example.invalid', lists.pro, b);
const source = (key:any) => key.list===lists.public?'public-footer':'authenticated-pro-settings';
const subscribe = (key:any, now=100) => requestConsent({key, checked:true, source:source(key),now})!;
test('only valid scopes and emails, no public org nor unverified Pro scope',()=>{
  assert.equal(pub!.email,'test@example.invalid');
  assert.equal(membershipKey('test@example.invalid', lists.pro),null);
  assert.equal(membershipKey('test@example.invalid', lists.public,a),null);
  assert.equal(membershipKey('bad',lists.public),null);
});
test('explicit opt-in and source are necessary',()=>{
  assert.equal(requestConsent({key:pub,checked:false,source:'public-footer',now:100}),null);
  assert.equal(requestConsent({key:pro,checked:true,source:'public-footer',now:100}),null);
});
test('pending state cannot receive newsletter and stores hash rather than token',()=>{
  const req=subscribe(pub);
  assert.equal(req.record.status,'pending');
  assert.notEqual(req.confirmationToken,req.record.confirmHash);
  assert.equal(maySendNewsletter(req.record,lists.public,'public'),false);
  assert.equal(confirmConsent(req.record,'bad',101),null);
});
test('expired confirmation rejected; confirmed token cannot replay',()=>{
  const req=subscribe(pub);
  assert.equal(confirmConsent(req.record,req.confirmationToken,req.record.confirmExpiresAt),null);
  const confirmed=confirmConsent(req.record,req.confirmationToken,101)!;
  assert.equal(confirmed.record.status,'active');
  assert.equal(confirmConsent(confirmed.record,req.confirmationToken,102),null);
  assert.equal(maySendNewsletter(confirmed.record,lists.public,'public'),true);
});
test('same address retains separate public and Pro memberships',()=>{
  const p=subscribe(pub), q=subscribe(pro), r=subscribe(otherPro);
  assert.equal(confirmConsent(q.record,p.confirmationToken,101),null);
  assert.equal(confirmConsent(r.record,q.confirmationToken,101),null);
  const cp=confirmConsent(p.record,p.confirmationToken,101)!;
  const cq=confirmConsent(q.record,q.confirmationToken,101)!;
  assert.equal(maySendNewsletter(cq.record,lists.public,'public'),false);
  assert.equal(maySendNewsletter(cq.record,lists.pro,b),false);
  assert.equal(unsubscribe(cq.record,cp.unsubscribeToken,102),null);
  const stopped=unsubscribe(cp.record,cp.unsubscribeToken,102)!;
  assert.equal(maySendNewsletter(stopped,lists.public,'public'),false);
  assert.equal(maySendNewsletter(cq.record,lists.pro,a),true);
});
test('duplicate pending and active do not schedule additional confirmations; re-opt-in resets',()=>{
  const p=subscribe(pub);
  const repeated=requestConsent({key:pub,checked:true,source:'public-footer',now:101,existing:p.record})!;
  assert.equal(repeated.confirmationToken,null);
  const c=confirmConsent(p.record,p.confirmationToken,101)!;
  assert.equal(requestConsent({key:pub,checked:true,source:'public-footer',now:102,existing:c.record})!.confirmationToken,null);
  const stopped=unsubscribe(c.record,c.unsubscribeToken,103)!;
  const next=requestConsent({key:pub,checked:true,source:'public-footer',now:104,existing:stopped})!;
  assert.equal(next.record.status,'pending');
  assert.equal(next.record.confirmedAt,null);
  assert.equal(confirmConsent(next.record,p.confirmationToken,105),null);
});

