'use client';
import Link from 'next/link';
import { useState, type CSSProperties, type ReactNode } from 'react';

export type PublicDeparture = {
  start: string;
  end: string;
  airport: string;
  price: number;
  priceBasis?: string;
  hotels: readonly [string, string];
  flight: string;
  included: readonly string[];
  activities: string;
  notIncluded?: string;
  toConfirm: readonly string[];
  fromFlyer?: boolean;
  perks: readonly Perk[];
};


const PERKS = [
  { id: 'breakfast', label: 'Petit déjeuner inclus' },
  { id: 'visits', label: 'Visites accompagnées' },
  { id: 'train', label: 'Train Médine–La Mecque' },
  { id: 'fiveStars', label: 'Deux hôtels 5 étoiles annoncés' },
] as const;
type Perk = typeof PERKS[number]['id'];

const shortDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const fullDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const euros = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0, style: 'currency', currency: 'EUR' });
const time = (day: string) => new Date(day + 'T12:00:00Z');


const colors = {
  trip: { background: '#f0ebfa', color: '#432477', borderColor: '#d9c9f1' },
  included: { background: '#e5f6e8', color: '#144a2c', borderColor: '#adcdb5' },
  check: { background: '#fff3d3', color: '#653b00', borderColor: '#e4cb8a' },
  excluded: { background: '#fcebed', color: '#752534', borderColor: '#edc5ce' },
  price: { background: '#ecff58', color: '#252a00', borderColor: '#d0df42' },
};
const groupStyle = (tone: keyof typeof colors): CSSProperties => ({
  ...colors[tone], borderWidth: 1, borderStyle: 'solid', borderRadius: '.75rem', padding: '.7rem .8rem',
});
function Badge({ tone, children }: { tone: keyof typeof colors; children: ReactNode }) {
  return <span style={{ ...colors[tone], display: 'inline-block', borderWidth: 1, borderStyle: 'solid', padding: '.12rem .5rem', borderRadius: 999, fontSize: '.8rem', fontWeight: 700 }}>{children}</span>;
}
const field: CSSProperties = { display: 'grid', alignContent: 'start', gap: '.3rem', minWidth: 0, fontWeight: 700 };
const selectStyle: CSSProperties = { width: '100%', minHeight: 44, padding: '.45rem .55rem', border: '1px solid #9a84bd', borderRadius: '.55rem', background: '#fff', color: '#171221', font: 'inherit', fontWeight: 500 };

export default function OmraComparison({ departures }: { departures: readonly PublicDeparture[] }) {
  const [cap, setCap] = useState('');
  const [month, setMonth] = useState('');
  const [perks, setPerks] = useState<Perk[]>([]);
  const [order, setOrder] = useState('date');
  const budget = cap.trim() === '' ? Infinity : Number(cap);
  const months = [...new Set(departures.map(offer => offer.start.slice(0, 7)))];
  const monthLabel = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const results = departures.filter(offer => offer.price <= budget &&
    (!month || offer.start.startsWith(month + '-')) &&
    perks.every(perk => offer.perks.includes(perk)))
    .sort((a, b) => (order === 'price' ? a.price - b.price : 0) || a.start.localeCompare(b.start));
  const floor = Math.min(...results.map(offer => offer.price));
  const reset = () => { setCap(''); setMonth(''); setPerks([]); setOrder('date'); };
  const n = results.length;

  return <section aria-labelledby="omra-departs" style={{ marginBottom: '2rem' }}>
    <h2 id="omra-departs" style={{ fontSize: 'clamp(1.3rem, 3vw, 1.85rem)', margin: '0 0 .4rem' }}>Comparer les départs Omra</h2>
    <p style={{ maxWidth: '46rem', margin: '0 0 1rem', lineHeight: 1.55 }}>Comparez les prestations et les prix de départ par personne. Le prix le plus bas n’est pas toujours le meilleur pour vous : vérifiez le type de chambre et ce qui est inclus.</p>
    <div role="group" aria-labelledby="omra-filtres" style={{ ...groupStyle('trip'), color: '#171221', marginBottom: '1rem' }}>
      <h3 id="omra-filtres" style={{ margin: '0 0 .6rem', fontSize: '1rem' }}>Filtrer les départs</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '.65rem' }}>
        <label style={field}>Budget max. par personne (€)<input type="number" min="0" step="1" inputMode="numeric" placeholder="Sans limite" value={cap} onChange={event => setCap(event.target.value)} style={selectStyle} /></label>
        <label style={field}>Mois du départ<select value={month} onChange={event => setMonth(event.target.value)} style={selectStyle}><option value="">Tous les mois</option>{months.map(value => <option key={value} value={value}>{monthLabel.format(time(value + '-01'))}</option>)}</select></label>
        <label style={field}>Trier par<select value={order} onChange={event => setOrder(event.target.value)} style={selectStyle}><option value="date">Date du départ</option><option value="price">Prix croissant</option></select></label>
      </div>
      <fieldset style={{ border: 0, margin: '.75rem 0 0', padding: 0, minWidth: 0 }}>
        <legend style={{ fontWeight: 700, padding: 0 }}>Prestations recherchées</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.3rem .6rem' }}>
          {PERKS.filter(p => departures.some(offer => offer.perks.includes(p.id))).map(p => <label key={p.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '.4rem', minHeight: 44, cursor: 'pointer' }}>
            <input type="checkbox" checked={perks.includes(p.id)} onChange={event => { const checked = event.target.checked; setPerks(active => checked ? [...active, p.id] : active.filter(id => id !== p.id)); }} style={{ accentColor: '#543398', width: 18, height: 18 }} />{p.label}
          </label>)}
        </div>
      </fieldset>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
        <span role="status" aria-live="polite">{n} départ{n === 1 ? '' : 's'} affiché{n === 1 ? '' : 's'}</span>
        {(cap || month || perks.length > 0 || order !== 'date') && <button type="button" onClick={reset} style={{ background: '#fff', color: '#432477', border: '1px solid #9a84bd', borderRadius: 999, minHeight: 44, padding: '.25rem .75rem', fontWeight: 700 }}>Réinitialiser</button>}
      </span>
    </div>
    {!n && <p>Aucun départ ne correspond à ces critères. Essayez d’augmenter le budget ou de retirer un filtre.</p>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 430px), 1fr))', alignItems: 'start', gap: '1rem' }}>
      {results.map(offer => <article key={offer.start} aria-labelledby={`depart-${offer.start}`} style={{ minWidth: 0, overflowWrap: 'anywhere', border: '1px solid #e2d7f5', borderRadius: '1rem', background: '#fff', color: '#171221' }}>
        <header style={{ background: '#f0ebfa', padding: 'clamp(.85rem, 3vw, 1.35rem)', borderRadius: '1rem 1rem 0 0' }}>
          <p style={{ margin: '0 0 .45rem', color: '#543398', fontWeight: 700 }}>Départ de {offer.airport}</p>
          <h3 id={`depart-${offer.start}`} style={{ margin: '0 0 .45rem', fontSize: 'clamp(1.15rem, 2.4vw, 1.5rem)' }}>Omra du <time dateTime={offer.start}>{shortDate.format(time(offer.start))}</time> au <time dateTime={offer.end}>{fullDate.format(time(offer.end))}</time></h3>
          <p style={{ margin: 0 }}>Dès <strong style={{ background: '#ecff58', color: '#171221', padding: '.08rem .3rem' }}>{euros.format(offer.price)}</strong> par personne{offer.priceBasis ? ', ' + offer.priceBasis : ''}</p>
          {offer.fromFlyer && <p style={{ margin: '.6rem 0 0' }}><Badge tone="check">Annonce : disponibilité non confirmée</Badge></p>}
          {offer.price === floor && results.length > 1 && <p style={{ margin: '.6rem 0 0' }}><Badge tone="price">Prix de départ le plus bas</Badge></p>}
        </header>
        <div style={{ padding: 'clamp(.85rem, 3vw, 1.35rem)', lineHeight: 1.5, display: 'grid', gap: '.85rem' }}>
          <div style={groupStyle("trip")}><h4 style={{ margin: 0 }}>Vol et hébergement</h4><p style={{ margin: '.25rem 0' }}>{offer.flight}</p><ul style={{ margin: 0, paddingLeft: '1.2rem' }}>{offer.hotels.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div style={groupStyle("included")}><h4 style={{ margin: 0 }}>Inclus</h4><div style={{ display: "flex", flexWrap: "wrap", gap: ".35rem", margin: ".45rem 0" }}><Badge tone="included">Vol A/R</Badge>{PERKS.filter(p => p.id !== "fiveStars" && offer.perks.includes(p.id)).map(p => <Badge key={p.id} tone="included">{p.label}</Badge>)}</div><ul style={{ margin: '.25rem 0 0', paddingLeft: '1.2rem' }}>{offer.included.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div style={groupStyle("trip")}><h4 style={{ margin: 0 }}>Visites et activités</h4><p style={{ margin: '.25rem 0 0' }}>{offer.activities}</p></div>
          {offer.notIncluded && <div style={groupStyle("excluded")}><h4 style={{ margin: 0 }}>Non inclus</h4><p style={{ margin: ".25rem 0 0" }}>{offer.notIncluded}</p></div>}
          <div style={groupStyle("check")}><h4 style={{ margin: 0 }}>Suppléments et points à confirmer</h4>
            <ul style={{ margin: '.25rem 0 0', paddingLeft: '1.2rem' }}>{offer.toConfirm.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
          <Link href="/hajj/projet-omra" style={{ justifySelf: 'start', minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '.45rem .9rem', borderRadius: 999, background: '#ecff58', color: '#171221', fontWeight: 700 }}>Parler de mon projet à Al-Wasil</Link>
        </div>
      </article>)}
    </div>
  </section>;
}
