import Link from 'next/link';

const CHECKED_DATE = '2026-12-05';
const NEXT_REVIEW = '2026-12-19';
const departures = [
  { start: '2027-01-04', end: '2027-01-11', airport: 'Paris-CDG', price: 1580, quad: true },
  { start: '2027-01-15', end: '2027-01-23', airport: 'Paris-CDG', price: 1500, quad: true },
  { start: '2027-02-09', end: '2027-02-18', airport: 'Paris', price: 1650, quad: false },
] as const;
const days = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const euros = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0, style: 'currency', currency: 'EUR' });
const label = (day: string) => days.format(new Date(day + 'T12:00:00Z'));

export default function OmraDepartures() {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = today < NEXT_REVIEW ? departures.filter(offer => offer.start > today) : [];
  return <>
    {upcoming.length > 0 && <section aria-labelledby="omra-departs" style={{ marginBottom: '1.5rem' }}>
      <h2 id="omra-departs" style={{ fontSize: 'clamp(1.3rem, 3vw, 1.85rem)', margin: '0 0 .4rem' }}>Départs Omra repérés</h2>
      <p style={{ maxWidth: '46rem', margin: '0 0 1rem', lineHeight: 1.55 }}>Tarifs publics relevés le <time dateTime={CHECKED_DATE}>{label(CHECKED_DATE)}</time>. Ces départs ne sont pas des offres partenaires. Prix et places à confirmer ; aucune réservation ni paiement sur Al-Wasil.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: '.75rem' }}>
        {upcoming.map(offer => <article key={offer.start} style={{ border: '1px solid #e2d7f5', borderRadius: '1rem', padding: '1rem', background: '#fff' }}>
          <h3 style={{ margin: '0 0 .45rem', color: '#543398', fontSize: '1.1rem' }}>Omra depuis {offer.airport}</h3>
          <p style={{ margin: '0 0 .5rem' }}>Du <time dateTime={offer.start}>{label(offer.start)}</time> au <time dateTime={offer.end}>{label(offer.end)}</time></p>
          <p style={{ margin: 0 }}>Dès <strong>{euros.format(offer.price)}</strong> par personne{offer.quad ? ', base chambre quadruple' : ''}</p>
        </article>)}
      </div>
      <p style={{ margin: '.9rem 0 0' }}><Link href="/hajj/projet-omra" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: '#543398', fontWeight: 700, textDecoration: 'underline' }}>Parler à Al-Wasil de mon projet d’Omra</Link></p>
    </section>}
    <section aria-labelledby="hajj-officiel" style={{ padding: '1rem', borderRadius: '1rem', border: '1px solid #e2d7f5', background: '#f0ebfa', marginBottom: '1.5rem' }}>
      <h2 id="hajj-officiel" style={{ margin: '0 0 .45rem', color: '#543398', fontSize: '1.2rem' }}>Hajj 2027 : passer par Nusuk Hajj</h2>
      <p style={{ margin: 0, lineHeight: 1.55 }}>Depuis la France, créez un compte sur <a href="https://hajj.nusuk.sa/" style={{ color: '#543398', fontWeight: 700, textDecoration: 'underline' }}>Nusuk Hajj, le portail officiel</a>, pour consulter les forfaits lorsqu’ils sont proposés. Al-Wasil ne vend pas de forfait Hajj.</p>
    </section>
  </>;
}
