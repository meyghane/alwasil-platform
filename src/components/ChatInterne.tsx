'use client';

import { useEffect, useRef, useState } from 'react';
import Pusher from 'pusher-js';
import { Send, X, MessageCircle, Users, Lock } from 'lucide-react';
import { CHAT_REALTIME_CHANNEL, type ChatChannel, type ChatMessage as Message } from '@/lib/chat-access';

const VIOLET = '#7652CA';
const DARK = '#0f0225';

export default function ChatInterne({
 currentUser,
 currentRole,
}: {
 currentUser: string;
 currentRole: 'admin' | 'modo';
}) {
 const [open, setOpen] = useState(false);
 const [selectedChannel, setChannel] = useState<ChatChannel>('general');
 const activeChannel = currentRole === 'admin' ? selectedChannel : 'general';
 const [messages, setMessages] = useState<Record<ChatChannel, Message[]>>({ general: [], admin: [] });
 const [input, setInput] = useState('');
 const [sending, setSending] = useState(false);
 const [unread, setUnread] = useState<Record<ChatChannel, number>>({ general: 0, admin: 0 });
 const [connected, setConnected] = useState(false);
 const [sendError, setSendError] = useState(false);
 const [historyFailed, setHistoryFailed] = useState<Record<ChatChannel, boolean>>({ general: false, admin: false });
 const bottomRef = useRef<HTMLDivElement>(null);
 const viewing = useRef({ open, activeChannel });
 viewing.current = { open, activeChannel };

 async function loadHistory(ch: ChatChannel, signal?: AbortSignal) {
 try {
  const res = await fetch(`/api/chat-interne?channel=${ch}`, { cache: 'no-store', signal });
  if (signal?.aborted) return;
  if (res.status === 401 || res.status === 403) {
   setMessages(prev => ({ ...prev, [ch]: [] }));
  }
  if (!res.ok) {
   setHistoryFailed(prev => ({ ...prev, [ch]: true }));
   return;
  }
  const data = await res.json();
  if (signal?.aborted) return;
  setHistoryFailed(prev => ({ ...prev, [ch]: false }));
  setMessages(prev => ({ ...prev, [ch]: data.messages as Message[] }));
 } catch {
  if (!signal?.aborted) setHistoryFailed(prev => ({ ...prev, [ch]: true }));
 }
 }

 useEffect(() => {
 const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
 const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'eu';
 if (currentRole !== 'admin') {
  setChannel('general');
  setMessages(prev => ({ ...prev, admin: [] }));
  setUnread(prev => ({ ...prev, admin: 0 }));
 }
 if (!key) return;

 const pusher = new Pusher(key, {
  cluster,
  channelAuthorization: { endpoint: '/api/pusher-auth', transport: 'ajax' },
 });
 const history = new AbortController();
 pusher.connection.bind('connected', () => setConnected(true));
 pusher.connection.bind('disconnected', () => setConnected(false));

 const generalCh = pusher.subscribe(CHAT_REALTIME_CHANNEL.general);
 const adminCh = currentRole === 'admin' ? pusher.subscribe(CHAT_REALTIME_CHANNEL.admin) : null;

 const handleChange = (ch: ChatChannel) => () => {
  if (!viewing.current.open || viewing.current.activeChannel !== ch) {
   setUnread(prev => ({ ...prev, [ch]: prev[ch] + 1 }));
  } else {
   void loadHistory(ch, history.signal);
  }
 };

 generalCh.bind('chat-changed', handleChange('general'));
 adminCh?.bind('chat-changed', handleChange('admin'));

 return () => {
  history.abort();
  pusher.unsubscribe(CHAT_REALTIME_CHANNEL.general);
  if (adminCh) pusher.unsubscribe(CHAT_REALTIME_CHANNEL.admin);
  pusher.disconnect();
 };
 }, [currentRole]);

 useEffect(() => {
 if (!open) return;
 const history = new AbortController();
 const refresh = () => { void loadHistory(activeChannel, history.signal); };
 refresh();
 const periodicRefresh = setInterval(refresh, 30000);
 return () => { history.abort(); clearInterval(periodicRefresh); };
 }, [open, activeChannel]);

 // Scroll en bas à chaque nouveau message
 useEffect(() => {
 bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
 }, [messages, open, activeChannel]);

 // Marquer comme lu quand on ouvre
 useEffect(() => {
 if (open) setUnread(prev => ({ ...prev, [activeChannel]: 0 }));
 }, [open, activeChannel]);

 async function sendMessage(e: React.FormEvent) {
 e.preventDefault();
 if (!input.trim() || sending) return;
 setSending(true);
 setSendError(false);
 try {
 const response = await fetch('/api/chat-interne', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ message: input, channel: activeChannel }),
 });
 if (response.ok) {
  setInput('');
  void loadHistory(activeChannel);
 }
 else setSendError(true);
 } catch {
 setSendError(true);
 } finally {
 setSending(false);
 }
 }

 const totalUnread = unread.general + unread.admin;
 const currentMessages = messages[activeChannel];

 function formatTime(iso: string) {
 try {
 return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
 } catch { return ''; }
 }

 return (
 <>
 {/* Bouton flottant */}
 <button
 onClick={() => setOpen(!open)}
 style={{
 position: 'fixed', bottom: '5rem', right: '1.5rem', zIndex: 998,
 width: 52, height: 52, borderRadius: '50%',
 background: 'linear-gradient(135deg, #7652CA, #543398)',
 border: 'none', cursor: 'pointer',
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 boxShadow: '0 4px 20px rgba(124,58,237,0.4)',
 transition: 'transform 0.2s',
 }}
 title="Chat interne"
 >
 <MessageCircle size={22} color="white" strokeWidth={1.8} />
 {totalUnread > 0 && (
 <div style={{
 position: 'absolute', top: -4, right: -4,
 width: 20, height: 20, borderRadius: '50%',
 backgroundColor: '#ef4444', color: 'white',
 fontSize: '0.65rem', fontWeight: 700,
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 border: '2px solid white',
 }}>
 {totalUnread > 9 ? '9+' : totalUnread}
 </div>
 )}
 </button>

 {/* Fenêtre de chat */}
 {open && (
 <div style={{
 position: 'fixed', bottom: '9rem', right: '1.5rem', zIndex: 999,
 width: 340, height: 480,
 backgroundColor: 'white',
 borderRadius: '20px',
 boxShadow: '0 24px 64px rgba(0,0,0,0.2), 0 0 0 1px rgba(124,58,237,0.1)',
 display: 'flex', flexDirection: 'column',
 overflow: 'hidden',
 fontFamily: 'Poppins, sans-serif',
 }}>

 {/* Header */}
 <div style={{ background: 'linear-gradient(135deg, #3b0764, #1e0545)', padding: '0.875rem 1rem' }}>
 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.625rem' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
 <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: connected ? '#4ade80' : '#9ca3af' }} />
 <span style={{ color: 'white', fontWeight: 700, fontSize: '0.875rem' }}>Chat Al-Wasil</span>

 </div>
 <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)', display: 'flex' }}>
 <X size={16} strokeWidth={2} />
 </button>
 </div>

 {/* Onglets canaux */}
 <div style={{ display: 'flex', gap: '0.4rem' }}>
 {([
 { key: 'general' as ChatChannel, label: 'Équipe', icon: Users },
 { key: 'admin' as ChatChannel, label: 'Admin', icon: Lock },
 ]).filter(({ key }) => key === 'general' || currentRole === 'admin').map(({ key, label, icon: Icon }) => (
 <button key={key} onClick={() => { setChannel(key); setUnread(prev => ({ ...prev, [key]: 0 })); }}
 style={{
 flex: 1, padding: '0.4rem 0.5rem',
 background: activeChannel === key ? 'rgba(255,255,255,0.15)' : 'transparent',
 border: `1px solid ${activeChannel === key ? 'rgba(255,255,255,0.3)' : 'transparent'}`,
 borderRadius: '8px', color: activeChannel === key ? 'white' : 'rgba(255,255,255,0.5)',
 fontWeight: activeChannel === key ? 700 : 500,
 fontSize: '0.72rem', cursor: 'pointer',
 display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
 fontFamily: 'Poppins, sans-serif', position: 'relative',
 }}>
 <Icon size={12} strokeWidth={2} /> {label}
 {unread[key] > 0 && (
 <span style={{ position: 'absolute', top: 2, right: 2, width: 14, height: 14, borderRadius: '50%', backgroundColor: '#ef4444', color: 'white', fontSize: '0.55rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
 {unread[key]}
 </span>
 )}
 </button>
 ))}
 </div>
 </div>

 {/* Description du canal */}
 <div style={{ padding: '0.5rem 1rem', backgroundColor: '#f9fafb', borderBottom: '1px solid #f3f4f6' }}>
 <div style={{ fontSize: '0.68rem', color: '#9ca3af' }}>
 {activeChannel === 'general' ? 'Canal de l’équipe de modération' : 'Canal réservé à l’administration'}
 </div>
 </div>

 {/* Messages */}
 <div style={{ flex: 1, overflowY: 'auto', padding: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
 {historyFailed[activeChannel] && <p role="status" style={{ fontSize: '0.78rem' }}>Historique indisponible pour le moment.</p>}
 {!historyFailed[activeChannel] && currentMessages.length === 0 && (
 <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.78rem', marginTop: '2rem', lineHeight: 1.6 }}>
 <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}></div>
 <p style={{ margin: 0 }}>Aucun message pour l&apos;instant.</p>
 <p style={{ margin: '0.25rem 0 0', fontSize: '0.68rem' }}>Soyez le premier à écrire !</p>
 </div>
 )}

 {currentMessages.map(msg => {
 const isMe = msg.author === currentUser;
 return (
 <div key={msg.id} style={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', gap: '0.5rem', alignItems: 'flex-end' }}>
 {/* Avatar */}
 {!isMe && (
 <div style={{ width: 28, height: 28, borderRadius: '8px', flexShrink: 0, background: msg.role === 'admin' ? 'linear-gradient(135deg, #7652CA, #543398)' : 'linear-gradient(135deg, #6540b5, #543398)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.7rem', fontWeight: 700 }}>
 {msg.author.charAt(0).toUpperCase()}
 </div>
 )}

 <div style={{ maxWidth: '72%' }}>
 {!isMe && (
 <div style={{ fontSize: '0.62rem', color: '#9ca3af', marginBottom: '2px', marginLeft: '2px' }}>
 {msg.author} {msg.role === 'admin' && ''}
 </div>
 )}
 <div style={{
 padding: '0.5rem 0.75rem',
 borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
 backgroundColor: isMe ? VIOLET : '#f3f4f6',
 color: isMe ? 'white' : DARK,
 fontSize: '0.83rem',
 lineHeight: 1.5,
 }}>
 {msg.text}
 </div>
 <div style={{ fontSize: '0.58rem', color: '#9ca3af', marginTop: '2px', textAlign: isMe ? 'right' : 'left' }}>
 {formatTime(msg.createdAt)}
 </div>
 </div>
 </div>
 );
 })}
 <div ref={bottomRef} />
 </div>

 {/* Input */}
 {sendError && <p role="alert" style={{ padding: '0 0.75rem', fontSize: '0.75rem' }}>Message non envoyé. Réessaie.</p>}
 <form onSubmit={sendMessage} style={{ padding: '0.75rem', borderTop: '1px solid #f3f4f6', display: 'flex', gap: '0.5rem' }}>
 <input
 value={input}
 maxLength={2000}
 onChange={e => setInput(e.target.value)}
 placeholder="Écrire un message..."
 style={{ flex: 1, padding: '0.6rem 0.875rem', border: '1.5px solid #f0ebfa', borderRadius: '12px', fontSize: '0.85rem', outline: 'none', fontFamily: 'Poppins, sans-serif', backgroundColor: '#faf9ff' }}
 />
 <button type="submit" disabled={!input.trim() || sending}
 style={{ width: 38, height: 38, borderRadius: '10px', background: input.trim() ? 'linear-gradient(135deg, #7652CA, #543398)' : '#f3f4f6', border: 'none', cursor: input.trim() ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
 <Send size={16} color={input.trim() ? 'white' : '#9ca3af'} strokeWidth={2} />
 </button>
 </form>
 </div>
 )}
 </>
 );
}
