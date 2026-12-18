import test from 'node:test';
import assert from 'node:assert/strict';
import { listingLinkOpensInNewTab } from '../src/lib/listing-link-behavior';

test('public listing actions keep Al-Wasil open for external web links', () => {
  for (const href of ['https://diniilm.com/', 'https://diniilm.com/pages/online-quran-classes', 'https://instagram.com/al_wasil.fr/', 'https://facebook.com/example', 'https://www.google.com/maps/search/?api=1', 'https://www.helloasso.com/', '//diniilm.com/']) {
    assert.equal(listingLinkOpensInNewTab(href), true, href);
  }
});
test('internal and non-web links do not open a new tab', () => {
  for (const href of ['/education', '/contact?type=correction', 'https://al-wasil.fr/events', 'https://www.al-wasil.fr/events', '#contact', 'mailto:info@example.org', 'tel:+33123456789', 'https://']) {
    assert.equal(listingLinkOpensInNewTab(href), false, href);
  }
});
