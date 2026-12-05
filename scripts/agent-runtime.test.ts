import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runAgents, type AgentPorts } from '../src/lib/agents/pipeline';
import type { RunReport, Source } from '../src/lib/agents/contracts';

const registry: Source[] = [{
  id: 'source', url: 'https://organisateur.fr', category: 'mosquee', departments: ['91'],
  trust: 'trusted', official: true, evidence: 'official', enabled: true,
}];
function setup(sources: Source[] = []) {
  const calls = { pages: [] as string[], reports: [] as RunReport[] };
  const ports: AgentPorts = {
    async sources() { return sources; },
    async fetch(url) { calls.pages.push(url); return '<html></html>'; },
    async save() { assert.fail('an empty fixture must not publish'); },
    async verifyPublic() { return false; },
    async rollback() { assert.fail('no publication to revert'); },
    async finish(report) { calls.reports.push(report); },
  };
  return { ports, calls };
}

test('one slot per scheduled pass and next pass resumes from the saved cursor', async () => {
  const first = setup(registry);
  const a = await runAgents(first.ports, new Date(), 'first', 0, { slots: 1, allowGrounding: false });
  assert.equal(first.calls.reports.length, 1);
  assert.deepEqual(first.calls.pages, ['https://organisateur.fr']);
  assert.equal(a.errors.length, 0);
  assert.equal(a.cursor.completedSlots, 1);
  assert.equal(a.cursor.next, 1);
  const second = setup();
  const b = await runAgents(second.ports, new Date(), 'second', a.cursor.next, { slots: 1, allowGrounding: false });
  assert.equal(b.cursor.start, 1);
  assert.equal(b.cursor.next, 1);
  assert.equal(b.cursor.attemptedSlots, 0);
  assert.equal(b.outcome, 'no_work');
  assert.equal(b.metrics.groundingRequests, 0);
});

test('exhausted deadline still persists a report without skipping an unstarted slot', async () => {
  const { ports, calls } = setup(registry);
  const r = await runAgents(ports, new Date(), 'exhausted', 0, { slots: 1, deadline: Date.now() - 1 });
  assert.equal(calls.pages.length, 0);
  assert.equal(calls.reports.length, 1);
  assert.equal(r.cursor.completedSlots, 0);
  assert.equal(r.cursor.next, 0);
  assert.equal(r.quotaReached, true);
});

test('paid discovery attempts no more than one bounded request, and source checks remain separate', async t => {
  const { ports, calls } = setup();
  const prior = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'test-not-a-real-key';
  t.after(() => { if (prior === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = prior; });
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    requests++;
    assert.ok(init.signal instanceof AbortSignal);
    return Response.json({ output: [{ content: [{ type: 'output_text', text: '{"urls":["https://organisateur.fr"],"queries":["test"]}' }] }] });
  });
  const result = await runAgents(ports, new Date(), 'grounded', 0, { slots: 1 });
  assert.equal(requests, 1);
  assert.equal(result.metrics.searchQueries, 1);
  assert.equal(result.metrics.pagesFetched, 1);
  assert.deepEqual(calls.pages, ['https://organisateur.fr']);
  assert.equal(calls.reports.length, 1);
});

test('a search that fails on timeout still saves diagnostics for the next run', async t => {
  const { ports, calls } = setup();
  const prior = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'test-not-a-real-key';
  t.after(() => { if (prior === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = prior; });
  t.mock.method(globalThis, 'fetch', async () => { throw new DOMException('timeout', 'TimeoutError'); });
  const result = await runAgents(ports, new Date(), 'timeout', 139, { slots: 1 });
  assert.equal(result.metrics.groundingRequests, 1);
  assert.match(result.errors[0], /Recherche web indisponible/);
  assert.equal(result.cursor.next, 139);
  assert.equal(result.cursor.attemptedSlots, 1);
  assert.equal(result.cursor.completedSlots, 0);
  assert.equal(result.outcome, 'failed');
  assert.equal(calls.reports.length, 1);
});

test('un créneau réussi sans fiche se distingue d’un passage sans travail', async () => {
  const { ports } = setup(registry);
  const a = await runAgents(ports, new Date(), 'source-empty', 0, { slots: 1, allowGrounding: false });
  assert.equal(a.outcome, 'empty');
  assert.equal(a.metrics.pagesFetched, 1);
  assert.equal(a.metrics.officialPagesVerified, 1);
  assert.equal(a.cursor.attemptedSlots, 1);
  assert.equal(a.cursor.completedSlots, 1);
});

test('une reprise sans réserve disponible n’appelle aucun fournisseur', async t => {
  const { ports } = setup();
  const prior = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'test-not-a-real-key';
  t.after(() => { if (prior === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = prior; });
  let reserves = 0;
  ports.reserveGrounding = async () => { reserves++; return false; };
  ports.search = async () => assert.fail('aucun appel fournisseur sur une reprise déjà réservée');
  const r = await runAgents(ports, new Date(), 'recovered', 0, { slots: 1 });
  assert.equal(reserves, 1);
  assert.equal(r.metrics.groundingRequests, 0);
  assert.equal(r.cursor.completedSlots, 0);
  assert.equal(r.cursor.next, 0);
});

test('un retour web valide mais vide termine le créneau', async t => {
  const { ports } = setup();
  const prior = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'test-not-a-real-key';
  t.after(() => { if (prior === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = prior; });
  ports.reserveGrounding = async () => true;
  ports.search = async () => ({ urls: [], queries: ['test'] });
  const r = await runAgents(ports, new Date(), 'web-empty', 0, { slots: 1 });
  assert.equal(r.metrics.groundingSucceeded, 1);
  assert.equal(r.metrics.officialPagesVerified, 0);
  assert.equal(r.cursor.completedSlots, 1);
  assert.equal(r.outcome, 'empty');
});
