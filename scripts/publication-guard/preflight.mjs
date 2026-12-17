import { createHash } from 'node:crypto';

const scopes = new Set(['local', 'preview', 'production']);
const categories = new Set(['event', 'mosque', 'library', 'institute', 'pool', 'solidarity', 'omra']);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const digest = /^[a-f0-9]{64}$/;
const eventDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;
const editorialStates = new Set(['draft', 'approved', 'published', 'withdrawn', 'expired', 'rejected']);
const text = s => typeof s === 'string' ? s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim() : '';
const reply = (state, reason, extra) => ({ state, reason, ...extra });
const fineTime = value => typeof value === 'string' && eventDate.test(value) && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : '';
const identity = x => {
  const title = text(x.title), location = text(x.placeKey);
  const timed = x.category === 'event' || x.category === 'omra';
  const date = timed ? fineTime(x.startsAt) : '';
  return categories.has(x.category) && title && location && (!timed || date)
    ? JSON.stringify([x.category, title, location, date]) : '';
};
const cleanSource = value => typeof value === 'string' && /^[a-z0-9][a-z0-9:/._-]{2,239}$/.test(value) ? value : '';
const fingerprint = args => createHash('sha256').update(JSON.stringify(args)).digest('hex');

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

  const key = identity(request), source = cleanSource(request.sourceKey);
  const id = request.id ?? null;
  if (!key || !source || (id && !uuid.test(id)) || !digest.test(request.contentHash ?? '') ||
      typeof request.requestId !== 'string' || !/^[a-zA-Z0-9_-]{8,96}$/.test(request.requestId)) {
    return reply('blocked','identity-incomplete');
  }
  if (!fineTime(now) || (request.endsAt && !fineTime(request.endsAt)) ||
      (request.startsAt && request.endsAt && Date.parse(request.endsAt) < Date.parse(request.startsAt))) {
    return reply('blocked','invalid-date');
  }
  const hash = fingerprint([environment, id, key, source, request.contentHash, request.endsAt || null]);
  const earlier = receipts.filter(row => row && row.environment === environment && row.requestId === request.requestId);
  if (earlier.length > 1 || (earlier.length && earlier[0].fingerprint !== hash)) return reply('blocked','retry-conflict');
  if (earlier.length) return reply('unchanged','already-applied');

  if (request.expectedVersion !== catalog.version) return reply('blocked','version-conflict');
  if (request.sourceVerified !== true || request.sourceConflicted !== false) return reply('blocked','source-unconfirmed');
  if ((request.endsAt || request.startsAt) && Date.parse(request.endsAt || request.startsAt) <= Date.parse(now)) return reply('blocked','expired');

  const records = catalog.records;
  if (records.some(row => !row || !uuid.test(row.id ?? '') || !editorialStates.has(row.state) ||
      !identity(row) || !cleanSource(row.sourceKey)) || new Set(records.map(row => row.id)).size !== records.length) {
    return reply('blocked','catalog-inconsistent');
  }
  const target = id ? records.find(row => row.id === id) : undefined;
  if (id && !target) return reply('blocked','target-missing');
  if (target && ['withdrawn','expired','rejected'].includes(target.state)) return reply('blocked','protected-status');
  if (target && (target.sourceKey !== source || target.category !== request.category)) return reply('review','target-source-changed');
  const matches = records.filter(row => row.id !== id && (row.sourceKey === source || identity(row) === key));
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
