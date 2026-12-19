import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';

const active = '4fc4cba0-b651-4b96-9616-17c7fda04eeb';
const expired = '2842db54-95be-449e-bf76-b13e2c481b0c';
const unknown = '00000000-0000-4000-8000-000000000001';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const lib = name => read('src/lib/' + name + '.ts');
const prev = JSON.parse(read('src/data/emergency-sitemap-dec14.json'));
const database = `const unavailable = () => { throw new Error('HTTP status 402: exceeded the quota'); };
export const db = { select: () => ({ from: () => ({where: () => ({limit: unavailable, then: unavailable})}) }) };`;
const disabled = names => names.map(name => 'export const ' + name + " = () => { throw new Error('unexpected healthy-catalogue path'); };").join('\n');
const source = {
  'detail': lib('public-listing-details'),
  'emergency': lib('emergency-catalog-dec14'),
  'sitemap': 'export default ' + JSON.stringify(prev),
  'typography': lib('typography'),
  'db': database,
  'schema': 'export const items = Object.freeze({});',
  'drizzle': 'export const and = () => null, eq = () => null, inArray = () => null, sql = () => null;',
  'server': 'export {};',
  'editorial': disabled(['editorialExclusionReason']),
  'dates': disabled(['itemEventDate','normalizeEventDate']),
  'publication': disabled(['publicationIssues']),
  'nearby': disabled(['point']),
  'price': disabled(['publicEventPrice']),
  'agenda': lib('emergency-rubric-cards'),
  'map': lib('emergency-home-map'),
  'live-map': lib('public-home-map'),
  'nearby-core': lib('nearby'),
  'learning': disabled(['selectLearningSessions']),
};
const aliases = {
  'server-only':'server', './emergency-catalog-dec14':'emergency', '../data/emergency-sitemap-dec14.json':'sitemap',
  './nearby':'nearby-core','./emergency-home-map':'map','./public-listing-details':'detail','@/lib/public-listing-details':'detail','drizzle-orm':'drizzle', '@/db':'db', '@/db/schema':'schema', '@/lib/editorial-exclusions':'editorial',
  '@/lib/event-dates':'dates', '@/lib/publication':'publication', '@/lib/nearby':'nearby',
  '@/lib/typography':'typography', '@/lib/public-event-price':'price',
  './emergency-rubric-cards':'agenda','./learning-sessions':'learning',
};
const PREFIX = 'aw-parity:';
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === PREFIX + 'detail' || specifier === PREFIX + 'agenda' || specifier === PREFIX + 'map' || specifier === PREFIX + 'live-map') return {url:specifier,shortCircuit:true};
    if (!context.parentURL?.startsWith(PREFIX)) return next(specifier, context);
    const key = aliases[specifier];
    if (!key || !(key in source)) throw new Error('Unexpected public-detail dependency: ' + specifier);
    return {url:PREFIX + key,shortCircuit:true};
  },
  load(url, context, next) {
    if (!url.startsWith(PREFIX)) return next(url,context);
    const key = url.slice(PREFIX.length);
    const s = key === 'detail' || key === 'emergency' || key === 'typography' || key === 'agenda' || key === 'map' || key === 'live-map' || key === 'nearby-core'
      ? stripTypeScriptTypes(source[key],{mode:'strip'}) : source[key];
    return {format:'module',source:s,shortCircuit:true};
  }
});
after(() => hooks.deregister());
const detail = await import(PREFIX + 'detail');
const cards = await import(PREFIX + 'agenda');
const emergencyMap = await import(PREFIX + 'map');
const liveMap = await import(PREFIX + 'live-map');
const at = (t, day) => t.mock.timers.enable({apis:['Date'],now:new Date(day + 'T11:00:00Z')});
test('real fallback renders an active detail with address, description and official action',async t=>{
  at(t,'2026-12-19');
  const row = await detail.getPublicListingDetail(active);
  assert.equal(row.id,active);
  assert.match(row.path,/patrimoine-intellectuel/);
  assert.match(row.description,/Muhammad Hamidullah/);
  assert.match(row.address,/Strasbourg/);
  assert.match(row.registration,/^https:\/\//);
});
test('real fallback keeps the active event and removes the known past event from the sitemap',async t=>{
  at(t,'2026-12-19');
  const rows = await detail.getPublicListingSitemapEntries();
  assert.ok(rows.some(x=>x.url.includes(active)));
  assert.ok(!rows.some(x=>x.url.includes(expired)));
});
test('expired emergency event is not served during a quota outage',async t=>{
  at(t,'2026-12-19');
  assert.equal(await detail.getPublicListingDetail(expired),null);
});
test('known selection remains available through its final Paris day',async t=>{
  at(t,'2026-12-15');
  assert.equal((await detail.getPublicListingDetail(expired)).id,expired);
});
test('a missing unknown ID is not falsely marked expired by an outage',async t=>{
  at(t,'2026-12-19');
  await assert.rejects(detail.getPublicListingDetail(unknown),/HTTP status 402/);
});

test('real Agenda keeps active card and canonical link, excludes the past event', async t=>{
  at(t,'2026-12-19');
  const {events,detailLinks} = cards.emergencyAgendaCards();
  assert.ok(events.some(x=>x.id===active));
  assert.ok(!events.some(x=>x.id===expired));
  assert.equal(detailLinks[expired],undefined);
  const x = await detail.getPublicListingDetail(active);
  assert.equal(detailLinks[active],x.path);
});
test('all rendered fallback cards in three rubrics keep their own detail text and canonical link', async t=>{
  at(t,'2026-12-19');
  const a=cards.emergencyAgendaCards(),e=cards.emergencyEducationCards(),s=cards.emergencySolidarityCards();
  const buckets=[[a.events,a.detailLinks],[e.instituts,e.listingLinks],[[...s.cagnottes,...s.initiatives,...s.visiteMalades,...s.associations],s.listingLinks]];
  for (const [entries,links] of buckets) {
    assert.ok(entries.length>0);
    assert.equal(new Set(entries.map(x=>x.id)).size,entries.length);
    for(const entry of entries){
      const x=await detail.getPublicListingDetail(entry.id);
      assert.equal(entry.title??entry.name,x.title);
      assert.equal(entry.description,x.description);
      assert.equal(links[entry.id],x.path);
    }
  }
});

test('quota restores only the existing verified mosque pins on the home map', async t=>{
  at(t,'2026-12-19');
  const actual = await liveMap.getHomeMapPins();
  const pins = emergencyMap.emergencyHomeMapPins();
  assert.equal(pins.length,5);
  assert.deepEqual(actual,pins);
  for (const pin of pins) {
    const row=await detail.getPublicListingDetail(pin.itemId);
    assert.equal(pin.path,row.path);
    assert.equal(pin.address,row.address);
    assert.ok(pin.city);
  }
});
test('pin identity is bound to the exact approved address and canonical record', async t=>{
  at(t,'2026-12-19');
  const pins = emergencyMap.emergencyHomeMapPins();
  const pin = pins[0];
  const row=await detail.getPublicListingDetail(pin.itemId);
  const x = {id:row.id,path:row.path,title:row.title,address:row.address,city:row.city};
  assert.equal(emergencyMap.projectEmergencyMosquePins([x]).length,1);
  assert.deepEqual(emergencyMap.projectEmergencyMosquePins([{...x,address:'10 rue différente, Montpellier'}]),[]);
  assert.deepEqual(emergencyMap.projectEmergencyMosquePins([{...x,path:x.path.replace(x.id,unknown)}]),[]);
  assert.deepEqual(emergencyMap.projectEmergencyMosquePins([x,x]),[]);
});
test('permanent verified places remain available after the review date, with no orphan markers', async t=>{
  at(t,'2027-01-03');
  const pins=emergencyMap.emergencyHomeMapPins();
  assert.equal(pins.length,5);
  for(const pin of pins) assert.equal((await detail.getPublicListingDetail(pin.itemId)).path,pin.path);
  assert.deepEqual(emergencyMap.projectEmergencyMosquePins([]),[]);
});
