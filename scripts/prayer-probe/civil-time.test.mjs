import { test } from 'node:test';
import assert from 'node:assert/strict';
import { civilDate, localPrayerTime } from './civil-time.mjs';

test('Paris winter and summer use different UTC offsets', () => {
  assert.deepEqual(localPrayerTime(new Date('2026-12-19T17:00:00Z'), 'Europe/Paris'), {date:'2026-12-19',time:'18:00'});
  assert.deepEqual(localPrayerTime(new Date('2027-06-21T17:00:00Z'), 'Europe/Paris'), {date:'2027-06-21',time:'19:00'});
});
test('Paris spring transition', () => {
  assert.equal(localPrayerTime(new Date('2027-03-28T00:59:00Z'), 'Europe/Paris').time, '01:59');
  assert.equal(localPrayerTime(new Date('2027-03-28T01:00:00Z'), 'Europe/Paris').time, '03:00');
});
test('Paris autumn transition repeats an hour', () => {
  assert.equal(localPrayerTime(new Date('2027-10-31T00:59:00Z'), 'Europe/Paris').time, '02:59');
  assert.equal(localPrayerTime(new Date('2027-10-31T01:00:00Z'), 'Europe/Paris').time, '02:00');
});
test('Guadeloupe keeps local civil date after UTC midnight', () => {
  for (const [day, previous] of [['2026-12-20','2026-12-19'],['2027-06-22','2027-06-21']]) {
    assert.deepEqual(localPrayerTime(new Date(day + 'T00:30:00Z'), 'America/Guadeloupe'), { date:previous,time:'20:30' });
  }
});
test('engine input preserves civil date fields', () => {
  for (const s of ['2026-12-19','2027-06-21','2027-03-28','2027-10-31']) {
    const d = civilDate(s);
    assert.deepEqual([d.getFullYear(), d.getMonth()+1, d.getDate()],s.split('-').map(Number));
  }
});
test('malformed inputs fail instead of using an implicit date or time zone', () => {
  for (const value of ['2027-02-29','2027-2-04','2027-04-31','2027-12-00',null]) assert.throws(() => civilDate(value), RangeError);
  for (const zone of [undefined,'Paris','Europe/NotAZone']) assert.throws(() => localPrayerTime(new Date(0),zone), RangeError);
  assert.throws(() => localPrayerTime(new Date(NaN),'Europe/Paris'), RangeError);
});
