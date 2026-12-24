import test from 'node:test';
import assert from 'node:assert/strict';
import {lists,membershipKey,requestConsent,confirmConsent,unsubscribe} from '../src/lib/newsletter-model.mjs';
import {backupMembership,backupDeletion} from '../src/lib/newsletter-sheets-backup.mjs';
test('backup exports only confirmed membership, per list, no token',()=>{
 const key=membershipKey('test@example.invalid',lists.public);
 const req=requestConsent({key,checked:true,source:'public-footer',now:100})!;
 assert.equal(backupMembership(req.record,101),null);
 const c=confirmConsent(req.record,req.confirmationToken,101)!;
 const row=backupMembership(c.record,102)!;
 assert.equal(row.tab,'Particuliers \u2013 B2C');
 assert.equal(row.cells.length,9);
 assert.equal(row.cells[0],c.record.id);
 assert.equal(row.cells[2],'active');
 assert.equal(JSON.stringify(row).includes(c.unsubscribeToken),false);
 const stopped=unsubscribe(c.record,c.unsubscribeToken,103)!;
 assert.equal(backupMembership(stopped,104)!.cells[2],'unsubscribed');
 assert.equal(backupMembership(stopped,104)!.key,row.key);
 assert.deepEqual(backupDeletion(row.key,lists.public),{operation:'delete',key:row.key,tab:row.tab});
});
test('Pro backup is isolated, distinct CRM ID even with same email',()=>{
 const key=membershipKey('test@example.invalid',lists.pro,'12345678-1234-1234-1234-123456789abc');
 const p=requestConsent({key,checked:true,source:'authenticated-pro-settings',now:100})!;
 const c=confirmConsent(p.record,p.confirmationToken,101)!;
 const row=backupMembership(c.record,102)!;
 assert.equal(row.tab,'Organismes \u2013 B2B');
 assert.equal(backupDeletion(row.key,'anything'),null);
});
