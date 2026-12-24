import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

export const consentVersion = 'newsletter-v1-2026-12';
export const lists = Object.freeze({ public: 'actualites-public', pro: 'actualites-pro' });
const ttl = 48 * 60 * 60 * 1000;

function normalizeEmail(email) {
  if (typeof email !== 'string') return null;
  const value = email.trim().toLowerCase();
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}
// Caller must derive Pro scope from authenticated organization membership;
// this function never accepts scope directly from a public browser request.
export function membershipKey(email, list, verifiedOrganizationId = null) {
  const clean = normalizeEmail(email);
  if (!clean) return null;
  if (list === lists.public && verifiedOrganizationId === null) return { email: clean, list, scope: 'public' };
  if (list === lists.pro && typeof verifiedOrganizationId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(verifiedOrganizationId)) {
    return { email: clean, list, scope: verifiedOrganizationId.toLowerCase() };
  }
  return null;
}
const digest = (token, purpose, key) => createHash('sha256').update(JSON.stringify([purpose,key.email,key.list,key.scope,token])).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const matches = (record, raw, purpose) => {
  const expected = purpose === 'confirm' ? record.confirmHash : record.unsubscribeHash;
  if (typeof raw !== 'string' || !/^[a-zA-Z0-9_-]{43}$/.test(raw) || !expected) return false;
  return timingSafeEqual(Buffer.from(expected,'hex'), Buffer.from(digest(raw,purpose,record.key),'hex'));
};
const eq = (a,b) => a?.email===b?.email && a?.list===b?.list && a?.scope===b?.scope;

// Call inside one transaction with row lock and rate limiting. The returned
// raw confirmation token is for the transactional message only, never logs.
export function requestConsent({ key, checked, source, now, existing = null }) {
  const validKey = key?.list===lists.public
    ? membershipKey(key.email,key.list,null)
    : membershipKey(key?.email,key?.list,key?.scope);
  if (!validKey || !eq(key,validKey) || checked!==true || !Number.isFinite(now) ||
      source !== (key.list === lists.public ? 'public-footer' : 'authenticated-pro-settings')) return null;
  if (existing && !eq(existing.key,key)) return null;
  if (existing?.status==='active' || (existing?.status==='pending' && now<existing.confirmExpiresAt)) return { record: existing, confirmationToken: null };
  const confirmationToken=token();
  return { record: {id:existing?.id??randomUUID(),key,status:'pending',consentVersion,source,requestedAt:now,confirmedAt:null,unsubscribedAt:null,
    confirmHash:digest(confirmationToken,'confirm',key),confirmExpiresAt:now+ttl,unsubscribeHash:null},confirmationToken };
}
export function confirmConsent(record, rawToken, now) {
  if (!record || record.status!=='pending' || !Number.isFinite(now) || now<record.requestedAt ||
      now>=record.confirmExpiresAt || !matches(record,rawToken,'confirm')) return null;
  const unsubscribeToken=token();
  return { record:{...record,status:'active',confirmedAt:now,confirmHash:null,confirmExpiresAt:null,
    unsubscribeHash:digest(unsubscribeToken,'unsubscribe',record.key)},unsubscribeToken };
}
export function unsubscribe(record, rawToken, now) {
  if (!record || record.status!=='active' || !Number.isFinite(now) || now<record.confirmedAt ||
      !matches(record,rawToken,'unsubscribe')) return null;
  return {...record,status:'unsubscribed',unsubscribedAt:now,unsubscribeHash:null};
}
export function maySendNewsletter(record, list, scope) {
  return record?.status==='active' && record.confirmedAt!==null && record.key.list===list && record.key.scope===scope;
}
