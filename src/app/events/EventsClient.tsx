'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, Calendar, MapPin, Clock, ExternalLink, User, Star, Monitor, Shuffle, Navigation } from 'lucide-react';
import {
 EVENT_CATEGORY_LABELS,
 EVENT_CATEGORY_COLORS,
 type Event,
 type EventCategory,
} from '@/data/events';
import NearbyFilter, { NearbyDistance, useNearby } from '@/components/NearbyFilter';
import type { NearbyLocations } from '@/lib/nearby';
import DeptFilter from '@/components/DeptFilter';
import PageHeader from '@/components/PageHeader';
import { publicEventPrice } from '@/lib/public-event-price';

type EventsClientProps = { events: Event[]; detailLinks: Record<string, string>; locations: NearbyLocations };

const CATEGORIES: { key: EventCategory | 'all'; label: string }[] = [
 { key: 'all', label: 'Tout' },
 { key: 'conference', label: 'Conférence' },
 { key: 'maraude', label: 'Maraude' },
 { key: 'cours', label: 'Cours' },
 { key: 'iftar', label: 'Iftar' },
 { key: 'webinaire', label: 'Webinaire' },
 { key: 'jeunesse', label: 'Jeunesse' },
 { key: 'collecte', label: 'Collecte' },
];
type DateFilter = 'all' | 'today' | 'weekend' | 'week';
const DATE_FILTERS: [DateFilter, string][] = [
 ['all','Toutes les dates'], ['today','Aujourd’hui'], ['weekend','Ce week-end'], ['week','7 prochains jours'],
];

function eventWindow(filter: DateFilter, now = new Date()): [string, string] | null {
 if (filter === 'all') return null;
 const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
 const part = (key: 'year' | 'month' | 'day') => Number(parts.find(p => p.type === key)?.value);
 const d = new Date(Date.UTC(part('year'), part('month') - 1, part('day')));
 const add = (days: number) => new Date(d.getTime() + days * 86400000).toISOString().slice(0, 10);
 if (filter === 'today') return [add(0), add(0)];
 if (filter === 'week') return [add(0), add(6)];
 const day = d.getUTCDay();
 const toSaturday = day === 0 ? 0 : (6 - day);
 return [add(toSaturday), add(day === 0 ? 0 : toSaturday + 1)];
}

function formatDate(iso: string): string {
 const d = new Date(iso);
 return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function isUpcoming(iso: string, endDate?: string): boolean {
 const eventDay = (endDate ?? iso).match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? (endDate ?? iso);
 return new Date(`${eventDay}T23:59:59`) >= new Date();
}

export default function EventsClient({ events, detailLinks, locations }: EventsClientProps) {
 const nearby = useNearby(locations);
 const [search, setSearch] = useState('');
 const [dateFilter, setDateFilter] = useState<DateFilter>('all');
 const window = eventWindow(dateFilter);
 const [selectedDept, setSelectedDept] = useState('Tout');
 const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'all'>('all');

 // Compteurs par département
 const deptCounts: Record<string, number> = {};
 events.filter(e => isUpcoming(e.date, e.endDate)).forEach(e => {
 deptCounts[e.department] = (deptCounts[e.department] ?? 0) + 1;
 });

 const filtered = events.filter(ev => {
 const q = search.toLowerCase();
 const matchSearch = !q ||
 ev.title.toLowerCase().includes(q) ||
 ev.city.toLowerCase().includes(q) ||
 ev.organizer.toLowerCase().includes(q) ||
 (Array.isArray(ev.tags) ? ev.tags : []).some(t => typeof t === 'string' && t.toLowerCase().includes(q));
 const matchDept = selectedDept === 'Tout' || ev.department === selectedDept;
 const matchCat = selectedCategory === 'all' || ev.category === selectedCategory;
 // getEvents ne renvoie que les fiches Neon approuvées et les anciennes fiches
 // statiques explicitement vérifiées. Les nouvelles fiches validées doivent
 // donc rester visibles sans dépendre d'une liste blanche historique.
 const matchTime = isUpcoming(ev.date, ev.endDate);
 const date = ev.date.slice(0, 10);
 const end = (ev.endDate || ev.date).slice(0, 10);
 const matchWindow = window === null || (date <= window[1] && end >= window[0]);
 return matchSearch && matchDept && matchCat && matchTime && matchWindow && nearby.includes(ev.id);
 });

 const sorted = [...filtered].sort((a, b) => nearby.compare(a.id, b.id) || new Date(a.date).getTime() - new Date(b.date).getTime());
 const upcoming = events.filter(event => isUpcoming(event.date, event.endDate));

 const grouped: Record<string, Event[]> = {};
 sorted.forEach(ev => {
 const key = ev.date;
 if (!grouped[key]) grouped[key] = [];
 grouped[key].push(ev);
 });

 return (
 <div style={{ backgroundColor: '#ffffff', minHeight: '100vh' }}>
 <PageHeader
 title="Événements musulmans en France"
 titleAr="لِقَاء"
 description="L'agenda communautaire : conférences, séminaires, et rencontres en France."
 color="#7652CA"
 emoji=""
 />

 <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1000px' }}>

 <p style={{ margin: '0 0 1.25rem', color: '#57534e', fontSize: '.9rem', lineHeight: 1.6 }}>Retrouve les conférences, ateliers et rencontres à venir. Choisis une ville ou un département, puis ouvre la fiche pour vérifier la date, le lieu et l’inscription auprès de l’organisateur. Le <Link href="/blog/trouver-conference-evenement-musulman" style={{ color: '#6540b5', fontWeight: 700 }}>guide pour trouver une conférence ou un événement près de chez toi</Link> explique où chercher. Pour aider sur le terrain, découvre aussi les <Link href="/solidarity#maraudes" style={{ color: '#6540b5', fontWeight: 700 }}>maraudes et équipes bénévoles</Link>.</p>

 {/* Search & Filters Bar */}
 <div style={{
 display: 'flex',
 flexDirection: 'column',
 gap: '1.25rem',
 marginBottom: '2.5rem',
 padding: '1.5rem',
 backgroundColor: '#fafaf9',
 borderRadius: '12px',
 border: '1px solid #e7e5e4'
 }}>
 <div style={{ position: 'relative' }}>
 <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#a8a29e' }} />
 <input
 type="text"
 placeholder="Ville, organisateur, mot-clé..."
 value={search}
 onChange={e => setSearch(e.target.value)}
 style={{
 width: '100%',
 padding: '0.8rem 1rem 0.8rem 3rem',
 borderRadius: '8px',
 border: '1px solid #e7e5e4',
 fontSize: '0.95rem',
 outline: 'none',
 backgroundColor: 'white'
 }}
 />
 </div>

 <DeptFilter value={selectedDept} onChange={value => { nearby.reset(); setSelectedDept(value); }} counts={deptCounts} />
 <NearbyFilter state={nearby} total={upcoming.length} mapped={upcoming.filter(event => locations[event.id]).length} onLocated={() => setSelectedDept('Tout')} />

 <div role="group" aria-label="Période" style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
 {DATE_FILTERS.map(([key,label]) => <button key={key} type="button" data-aw-filter="date" aria-pressed={dateFilter === key} onClick={() => setDateFilter(key)} style={{ border: '1px solid #d6c9eb', borderRadius: 999, padding: '.45rem .7rem', font: 'inherit', fontSize: '.8rem', color: dateFilter === key ? '#fff' : '#513399', background: dateFilter === key ? '#5d3bad' : 'white', cursor: 'pointer' }}>{label}</button>)}
 </div>
 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
 {CATEGORIES.map(cat => {
 const isActive = selectedCategory === cat.key;
 return (
 <button
 key={cat.key} data-aw-filter="category"
 onClick={() => setSelectedCategory(cat.key)}
 style={{
 padding: '0.4rem 0.8rem',
 borderRadius: '6px',
 border: '1px solid #e7e5e4',
 backgroundColor: isActive ? '#080808' : 'white',
 color: isActive ? 'white' : '#57534e',
 fontSize: '0.8rem',
 fontWeight: 600,
 cursor: 'pointer',
 transition: 'all 0.15s'
 }}
 >
 {cat.label}
 </button>
 );
 })}
 </div>
 </div>

 {/* Results - grille 3 colonnes */}
 {sorted.length === 0 && !search.trim() && !nearby.active && <i hidden data-aw-results-empty="" />}
  {sorted.length === 0 ? (
 <div style={{ textAlign: 'center', padding: '5rem 0', color: '#a8a29e' }}>
 <Calendar size={48} style={{ margin: '0 auto 1.5rem', opacity: 0.2 }} />
 <p style={{ fontSize: '1.1rem', fontWeight: 500 }}>{nearby.active ? 'Aucun événement géolocalisé dans ce rayon' : 'Aucun événement trouvé'}</p>
 <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Essayez de modifier vos filtres de recherche.</p>
 </div>
 ) : (
 <div className="directory-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
 {sorted.map(ev => (
 <EventCard key={ev.id} event={ev} detailUrl={detailLinks[ev.id]} distance={nearby.distance(ev.id)} />
 ))}
 </div>
 )}

 {/* CTA */}
 <div style={{
 marginTop: '5rem',
 padding: '3rem 2rem',
 borderRadius: '16px',
 backgroundColor: '#f0fdfa',
 border: '1px solid #f0ebfa',
 textAlign: 'center',
 }}>
 <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: '#134e4a' }}>Vous organisez un événement ?</h3>
 <p style={{ color: '#7652CA', fontSize: '0.95rem', marginBottom: '1.5rem', maxWidth: '500px', marginInline: 'auto' }}>
 Référencez vos conférences, séminaires ou maraudes gratuitement sur Al-Wasil.
 </p>
 <Link href="/contact?type=evenement" className="btn btn-primary" style={{
 textDecoration: 'none',
 padding: '0.75rem 2rem',
 backgroundColor: '#7652CA',
 borderRadius: '8px',
 fontWeight: 600
 }}>
 Ajouter un événement
 </Link>
 </div>
 </div>
 </div>
 );
}

function EventCard({ event, detailUrl, distance }: { event: Event; detailUrl?: string; distance?: number }) {
 const color = EVENT_CATEGORY_COLORS[event.category];
 const fallbackImage = {
  conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&q=80',
  maraude: 'https://images.unsplash.com/photo-1593113646773-028c64a8f1b8?w=900&q=80',
  cours: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=900&q=80',
  collecte: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=900&q=80',
  autre: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?w=900&q=80',
  iftar: 'https://images.unsplash.com/photo-1515003197210-e0cd0c5059f6?w=900&q=80',
  webinaire: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900&q=80',
  jeunesse: 'https://images.unsplash.com/photo-1529390079861-591de354faf5?w=900&q=80',
  famille: 'https://images.unsplash.com/photo-1504159506876-f8338247a14a?w=900&q=80',
 }[event.category] || 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=900&q=80';
 // Neon peut renvoyer imageUrl vide : seule une URL non vide remplace
 // l’illustration générique de la catégorie.
 const imageUrl = event.imageUrl?.trim() || fallbackImage;
 const past = !isUpcoming(event.date);
 const price = publicEventPrice(event.price, event.isFree);
 const address = event.format === 'presentiel' || event.format === 'hybride' ? event.address?.trim() : undefined;
 const mapUrl = address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address) : undefined;
 const actionStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: '.35rem', backgroundColor: '#080808', color: 'white', padding: '.5rem .875rem', borderRadius: '8px', fontSize: '.78rem', fontWeight: 700, textDecoration: 'none' };
 const d = new Date(event.date);
 const dayNum = d.toLocaleDateString('fr-FR', { day: 'numeric' });
 const monthStr = d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');

 return (
 <div data-item-id={event.id} style={{
 backgroundColor: 'white',
 borderRadius: '16px',
 border: '1px solid #e7e5e4',
 borderTop: `3px solid ${color}`,
 overflow: 'hidden',
 display: 'flex',
 flexDirection: 'column',
 boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
 opacity: past ? 0.6 : 1,
 }}>
 <div style={{ height: 150, background: `linear-gradient(180deg, transparent 35%, ${color}cc 100%), url(${imageUrl}) center/cover`, position: 'relative' }}>
  <span style={{ position: 'absolute', left: '0.9rem', bottom: '0.7rem', color: 'white', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', textShadow: '0 1px 3px rgba(0,0,0,.5)' }}>{event.organizer}</span>
 </div>
 {/* Header */}
 <div style={{ padding: '1rem 1.1rem 0.75rem', background: `linear-gradient(135deg, ${color}10, transparent)` }}>
 {/* Badges */}
 <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
 {event.featured && (
 <span style={{ backgroundColor: '#f59e0b', color: 'white', padding: '2px 8px', borderRadius: '20px', fontSize: '0.65rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
 <Star size={9} strokeWidth={2.5} /> En avant
 </span>
 )}
 <span style={{ backgroundColor: color + '18', color, border: `1px solid ${color}33`, padding: '2px 8px', borderRadius: '20px', fontSize: '0.65rem', fontWeight: 700 }}>
 {EVENT_CATEGORY_LABELS[event.category]}
 </span>
 <span style={{ backgroundColor: '#f5f5f4', color: '#57534e', padding: '2px 8px', borderRadius: '20px', fontSize: '0.65rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
 {event.format === 'enligne'
 ? <><Monitor size={9} strokeWidth={2} /> En ligne</>
 : event.format === 'hybride'
 ? <><Shuffle size={9} strokeWidth={2} /> Hybride</>
 : <><Navigation size={9} strokeWidth={2} /> Présentiel</>
 }
 </span>
 </div>

 {/* Date + heure */}
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
 <div style={{
 width: 44, height: 44, borderRadius: '10px', flexShrink: 0,
 backgroundColor: color, display: 'flex', flexDirection: 'column',
 alignItems: 'center', justifyContent: 'center',
 }}>
 <span style={{ color: 'white', fontSize: '1rem', fontWeight: 800, lineHeight: 1 }}>{dayNum}</span>
 <span style={{ color: 'white', fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase', opacity: 0.85 }}>{monthStr}</span>
 </div>
 <div>
 <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#080808' }}>
 {event.timeStart}{event.timeEnd ? ` - ${event.timeEnd}` : ''}
 </div>
 <div style={{ fontSize: '0.72rem', color: '#a8a29e', marginTop: '1px', textTransform: 'capitalize' }}>
 {d.toLocaleDateString('fr-FR', { weekday: 'long' })}
 </div>
 </div>
 </div>
 </div>

 {/* Corps */}
 <div style={{ padding: '0.75rem 1.1rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
 <h3 style={{ fontSize: '0.9rem', fontWeight: 700, margin: 0, color: '#080808', lineHeight: 1.35 }}>
 {detailUrl ? <Link href={detailUrl} style={{ color: '#543398', textDecoration: 'underline', textUnderlineOffset: 3 }}>{event.title}</Link> : event.title}
 </h3>
 <NearbyDistance km={distance} />

 <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#59565f' }}>
 <MapPin size={11} color="#a8a29e" />
 <span style={{ fontWeight: 500, color: '#44403c' }}>{event.city}</span>
 {event.department && event.department !== '00' && <span style={{ color: '#a8a29e' }}>({event.department})</span>}
 </div>
 {address && <div style={{ fontSize: '.76rem', color: '#59565f', lineHeight: 1.4 }}>{address}</div>}
 <div style={{ fontSize: '0.72rem', color: '#a8a29e' }}>par {event.organizer}</div>
 </div>

 <p style={{
 fontSize: '0.78rem', color: '#59565f', lineHeight: 1.5, margin: 0, flex: 1,
 display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
 } as React.CSSProperties}>
 {event.description}
 </p>

 <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
 {(Array.isArray(event.tags) ? event.tags : []).filter(t => typeof t === 'string').slice(0, 3).map(t => (
 <span key={t} style={{ backgroundColor: '#f5f5f4', color: '#59565f', padding: '1px 7px', borderRadius: '4px', fontSize: '0.68rem' }}>#{t}</span>
 ))}
 </div>
 </div>

 {/* Footer */}
 <div style={{ padding: '0 1.1rem 1rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
 {price && <span style={{ fontSize: '.75rem', fontWeight: 700, color: price === 'Gratuit' ? '#7652CA' : '#b45309' }}>{price}</span>}
 {past ? <span style={{ fontSize: '.72rem', color: '#a8a29e' }}>Événement passé</span> : detailUrl ? (
 <Link href={detailUrl} style={actionStyle}>Voir la fiche</Link>
 ) : mapUrl ? (
 <a data-aw-action="directions" href={mapUrl} target="_blank" rel="noopener noreferrer" style={actionStyle}>Itinéraire <MapPin size={12} /></a>
 ) : event.registrationUrl ? (
 <a data-aw-action="register" href={event.registrationUrl} target="_blank" rel="noopener noreferrer" style={actionStyle}>S’inscrire <ExternalLink size={11} /></a>
 ) : null}
 <Link href={`/contact?type=correction&page=${encodeURIComponent('Événements')}&element=${encodeURIComponent(event.title)}`} style={{ fontSize: '0.68rem', color: '#a8a29e', textDecoration: 'underline', textUnderlineOffset: '2px' }}>
 Signaler une erreur
 </Link>
 </div>
 </div>
 );
}
