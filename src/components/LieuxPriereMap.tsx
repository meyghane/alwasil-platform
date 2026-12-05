'use client';

import { Globe, LocateFixed, MapPin } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import type { Mosquee } from '@/lib/sheets';
import { getMosqueCardResources } from '@/lib/mosque-card-resources';
import styles from './LieuxPriereMap.module.css';

const bounds = { north: 51.1, south: 41.2, west: -5.2, east: 9.7 };
function point(lat: number, lng: number) {
  return { left: `${Math.max(2, Math.min(98, ((lng - bounds.west) / (bounds.east - bounds.west)) * 100))}%`, top: `${Math.max(4, Math.min(96, ((bounds.north - lat) / (bounds.north - bounds.south)) * 100))}%` };
}

type MosqueResourceLink = ReturnType<typeof getMosqueCardResources>['links'][number];

function SocialIcon({ network }: { network: 'Instagram' | 'Facebook' }) {
  return network === 'Instagram'
    ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
    : <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.3 0-1.2-.1-2.4-.1C12.2 3.7 11 5.2 11 7.8V10H8v3h3v8z" /></svg>;
}

function MosqueActions({ links, maps }: { links: MosqueResourceLink[]; maps: string }) {
  const site = links.find(link => link.label === 'Site officiel');
  return <div className={styles.actions} role="group" aria-label="Site, réseaux sociaux et itinéraire">
    {site && <a className={styles.action} data-mosque-action="website" href={site.href} target="_blank" rel="noopener noreferrer"><Globe size={16} aria-hidden="true" /> Site</a>}
    <a className={styles.action} data-mosque-action="maps" href={maps} target="_blank" rel="noopener noreferrer"><MapPin size={16} aria-hidden="true" /> Google Maps</a>
    {(['Instagram', 'Facebook'] as const).map(network => {
      const link = links.find(({ label }) => label === network);
      return link && <a key={network} className={`${styles.action} ${network === 'Instagram' ? styles.instagram : styles.facebook}`} data-mosque-action={network.toLowerCase()} href={link.href} target="_blank" rel="noopener noreferrer"><SocialIcon network={network} /> {network}</a>;
    })}
  </div>;
}

function VerifiedResources({ links, courseDescription }: { links: MosqueResourceLink[]; courseDescription?: string }) {
  const additionalLinks = links.filter(({ label }) => !['Site officiel', 'Instagram', 'Facebook'].includes(label));
  if (!additionalLinks.length && !courseDescription) return null;
  return <div style={{ marginTop: '0.85rem' }}>
    {courseDescription && <details style={{ marginBottom: '.75rem' }}><summary style={{ cursor: 'pointer', fontWeight: 700 }}>Cours et accompagnement</summary><p style={{ fontSize: '.86rem', lineHeight: 1.55, color: '#57534e' }}>{courseDescription}</p></details>}
    {additionalLinks.length > 0 && <ul aria-label="Ressources de la mosquée" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '.6rem .8rem', fontSize: '.85rem' }}>
      {additionalLinks.map(({ label, href }) => <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" style={{ color: '#6544b3', fontWeight: 700, textDecoration: 'underline' }}>{label}</a></li>)}
    </ul>}
  </div>;
}

export default function LieuxPriereMap({ lieux, listingLinks = {} }: { lieux: Mosquee[]; listingLinks?: Record<string, string> }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [user, setUser] = useState<{ lat: number; lng: number } | null>(null);
  const mapped = lieux.filter(lieu => lieu.latitude && lieu.longitude);
  const locate = () => navigator.geolocation?.getCurrentPosition(({ coords }) => setUser({ lat: coords.latitude, lng: coords.longitude }));
  return <>
    <section aria-label="Carte des lieux de prière" style={{ border: '1px solid #e7e5e4', borderTop: '4px solid #ECFF58', borderRadius: 18, overflow: 'hidden', background: '#dbe8ed', marginBottom: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '1rem 1.1rem', background: 'white' }}><div><strong>Les lieux référencés autour de vous</strong><p style={{ margin: '.25rem 0 0', color: '#57534e', fontSize: '.86rem' }}>{mapped.length} lieu{mapped.length > 1 ? 'x' : ''} géolocalisé{mapped.length > 1 ? 's' : ''}</p></div><button type="button" onClick={locate} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, border: '1px solid #080808', borderRadius: 999, background: '#ECFF58', padding: '.65rem .85rem', fontWeight: 700, cursor: 'pointer' }}><LocateFixed size={16} /> Me localiser</button></div>
      <div style={{ position: 'relative', minHeight: 390, overflow: 'hidden', backgroundImage: "linear-gradient(rgba(240,248,250,.22),rgba(240,248,250,.22)), url('https://tile.openstreetmap.org/6/32/22.png')", backgroundSize: 'cover', backgroundPosition: 'center' }}>
        {mapped.map((lieu, index) => { const id = lieu.id_osm || `${lieu.nom}-${index}`; const p = point(lieu.latitude, lieu.longitude); return <button key={id} type="button" aria-label={`Voir ${lieu.nom}`} onClick={() => setSelected(selected === id ? null : id)} style={{ position: 'absolute', left: p.left, top: p.top, transform: 'translate(-50%,-100%)', border: 0, background: 'transparent', cursor: 'pointer', zIndex: selected === id ? 4 : 2 }}><MapPin size={selected === id ? 32 : 27} fill={selected === id ? '#ECFF58' : '#7652CA'} color="#080808" /><span style={{ position: 'absolute', left: '50%', top: '100%', transform: 'translate(-50%, .3rem)', whiteSpace: 'nowrap', fontSize: '.7rem', fontWeight: 700, background: '#fff', padding: '.2rem .4rem', borderRadius: 6, boxShadow: '0 1px 5px rgba(0,0,0,.16)' }}>{lieu.nom}</span></button>; })}
        {user && <span aria-label="Votre position" title="Votre position" style={{ position: 'absolute', ...point(user.lat, user.lng), width: 18, height: 18, borderRadius: '50%', background: '#2563eb', border: '4px solid white', boxShadow: '0 0 0 7px rgba(37,99,235,.25)', transform: 'translate(-50%,-50%)', zIndex: 5 }} />}
        {selected && (() => { const lieu = mapped.find((item, index) => (item.id_osm || `${item.nom}-${index}`) === selected); if (!lieu) return null; const address = [lieu.adresse, lieu.ville].filter(Boolean).join(', '); return <div style={{ position: 'absolute', left: 16, bottom: 16, maxWidth: 310, background: 'white', borderRadius: 14, padding: '1rem', boxShadow: '0 8px 24px rgba(0,0,0,.2)', zIndex: 6 }}><strong>{lieu.nom}</strong><p style={{ margin: '.35rem 0 .7rem', color: '#57534e', fontSize: '.85rem' }}>{address || 'Adresse à préciser'}</p><MosqueActions links={getMosqueCardResources(lieu).links} maps={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || lieu.nom)}`} /></div>; })()}
        <small style={{ position: 'absolute', right: 10, bottom: 8, background: 'rgba(255,255,255,.88)', padding: '.25rem .45rem', borderRadius: 5 }}>© OpenStreetMap</small>
      </div>
    </section>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(250px,1fr))', gap: 14 }}>{lieux.map((lieu, index) => { const address = [lieu.adresse, lieu.ville].filter(Boolean).join(', '); const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || lieu.nom)}`; const { links, courseDescription } = getMosqueCardResources(lieu); return <article key={lieu.id_osm || `${lieu.nom}-${index}`} data-item-id={lieu.id_osm} id={lieu.id_osm ? `mosquee-${lieu.id_osm}` : undefined} style={{ border: '1px solid #e7e5e4', borderTop: '4px solid #ECFF58', borderRadius: 18, overflow: 'hidden', background: 'white' }}><div style={{ height: 145, position: 'relative', overflow: 'hidden', background: '#dfe8ea' }}><img src="/images/brand/mosque-v2.png" alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 42%' }} /><span style={{ position: 'absolute', left: 12, bottom: 10, background: '#ECFF58', color: '#080808', borderRadius: 999, padding: '.28rem .55rem', fontSize: '.72rem', fontWeight: 800 }}>Lieu de prière</span></div><div style={{ padding: '1.1rem' }}><h2 style={{ fontSize: '1rem', margin: '0 0 .6rem' }}>{listingLinks[lieu.id_osm] ? <Link href={listingLinks[lieu.id_osm]} style={{ textDecoration: 'underline', textUnderlineOffset: '.18em' }}>{lieu.nom}</Link> : lieu.nom}</h2><p style={{ color: '#57534e', fontSize: '.86rem', lineHeight: 1.45, minHeight: 42 }}><MapPin size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />{address || 'Adresse à préciser'}</p><MosqueActions links={links} maps={maps} /><VerifiedResources links={links} courseDescription={courseDescription} /></div></article>; })}</div>
  </>;
}
