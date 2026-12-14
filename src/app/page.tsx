import BeforeAfter from '@/components/home/BeforeAfter';
import { ADVERTISER_PAGE_PUBLIC } from '@/lib/public-features';
import HomeNearbyMap from '@/components/home/HomeNearbyMap';
import { getHomeMapPins } from '@/lib/public-home-map';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight, Users, BookOpen, Calendar,
  Waves, Library, Stethoscope, HandCoins, Scale, Plane, Building2,
  HeartHandshake, UserCheck, Landmark, ShieldCheck,
  Search, CheckCircle, Zap, Plus,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Institut } from '@/data/institutes';
import type { Event } from '@/data/events';
import { getInstituts, getEvents } from '@/lib/db-queries';
import { emergencyListings, isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { HOME_THEME as V } from '@/lib/home-theme';
import RubriqueCard from '@/components/home/RubriqueCard';
import EditorialHero from '@/components/home/EditorialHero';
import SolidarityPreview from '@/components/home/SolidarityPreview';
import UpcomingEventsRail from '@/components/home/UpcomingEventsRail';
import BackToSchool from '@/components/home/BackToSchool';
import PrayerTimesBar from '@/components/PrayerTimesBar';

const HOME_URL = 'https://al-wasil.fr/';
const organizationId = `${HOME_URL}#organization`;
const homeStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${HOME_URL}#website`,
      name: 'Al-Wasil',
      alternateName: ['Al Wasil', 'الواصل'],
      url: HOME_URL,
      inLanguage: 'fr-FR',
      publisher: { '@id': organizationId },
    },
    {
      '@type': 'Organization',
      '@id': organizationId,
      name: 'Al-Wasil',
      url: HOME_URL,
      logo: `${HOME_URL}logo-alwasil.png`,
      description: 'Annuaire de la communauté musulmane en France.',
    },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'Al-Wasil | Annuaire de la communauté musulmane en France' },
  description: 'Retrouvez des événements, des mosquées, des cours et des initiatives solidaires près de chez vous sur Al-Wasil, l’annuaire de la communauté musulmane en France.',
  alternates: { canonical: HOME_URL },
  other: process.env.OPENAI_BUSINESS_PROFILE_VERIFICATION
    ? { 'business-profile-verification': process.env.OPENAI_BUSINESS_PROFILE_VERIFICATION }
    : undefined,
  openGraph: {
    url: HOME_URL,
    type: 'website',
    locale: 'fr_FR',
    siteName: 'Al-Wasil',
    title: 'Al-Wasil | Annuaire de la communauté musulmane en France',
    description: 'Retrouvez des événements, des lieux de prière, des cours et des initiatives solidaires en France.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Al-Wasil' }],
  },
};

export const revalidate = 300;

// ── Types ─────────────────────────────────────────────────────────
type Section = {
  href: string; icon: LucideIcon; color: string; bg: string;
  title: string; arabic: string; description: string;
  tags: string[]; image: string; soon?: boolean;
};

type StatItem = { count: number; label: string; icon: LucideIcon };

// ── Data ──────────────────────────────────────────────────────────
const QUICK_CATEGORIES = [
  { href: '/events', icon: Calendar, label: 'Événements' },
  { href: '/solidarity', icon: HeartHandshake, label: 'Solidarité' },
  { href: '/hajj', icon: Plane, label: 'Hajj & Omra' },
  { href: '/education', icon: BookOpen, label: 'Apprentissage' },
  { href: '/sante', icon: Stethoscope, label: 'Santé' },
  { href: '/librairies', icon: Library, label: 'Librairies' },
  { href: '/piscines', icon: Waves, label: 'Piscines' },
];

const SECTIONS: Section[] = [
  { href: '/events', icon: Calendar, color: '#3a0a45', bg: '#ecfdf5', title: 'Événements', arabic: 'اللقاء', description: 'Conférences, séminaires, maraudes et rencontres communautaires en France.', tags: ['Conférences', 'Maraudes', 'Séminaires', 'En ligne'], image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80' },
  { href: '/hajj', icon: Plane, color: '#4a0e58', bg: '#ecfdf5', title: 'Hajj & Omra', arabic: 'الحج', description: 'Trouvez une offre vérifiable et préparez votre demande avec un accompagnement humain.', tags: ['Hajj 2027', 'Omra', 'Accompagnement'], image: 'https://images.unsplash.com/photo-1466442929976-97f336a657be?w=800&q=80' },
  { href: '/solidarity', icon: HeartHandshake, color: '#2c0835', bg: '#f0ebfa', title: 'Solidarité', arabic: 'التكافل', description: 'Cagnottes, maraudes, collectes et initiatives solidaires partout en France.', tags: ['Cagnottes', 'Maraudes', 'Urgence', 'Gaza'], image: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800&q=80' },
  { href: '/education', icon: BookOpen, color: '#4a0e58', bg: '#f0ebfa', title: 'Apprentissage', arabic: 'العلم', description: 'Instituts, cours d\'arabe, cercles d\'étude et professeurs de Coran.', tags: ['Instituts', 'Arabe', 'Halaqa', 'Tajwid'], image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=800&q=80' },
  { href: '/librairies', icon: Library, color: '#2c0835', bg: '#ecfdf5', title: 'Librairies', arabic: 'المكتبة', description: 'Librairies islamiques d\'Île-de-France : livres, Corans, arabe.', tags: ['Corans', 'Livres', 'Enfants'], image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=800&q=80' },
  { href: '/sante', icon: Stethoscope, color: '#3a0a45', bg: '#f0ebfa', title: 'Santé', arabic: 'الشفاء', description: 'Psychologues, hijama et accompagnement : consultez les informations de chaque professionnel.', tags: ['Psychologues', 'Hijama', 'Roqya'], image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80' },
  { href: '/piscines', icon: Waves, color: '#662a94', bg: '#f0ebfa', title: 'Piscines Burkini', arabic: 'السباحة', description: 'Créneaux burkini et maillots couvrants en Île-de-France.', tags: ['Créneaux femmes', 'Burkini', 'IdF'], image: 'https://images.unsplash.com/photo-1575429198097-0414ec08e8cd?w=800&q=80' },
  { href: '/justice', icon: ShieldCheck, color: '#3a0a45', bg: '#f0ebfa', title: 'Justice & Droits', arabic: 'العدل', description: 'Vos droits en France, FAQ voile/prière et signalements ARCOM.', tags: ['Voile au travail', 'ARCOM', 'Discrimination'], image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&q=80' },
];

const CAT_LABELS: Record<string, string> = {
  conference: 'Conférence', maraude: 'Maraude', cours: 'Cours',
  iftar: 'Iftar', webinaire: 'Webinaire', jeunesse: 'Jeunesse',
  famille: 'Famille', collecte: 'Collecte', autre: 'Événement',
};

const STEPS = [
  { icon: <Search size={24} color={V.primary} strokeWidth={1.8} />, step: '01', title: 'Cherche', desc: 'Tape ta ville, une catégorie ou un mot-clé. Filtre par département. Consulte les fiches disponibles dans chaque rubrique.' },
  { icon: <CheckCircle size={24} color={V.primary} strokeWidth={1.8} />, step: '02', title: 'Trouve instantanément', desc: 'Résultats filtrés et organisés. Chaque fiche est vérifiée ou soumise par la communauté. Contacts directs inclus.' },
  { icon: <Zap size={24} color={V.primary} strokeWidth={1.8} />, step: '03', title: 'Agis directement', desc: 'Clique, appelle, inscris-toi ou donne directement. Et si quelque chose manque, ajoute-le pour aider les suivants.' },
];

const CONTRIBUTION_ITEMS = [
  { href: '/contact?type=piscine',      icon: <Waves size={18} strokeWidth={1.8} />,    label: 'Ajouter une piscine burkini',  sub: 'Créneau, horaires, tarif' },
  { href: '/contact?type=evenement',    icon: <Calendar size={18} strokeWidth={1.8} />, label: 'Ajouter un événement',         sub: 'Conférence, maraude, cours...' },
  { href: '/contact?type=general',      icon: <Plus size={18} strokeWidth={1.8} />,      label: 'Autre ressource',             sub: 'Institut, librairie, praticien...' },
];

// ── Stats ─────────────────────────────────────────────────────────
function buildStats(events: Event[], instituts: Institut[]): StatItem[] {
  const upcomingCount = events.filter(e => new Date(e.date) >= new Date()).length;
  return [
    { count: upcomingCount, label: 'événements à venir référencés', icon: Calendar },
    { count: instituts.length, label: 'établissements d’apprentissage et lieux de prière', icon: BookOpen },
  ];
}

// ── Upcoming events (4 prochains) ──────────────────────────────────
function buildUpcomingEvents(events: Event[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return events
    .filter(e => new Date(e.date) >= today && e.title !== 'Exposition - Le Jardin Oriental-Islamique de Berlin')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 6)
    .map(e => {
      const d = new Date(e.date);
      const dateStr = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' });
      return {
        title: e.title,
        date: `${dateStr.charAt(0).toUpperCase() + dateStr.slice(1)} · ${e.timeStart}`,
        location: e.location + (e.city ? `, ${e.city}` : ''),
        organizer: e.organizer,
        category: e.category,
        tag: CAT_LABELS[e.category] ?? 'Événement',
      };
    });
}

// ── Page ──────────────────────────────────────────────────────────
export default async function Home() {
  const catalogue = await Promise.all([getInstituts(true), getEvents(true)]).catch((error: unknown) => {
    if (!isCatalogQuotaError(error)) throw error;
    return null;
  });
  const nearbyPins = catalogue ? await getHomeMapPins() : [];
  const STATS = catalogue ? buildStats(catalogue[1], catalogue[0]) : [];
  const UPCOMING_EVENTS = catalogue ? buildUpcomingEvents(catalogue[1]) : [];
  const fallbackEvents = catalogue ? [] : emergencyListings('event')
    .filter(event => event.date)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
    .slice(0, 6);
  const formatFallbackDate = (date: string) => new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric', month: 'long', timeZone: 'Europe/Paris',
  }).format(new Date(date + 'T12:00:00Z'));

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif", backgroundColor: '#fff', color: V.dark }}>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData).replace(/</g, '\\u003c') }} />
      <EditorialHero />
      <PrayerTimesBar />

      {/* ─── NAVIGATEUR DE SERVICES ─────────────────────────── */}
      <section data-aw-section="services" className="service-navigator" aria-labelledby="service-navigator-title">
        <div className="service-navigator__head">
          <span>La communauté, à portée de main</span>
          <h2 id="service-navigator-title">Que cherches-tu<br/>aujourd&apos;hui ?</h2>
          <p>Événements, entraide, voyage, apprentissage et services du quotidien : choisis ton besoin.</p>
        </div>
        <div className="service-navigator__priorities">
          {SECTIONS.slice(0, 3).map(s => <RubriqueCard key={s.href} href={s.href} title={s.title} arabic={s.arabic} description={s.description} tags={s.tags} soon={s.soon} image={s.image} color={V.primary} bg={V.surface} priority iconNode={<s.icon size={23} color="#fff" strokeWidth={1.8} />} />)}
        </div>
        <div className="service-navigator__services">
          {SECTIONS.slice(3).map(s => <RubriqueCard key={s.href} href={s.href} title={s.title} arabic={s.arabic} description={s.description} tags={s.tags} soon={s.soon} image={s.image} color={V.primary} bg={V.surface} iconNode={<s.icon size={19} color="#fff" strokeWidth={1.8} />} />)}
        </div>
      </section>

      {/* ─── ÉVÉNEMENTS (priorité n°1) ───────────────────────── */}
      <section data-aw-section="events" id="evenements" className="events-showcase">
        <div style={{ maxWidth: 1540, margin: '0 auto' }}>
          <div className="events-showcase__label" aria-hidden="true">ÉVÉNEMENTS</div>
          <h2 className="events-showcase__agenda-title"><Link href="/events"><mark>Agenda des événements musulmans</mark></Link></h2>
          {!catalogue ? (
            <div style={{ margin: '0 clamp(18px, 4vw, 56px)', padding: '1.25rem', background: '#fff', borderRadius: 18, border: `1px solid ${V.border}` }}>
              <p>Une partie de l’annuaire est temporairement indisponible. Voici les prochains événements que tu peux encore consulter.</p>
              <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: '1rem', padding: 0, listStyle: 'none' }}>
                {fallbackEvents.map(event => (
                  <li key={event.id} style={{ border: `1px solid ${V.border}`, borderRadius: 14, padding: '1rem' }}>
                    <Link href={event.path} style={{ color: V.primary, fontWeight: 700 }}>{event.title}</Link>
                    <p style={{ marginBottom: 0 }}>{event.date && <time dateTime={event.date}>{formatFallbackDate(event.date)}</time>}{event.timeStart ? ` · ${event.timeStart}` : ''}{event.city ? ` · ${event.city}` : ''}</p>
                  </li>
                ))}
              </ul>
              <Link href="/events" style={{ color: V.primary, fontWeight: 700 }}>Ouvrir l’agenda →</Link>
            </div>
          ) : UPCOMING_EVENTS.length === 0 ? (
            <div style={{ margin: '0 clamp(18px, 4vw, 56px)', textAlign: 'center', padding: '3rem', backgroundColor: '#fff', borderRadius: 18, border: `1px solid ${V.border}` }}>
              <p style={{ color: V.muted, margin: 0, fontSize: '0.9rem' }}>
                Aucun événement à venir pour le moment.{' '}
                <Link href="/contact?type=evenement" style={{ color: V.primary, fontWeight: 600, textDecoration: 'none' }}>Proposer un événement →</Link>
              </p>
            </div>
          ) : (
            <UpcomingEventsRail events={UPCOMING_EVENTS} />
          )}
        </div>
      </section>

      {catalogue ? <HomeNearbyMap pins={nearbyPins} /> : (
        <section className="container" style={{ paddingBlock: '1.5rem' }} aria-labelledby="nearby-temporary-title">
          <h2 id="nearby-temporary-title">Autour de moi</h2>
          <p>La carte complète est temporairement indisponible. Tu peux toujours consulter les <Link href="/lieux-priere">lieux de prière</Link> et les <Link href="/education">cours et instituts</Link> déjà rétablis.</p>
        </section>
      )}

      <SolidarityPreview />

      {/* ─── HAJJ & OMRA (priorité n°3) ──────────────────────── */}
      <section className="hajj-showcase" aria-labelledby="hajj-showcase-title">
        <div className="hajj-showcase__label" aria-hidden="true">HAJJ &amp; OMRA</div>
        <div className="hajj-showcase__feature">
          <div className="hajj-showcase__copy">
            <span><Plane size={15} aria-hidden="true" /> PRÉPARER SON VOYAGE</span>
            <div>
              <h2 id="hajj-showcase-title">Un voyage spirituel.<br/><mark>Des choix éclairés.</mark></h2>
              <p>Explorez les formules et les départs documentés, puis demandez un accompagnement pour préparer votre Hajj ou votre Omra avec plus de sérénité.</p>
            </div>
            <div className="hajj-showcase__actions">
              <Link href="/hajj">Découvrir les offres <ArrowRight size={17} /></Link>
              {ADVERTISER_PAGE_PUBLIC && <Link href="/annonceurs">Vous êtes une agence ?</Link>}
            </div>
          </div>
          <div className="hajj-showcase__visual">
            <img src="/images/testimonials/hajj-flight.png" alt="Voyageuse regardant le paysage depuis un avion en route vers son pèlerinage" />
            <span>Hajj &amp; Omra 2027</span>
          </div>
        </div>
        <div className="hajj-showcase__stats" aria-label="Chiffres clés Hajj et Omra">
          <div><strong>Comparer</strong><span>les informations<br/>des offres</span></div>
          <div><strong>Préparer</strong><span>son projet<br/>de voyage</span></div>
          <div><strong>Vérifier</strong><span>les conditions<br/>auprès du professionnel</span></div>
        </div>
      </section>

      <BackToSchool />
      {/* Les témoignages seront affichés après collecte et vérification réelles. */}

      {/* ─── COMMENT ÇA MARCHE ──────────────────────────────── */}
      <BeforeAfter />

      <section className="how-it-works">
        <div className="how-it-works__head">
          <span>Comment ça marche</span>
          <h2>Tu cherches.<br/><mark>Tu trouves.</mark><br/>Tu agis.</h2>
          <p>Pas de compte à créer. Al-Wasil te mène directement vers la bonne ressource et le bon contact.</p>
        </div>
        <div className="how-it-works__steps">
          {STEPS.map((s, i) => (
            <article key={i}>
              <div className="how-it-works__number">{s.step}</div>
              <div className="how-it-works__icon">{s.icon}</div>
              <div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ─── TICKER STATS ───────────────────────────────────── */}
      {catalogue && <section style={{ background: V.dark, padding: '0.85rem 0', overflow: 'hidden' }}>
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '80px', zIndex: 2, background: `linear-gradient(to right, ${V.dark}, transparent)`, pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '80px', zIndex: 2, background: `linear-gradient(to left, ${V.dark}, transparent)`, pointerEvents: 'none' }} />
          <div className="ticker-track">
            {[...STATS, ...STATS].map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', padding: '0 2.25rem', borderRight: '1px solid rgba(255,255,255,0.07)', flexShrink: 0, whiteSpace: 'nowrap' }}>
                  <Icon size={14} color={V.lime} strokeWidth={1.8} style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>{s.count}</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 400, color: 'rgba(255,255,255,0.55)' }}>{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>}

      {/* ─── CONTRIBUTION CTA ───────────────────────────────── */}
      <section style={{ background: V.primary, padding: '5rem 0', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-20%', left: '-5%', width: '50%', height: '120%', background: `radial-gradient(ellipse at center, ${V.primary}22 0%, transparent 70%)`, pointerEvents: 'none' }} />

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase' }}>Ce site grandit grâce à vous</span>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', margin: '0.75rem 0 0.875rem' }}>
              Chaque fiche ajoutée = une ressource<br />de plus pour quelqu&apos;un qui en a besoin.
            </h2>
            <p style={{ fontSize: '0.95rem', color: '#fff', maxWidth: '500px', margin: '0 auto', lineHeight: 1.7 }}>
              Al-Wasil est construit par la communauté, pour la communauté. Plus il y a de données, plus il est utile.
              <strong style={{ color: 'rgba(255,255,255,0.85)' }}> Tu fais partie de cette boucle.</strong>
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2.5rem' }}>
            {CONTRIBUTION_ITEMS.map((item, i) => (
              <Link key={i} href={item.href} style={{ textDecoration: 'none', display: 'flex', alignItems: 'flex-start', gap: '0.875rem', padding: '1.1rem 1.25rem', backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}>
                <div style={{ width: 36, height: 36, borderRadius: '8px', flexShrink: 0, backgroundColor: `${V.primary}26`, border: `1px solid ${V.primary}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.85)' }}>
                  {item.icon}
                </div>
                <div>
                  <p style={{ color: '#fff', fontWeight: 600, fontSize: '0.875rem', margin: '0 0 2px' }}>{item.label}</p>
                  <p style={{ color: '#fff', fontSize: '0.75rem', margin: 0 }}>{item.sub}</p>
                </div>
              </Link>
            ))}
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link href="/contact?type=general" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', backgroundColor: V.lime, color: V.dark, fontWeight: 700, fontSize: '0.95rem', textDecoration: 'none', borderRadius: '9999px' }}>
              <Plus size={16} /> Contribuer à Al-Wasil
            </Link>
            <p style={{ color: '#fff', fontSize: '0.75rem', marginTop: '1rem' }}>Gratuit · Sans compte · En 2 minutes</p>
          </div>
        </div>
      </section>
    </div>
  );
}
