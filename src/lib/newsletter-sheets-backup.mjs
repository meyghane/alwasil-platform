import {lists} from './newsletter-model.mjs';

const tab = Object.freeze({[lists.public]:'Particuliers \u2013 B2C',[lists.pro]:'Organismes \u2013 B2B'});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const iso = v => v == null ? '' : new Date(v).toISOString();
// Worker re-reads the authoritative CRM row before delivery. Never export a
// pending / unconfirmed contact or tokens; use literal strings, not formulas.
export function backupMembership(record, now) {
  if (!record || !uuid.test(record.id) || !Object.hasOwn(tab,record.key?.list) ||
      !['active','unsubscribed'].includes(record.status) || !Number.isFinite(record.confirmedAt) ||
      !Number.isFinite(now)) return null;
  return { operation:'upsert', key:record.id, tab:tab[record.key.list],
    cells:[record.id, record.key.email, record.status, iso(record.requestedAt),
      iso(record.confirmedAt), iso(record.unsubscribedAt),record.consentVersion,record.source,iso(now)] };
}
export function backupDeletion(id,list) {
  if(typeof id!=='string'||!uuid.test(id)||!Object.hasOwn(tab,list))return null;
  return {operation:'delete',key:id,tab:tab[list]};
}
