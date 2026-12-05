import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptsFirstPartyOrigin, parseAudienceBody } from '../src/lib/analytics-ingest';

test('daily aggregation accepts only consented, known page categories', () => {
 assert.deepEqual(parseAudienceBody({ consent:true,event:'page_view',page_group:'home' }), { eventType:'page_view',group:'home',detail:'' });
 assert.deepEqual(parseAudienceBody({ consent:true,event:'scroll_depth',page_group:'education',depth_pct:50 }), { eventType:'scroll_depth',group:'education',detail:'50' });
 for (const group of ['/admin', 'hajj', 'health', 'justice']) assert.equal(parseAudienceBody({consent:true,event:'page_view',page_group:group}), null);
 assert.equal(parseAudienceBody({consent:false,event:'page_view',page_group:'home'}), null);
 assert.equal(parseAudienceBody({consent:true,event:'page_view',page_group:'home',referrer:'https://example.com/'}), null);
 assert.equal(parseAudienceBody({consent:true,event:'filter_apply',page_group:'education',filter_kind:'texte recherché'}), null);
 assert.equal(parseAudienceBody({consent:true,event:'listing_action',page_group:'listing_event',listing_category:'institute',action_kind:'register'}), null);
 assert.equal(parseAudienceBody({consent:true,event:'form_success',page_group:'home'}), null);
});
test('requests carrying a different or missing origin are rejected', () => {
 const site = 'https://al-wasil.fr';
 assert.equal(acceptsFirstPartyOrigin(site,site,'same-origin'), true);
 assert.equal(acceptsFirstPartyOrigin(null,site,null), false);
 assert.equal(acceptsFirstPartyOrigin('https://example.com',site,'cross-site'), false);
 assert.equal(acceptsFirstPartyOrigin(site,site,'same-site'), false);
});
