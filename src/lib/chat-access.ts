export type ChatRole = 'admin' | 'modo';
export type ChatChannel = 'general' | 'admin';

export const CHAT_REALTIME_CHANNEL = {
 general: 'private-aw-chat-v1-team',
 admin: 'private-aw-chat-v1-admin',
} as const;

export function parseChatChannel(value: unknown): ChatChannel | null {
 return value === 'general' || value === 'admin' ? value : null;
}

export function canAccessChatChannel(role: unknown, channel: ChatChannel): boolean {
 if (role === 'admin') return channel === 'general' || channel === 'admin';
 return role === 'modo' && channel === 'general';
}

export function chatRealtimeChannel(role: unknown, channel: ChatChannel) {
 return canAccessChatChannel(role, channel) ? CHAT_REALTIME_CHANNEL[channel] : null;
}

export function chatHistoryChannel(role: unknown, channel: ChatChannel) {
 return canAccessChatChannel(role, channel) ? channel : null;
}

export function canAuthorizeChatSubscription(role: unknown, requested: unknown): boolean {
 return (['general', 'admin'] as const).some(channel =>
  typeof requested === 'string' && requested === chatRealtimeChannel(role, channel));
}

export type ChatMessage = {
 id: string;
 text: string;
 author: string;
 role: ChatRole;
 createdAt: string;
};

export function selectChatHistory(role: unknown, channel: ChatChannel, input: unknown): ChatMessage[] {
 const history = chatHistoryChannel(role, channel);
 if (!history || !Array.isArray(input)) return [];
 return input.flatMap((entry: unknown): ChatMessage[] => {
  if (!entry || typeof entry !== 'object') return [];
  const { channel, id, text, author, role, createdAt } = entry as Record<string, unknown>;
  // Require explicit channel membership for replies from the legacy provider.
  if (channel !== history || typeof id !== 'string' || typeof text !== 'string' ||
      typeof author !== 'string' || typeof createdAt !== 'string' ||
      (role !== 'admin' && role !== 'modo')) return [];
  return [{ id, text, author, role, createdAt }];
 }).slice(-50);
}
