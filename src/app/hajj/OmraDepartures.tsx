import Link from 'next/link';
import { listEditorialOmraDepartures, omraDates, omraEuros } from '@/lib/editorial-omra-departures';

export default function OmraDepartures() {
  const upcoming = listEditorialOmraDepartures();
  if (!upcoming.length) return null;
  return <section aria-labelledby="omra-departs" style={{ marginBottom: '1.5rem' }}>
    <h2 id="omra-departs" style={{ fontSize: 'clamp(1.3rem, 3vw, 1.85rem)', margin: '0 0 .4rem' }}>Prochains départs Omra</h2>
    <p style={{ maxWidth: '46rem', margin: '0 0 1rem', lineHeight: 1.55 }}>Comparez les dates, les hôtels et les prestations avant de nous parler de votre projet.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: '.75rem' }}>
      {upcoming.map(offer => <article key={offer.id} style={{ border: '1px solid #e2d7f5', borderRadius: '1rem', padding: '1rem', background: '#fff' }}>
        <h3 style={{ margin: '0 0 .45rem', color: '#543398', fontSize: '1.1rem' }}>Omra depuis {offer.airport}</h3>
        <p style={{ margin: '0 0 .5rem' }}>{omraDates(offer)}</p>
        <p style={{ margin: 0 }}>Dès <strong>{omraEuros(offer.price)}</strong> par personne{offer.rooms ? ' en chambre quadruple' : ''}</p>
        <Link href={'/hajj/departs/' + offer.id} aria-label={'Voir ce départ : ' + omraDates(offer)} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: '#543398', fontWeight: 700, textDecoration: 'underline' }}>Voir ce départ</Link>
      </article>)}
    </div>
  </section>;
}
