import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { canAuthorizeChatSubscription, chatHistoryChannel, chatRealtimeChannel, parseChatChannel, selectChatHistory } from '../src/lib/chat-access';

test('confirmed admin can use both private chat threads', () => {
 for (const channel of ['general', 'admin'] as const) {
  const realtime = chatRealtimeChannel('admin', channel);
  assert.match(realtime ?? '', /^private-/);
  assert.ok(chatHistoryChannel('admin', channel));
  assert.equal(canAuthorizeChatSubscription('admin', realtime), true);
 }
});

test('confirmed moderator can only use the team thread for sending, history and subscription', () => {
 assert.ok(chatRealtimeChannel('modo', 'general'));
 assert.ok(chatHistoryChannel('modo', 'general'));
 assert.equal(canAuthorizeChatSubscription('modo', chatRealtimeChannel('admin', 'general')), true);
 assert.equal(chatRealtimeChannel('modo', 'admin'), null);
 assert.equal(chatHistoryChannel('modo', 'admin'), null);
 assert.equal(canAuthorizeChatSubscription('modo', chatRealtimeChannel('admin', 'admin')), false);
});

test('unverified roles and unknown or legacy subscription targets have no access', () => {
 for (const role of [undefined, null, '', 'customer', 'owner']) {
  for (const channel of ['general', 'admin'] as const) {
   assert.equal(chatRealtimeChannel(role, channel), null);
   assert.equal(chatHistoryChannel(role, channel), null);
   assert.equal(canAuthorizeChatSubscription(role, chatRealtimeChannel('admin', channel)), false);
  }
 }
 for (const target of [null, 'unrecognized', 'modo-general', 'modo-admin', 'presence-modo-general']) {
  assert.equal(canAuthorizeChatSubscription('admin', target), false);
 }
 for (const channel of [null, '', 'wrong', 'Admin', 'general ']) {
  assert.equal(parseChatChannel(channel), null);
 }
});

test('history checks each record belongs to the requested thread and selects only display fields', () => {
 const fixture = { id: 'm1', text: 'Bonjour', author: 'Membre', role: 'modo', createdAt: '2026-01-01' };
 const result = selectChatHistory('modo', 'general', [
  { ...fixture, channel: 'general', downstreamInternalId: 7 },
  { ...fixture, channel: 'admin' },
  fixture,
 ]);
 assert.deepEqual(result, [fixture]);
 assert.deepEqual(selectChatHistory('modo', 'admin', [{ ...fixture, channel: 'admin' }]), []);
});
