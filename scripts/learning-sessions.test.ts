import test from 'node:test';
import assert from 'node:assert/strict';
import { selectLearningSessions } from '../src/lib/learning-sessions';
const today = '2026-12-18';
const row = { id: 'one', category: 'event', eventCategory: 'cours', date: '2026-12-19', endDate: '2026-12-30', path: '/fiches/one/course', organizerId: 'org' };
const future = { ...row, id: 'two', path: '/fiches/two/course', date: '2027-01-10', endDate: undefined, registrationDeadline: '2026-12-19' };
test('same canonical event, no duplicates, only dated public courses', () => {
  assert.deepEqual(selectLearningSessions([row, row, { ...row, id: 'wrong', path: '/events' }, { ...row, id: 'other', path: '/fiches/other/conference', eventCategory: 'conference' }, future], today).map(s => s.id), ['one','two']);
  assert.deepEqual(selectLearningSessions([row, future], '2026-12-20').map(s => s.id), ['one','two']);
  assert.deepEqual(selectLearningSessions([row, future], '2026-12-31').map(s => s.id), ['two']);
  assert.deepEqual(selectLearningSessions([row, future], '2027-01-11'), []);
});
test('explicit organizer relationship and valid dates only', () => {
  assert.deepEqual(selectLearningSessions([row, future], today, 'unknown'), []);
  assert.equal(selectLearningSessions([row, future], today, 'org').length, 2);
  assert.deepEqual(selectLearningSessions([{ ...row, date: '2026-02-31' }, { ...row, date: 'non-date' }, { ...row, endDate: '2026-12-05' }], today), []);
});
