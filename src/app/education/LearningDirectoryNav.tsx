import Link from 'next/link';
import { BookOpen, CalendarDays } from 'lucide-react';

const entries = [
  { key: 'instituts', title: 'Instituts et cours', href: '/education', icon: BookOpen },
  { key: 'stages', title: 'Stages et formations', href: '/education?vue=stages', icon: CalendarDays },
] as const;

export default function LearningDirectoryNav({ active }: { active: typeof entries[number]['key'] }) {
  return <nav aria-label="Explorer la rubrique Apprentissage" style={{ display: 'flex', flexWrap: 'wrap', gap: '.65rem', marginBottom: '1rem' }}>
    {entries.map(({ key, title, href, icon: Icon }) => {
      const current = active === key;
      return <Link key={key} href={href} prefetch={false} aria-current={current ? 'page' : undefined}
        style={{ display: 'inline-flex', gap: '.45rem', alignItems: 'center', borderRadius: 999, textDecoration: 'none',
          padding: '.65rem .95rem', fontWeight: 750, border: '1px solid #080808', color: current ? '#fff' : '#080808', background: current ? '#080808' : '#fff' }}>
        <Icon size={17} color={current ? '#ECFF58' : '#7652CA'} aria-hidden="true" />{title}
      </Link>;
    })}
  </nav>;
}
