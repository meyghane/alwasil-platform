import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPublicCatalog, catalogHead, hydrateListing, loadPublishedCatalog } from '../src/lib/public-catalog-model.ts';
import type { PublicListingDetail } from '../src/lib/public-listing-live.ts';
import type { Event } from '../src/data/events.ts';

const id = 'a4d52353-0ea4-4f90-bedf-b152884765ce';
const now = new Date('2026-12-14T23:15:00Z'); // Paris is already on the 15th.
const outage = async (): Promise<never> => { throw new Error('Neon unavailable'); };
function listing(overrides: Partial<PublicListingDetail> = {}): PublicListingDetail {
  return {
    id, category: 'event', city: 'Massy', title: 'Rendez-vous', department: '91',
    address: 'Rue publique', hours: '', slug: 'rendez-vous-massy', path: '/fiches/' + id + '/rendez-vous-massy',
    description: 'Un rendez-vous public organisé à Massy.', source: 'https://organisateur.fr/actualites',
    categoryPath: '/events', categoryLabel: 'Événements', categorySingular: 'Événement',
    organizer: 'Association', date: '2026-12-16', timeStart: '', timeEnd: '', price: '', location: '',
    updatedAt: new Date('2026-12-13T10:00:00Z'), lastVerifiedAt: null, ...overrides,
  };
}
const event = { id, title: 'Rendez-vous', date: '2026-12-16', format: 'presentiel', tags: [], isFree: true } satisfies Partial<Event>;

test('offline copy retains canonical URL and action, including after JSON round trip', async () => {
  const row = listing({ registration: 'https://organisateur.fr/inscription' });
  const seed = JSON.parse(JSON.stringify(buildPublicCatalog([row], [event as Event], now)));
  const catalog = await loadPublishedCatalog(outage, seed, now, async () => catalogHead(seed));
  assert.equal(catalog.fallback, true);
  assert.equal(catalog.events[0].id, id);
  assert.equal(catalog.listings[0].path, row.path);
  assert.equal(catalog.listings[0].registration, row.registration);
  assert.equal(hydrateListing(catalog.listings[0]).updatedAt?.toISOString(), row.updatedAt?.toISOString());
});

test('expired events are not revived; multiday events remain through their last day', async () => {
  const seed = buildPublicCatalog([
    listing({ date: '2026-12-14' }),
    listing({ date: '2026-12-14', endDate: '2026-12-15' }),
  ], [{ ...event, date: '2026-12-14' } as Event], now);
  const results = await loadPublishedCatalog(outage, seed, now, async () => catalogHead(seed));
  assert.equal(results.events.length, 0);
  assert.equal(results.listings.length, 1);
  assert.equal(results.listings[0].endDate, '2026-12-15');
});

test('fresh edits and removals win over the deployment seed', async () => {
  const seed = buildPublicCatalog([listing()], [event as Event], now);
  const updated = await loadPublishedCatalog(async () => buildPublicCatalog([listing({ title: 'Corrigé' })], [], now), seed, now);
  assert.equal(updated.listings[0].title, 'Corrigé');
  const removed = await loadPublishedCatalog(async () => buildPublicCatalog([], [], now), seed, now);
  assert.equal(removed.fallback, false);
  assert.deepEqual(removed.listings, []);
});

test('no backup is not an empty catalog; an expired snapshot is not reused', async () => {
  await assert.rejects(loadPublishedCatalog(outage, null, now), /Neon unavailable/);
  const seed = buildPublicCatalog([listing()], [], new Date('2026-11-20T00:00:00Z'));
  await assert.rejects(loadPublishedCatalog(outage, seed, now), /Neon unavailable/);
});

test('snapshot excludes unmodeled private fields and credential-bearing links', () => {
  const row = Object.assign(listing({ registration: 'https://organisateur.fr/r?token=private' }), { raw: { proof: 'private' } });
  const evt = { ...event, registrationUrl: 'https://user:pass@organisateur.fr', privateContact: 'private' } as Event;
  const snapshot = buildPublicCatalog([row], [evt], now);
  assert.equal(snapshot.listings[0].registration, undefined);
  assert.equal(snapshot.events[0].registrationUrl, undefined);
  assert.doesNotMatch(JSON.stringify(snapshot), /private/);
});

test('online events do not leak a physical address into the offline agenda', () => {
  const snapshot = buildPublicCatalog([], [{ ...event, format: 'enligne', address: 'private', location: 'private' } as Event], now);
  assert.equal(snapshot.events[0].address, undefined);
  assert.equal(snapshot.events[0].location, '');
});

test('withdrawal then cache loss cannot revive the deployment copy', async () => {
  const old = buildPublicCatalog([listing()], [event as Event], now);
  const withdrawn = buildPublicCatalog([], [], now);
  const current = async () => catalogHead(withdrawn);
  await assert.rejects(loadPublishedCatalog(outage, old, now, current), /Neon unavailable/);
  const result = await loadPublishedCatalog(outage, withdrawn, now, current);
  assert.deepEqual(result.events, []);
  assert.deepEqual(result.listings, []);
});

test('missing or unavailable published head fails closed on a cold cache', async () => {
  const seed = buildPublicCatalog([listing()], [event as Event], now);
  await assert.rejects(loadPublishedCatalog(outage, seed, now), /Neon unavailable/);
  await assert.rejects(loadPublishedCatalog(outage, seed, now, async () => null), /Neon unavailable/);
  await assert.rejects(loadPublishedCatalog(outage, seed, now, outage), /Neon unavailable/);
});

test('a same-timestamp edit also invalidates the old seed', async () => {
  const seed = buildPublicCatalog([listing()], [event as Event], now);
  const edited = buildPublicCatalog([listing({ title: 'Nouvelle version' })], [event as Event], now);
  await assert.rejects(loadPublishedCatalog(outage, seed, now, async () => catalogHead(edited)), /Neon unavailable/);
});
