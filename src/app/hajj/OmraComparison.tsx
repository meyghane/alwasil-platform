'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import styles from './hajj-experience.module.css';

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


type Tone = 'trip' | 'included' | 'check' | 'excluded' | 'price';

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={styles.badge} data-tone={tone}>{children}</span>;
}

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

  return <section aria-labelledby="omra-departs">
    <div className={styles.sectionHeading}>
      <h2 id="omra-departs">Trouvez le <mark>bon départ</mark></h2>
      <p>Comparez les prix par personne, les hôtels et ce qui est inclus.</p>
    </div>

    <div className={styles.filters} role="group" aria-labelledby="omra-filtres">
      <h3 id="omra-filtres">Vos critères</h3>
      <div className={styles.filterFields}>
        <label>Budget max. par personne (€)<input type="number" min="0" step="1" inputMode="numeric" placeholder="Sans limite" value={cap} onChange={event => setCap(event.target.value)} /></label>
        <label>Mois du départ<select value={month} onChange={event => setMonth(event.target.value)}><option value="">Tous les mois</option>{months.map(value => <option key={value} value={value}>{monthLabel.format(time(value + '-01'))}</option>)}</select></label>
        <label>Trier par<select value={order} onChange={event => setOrder(event.target.value)}><option value="date">Date du départ</option><option value="price">Prix croissant</option></select></label>
      </div>
      <fieldset className={styles.perks}>
        <legend>Prestations recherchées</legend>
        <div>
          {PERKS.filter(p => departures.some(offer => offer.perks.includes(p.id))).map(p => <label key={p.id} data-selected={perks.includes(p.id)}>
            <input type="checkbox" checked={perks.includes(p.id)} onChange={event => { const checked = event.target.checked; setPerks(active => checked ? [...active, p.id] : active.filter(id => id !== p.id)); }} />{p.label}
          </label>)}
        </div>
      </fieldset>
    </div>

    <div className={styles.resultsBar}>
      <strong role="status" aria-live="polite">{n} départ{n === 1 ? '' : 's'} affiché{n === 1 ? '' : 's'}</strong>
      {(cap || month || perks.length > 0 || order !== 'date') && <button type="button" onClick={reset}>Réinitialiser les filtres</button>}
    </div>
    {!n && <p className={styles.empty}>Aucun départ ne correspond à ces critères. Essayez d’augmenter le budget ou de retirer un filtre.</p>}
    <div className={styles.cards}>
      {results.map(offer => <article key={offer.start} aria-labelledby={`depart-${offer.start}`} className={styles.offer} data-offer-card>
        <header className={styles.offerHead}>
          <div className={styles.cardMeta}>
            <span>Départ de {offer.airport}</span>
            {offer.price === floor && results.length > 1 && <Badge tone="price">Prix de départ le plus bas</Badge>}
          </div>
          <h3 id={`depart-${offer.start}`}>Omra du <time dateTime={offer.start}>{shortDate.format(time(offer.start))}</time> au <time dateTime={offer.end}>{fullDate.format(time(offer.end))}</time></h3>
          <p className={styles.price}>Dès <strong>{euros.format(offer.price)}</strong> <span>par personne{offer.priceBasis ? ', ' + offer.priceBasis : ''}</span></p>
          {offer.fromFlyer && <Badge tone="check">Annonce : disponibilité non confirmée</Badge>}
          <div className={styles.highlights}>
            <Badge tone="included">Vol A/R</Badge>
            {PERKS.filter(p => offer.perks.includes(p.id)).map(p => <Badge key={p.id} tone={p.id === 'fiveStars' ? 'trip' : 'included'}>{p.label}</Badge>)}
          </div>
        </header>
        <div className={styles.offerBody}>
          <div className={styles.offerGroup} data-tone="trip"><h4>Vol et hébergement</h4><p>{offer.flight}</p><ul>{offer.hotels.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div className={styles.offerGroup} data-tone="included"><h4>Inclus</h4><ul>{offer.included.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div className={styles.offerGroup} data-tone="trip"><h4>Visites et activités</h4><p>{offer.activities}</p></div>
          {offer.notIncluded && <div className={styles.offerGroup} data-tone="excluded"><h4>Non inclus</h4><p>{offer.notIncluded}</p></div>}
          <div className={styles.offerGroup} data-tone="check"><h4>Suppléments et points à confirmer</h4><ul>{offer.toConfirm.map(item => <li key={item}>{item}</li>)}</ul></div>
          <Link href="/hajj/projet-omra" className={styles.cardAction}>Parler de mon projet à Al-Wasil <span aria-hidden="true">→</span></Link>
        </div>
      </article>)}
    </div>
    <p className={styles.priceNote}>Les prix sont des tarifs de départ. Le type de chambre, le tarif final et les places sont à confirmer avant toute réservation.</p>
  </section>;
}
