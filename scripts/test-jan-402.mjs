import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';
// Next's bundler handles server-only; provide an empty marker for this Node server test.
registerHooks({resolve(specifier,context,nextResolve){if(specifier==='server-only')return {url:'data:text/javascript,export{}',shortCircuit:true};return nextResolve(specifier,context);}});

// No credentials, no network: every attempted request must target the fake
// Neon URL and receives the same quota response, not a seeded catalogue.
process.env.DATABASE_URL='postgresql://test:test@continuity-test.invalid/test';
let attempts=0;
globalThis.fetch=async (input,init)=>{
  const url=typeof input==='string'?new URL(input):input instanceof URL?input:new URL(input.url);
  assert.equal(url.hostname,'continuity-test.invalid','Unexpected external request');
  attempts++;
  return new Response('exceeded the quota',{status:402,statusText:'Payment Required'});
};
const {neonConfig}=await import('@neondatabase/serverless');
neonConfig.fetchEndpoint='https://continuity-test.invalid/sql';
neonConfig.fetchFunction=globalThis.fetch;
const NativeDate=Date;
let now=NativeDate.parse('2026-12-31T22:59:59Z');
globalThis.Date=class extends NativeDate{
  constructor(...args){super(...(args.length?args:[now]));}
  static now(){return now;}
};
const {getPublicListingDetail,getPublicListingSitemapEntries}=await import('../src/lib/public-listing-details');
const {emergencyListings,isCatalogQuotaError}=await import('../src/lib/emergency-catalog-dec14');
const {getNearbyLocations}=await import('../src/lib/public-nearby');
const {emergencyAgendaCards}=await import('../src/lib/emergency-rubric-cards');
const {default:sitemap}=await import('../src/app/sitemap');
const active='31898a2f-64bc-4bc9-9e27-022ffa68582b'; // mosque, no actual event expiry
const expired='83ae5444-32b2-4bf7-8b5c-b1c5216e6c27'; // stage ended 30 Dec
const otherExpired='71f768f3-8aa1-4a6d-b79a-4b109ff742e4'; // Troyes unchanged verification cutoff
const janEvent='2e8436de-9d51-45d7-b9fa-5d52cd444687';
for(const [label,instant] of [
  ['31 Dec 23:59:59 Paris','2026-12-31T22:59:59Z'],
  ['1 Jan 00:00 Paris','2026-12-31T23:00:00Z'],
  ['1 Jan 01:00 Paris','2027-01-01T00:00:00Z'],
]){
  test(label+' - actual DB-query fallback and sitemap',async()=>{
    now=NativeDate.parse(instant);
    const before=attempts;
    const detail=await getPublicListingDetail(active);
    assert.ok(detail?.path.includes(active));
    assert.equal(detail?.date,undefined);
    assert.equal(detail?.endDate,undefined);
    assert.ok(attempts>before);
    assert.equal(await getPublicListingDetail(expired),null,'known ended dated event must resolve not found');
    await assert.rejects(getPublicListingDetail('00000000-0000-4000-8000-000000000001'),isCatalogQuotaError,'unknown record must not become false 404');
    assert.ok(!emergencyAgendaCards().events.some(row=>row.id===expired));
    assert.ok(emergencyAgendaCards().events.some(row=>row.id===janEvent));
    const entries=await getPublicListingSitemapEntries();
    assert.ok(entries.some(row=>row.url.endsWith(detail.path)));
    assert.ok(!entries.some(row=>row.url.includes(expired)));
    const full=await sitemap();
    assert.ok(full.some(row=>row.url.endsWith(detail.path)));
    assert.ok(!full.some(row=>row.url.includes(expired)));
    assert.deepEqual(await getNearbyLocations('institute',[active]),{});
    if(label.startsWith('1 Jan')){
      assert.ok(!emergencyListings('mosque').some(row=>row.id===otherExpired));
      assert.ok(!entries.some(row=>row.url.includes(otherExpired)));
      await assert.rejects(getPublicListingDetail(otherExpired),isCatalogQuotaError,'non-dated verification cutoff is not event expiry');
    }
  });
}
test('3 Jan midnight Paris: temporary extension stops, not permanent content',async()=>{
  now=NativeDate.parse('2027-01-02T23:00:00Z');
  assert.ok(!emergencyListings('mosque').some(row=>row.id===active));
  await assert.rejects(getPublicListingDetail(active),isCatalogQuotaError);
});
