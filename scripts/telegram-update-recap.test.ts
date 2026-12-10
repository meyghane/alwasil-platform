import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTelegramRecap, cleanRecapText, type RecapEntry } from '../src/lib/telegram-update-recap.ts';

const row = (key: string, kind: RecapEntry['kind'], summary: string, path: string): RecapEntry =>
  ({ key, kind, summary, path });

test('preserves French letters, digits and emoji while normalizing controls', () => {
  const phrase = 'Fiche n° 1 : Aix, Noël, fixe à 17 h 🏊';
  assert.equal(cleanRecapText(phrase), phrase);
  assert.equal(cleanRecapText('Ta\u0000f\x1fsir \tà Lyon'), 'Ta f sir à Lyon');
  assert.equal(cleanRecapText('Cafe\u0301'), 'Café');
});

test('one message, totals, all lines and no private mail details or links', () => {
  const report = buildTelegramRecap('2026-12-05', [
    row('1','listing_updated','Fiche A','/events'),
    row('2','listing_updated','Fiche B','//example.org'),
    row('3','mail_agency','PRIVATE SUBJECT','/private'),
    row('4','seo_live','Référencement','/admin/client'),
  ])!;
  assert.equal(report.attachment, null);
  assert.match(report.text, /Lots de mises à jour : 2/);
  assert.match(report.text, /Fiche A\n  https:\/\/al-wasil.fr\/events/);
  assert.match(report.text, /Fiche B/);
  assert.match(report.text, /Réponses des agences : 1/);
  assert.doesNotMatch(report.text, /PRIVATE|\/private|example.org|\/admin/);
  assert.equal(buildTelegramRecap('2026-12-05', []), null);
});

test('62 queued changes fit one Telegram message with an attached full report', () => {
  const entries = Array.from({length: 62}, (_, i) =>
    row(String(i), 'listing_published', 'Fiche #' + i + ' · ' + 'activité physique à Aix '.repeat(7), '/events'));
  const report = buildTelegramRecap('2026-12-05', entries)!;
  assert.ok(report.text.length < 1024);
  assert.match(report.text, /Lots d’ajouts : 62/);
  assert.equal(report.attachment?.filename, 'al-wasil-recap-2026-12-05.txt');
  assert.equal((report.attachment?.content.match(/• Fiche #/g) ?? []).length, 62);
});

test('labels batches and distinguishes editorial sources from collector status', () => {
  const report = buildTelegramRecap('2026-12-07', [
    row('update:listing:veille:20261207:example','listing_published','Lot : 5 fiches','/events'),
    row('update:listing:agenda-posters:20261207:example','listing_published','Une fiche','/events'),
  ], { passages: 3, interrupted: 3, pagesRead: 0, publications: 0 })!;
  assert.match(report.text, /Lots d’ajouts : 2/);
  assert.match(report.text, /Les totaux des lots ne sont pas des nombres de fiches/);
  assert.match(report.text, /Veille autonome · Lot : 5 fiches/);
  assert.match(report.text, /Affiches transmises · Une fiche/);
  assert.match(report.text, /3 passage\(s\).*0 page\(s\).*0 publication\(s\).*3 passage\(s\) sans source lue/);
});
