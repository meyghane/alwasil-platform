import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import type { Metadata } from 'next';
import { ExternalLink, MapPin, Scissors } from 'lucide-react';
import HijabiFriendlyNav from '@/components/HijabiFriendlyNav';

export const metadata: Metadata = {
  title: 'Espace Hijabi friendly : piscines et salons de coiffure',
  description: 'Trouvez des piscines avec des créneaux adaptés et des salons qui prévoient un espace à l’abri des regards pour se coiffer.',
  alternates: { canonical: 'https://al-wasil.fr/hijabi-friendly' },
};

const salons = [
  {
    id: 'atelier-du-brush-aulnay',
    nom: 'L’Atelier du Brush',
    ville: 'Aulnay-sous-Bois (93)',
    adresse: '34 avenue Anatole France, 93600 Aulnay-sous-Bois',
    intimite: 'Un rideau est présenté dans une vidéo pour se faire coiffer à l’abri des regards.',
    conseil: 'Demandez l’espace avec rideau en réservant pour confirmer sa disponibilité.',
    reservation: 'https://www.planity.com/atelier-du-brush-93600-aulnay-sous-bois',
  },
];

export default function HijabiFriendlyPage() {
  return (
    <>
      <PageHeader title="Hijabi friendly" eyebrow="Espace" description="Des piscines où nager en tenue couvrante et des salons où se faire coiffer à l’abri des regards." />
      <HijabiFriendlyNav active="salons" />
      <section aria-labelledby="salons-coiffure" style={{ maxWidth: '70rem', padding: '0 1rem 4rem', margin: '0 auto' }}>
        <h2 id="salons-coiffure" style={{ fontSize: 'clamp(1.5rem, 4vw, 2.2rem)', margin: '.9rem 0 1.1rem' }}>Salons de coiffure</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 19rem), 1fr))', gap: '1rem' }}>
          {salons.map(salon => (
            <article key={salon.id} id={salon.id} style={{ maxWidth: '32rem', scrollMarginTop: '6rem', border: '1px solid #e8e4ed', borderRadius: '1.2rem', background: '#fff', overflow: 'hidden' }}>
              <div style={{ background: '#f0ebfa', padding: '1.15rem', color: '#3e286d', display: 'flex', alignItems: 'center', gap: '.6rem', fontWeight: 700 }}>
                <Scissors size={21} aria-hidden="true" /> Espace avec rideau
              </div>
              <div style={{ padding: '1.2rem' }}>
                <p style={{ fontSize: '.85rem', margin: '0 0 .35rem', color: '#594386', fontWeight: 700 }}>{salon.ville}</p>
                <h3 style={{ margin: 0, color: '#080808', fontSize: '1.4rem' }}>{salon.nom}</h3>
                <p style={{ display: 'flex', alignItems: 'baseline', gap: '.4rem' }}><MapPin size={15} aria-hidden="true" style={{ flexShrink: 0 }} />{salon.adresse}</p>
                <p>{salon.intimite} {salon.conseil}</p>
                <a href={salon.reservation} target="_blank" rel="noopener noreferrer" aria-label="Réserver sur Planity (nouvel onglet)" style={{ display: 'inline-flex', alignItems: 'center', gap: '.5rem', padding: '.65rem 1rem', borderRadius: '999px', background: '#ECFF58', color: '#080808', fontWeight: 750, textDecoration: 'none' }}>
                  Réserver sur Planity <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
        <div id="proposer-une-adresse" style={{ scrollMarginTop: '6rem', marginTop: '2rem', borderTop: '1px solid #e8e4ed', paddingTop: '1.2rem' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '.5rem' }}>Proposer une adresse Hijabi friendly</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            <Link href="/contact?type=piscine">Proposer une piscine ou un créneau</Link>
            <Link href="/contact?type=general">Nous signaler un salon de coiffure</Link>
          </div>
        </div>
      </section>
    </>
  );
}
