import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const migration = new URL('../src/db/migrations/0019_internal_chat_history.sql', import.meta.url);

test('chat storage migration is additive and idempotent and keeps valid messages', async () => {
 const db = new PGlite();
 try {
  const definition = await readFile(migration, 'utf8');
  await db.exec(definition);
  await db.query(
   'INSERT INTO internal_chat_messages (id, channel, body, author, author_role) VALUES ($1, $2, $3, $4, $5)',
   ['70d609bf-e1a6-42b0-8d62-c599c507617f', 'admin', 'Message test', 'Admin test', 'admin'],
  );
  await db.exec(definition);
  const { rows } = await db.query('SELECT body FROM internal_chat_messages WHERE channel = $1', ['admin']);
  assert.deepEqual(rows, [{ body: 'Message test' }]);
 } finally {
  await db.close();
 }
});
