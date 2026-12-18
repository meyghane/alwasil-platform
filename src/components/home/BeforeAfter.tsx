import Link from 'next/link';
import { ArrowUpRight, CalendarDays, GraduationCap, HandHeart, MapPin } from 'lucide-react';
import styles from './BeforeAfter.module.css';

const rows = [
  {
    label: 'Apprendre l’islam', icon: GraduationCap,
    before: 'Je veux apprendre, mais je ne sais pas par où commencer ni quel cours est fait pour moi.',
    after: 'Compare les matières, les publics et les formats. Trouve un cours de Coran, d’arabe ou de Sîra qui te correspond.',
    href: '/education', action: 'Trouver un cours',
  },
  {
    label: 'Ne plus rater les rendez-vous', icon: CalendarDays,
    before: 'Je découvre la conférence dans une story… alors qu’elle a déjà eu lieu.',
    after: 'Retrouve les rencontres et conférences annoncées, avec la date, le lieu et les modalités quand l’organisateur les publie.',
    href: '/events', action: 'Ouvrir l’agenda',
  },
  {
    label: 'Trouver près de chez soi', icon: MapPin,
    before: 'Je viens d’arriver dans la ville. Je ne sais pas où prier ni où rencontrer du monde.',
    after: 'Repère les mosquées, cours et autres adresses référencées autour de toi, sans avoir à partager ta position.',
    href: '/#autour-de-moi', action: 'Voir la carte',
  },
  {
    label: 'Donner un coup de main', icon: HandHeart,
    before: 'J’aimerais aider, mais entre les liens partagés et les vieux formulaires, je ne sais pas qui contacter.',
    after: 'Trouve une maraude, une association ou une collecte, puis passe par les liens des organisateurs.',
    href: '/solidarity', action: 'Voir les actions solidaires',
  },
];

export default function BeforeAfter() {
  return (
    <section className={styles.section} aria-labelledby="before-after-title">
      <div className={styles.inner}>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>LE QUOTIDIEN, SIMPLIFIÉ</p>
            <h2 id="before-after-title">Avant / <mark>Avec Al-Wasil</mark></h2>
          </div>
          <p className={styles.intro}>Moins de temps à chercher. Plus de temps pour apprendre, se retrouver et s’entraider.</p>
        </div>
        <div className={styles.board}>
          <div className={styles.head} aria-hidden="true">
            <span>Dans la vraie vie</span><span>Avant Al-Wasil</span><span>Avec Al-Wasil <ArrowUpRight size={17} /></span>
          </div>
          {rows.map(({ label, icon: Icon, before, after, href, action }, index) => (
            <article key={label} className={styles.row}>
              <h3><span className={styles.icon}><Icon size={19} aria-hidden="true" /></span><span className={styles.rowTitle}><mark>{label}</mark></span><span className={styles.index} aria-hidden="true">0{index + 1}</span></h3>
              <dl className={styles.pair}>
                <div className={styles.before}>
                  <dt>Avant</dt>
                  <dd>{before}</dd>
                </div>
                <div className={styles.after}>
                  <dt>Avec Al-Wasil</dt>
                  <dd>{after}</dd>
                  <dd><Link href={href}>{action}<ArrowUpRight size={15} aria-hidden="true" /></Link></dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
