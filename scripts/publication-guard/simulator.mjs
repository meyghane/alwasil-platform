import { isDeepStrictEqual } from 'node:util';
import { planPublication, hashPublicationPayload } from './preflight.mjs';
import { canonicalSchedule, expiredSchedule, strictInstant } from './time.mjs';

const publicStates = new Set(['approved', 'published']);
const publicCategories = new Set(['event','mosque','library','institute','pool','solidarity','omra']);
const mapCategories = new Set(['event','mosque','library','institute','pool','solidarity']);
const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const blocked = reason => ({ state:'blocked', reason });

function projection(records, version, now) {
  const view = { version, rubrics:{}, details:{}, sitemap:[], map:[] };
  for (const record of records) {
    if (!publicStates.has(record.state)) continue;
    const schedule = canonicalSchedule(record);
    if (!schedule) throw new Error('Unusable schedule');
    if (expiredSchedule(schedule, now)) continue;
    if (!uuid.test(record.id) || !publicCategories.has(record.category) || typeof record.title !== 'string')
      throw new Error('Unusable public identity');
    const card = { id:record.id, title:record.title };
    // Omra is a rubric card only in this fixture adapter, not an invented detail path.
    if (record.category !== 'omra') {
      if (!safeSlug.test(record.slug ?? '')) throw new Error('Unusable slug');
      card.path = '/fiches/'+record.id+'/'+record.slug;
      if (Object.hasOwn(view.details,card.id)) throw new Error('Duplicate public identity');
      view.details[card.id] = { ...card };
      view.sitemap.push(card.path);
    }
    (view.rubrics[record.category] ??= []).push(card);
    const pin = record.point;
    if (card.path && mapCategories.has(record.category) && record.online !== true &&
        pin?.publicAddressVerified === true && ['address','building'].includes(pin.precision) &&
        Number.isFinite(pin.lat) && Number.isFinite(pin.lng) &&
        Math.abs(pin.lat)<=90 && Math.abs(pin.lng)<=180) {
      view.map.push({ path:card.path, lat:pin.lat, lng:pin.lng });
    }
  }
  return view;
}

// In-memory only. One reference swap publishes the snapshot and receipt together.
// This does not implement a production lock, durable storage, or a cache purge.
export function createPublicationSimulator({ records = [], now, environment = 'preview' } = {}) {
  const current = strictInstant(now);
  if (!['local','preview'].includes(environment) || !current ||
      !Array.isArray(records) || records.some(row=>row.synthetic!==true)) throw new TypeError('Synthetic fixtures only');
  let active = { version:'sandbox-0', sequence:0, records:structuredClone(records), receipts:[] };
  active.public = projection(active.records, active.version, current);
  const staged = new WeakMap();
  return {
    read: () => structuredClone(active),
    stage({ request, candidateId, fields } = {}) {
      if (!request || request.synthetic !== true || request.environment !== environment ||
          !fields || typeof fields !== 'object') return blocked('fixture-required');
      const hash = hashPublicationPayload(request, fields);
      if (!hash) return blocked('payload-invalid');
      const candidate = { ...request, contentHash:hash };
      const catalog = { environment, synthetic:true, complete:true, version:active.version, records:active.records };
      const plan = planPublication({ request:candidate,catalog,receipts:active.receipts,now,environment });
      if (plan.state !== 'ready') return plan;
      const id = plan.targetId ?? candidateId;
      if (!uuid.test(id ?? '') || (!plan.targetId && active.records.some(row=>row.id === id)))
        return blocked('candidate-id-invalid');
      const original = active.records.find(row=>row.id===id);
      // A slug is part of the public URL; never change it during an in-place update.
      if (original && fields.slug!==undefined && fields.slug!==original.slug) return blocked('canonical-change');
      const record = {
        id, synthetic:true, state:'approved', category:candidate.category, title:candidate.title,
        sourceKey:candidate.sourceKey, placeKey:candidate.placeKey, startsAt:candidate.startsAt,
        endsAt:candidate.endsAt,timeZone:candidate.timeZone,prayer:candidate.prayer,
        slug:original?.slug ?? fields.slug, online:fields.online === true, point:structuredClone(fields.point)
      };
      const sequence=active.sequence+1, version='sandbox-'+sequence;
      const next = {
        version,sequence,
        records:original ? active.records.map(row=>row.id===id?record:row) : [...active.records,record],
        receipts:[...active.receipts,{ environment,requestId:candidate.requestId,fingerprint:plan.fingerprint,id,version }]
      };
      try { next.public=projection(next.records,version,current); }
      catch { return blocked('projection-invalid'); }
      const ticket=Object.freeze({});
      staged.set(ticket,{ base:active,next });
      return { state:'staged',ticket,public:structuredClone(next.public) };
    },
    discard(ticket) { return staged.delete(ticket); },
    commit(ticket, observed) {
      const prepared=staged.get(ticket);
      if (!prepared) return blocked('candidate-missing');
      staged.delete(ticket);
      if (prepared.base!==active) return blocked('version-conflict');
      if (!isDeepStrictEqual(observed,prepared.next.public)) return blocked('projection-mismatch');
      active=prepared.next;
      return { state:'applied', receipt:structuredClone(active.receipts.at(-1)) };
    }
  };
}
