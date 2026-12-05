import test from 'node:test';
import assert from 'node:assert/strict';
import { agendaGroups, eventWindow, headingFor, parisDay } from '../src/app/events/agendaDates.ts';

const event = (id: string, date: string, timeStart = '', endDate?: string) => ({ id, date, timeStart, endDate });
test('Midnight follows Paris in winter and summer', () => {
 assert.equal(parisDay(new Date('2026-12-05T23:10:00Z')), '2026-12-06');
 assert.equal(parisDay(new Date('2027-07-14T22:10:00Z')), '2027-07-15');
});
test('Today, week and remaining weekend follow the same calendar', () => {
 assert.deepEqual(eventWindow('weekend','2026-12-04'),['2026-12-05','2026-12-06']);
 assert.deepEqual(eventWindow('weekend','2026-12-06'),['2026-12-06','2026-12-06']);
 assert.deepEqual(eventWindow('week','2026-12-29'),['2026-12-29','2027-01-04']);
});
test('Group by calendar date, omit past or invalid, sort each day by time', () => {
 const groups = agendaGroups([
  event('future','2026-12-06'),event('late','2026-12-05T21:00:00+01:00','21h00'),
  event('early','2026-12-05','9h30'),event('unknown','2026-12-05','Non indiqué'),
  event('past','2026-12-04'),event('invalid','2026-02-31')
 ],'2026-12-05',null);
 assert.deepEqual(groups.map(g => [g.day,g.items.map(e => e.id)]),[
  ['2026-12-05',['early','late','unknown']],['2026-12-06',['future']]
 ]);
 assert.equal(headingFor(groups[0].day,'2026-12-05'),'Samedi 5 décembre');
});
test('Multi-day events remain visible on their remaining dates and in a today filter', () => {
 const events = [event('two-days','2026-12-04','','2026-12-06'),event('long','2026-11-25','','2026-12-31')];
 assert.deepEqual(agendaGroups(events,'2026-12-05',null).map(g=>g.day), ['2026-12-05','2026-12-06']);
 assert.deepEqual(agendaGroups(events,'2026-12-05',eventWindow('today','2026-12-05'))[0]?.items.map(e=>e.id),['two-days','long']);
});
test('Nearby sorting never moves dates out of calendar order', () => {
 const result = agendaGroups([event('near','2026-12-06'),event('far','2026-12-05')],'2026-12-05',null,(a,b)=>a.id==='near'?-1:1);
 assert.deepEqual(result.map(g=>g.items[0].id),['far','near']);
});

test('Events with an absent or null starting time remain visible after timed events', () => {
 const agenda = agendaGroups([{...event('missing','2026-12-05'),timeStart:undefined}, {...event('null','2026-12-05'),timeStart:null}, event('timed','2026-12-05','9h30')],'2026-12-05',null);
 assert.deepEqual(agenda[0]?.items.map(e=>e.id),['timed','missing','null']);
});
