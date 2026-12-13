import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

import { confirmAgentPublication } from '../src/lib/agents/store';

const migration = new URL('./sql/agent-run-lease.sql', import.meta.url);

test('bail PostgreSQL : reprise, écriture clôturée, réserve durable et phase abandonnée', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE public.agent_runs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), run_key text NOT NULL UNIQUE,
      status text NOT NULL DEFAULT 'running', started_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz, report jsonb
    );
  `);
  const ddl = await readFile(migration, 'utf8');
  await db.exec(ddl);
  await db.exec(ddl);
  const key = 'agents:2026-12-05';
  const noonKey = key + ':midday';
  const old = randomUUID(), active = randomUUID(), noon = randomUUID();
  const claim = (runKey: string, owner: string) => db.query<{ run_id: string; attempt: number }>(
    'SELECT * FROM public.alwasil_claim_agent_run($1,$2)', [runKey, owner],
  );
  const guard = (id: string, owner: string) => db.query('SELECT public.alwasil_assert_agent_lease($1,$2)', [id, owner]);
  const reserve = (id: string, owner: string) => db.transaction(async tx => {
    await tx.query('SELECT public.alwasil_assert_agent_lease($1,$2)', [id, owner]);
    return tx.query('UPDATE agent_runs SET grounding_reserved_at=now() WHERE id=$1 AND grounding_reserved_at IS NULL RETURNING id', [id]);
  });
  const a = (await claim(key, old)).rows[0];
  assert.ok(a?.run_id);
  assert.equal(a.attempt, 1);
  assert.equal((await claim(key, active)).rows.length, 0);
  assert.equal((await claim(noonKey, noon)).rows.length, 0);
  assert.equal((await reserve(a.run_id, old)).rows.length, 1);
  await db.query("UPDATE agent_runs SET lease_expires_at = 'epoch' WHERE id=$1", [a.run_id]);
  const b = (await claim(key, active)).rows[0];
  assert.equal(b.run_id, a.run_id);
  assert.equal(b.attempt, 2);
  assert.equal((await reserve(b.run_id, active)).rows.length, 0);
  await assert.rejects(guard(a.run_id, old), /collector lease lost/);
  await assert.rejects(reserve(a.run_id, old), /collector lease lost/);
  await guard(b.run_id, active);
  await db.query("UPDATE agent_runs SET lease_expires_at = 'epoch' WHERE id=$1", [a.run_id]);
  assert.ok((await claim(noonKey, noon)).rows[0]?.run_id);
  const [prior] = (await db.query<{ status: string; outcome: string }>("SELECT status,report->>'outcome' AS outcome FROM agent_runs WHERE id=$1", [a.run_id])).rows;
  assert.equal(prior.status, 'attention');
  assert.equal(prior.outcome, 'abandoned');
  await assert.rejects(guard(a.run_id, active), /collector lease lost/);
  assert.equal((await claim(key, randomUUID())).rows.length, 0);
});

test('récap collecteur : confirmation et mise en file sous le même bail', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE public.agent_runs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), run_key text NOT NULL UNIQUE,
      status text NOT NULL DEFAULT 'running', started_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz, report jsonb
    );
    CREATE TABLE public.items (id uuid PRIMARY KEY, category text, title text, status text, source text, metadata jsonb);
  `);
  await db.exec(await readFile(migration, 'utf8'));
  await db.exec(await readFile(new URL('./sql/alwasil-update-outbox.sql', import.meta.url), 'utf8'));
  const owner = randomUUID();
  const [run] = (await db.query<{ run_id: string; attempt: number }>(
    'SELECT * FROM public.alwasil_claim_agent_run($1,$2)', ['agents:recap-test', owner]
  )).rows;
  assert.ok(run);
  const lease = { id: run.run_id, owner, attempt: run.attempt };
  const sql = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => ({
      text: strings.reduce((query, part, index) => query + (index ? '$' + index : '') + part, ''), values,
    }),
    { transaction: (statements: Array<{ text: string; values: unknown[] }>) => db.transaction(async txn => {
      const results = [];
      for (const query of statements) results.push((await txn.query(query.text, query.values)).rows);
      return results;
    }) },
  ) as unknown as NonNullable<Parameters<typeof confirmAgentPublication>[3]>;

  async function seed(category: string, title: string) {
    const id = randomUUID();
    await db.query("INSERT INTO items VALUES ($1,$2,$3,'approved','agent-pipeline',$4)", [
      id, category, title, { publicationVerification: 'pending', publicationLeaseOwner: owner },
    ]);
    return id;
  }
  const id = await seed('event', 'Événement public');
  await assert.rejects(confirmAgentPublication(id, { ...lease, owner: randomUUID() }, { updated: false, path: '/events' }, sql), /collector lease lost/);
  assert.equal((await db.query('SELECT * FROM alwasil_update_outbox')).rows.length, 0);
  await assert.rejects(confirmAgentPublication(id, lease, { updated: false, path: 'bad-path' }, sql), /check constraint/);
  assert.equal((await db.query("SELECT id FROM items WHERE id=$1 AND metadata->>'publicationVerification'='pending'", [id])).rows.length, 1);
  await confirmAgentPublication(id, lease, { updated: false, path: '/events' }, sql);
  await assert.rejects(confirmAgentPublication(id, lease, { updated: false, path: '/events' }, sql), /confirmation not stored/);
  const privateTitleId = await seed('hajj', 'Nom interne non diffusable');
  await confirmAgentPublication(privateTitleId, lease, { updated: true, path: '/hajj' }, sql);
  assert.deepEqual((await db.query('SELECT kind, summary, public_path FROM alwasil_update_outbox ORDER BY kind')).rows, [
    { kind: 'listing_published', summary: 'Événement public', public_path: '/events' },
    { kind: 'listing_updated', summary: 'Offre Hajj ou Omra', public_path: '/hajj' },
  ]);
});
