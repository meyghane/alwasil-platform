import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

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
