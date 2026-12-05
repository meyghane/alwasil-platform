import { NextRequest, NextResponse } from 'next/server';
import Pusher from 'pusher';
import { chatHistoryChannel, chatRealtimeChannel, parseChatChannel } from '@/lib/chat-access';
import { getChatSession } from '@/lib/chat-session';
import { listChatMessages, saveChatMessage } from '@/lib/chat-storage';

const headers = { 'Cache-Control': 'private, no-store' };

export async function POST(req: NextRequest) {
 const session = await getChatSession();
 if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401, headers });

 const body = await req.json().catch(() => null);
 const channel = parseChatChannel(body?.channel);
 const message = typeof body?.message === 'string' ? body.message.trim() : '';
 if (!channel || !message || message.length > 2000) {
  return NextResponse.json({ error: 'Canal ou message invalide' }, { status: 400, headers });
 }
 const realtimeChannel = chatRealtimeChannel(session.role, channel);
 if (!realtimeChannel) return NextResponse.json({ error: 'Canal non autorisé' }, { status: 403, headers });

 try {
  const saved = await saveChatMessage(session, channel, message);
  try {
   const pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID || '',
    key: process.env.NEXT_PUBLIC_PUSHER_KEY || '',
    secret: process.env.PUSHER_SECRET || '',
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'eu',
    useTLS: true,
   });
   // The private realtime service sees an invalidation, never message or author data.
   await pusher.trigger(realtimeChannel, 'chat-changed', {});
  } catch {
   // The durable write succeeded. Clients can refresh with normal authenticated reads.
  }
  return NextResponse.json({ ok: true, message: saved }, { status: 201, headers });
 } catch {
  return NextResponse.json({ error: 'Messagerie indisponible' }, { status: 503, headers });
 }
}

export async function GET(req: NextRequest) {
 const session = await getChatSession();
 if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401, headers });

 const channel = parseChatChannel(req.nextUrl.searchParams.get('channel') ?? 'general');
 if (!channel) return NextResponse.json({ error: 'Canal invalide' }, { status: 400, headers });
 if (!chatHistoryChannel(session.role, channel)) {
  return NextResponse.json({ error: 'Canal non autorisé' }, { status: 403, headers });
 }
 try {
  const messages = await listChatMessages(session.role, channel);
  return NextResponse.json({ messages }, { headers });
 } catch {
  return NextResponse.json({ error: 'Historique indisponible' }, { status: 503, headers });
 }
}
