import { NextRequest, NextResponse } from 'next/server';
import Pusher from 'pusher';
import { canAuthorizeChatSubscription } from '@/lib/chat-access';
import { getChatSession } from '@/lib/chat-session';

const headers = { 'Cache-Control': 'private, no-store' };

export async function POST(req: NextRequest) {
 const session = await getChatSession();
 if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401, headers });

 const params = new URLSearchParams(await req.text());
 const socketId = params.get('socket_id') || '';
 const channelName = params.get('channel_name');
 if (params.getAll('socket_id').length !== 1 || params.getAll('channel_name').length !== 1 ||
     !/^\d{1,24}\.\d{1,24}$/.test(socketId)) {
  return NextResponse.json({ error: 'Requête invalide' }, { status: 400, headers });
 }
 if (channelName === null || !canAuthorizeChatSubscription(session.role, channelName)) {
  return NextResponse.json({ error: 'Canal non autorisé' }, { status: 403, headers });
 }

 try {
  const pusher = new Pusher({
   appId: process.env.PUSHER_APP_ID || '',
   key: process.env.NEXT_PUBLIC_PUSHER_KEY || '',
   secret: process.env.PUSHER_SECRET || '',
   cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'eu',
   useTLS: true,
  });
  return NextResponse.json(pusher.authorizeChannel(socketId, channelName), { headers });
 } catch {
  return NextResponse.json({ error: 'Service indisponible' }, { status: 503, headers });
 }
}
