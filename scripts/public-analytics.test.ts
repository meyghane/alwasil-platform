import assert from 'node:assert/strict';
import test from 'node:test';
import { publicAnalyticsPage, publicAnalyticsPayload } from '../src/lib/public-analytics';

test('closed paths exclude sensitive routes regardless of marker', () => {
  for (const p of ['/sante', '/justice', '/hajj', '/contact', '/admin', '/education/unknown']) {
    assert.equal(publicAnalyticsPage(p, 'event'), undefined);
  }
  assert.equal(publicAnalyticsPage('/blog/agenda-evenements-musulmans/2026-12-07'), 'blog');
  assert.equal(publicAnalyticsPage('/piscines'), 'pools');
  const listing = '/fiches/79191798-ad46-11e7-abc4-cec278b6b50a/private-title';
  assert.equal(publicAnalyticsPage(listing, 'health'), undefined);
  assert.equal(publicAnalyticsPage(listing, 'solidarity'), undefined);
  assert.equal(publicAnalyticsPage(listing, 'event'), 'listing_event');
});

test('outgoing payloads reconstruct only finite values and never pass through properties', () => {
  assert.deepEqual(publicAnalyticsPayload('education', {
    event: 'filter_apply', filter: 'department', query: 'free text', department: '93', id: 'secret'
  }), { event: 'filter_apply', page_group: 'education', filter_kind: 'department' });
  assert.deepEqual(publicAnalyticsPayload('home', {
    event: 'map_pin_select', pinKind: 'libraries', coordinates: [48.8, 2.3], title: 'Secret'
  }), { event: 'map_pin_select', page_group: 'home', pin_kind: 'libraries' });
  assert.deepEqual(publicAnalyticsPayload('listing_institute', {
    event: 'listing_action', action: 'instagram', url: 'https://tracking.example/?contact=private'
  }), { event: 'listing_action', page_group: 'listing_institute', listing_category: 'institute', action_kind: 'instagram' });
  assert.deepEqual(publicAnalyticsPayload('blog', { event: 'scroll_depth', depth: 90 }), {
    event: 'scroll_depth', page_group: 'blog', depth_pct: 90
  });
});

test('rejects disallowed combinations and sensitive types', () => {
  for (const pinKind of ['health', 'justice', undefined, 'https://raw']) {
    assert.equal(publicAnalyticsPayload('home', { event: 'map_pin_select', pinKind }), undefined);
  }
  assert.equal(publicAnalyticsPayload('health', { event: 'page_view' }), undefined);
  assert.equal(publicAnalyticsPayload('events', { event: 'listing_open' }), undefined);
  assert.equal(publicAnalyticsPayload('blog', { event: 'listing_action', action: 'register' }), undefined);
  assert.equal(publicAnalyticsPayload('education', { event: 'filter_apply', filter: 'search' }), undefined);
  assert.equal(publicAnalyticsPayload('home', { event: 'section_view', section: 'health' }), undefined);
});
