import { createHash } from 'node:crypto';
import { canonicalSchedule, expiredSchedule, strictInstant, mayShareCivilDay } from './time.mjs';

const scopes = new Set(['local', 'preview', 'production']);
const categories = new Set(['event', 'mosque', 'library', 'institute', 'pool', 'solidarity', 'omra']);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const digest = /^[a-f0-9]{64}$/;
const editorialStates = new Set(['draft', 'approved', 'published', 'withdrawn', 'expired', 'rejected']);
const text = s => typeof s === 'string' ? s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim() : '';
const reply = (state, reason, extra) => ({ state, reason, ...extra });
const identity = x => {
  const title = text(x.title), location = text(x.placeKey);
  const timed = x.category === 'event' || x.category === 'omra';
  const schedule = canonicalSchedule(x);
  const date = timed && schedule ? [schedule.precision,schedule.start,schedule.prayer,
    schedule.precision === 'instant' ? null : schedule.zone] : null;
  return categories.has(x.category) && title && location && (!timed || date)
    ? JSON.stringify([x.category, title, location, date]) : '';
};
const cleanSource = value => typeof value === 'string' && /^[a-z0-9][a-z0-9:/._-]{2,239}$/.test(value) ? value : '';
const fingerprint = args => createHash('sha256').update(JSON.stringify(args)).digest('hex');

// The adapter hashes this envelope before the guard. Timings appear only here,
// never as display strings in fields, so equivalent timestamps hash identically.
export function hashPublicationPayload(row, fields) {
  const schedule = canonicalSchedule(row);
  if (!schedule || !fields || typeof fields !== 'object' || Array.isArray(fields)) return null;
  const stable = value => {
    if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return value;
    if (Array.isArray(value)) return value.map(stable);
    if (!value || Object.getPrototypeOf(value) !== Object.prototype) throw new TypeError('Expected plain JSON');
    return Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])]));
  };
  if (['startsAt','endsAt','timeZone','prayer'].some(k=>Object.hasOwn(fields,k))) return null;
  try { return fingerprint([schedule,stable(fields)]); } catch { return null; }
}

/**
 * No side effects. Integration must load a complete, authoritative catalog for
 * this environment, including non-public states, and verify sources itself.
 */
export function planPublication({ request, catalog, receipts = [], now, environment }) {
  if (!request || !catalog || !scopes.has(environment) ||
      request.environment !== environment || catalog.environment !== environment) {
    return reply('blocked', 'environment-mismatch');
  }
  if (environment !== 'production' && (catalog.synthetic !== true || request.synthetic !== true)) {
    return reply('blocked', 'real-data-not-allowed');
  }
  if (environment === 'production' && (catalog.synthetic !== false || request.synthetic !== false)) {
    return reply('blocked', 'synthetic-data-not-allowed');
  }
  if (catalog.complete !== true || !Array.isArray(catalog.records) || !Array.isArray(receipts) ||
      typeof catalog.version !== 'string' || !catalog.version ||
      typeof request.expectedVersion !== 'string' || !request.expectedVersion) {
    return reply('blocked','catalog-unavailable');
  }

  const schedule = canonicalSchedule(request), current = strictInstant(now);
  if (!schedule || !current) return reply('blocked','invalid-date');
  const key = identity(request), source = cleanSource(request.sourceKey);
  const id = request.id ?? null;
  if (!key || !source || (id && !uuid.test(id)) || !digest.test(request.contentHash ?? '') ||
      typeof request.requestId !== 'string' || !/^[a-zA-Z0-9_-]{8,96}$/.test(request.requestId)) {
    return reply('blocked','identity-incomplete');
  }
  const hash = fingerprint([environment, id, key, source, request.contentHash, schedule]);
  const earlier = receipts.filter(row => row && row.environment === environment && row.requestId === request.requestId);
  if (earlier.length > 1 || (earlier.length && earlier[0].fingerprint !== hash)) return reply('blocked','retry-conflict');
  if (earlier.length) return reply('unchanged','already-applied');

  if (request.expectedVersion !== catalog.version) return reply('blocked','version-conflict');
  if (request.sourceVerified !== true || request.sourceConflicted !== false) return reply('blocked','source-unconfirmed');
  if (expiredSchedule(schedule,current)) return reply('blocked','expired');

  const records = catalog.records;
  if (records.some(row => !row || !uuid.test(row.id ?? '') || !editorialStates.has(row.state) ||
      !identity(row) || !cleanSource(row.sourceKey)) || new Set(records.map(row => row.id)).size !== records.length) {
    return reply('blocked','catalog-inconsistent');
  }
  const target = id ? records.find(row => row.id === id) : undefined;
  if (id && !target) return reply('blocked','target-missing');
  if (target && ['withdrawn','expired','rejected'].includes(target.state)) return reply('blocked','protected-status');
  if (target && (target.sourceKey !== source || target.category !== request.category)) return reply('review','target-source-changed');
  const matches = records.filter(row => row.id !== id && (row.sourceKey === source || identity(row) === key ||
    (row.category === request.category && text(row.title) === text(request.title) &&
      text(row.placeKey) === text(request.placeKey) && mayShareCivilDay(request,row))));
  if (matches.length) return reply('review','possible-duplicate',{ matches: matches.map(r => r.id) });
  return reply('ready',target ? 'update-in-place' : 'create-once',
    { fingerprint: hash, expectedVersion: catalog.version, targetId: target?.id ?? null });
}

/** Compare outputs after the release; no network and no page body logging. */
export function verifyPublication({ id, expectedVersion, probes }) {
  if (!uuid.test(id ?? '') || typeof expectedVersion !== 'string' || !expectedVersion || !probes) return false;
  const { listing, detail, sitemap } = probes;
  if (![listing, detail, sitemap].every(p => p?.status === 200 && p.version === expectedVersion)) return false;
  const canonical = detail.canonicalPath;
  if (typeof canonical !== 'string' || !canonical.startsWith('/fiches/' + id + '/') ||
      !/^\/fiches\/[a-f0-9-]+\/[a-z0-9-]+$/.test(canonical) || detail.id !== id) return false;
  return Array.isArray(listing.paths) && listing.paths.filter(path => path === canonical).length === 1 &&
    Array.isArray(sitemap.paths) && sitemap.paths.filter(path => path === canonical).length === 1;
}

