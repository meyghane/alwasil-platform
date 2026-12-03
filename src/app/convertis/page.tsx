import Link from 'next/link';
import { ArrowRight, BookOpen, Heart, MapPin, type LucideIcon } from 'lucide-react';
import PageHeader from '@/components/PageHeader';

export const metadata = {
  title: 'Se convertir à l’islam : guide et premiers pas',
  description: 'Découvre les premières étapes après la shahada : apprendre les ablutions et la prière, trouver une mosquée et être accompagné à ton rythme.',
  alternates: { canonical: 'https://al-wasil.fr/convertis' },
  openGraph: { title: 'Convertis | Al-Wasil', description: 'Premiers repères, ressources et lieux pour avancer accompagné.', url: 'https://al-wasil.fr/convertis', type: 'website' },
};

const CONVERTI_CARDS: Array<{ title: string; text: string; icon: LucideIcon; href: string }> = [
  { title: 'Les bases', text: 'Comprendre la shahada, les piliers et les premières pratiques.', icon: BookOpen, href: '/guide' },
  { title: 'Prier près de chez soi', text: 'Trouver une mosquée ou une salle de prière autour de toi.', icon: MapPin, href: '/lieux-priere' },
  { title: 'Être accompagné', text: 'Découvrir les ressources et associations accessibles.', icon: Heart, href: '/solidarity' },
];

export default function ConvertisPage() {
  return <main>
    <PageHeader title="Se convertir à l’islam : les premiers pas" titleAr="المهتدون" description="Des premiers repères, des ressources accessibles et des lieux pour avancer accompagné." color="#ECFF58" emoji="" />
    <div className="container" style={{ maxWidth: 1050, padding: '2rem 1rem 5rem' }}>
      <section style={{ background: '#080808', color: 'white', borderRadius: 24, padding: '2rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#ECFF58', marginBottom: 12 }}><Heart size={22} /> <strong>Premiers pas</strong></div>
        <h2 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.6rem)', margin: '0 0 .75rem', letterSpacing: '-.04em' }}>Avancer à son rythme, sans rester seul.</h2>
        <p style={{ maxWidth: 680, color: '#e5e5e5', lineHeight: 1.65, marginBottom: 1.25 + 'rem' }}>Retrouve les bases de la foi, de la prière et de la vie quotidienne, puis identifie les lieux et les personnes qui peuvent t’accompagner localement.</p>
        <Link href="/guide" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#ECFF58', color: '#080808', borderRadius: 999, padding: '12px 18px', fontWeight: 700, textDecoration: 'none' }}>Ouvrir le guide Premiers pas <ArrowRight size={16} /></Link>
      </section>
      <section aria-labelledby="par-ou-commencer" style={{ margin: '1.5rem 0' }}>
        <h2 id="par-ou-commencer">Par où commencer ?</h2>
        <ol style={{ lineHeight: 1.65, paddingLeft: '1.5rem' }}>
          <li><strong>Tu te renseignes ?</strong> Le <Link href="/guide">guide Premiers pas</Link> explique la shahada et les bases de la foi.</li>
          <li><strong>Tu viens de te convertir ?</strong> Le même guide t’accompagne dans les ablutions et les étapes de la prière. Tu peux reprendre les étapes à ton rythme.</li>
          <li><strong>Tu cherches un accompagnement près de chez toi ?</strong> Consulte les <Link href="/lieux-priere">mosquées</Link> et les <Link href="/education">cours</Link>, puis demande si un accueil pour débutants est proposé.</li>
        </ol>
      </section>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14 }}>
        {CONVERTI_CARDS.map(({ title, text, icon: Icon, href }) => <Link key={title} href={href} style={{ textDecoration: 'none', color: '#080808', border: '1px solid #e7e5e4', borderRadius: 18, padding: '1.25rem', background: 'white' }}><div style={{ width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', background: '#ECFF58', marginBottom: 14 }}><Icon size={19} /></div><h3 style={{ margin: '0 0 .45rem' }}>{title}</h3><p style={{ margin: 0, color: '#57534e', lineHeight: 1.5, fontSize: '.9rem' }}>{text}</p></Link>)}
      </div>
    </div>
  </main>;
}
