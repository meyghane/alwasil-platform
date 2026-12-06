import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findEditorialOmraDeparture, omraDates, omraEuros } from '@/lib/editorial-omra-departures';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }> };
const offerTitle = (airport: string, dates: string) => 'Omra depuis ' + airport + ' : ' + dates.toLowerCase();

export async function generateMetadata({ params }: Props) {
  const offer = findEditorialOmraDeparture((await params).id);
  if (!offer) return {};
  return {
    title: offerTitle(offer.airport, omraDates(offer)) + ' | Al-Wasil',
    description: 'Dates, hôtels et prestations de ce séjour Omra au départ de ' + offer.airport + '. Prix indicatif : dès ' + omraEuros(offer.price) + ' par personne.',
    alternates: { canonical: 'https://al-wasil.fr/hajj/departs/' + offer.id },
  };
}

export default async function EditorialOmraPage({ params }: Props) {
  const offer = findEditorialOmraDeparture((await params).id);
  if (!offer) notFound();
  return <main style={{ background: '#f0ebfa', minHeight: '75vh', padding: '2rem 1rem' }}>
    <div className="container" style={{ maxWidth: '52rem' }}>
      <Link href="/hajj" style={{ color: '#543398', textDecoration: 'underline' }}>Retour aux départs</Link>
      <article style={{ background: 'white', borderRadius: '1.25rem', border: '1px solid #e2d7f5', padding: 'clamp(1.15rem, 4vw, 2.3rem)', marginTop: '1rem', lineHeight: 1.6 }}>
        <p style={{ margin: 0, color: '#543398', fontWeight: 700 }}>{omraDates(offer)}</p>
        <h1 style={{ fontSize: 'clamp(1.65rem, 4.5vw, 2.6rem)', margin: '.35rem 0', lineHeight: 1.15 }}>Omra depuis {offer.airport}</h1>
        <p>{offer.intro}</p>
        <p>Dès <strong>{omraEuros(offer.price)}</strong> par personne{offer.rooms ? ' en chambre quadruple' : ''}.</p>
        <Link href={'/hajj/projet-omra?depart=' + offer.id} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, border: '1px solid #080808', borderRadius: 999, background: '#ECFF58', color: '#080808', padding: '.45rem 1rem', fontWeight: 700 }}>Parler à Al-Wasil de ce départ</Link>
        {offer.rooms && <section><h2>Tarifs par chambre</h2><ul>{offer.rooms.map(room => <li key={room.label}>{room.label} : {omraEuros(room.price)} par personne</li>)}</ul></section>}
        <section><h2>Hébergement</h2><ul>{offer.hotels.map(hotel => <li key={hotel.city}><strong>{hotel.city}</strong> : {hotel.detail}</li>)}</ul></section>
        <section><h2>Ce qui est inclus</h2><ul>{offer.included.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section><h2>À confirmer avant de partir</h2><ul>{offer.toConfirm.map(item => <li key={item}>{item}</li>)}</ul></section>
      </article>
    </div>
  </main>;
}
