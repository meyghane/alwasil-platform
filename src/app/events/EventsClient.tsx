'use client';

import { useEffect, useState } from 'react';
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
import { agendaGroups, dateParts, eventBounds, eventWindow, headingFor, parisDay, type DateFilter } from './agendaDates';
import styles from './agenda.module.css';
import { publicEventPrice } from '@/lib/public-event-price';

type EventsClientProps = { events: Event[]; detailLinks: Record<string, string>; locations: NearbyLocations; initialDay: string };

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
const DATE_FILTERS: [DateFilter, string][] = [
 ['all','Toutes les dates'], ['today','Aujourd’hui'], ['weekend','Ce week-end'], ['week','7 prochains jours'],
];


const PREVIEW_COUNT = 3;

export default function EventsClient({ events, detailLinks, locations, initialDay }: EventsClientProps) {
 const nearby = useNearby(locations);
 const [search, setSearch] = useState('');
 const [dateFilter, setDateFilter] = useState<DateFilter>('all');
 const [today, setToday] = useState(initialDay);
 useEffect(() => {
  const updateDay = () => setToday(parisDay(new Date()));
  updateDay();
  const timer = window.setInterval(updateDay, 30_000);
  document.addEventListener('visibilitychange', updateDay);
  return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', updateDay); };
 }, []);
 const period = eventWindow(dateFilter, today);
 const [selectedDept, setSelectedDept] = useState('Tout');
 const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'all'>('all');

 const upcoming = events.filter(event => {
  const bounds = eventBounds(event);
  return bounds && bounds[1] >= today;
 });
 const deptCounts: Record<string, number> = {};
 upcoming.forEach(e => {
  deptCounts[e.department] = (deptCounts[e.department] ?? 0) + 1;
 });
 const q = search.trim().toLocaleLowerCase('fr-FR');
 const filtered = upcoming.filter(ev => {
  const matchSearch = !q || [ev.title, ev.city, ev.organizer, ...(Array.isArray(ev.tags) ? ev.tags : [])]
   .some(value => typeof value === 'string' && value.toLocaleLowerCase('fr-FR').includes(q));
  return matchSearch && (selectedDept === 'Tout' || ev.department === selectedDept)
   && (selectedCategory === 'all' || ev.category === selectedCategory) && nearby.includes(ev.id);
 });
 const dates = agendaGroups(filtered, today, period, nearby.active ? (a,b) => nearby.compare(a.id,b.id) : undefined);
 const resultCount = new Set(dates.flatMap(day => day.items.map(event => event.id))).size;

 return (
 <div style={{ backgroundColor: '#ffffff', minHeight: '100vh' }}>
 <header className={styles.hero}>
  <div className={`container ${styles.heroInner}`}>
   <p className={styles.kicker}>Sortir · apprendre · se retrouver</p>
   <h1 className={styles.heroTitle}>Agenda et billetterie<br/><mark>des événements musulmans</mark></h1>
   <p className={styles.heroText}>Conférences, ateliers et rencontres près de chez toi ou en ligne. Parcours les dates ou filtre selon tes envies.</p>
  </div>
 </header>
 <div className={`container ${styles.shell}`}>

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
 aria-label="Rechercher un événement"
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
 key={cat.key} type="button" aria-pressed={isActive} data-aw-filter="category"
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

 {/* Agenda, chronologique même quand les résultats sont filtrés autour de soi. */}
 <p aria-live="polite" style={{ fontSize: '.86rem', color:'#57534e', margin: '0 0 .85rem' }}>
  {resultCount} événement{resultCount > 1 ? 's' : ''}
 </p>
 {dates.length === 0 && !search.trim() && !nearby.active && <i hidden data-aw-results-empty="" />}
 {dates.length === 0 ? (
  <div style={{ textAlign: 'center', padding: '4rem 0', color: '#57534e' }}>
   <Calendar aria-hidden size={40} style={{ margin: '0 auto 1rem' }} />
   <p>{nearby.active ? 'Aucun événement géolocalisé dans ce rayon' : 'Aucun événement pour ces filtres'}</p>
   <p>Essaie une autre date, un autre département ou un autre rayon.</p>
  </div>
 ) : dates.map(({day,items}) => <AgendaDay key={day} day={day} today={today} items={items} detailLinks={detailLinks} distance={nearby.distance}/>)}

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
 Proposez votre événement pour vendre vos billets sur Al-Wasil. Commission de 5 % par billet payant, hors frais de paiement. La mise en vente n’est pas encore ouverte.
 </p>
 <Link href="/contact?type=evenement" className="btn btn-primary" style={{
 textDecoration: 'none',
 padding: '0.75rem 2rem',
 backgroundColor: '#7652CA',
 borderRadius: '8px',
 fontWeight: 600
 }}>
 Proposer un événement
 </Link>
 </div>
 </div>
 </div>
 );
}

function AgendaDay({day,today,items,detailLinks,distance}: {day:string; today:string; items:Event[]; detailLinks:Record<string,string>; distance:(id:string)=>number|undefined}) {
 const [expanded, setExpanded] = useState(false);
 const heading = headingFor(day,today);
 const limit = expanded ? items.length : PREVIEW_COUNT;
 return <section className={styles.day} aria-labelledby={`agenda-title-${day}`} id={`jour-${day}`}>
  <div className={styles.dayHead}>
   <div>
    {day === today && <p className={styles.kicker}>Aujourd’hui</p>}
    <h2 className={styles.dayTitle} id={`agenda-title-${day}`}><mark><time dateTime={day}>{heading}</time></mark></h2>
   </div>
   <div style={{ display:'flex', alignItems:'center', flexWrap:'wrap', gap:'.7rem' }}>
    <p className={styles.dayCount}>{items.length} événement{items.length > 1 ? 's' : ''}</p>
    {items.length > PREVIEW_COUNT && <button className={styles.toggle} type="button" aria-expanded={expanded} aria-controls={`agenda-cards-${day}`} aria-label={`${expanded ? 'Replier les événements' : 'Voir tous les événements'} du ${heading.toLocaleLowerCase('fr-FR')}`} onClick={() => setExpanded(value => !value)}>{expanded ? 'Voir moins' : 'Voir plus'}</button>}
   </div>
  </div>
  <div id={`agenda-cards-${day}`} className={`${styles.list} ${!expanded && items.length > 1 ? styles.rail : ''}`}>
   {items.map((ev,i) => <div key={ev.id} className={styles.item} hidden={i >= limit}>
    <EventCard event={ev} day={day} detailUrl={detailLinks[ev.id]} distance={distance(ev.id)} />
   </div>)}
  </div>
 </section>;
}

// An editorial prayer reference is a display label, never an exact start time.
function prayerTimeLabel(description?: string) {
 const match = description?.match(/\bapr[eè]s\s+(?:la prière (?:de |du |d[’']))?(?:l[’']|le )?(icha|isha|maghr[ei]b|asr|fajr|dho?uhr|dohr)(?=[\s.,(;]|$)(?:\s*\(prière vers\s+([01]?\d|2[0-3])\s*h(?:\s*([0-5]\d))?(?=[\s)]))?/iu);
 if (!match) return undefined;
 const name = match[1].toLowerCase();
 const prayer = /^(icha|isha)$/.test(name) ? 'l’icha' : /^maghr/.test(name) ? 'le maghrib' : name === 'asr' ? 'l’asr' : 'le ' + name;
 const estimate = match[2] ? ' (prière vers ' + Number(match[2]) + ' h' + (match[3] && match[3] !== '00' ? ' ' + match[3] : '') + ')' : '';
 return 'Après ' + prayer + estimate;
}

function EventCard({ event, day, detailUrl, distance }: { event: Event; day: string; detailUrl?: string; distance?: number }) {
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
 const price = publicEventPrice(event.price, event.isFree);
 const address = event.format === 'presentiel' || event.format === 'hybride' ? event.address?.trim() : undefined;
 const mapUrl = address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address) : undefined;
 const actionStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: '.35rem', backgroundColor: '#080808', color: 'white', padding: '.5rem .875rem', borderRadius: '8px', fontSize: '.78rem', fontWeight: 700, textDecoration: 'none' };
 const displayDay = dateParts(day);
 const bounds = eventBounds(event);
 const multiDay = bounds && bounds[1] > bounds[0] ? bounds : null;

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
 <span style={{ color: 'white', fontSize: '1rem', fontWeight: 800, lineHeight: 1 }}>{displayDay.day}</span>
 <span style={{ color: 'white', fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase', opacity: 0.85 }}>{displayDay.month}</span>
 </div>
 <div>
 <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#080808' }}>
 {multiDay ? 'Événement sur plusieurs jours' : (event.timeStart || prayerTimeLabel(event.description) || 'Horaire à vérifier')}{!multiDay && event.timeEnd ? ` - ${event.timeEnd}` : ''}
 </div>
 <div style={{ fontSize: '0.72rem', color: '#a8a29e', marginTop: '1px', textTransform: 'capitalize' }}>
 {multiDay ? `Du ${headingFor(multiDay[0],day)} au ${headingFor(multiDay[1],day)}` : displayDay.weekday}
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
 {detailUrl ? (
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
