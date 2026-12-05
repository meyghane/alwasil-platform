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
  assert.match(report.text, /Fiches mises à jour : 2/);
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
  assert.match(report.text, /Nouvelles fiches : 62/);
  assert.equal(report.attachment?.filename, 'al-wasil-recap-2026-12-05.txt');
  assert.equal((report.attachment?.content.match(/• Fiche #/g) ?? []).length, 62);
});
