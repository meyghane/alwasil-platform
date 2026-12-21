import Link from 'next/link';
import { Scissors, Waves } from 'lucide-react';

const filters = [
  { key: 'piscines', href: '/piscines', label: 'Piscines', Icon: Waves },
  { key: 'salons', href: '/hijabi-friendly', label: 'Salons de coiffure', Icon: Scissors },
] as const;

export default function HijabiFriendlyNav({ active }: { active: 'piscines' | 'salons' }) {
  return (
    <nav aria-label="Espace Hijabi friendly : choisir un type d’adresse" style={{ maxWidth: '70rem', padding: '1rem', margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: '.6rem' }}>
      {filters.map(({ key, href, label, Icon }) => (
        <Link key={key} href={href} aria-current={active === key ? 'page' : undefined}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '.45rem', padding: '.6rem .9rem', border: '1px solid #080808', borderRadius: '999px', background: active === key ? '#ECFF58' : '#fff', color: '#080808', fontWeight: 700, textDecoration: 'none' }}>
          <Icon aria-hidden="true" size={17} />{label}
        </Link>
      ))}
    </nav>
  );
}
