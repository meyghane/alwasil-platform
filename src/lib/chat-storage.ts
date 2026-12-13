import 'server-only';

import { neon } from '@neondatabase/serverless';
import { chatHistoryChannel, selectChatHistory, type ChatChannel, type ChatMessage, type ChatRole } from './chat-access';

type ChatSession = { name: string; role: ChatRole };

export async function listChatMessages(role: ChatRole, channel: ChatChannel): Promise<ChatMessage[]> {
 const allowedChannel = chatHistoryChannel(role, channel);
 if (!allowedChannel) throw new Error('Canal non autorisé');
 const databaseUrl = process.env.DATABASE_URL;
 if (!databaseUrl) throw new Error('Stockage indisponible');
 const sql = neon(databaseUrl);
 const rows = await sql`
  SELECT id, channel, body AS text, author, author_role AS role, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "createdAt"
  FROM internal_chat_messages
  WHERE channel = ${allowedChannel}
  ORDER BY created_at DESC, id DESC LIMIT 50
 `;
 return selectChatHistory(role, channel, rows).reverse();
}

export async function saveChatMessage(session: ChatSession, channel: ChatChannel, text: string): Promise<ChatMessage> {
 const allowedChannel = chatHistoryChannel(session.role, channel);
 if (!allowedChannel) throw new Error('Canal non autorisé');
 const databaseUrl = process.env.DATABASE_URL;
 if (!databaseUrl) throw new Error('Stockage indisponible');
 const sql = neon(databaseUrl);
 const id = crypto.randomUUID();
 const createdAt = new Date().toISOString();
 await sql`
  INSERT INTO internal_chat_messages (id, channel, body, author, author_role, created_at)
  VALUES (${id}, ${allowedChannel}, ${text}, ${session.name}, ${session.role}, ${createdAt})
 `;
 return { id, text, author: session.name, role: session.role, createdAt };
}
