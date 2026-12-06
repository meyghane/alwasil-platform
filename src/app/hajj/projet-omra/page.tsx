import Link from 'next/link';
import { findEditorialOmraDeparture, omraDates } from '@/lib/editorial-omra-departures';
import OmraProjectForm from './OmraProjectForm';

export const metadata = {
  title: 'Décrire mon projet d’Omra | Al-Wasil',
  description: 'Indiquez les dates, le départ, les voyageurs et le budget de votre projet Omra. Al-Wasil peut vous mettre en relation avec une agence adaptée.',
  alternates: { canonical: 'https://al-wasil.fr/hajj/projet-omra' },
};

export const dynamic = 'force-dynamic';

export default async function OmraProjectPage({ searchParams }: { searchParams: Promise<{ depart?: string | string[] }> }) {
  const request = (await searchParams).depart;
  const departure = findEditorialOmraDeparture(request);
  return (
    <main style={{ background: '#f0ebfa', minHeight: '75vh', padding: '2rem 1rem' }}>
      <div className="container" style={{ maxWidth: '46rem' }}>
        <Link href="/hajj" style={{ color: '#543398', textDecoration: 'underline' }}>Retour à Hajj &amp; Omra</Link>
        <section style={{ background: 'white', borderRadius: '1.25rem', padding: 'clamp(1.25rem, 4vw, 2.25rem)', marginTop: '1rem' }}>
          <p style={{ color: '#543398', fontWeight: 700, textTransform: 'uppercase', fontSize: '.8rem', letterSpacing: '.08em', margin: 0 }}>Hajj &amp; Omra</p>
          <h1 style={{ fontSize: 'clamp(1.65rem, 4vw, 2.5rem)', lineHeight: 1.12, margin: '.5rem 0' }}>Décrire mon projet d’Omra</h1>
          <p style={{ lineHeight: 1.6 }}>Pas besoin de choisir une offre. Nous regardons si une agence peut répondre à votre demande et nous vous recontactons avant toute transmission de vos coordonnées.</p>
          <p style={{ fontSize: '.9rem', lineHeight: 1.6 }}>Cette demande ne vaut pas réservation. Le devis, le contrat et le paiement se font directement avec l’agence.</p>
          {departure && <p style={{ background: '#f0ebfa', borderRadius: '.75rem', padding: '.75rem' }}><strong>Départ choisi : Omra depuis {departure.airport}</strong><br />{omraDates(departure)} <Link href={'/hajj/departs/' + departure.id}>Voir la fiche</Link></p>}
          {request && !departure && <p role="status">Ce départ n’est plus affiché. Vous pouvez nous envoyer un projet sans choisir de départ.</p>}
          <OmraProjectForm departure={departure ? { id: departure.id, period: omraDates(departure), airport: departure.airport } : undefined} />
        </section>
      </div>
    </main>
  );
}
