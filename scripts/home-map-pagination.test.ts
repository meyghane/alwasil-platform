import assert from 'node:assert/strict';
import test from 'node:test';
import { collectHomeMapRows, HOME_MAP_PAGE_SIZE } from '../src/lib/home-map-pagination.ts';

const row = (n: number) => ({ id: '00000000-0000-4000-8000-' + n.toString(16).padStart(12, '0') });
const fixture = (count: number) => Array.from({ length: count }, (_, n) => row(n + 1));

test('home map includes addresses beyond the former 400 candidate ceiling', async () => {
  const source = fixture(451);
  const calls: Array<string | undefined> = [];
  const result = await collectHomeMapRows(async (after, limit) => {
    calls.push(after);
    return source.filter(item => after === undefined || item.id > after).slice(0, limit);
  });
  assert.deepEqual(result, source);
  assert.deepEqual(calls, [undefined, row(200).id, row(400).id]);
  assert.equal(new Set(result.map(item => item.id)).size, 451);
});

test('home map handles zero results and an exactly full last page', async () => {
  assert.deepEqual(await collectHomeMapRows(async () => []), []);
  const source = fixture(HOME_MAP_PAGE_SIZE);
  let queries = 0;
  assert.deepEqual(await collectHomeMapRows(async after => {
    queries++;
    return after === undefined ? source : [];
  }), source);
  assert.equal(queries, 2);
});

test('home map refuses a non-advancing page instead of looping or duplicating pins', async () => {
  const source = fixture(HOME_MAP_PAGE_SIZE);
  await assert.rejects(collectHomeMapRows(async () => source), /not ordered/);
});
