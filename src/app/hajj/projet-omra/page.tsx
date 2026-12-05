import Link from 'next/link';
import OmraProjectForm from './OmraProjectForm';

export const metadata = {
  title: 'Décrire mon projet d’Omra | Al-Wasil',
  description: 'Indiquez les dates, le départ, les voyageurs et le budget de votre projet Omra. Al-Wasil peut vous mettre en relation avec une agence adaptée.',
  alternates: { canonical: 'https://al-wasil.fr/hajj/projet-omra' },
};

export default function OmraProjectPage() {
  return (
    <main style={{ background: '#f0ebfa', minHeight: '75vh', padding: '2rem 1rem' }}>
      <div className="container" style={{ maxWidth: '46rem' }}>
        <Link href="/hajj" style={{ color: '#543398', textDecoration: 'underline' }}>Retour à Hajj &amp; Omra</Link>
        <section style={{ background: 'white', borderRadius: '1.25rem', padding: 'clamp(1.25rem, 4vw, 2.25rem)', marginTop: '1rem' }}>
          <p style={{ color: '#543398', fontWeight: 700, textTransform: 'uppercase', fontSize: '.8rem', letterSpacing: '.08em', margin: 0 }}>Hajj &amp; Omra</p>
          <h1 style={{ fontSize: 'clamp(1.65rem, 4vw, 2.5rem)', lineHeight: 1.12, margin: '.5rem 0' }}>Décrire mon projet d’Omra</h1>
          <p style={{ lineHeight: 1.6 }}>Pas besoin de choisir une offre. Nous regardons si une agence peut répondre à votre demande et nous vous recontactons avant toute transmission de vos coordonnées.</p>
          <p style={{ fontSize: '.9rem', lineHeight: 1.6 }}>Cette demande ne vaut pas réservation. Le devis, le contrat et le paiement se font directement avec l’agence.</p>
          <OmraProjectForm />
        </section>
      </div>
    </main>
  );
}
