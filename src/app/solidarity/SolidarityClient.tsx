'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { instagramProfile } from '@/lib/instagram-profile';
import {
 HandHeart, ExternalLink, Search, MapPin, Heart,
 Globe, Users, Plane, Building2, Phone, Coins,
 AlertTriangle, Droplets, BookOpen, Baby, Landmark,
 Activity, HeartHandshake, Flag, TreeDeciduous,
} from 'lucide-react';
import {
 CAGNOTTE_CAT_LABELS,
 CAGNOTTE_CAT_COLORS,
 type Cagnotte,
 type Initiative,
 type VisiteMalade,
 type VoyageHumanitaire,
 type Association,
 type CagnotteCategory,
} from '@/data/solidarity';
import NearbyFilter, { useNearby } from '@/components/NearbyFilter';
import type { NearbyLocations } from '@/lib/nearby';
import DeptFilter from '@/components/DeptFilter';
import PageHeader from '@/components/PageHeader';
import associationStyles from './associationVisual.module.css';

type SolidarityClientProps = {
 cagnottes: Cagnotte[];
 initiatives: Initiative[];
 visiteMalades: VisiteMalade[];
 voyagesHumanitaires: VoyageHumanitaire[];
 associations: Association[];
 locations: NearbyLocations;
 listingLinks: Record<string, string>;
 partialCatalogue?: boolean;
};

const ASSOCIATION_VISUALS = {
 humanitaire: Globe,
 social: HeartHandshake,
 education: BookOpen,
 sante: Activity,
 droits: Landmark,
 jeunesse: Users,
} as const;

function publicActionUrl(value?: string, allowEmail = false) {
 if (typeof value !== 'string') return undefined;
 if (allowEmail && /^mailto:[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)) return value;
 try {
  const url = new URL(value);
  return url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password ? url.href : undefined;
 } catch { return undefined; }
}

function checkedDate(value?: string) {
 if (!value) return undefined;
 const date = new Date(value);
 return Number.isNaN(date.getTime()) ? undefined : date.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
}

function AssociationVisual({ name, domaine, officialLogoUrl }: Pick<Association, 'name' | 'domaine' | 'officialLogoUrl'>) {
 const [loaded, setLoaded] = useState(false);
 const [failed, setFailed] = useState(false);
 const Icon = ASSOCIATION_VISUALS[domaine];
 return (
  <div className={associationStyles.visual} data-domain={domaine} data-association-visual={loaded && !failed ? 'logo' : 'illustration'}>
   <div className={associationStyles.art} aria-hidden="true"><Icon strokeWidth={1.5} size={41} /></div>
   {officialLogoUrl && !failed && (
    // Explicit, verified association logos only; this image is never proxied by the server.
    // eslint-disable-next-line @next/next/no-img-element
    <img className={associationStyles.logo} src={officialLogoUrl} alt={`Logo officiel de ${name}`} width={160} height={96} loading="lazy"
      decoding="async" referrerPolicy="no-referrer" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
   )}
   <span className={associationStyles.caption} aria-hidden="true">{loaded && !failed ? 'Logo officiel' : 'Illustration Al-Wasil'}</span>
  </div>
 );
}

// Map de photos Unsplash par thème
const UNSPLASH_PHOTOS: Record<string, string> = {
 'hope solidarity hands': 'photo-1488521787991-ed7bbaae773c',
 'water well africa': 'photo-1594398901394-4e34939a4fd0',
 'mosque interior prayer': 'photo-1564769625905-50e93615e769',
 'quran book reading': 'photo-1609599006353-e629aaabfeae',
 'children education school': 'photo-1503676260728-1c00da094a0b',
 'family solidarity community': 'photo-1529156069898-49953e39b3ac',
 'humanitarian aid relief': 'photo-1469571486292-0ba58a3f068b',
 'children learning arabic quran': 'photo-1555861496-0666c8981751',
 'volunteer food distribution night': 'photo-1488521787991-ed7bbaae773c',
 'ramadan iftar table food': 'photo-1563245372-f21724e3856d',
 'elderly people visit care': 'photo-1576765607924-3f7b8410a787',
 'clothes donation collection': 'photo-1532996122724-e3c354a0b15b',
};

function getUnsplashUrl(keyword: string, w = 400, h = 220): string {
 const photoId = UNSPLASH_PHOTOS[keyword];
 if (photoId) return `https://images.unsplash.com/${photoId}?w=${w}&h=${h}&fit=crop&q=80&auto=format`;
 return `https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=${w}&h=${h}&fit=crop&q=80&auto=format`;
}

function progressPct(raised?: number, goal?: number) {
 if (!raised || !goal) return 0;
 return Math.min(100, Math.round((raised / goal) * 100));
}

function formatAmount(n?: number, currency = 'EUR') {
 if (!n) return ' - ';
 const sym = currency === 'USD' ? '$' : '€';
 return n >= 1000 ? `${sym}${(n / 1000).toFixed(0)}k` : `${sym}${n}`;
}

const CAGNOTTE_CATS: { key: CagnotteCategory | 'all'; label: string; icon: React.ReactNode }[] = [
 { key: 'all', label: 'Tout', icon: <Globe size={11} strokeWidth={1.8} /> },
 { key: 'palestine', label: 'Palestine', icon: <Flag size={11} strokeWidth={1.8} /> },
 { key: 'urgence', label: 'Urgence', icon: <AlertTriangle size={11} strokeWidth={1.8} /> },
 { key: 'zakat', label: 'Zakat', icon: <HandHeart size={11} strokeWidth={1.8} /> },
 { key: 'eau-puits', label: 'Eau & Puits',icon: <Droplets size={11} strokeWidth={1.8} /> },
 { key: 'orphelins', label: 'Orphelins', icon: <Baby size={11} strokeWidth={1.8} /> },
 { key: 'mosquee', label: 'Mosquées', icon: <Landmark size={11} strokeWidth={1.8} /> },
 { key: 'education', label: 'Éducation', icon: <BookOpen size={11} strokeWidth={1.8} /> },
 { key: 'famille', label: 'Familles', icon: <Users size={11} strokeWidth={1.8} /> },
 { key: 'afrique', label: 'Afrique', icon: <Globe size={11} strokeWidth={1.8} /> },
];

const ACTION_THEMES = [
 { key: 'all', label: 'Tout', icon: Globe },
 { key: 'eau-puits', label: 'Eau & Puits', icon: Droplets },
 { key: 'plantation-arbres', label: 'Plantation d’arbres', icon: TreeDeciduous },
] as const;
type ActionTheme = typeof ACTION_THEMES[number]['key'];
const ACTION_GRID_STYLE = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1rem' };

const TYPE_LIEU_LABELS: Record<string, string> = {
 ehpad: ' EHPAD',
 hopital: ' Hôpital',
 domicile: ' Domicile',
 prison: ' Prison',
};

type Tab = 'cagnottes' | 'actions' | 'maraudes' | 'visites' | 'voyages' | 'associations';

function InstagramProfileLink({ value, spaced = false }: { value?: string; spaced?: boolean }) {
 const profile = instagramProfile(value);
 if (!profile) return null;
 return <a href={profile.href} target="_blank" rel="noopener noreferrer" aria-label={'Instagram : @' + profile.handle}
 style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', marginTop: spaced ? '.7rem' : 0, color: '#543398', fontSize: '.83rem', fontWeight: 600, textDecoration: 'underline', overflowWrap: 'anywhere' }}>
 <svg aria-hidden="true" focusable="false" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x={3} y={3} width={18} height={18} rx={5}/><circle cx={12} cy={12} r={4}/><circle cx={17.2} cy={6.8} r={1} fill="currentColor" stroke="none"/></svg>
 @{profile.handle}
 </a>;
}

export default function SolidarityClient({
 cagnottes,
 initiatives,
 visiteMalades,
 voyagesHumanitaires,
 associations,
 locations,
 listingLinks,
 partialCatalogue = false,
}: SolidarityClientProps) {
 const nearby = useNearby(locations);
 const listingTitle = (id: string, title: string) => listingLinks[id]
   ? <Link href={listingLinks[id]} style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '.18em' }}>{title}</Link>
   : title;
 const [tab, setTab] = useState<Tab>('cagnottes');
 useEffect(() => {
   const syncTab = () => {
     const requested = window.location.hash.slice(1);
     const category = CAGNOTTE_CATS.find(({ key }) => key !== 'all' && key === requested);
     if (category) {
       setTab('cagnottes');
       setCatFilter(category.key);
     } else if (['cagnottes', 'actions', 'maraudes', 'visites', 'voyages', 'associations'].includes(requested)) {
       setTab(requested as Tab);
       if (requested === 'cagnottes') setCatFilter('all');
     }
   };
   syncTab();
   window.addEventListener('hashchange', syncTab);
   return () => window.removeEventListener('hashchange', syncTab);
 }, []);
 const [catFilter, setCatFilter] = useState<CagnotteCategory | 'all'>('all');
 const [deptFilter, setDeptFilter] = useState('Tout');
 const [search, setSearch] = useState('');
 const [actionTheme, setActionTheme] = useState<ActionTheme>('all');

 const maraudes = initiatives.filter(item => item.type === 'maraude');
 const actions = initiatives.filter(item => ['action', 'repas-solidaire', 'aide-familles', 'collecte', 'bénévolat'].includes(item.type));
 const filteredActions = actions.filter(item =>
   (actionTheme === 'all' || (Array.isArray(item.actionThemes) && item.actionThemes.includes(actionTheme))) &&
   (!search.trim() || [item.title, item.organizer, item.description].some(value => String(value ?? '').toLowerCase().includes(search.trim().toLowerCase())))
 );
 const thematicProviders = filteredActions.filter(item => item.commercialOffer === true &&
   Array.isArray(item.actionThemes) && item.actionThemes.some(theme => theme === 'eau-puits' || theme === 'plantation-arbres'));
 const hasThematicProviders = actions.some(item => item.commercialOffer === true &&
   Array.isArray(item.actionThemes) && item.actionThemes.some(theme => theme === 'eau-puits' || theme === 'plantation-arbres'));
 const themeFilters = (
   <div role="group" aria-label="Thème des actions solidaires" style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem', margin: '0 0 1rem' }}>
     {ACTION_THEMES.map(({ key, label, icon: Icon }) => (
       <button key={key} type="button" aria-pressed={actionTheme === key} onClick={() => setActionTheme(key)}
         style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', border: '1px solid #6c48b7', borderRadius: '999px', padding: '.45rem .8rem', fontWeight: 700, cursor: 'pointer', color: actionTheme === key ? '#fff' : '#543398', backgroundColor: actionTheme === key ? '#6c48b7' : '#fff' }}>
         <Icon size={14} aria-hidden="true" />{label}
       </button>
     ))}
   </div>
 );
 const renderActionCard = (item: Initiative) => (
 <article key={item.id} data-item-id={item.id} className="card" style={{ padding: '1.25rem' }}>
 {item.commercialOffer === true && <p style={{ color: '#543398', fontWeight: 700, fontSize: '.76rem', marginBottom: '.5rem' }}>Prestation payante · Entreprise</p>}
 <h3 style={{ fontSize: '1rem', marginBottom: '.6rem' }}>{listingTitle(item.id, item.title)}</h3>
 {Array.isArray(item.actionThemes) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.4rem', marginBottom: '.65rem' }}>
 {ACTION_THEMES.filter(({ key }) => key !== 'all' && item.actionThemes?.includes(key)).map(({ key, label }) => <span key={key} style={{ backgroundColor: '#f3edff', color: '#543398', borderRadius: '999px', padding: '.15rem .5rem', fontSize: '.72rem', fontWeight: 600 }}>{label}</span>)}
 </div>}
 <p style={{ fontSize: '.85rem', lineHeight: 1.6, marginBottom: '.8rem' }}>{item.description}</p>
 <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.65rem 1rem' }}>
 {typeof item.contactUrl === 'string' && /^https:\/\//.test(item.contactUrl) && <a href={item.contactUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', fontSize: '.83rem', fontWeight: 600, color: '#543398' }}>Présentation officielle <ExternalLink size={11}/></a>}
 <InstagramProfileLink value={item.instagramUrl} />
 </div>
 </article>
 );
 const nearbyGroup = tab === 'maraudes' ? maraudes : tab === 'associations' ? associations : [];
 const mappedNearby = nearbyGroup.filter(item => locations[item.id]).length;

 const TABS: { key: Tab; label: string; count?: number; icon: React.ReactNode }[] = [
 { key: 'cagnottes', label: 'Cagnottes', count: cagnottes.length, icon: <Coins size={13} strokeWidth={1.8} /> },
 { key: 'actions', label: 'Actions solidaires', count: actions.length, icon: <HandHeart size={13} strokeWidth={1.8} /> },
 { key: 'maraudes', label: 'Maraudes', count: maraudes.length, icon: <HeartHandshake size={13} strokeWidth={1.8} /> },
 { key: 'visites', label: 'Visites malades', count: visiteMalades.length, icon: <Heart size={13} strokeWidth={1.8} /> },
 { key: 'voyages', label: 'Voyages humanitaires', count: voyagesHumanitaires.length,icon: <Plane size={13} strokeWidth={1.8} /> },
 { key: 'associations', label: 'Associations', count: associations.length, icon: <Building2 size={13} strokeWidth={1.8} /> },
 ];

 const filteredCagnottes = cagnottes.filter(c => {
 const q = search.toLowerCase();
 return (catFilter === 'all' || c.category === catFilter) &&
 (!q || c.title.toLowerCase().includes(q) || c.organizer.toLowerCase().includes(q));
 });

 const filteredMaraudes = maraudes.filter(i => {
 const q = search.toLowerCase();
 return (deptFilter === 'Tout' || i.department === deptFilter) && (!mappedNearby || nearby.includes(i.id)) &&
 (!q || i.title.toLowerCase().includes(q) || i.organizer.toLowerCase().includes(q));
 }).sort((a, b) => nearby.compare(a.id, b.id));

 const filteredVisites = visiteMalades.filter(v => {
 const q = search.toLowerCase();
 return (deptFilter === 'Tout' || v.department === deptFilter) &&
 (!q || v.title.toLowerCase().includes(q) || v.organizer.toLowerCase().includes(q));
 });

 const filteredVoyages = voyagesHumanitaires.filter(v => {
 const q = search.toLowerCase();
 return !q || v.title.toLowerCase().includes(q) ||
 v.destination.toLowerCase().includes(q) ||
 v.organizer.toLowerCase().includes(q);
 });

 const filteredAssociations = associations.filter(a => {
 const q = search.toLowerCase();
 return (!mappedNearby || nearby.includes(a.id)) && (!q || a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q));
 }).sort((a, b) => nearby.compare(a.id, b.id));

 return (
 <div>
 <PageHeader title="Solidarité" titleAr="تَكَافُل" description="Cagnottes, maraudes, associations, visites aux malades et missions humanitaires." color="#ef4444" emoji="" />
 <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1100px' }}>

 {(tab === 'maraudes' || tab === 'associations') && <NearbyFilter state={nearby} total={nearbyGroup.length} mapped={mappedNearby} onLocated={() => setDeptFilter('Tout')} />}
 {(tab === 'maraudes' || tab === 'associations') && mappedNearby > 0 && nearby.active && (tab === 'maraudes' ? filteredMaraudes : filteredAssociations).length === 0 && <p>Aucune fiche géolocalisée dans ce rayon.</p>}
 <p style={{ margin: '0 0 1.25rem', color: '#57534e', fontSize: '.9rem', lineHeight: 1.6 }}>Pour donner ou devenir bénévole, ouvre la fiche d’une collecte, d’une maraude ou d’une association, puis consulte ses modalités officielles. Pour les rencontres datées et conférences, consulte aussi l’<Link href="/events" style={{ color: '#6540b5', fontWeight: 700 }}>agenda des événements musulmans</Link>.</p>
 {/* Tabs */}
 <div style={{ display: 'flex', gap: '0', marginBottom: '1.5rem', borderBottom: '2px solid var(--border-color)', overflowX: 'auto' }}>
 {TABS.map(t => (
 <button
 key={t.key}
 onClick={() => { setTab(t.key); setSearch(''); }}
 style={{
 padding: '0.75rem 1.25rem',
 border: 'none',
 borderBottom: tab === t.key ? '2px solid #7652CA' : '2px solid transparent',
 backgroundColor: 'transparent',
 color: tab === t.key ? '#7652CA' : 'var(--text-secondary)',
 fontWeight: tab === t.key ? 700 : 400,
 fontSize: '0.88rem',
 cursor: 'pointer',
 marginBottom: '-2px',
 whiteSpace: 'nowrap',
 transition: 'all 0.15s',
 }}
 >
 <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
 {t.icon}{t.label}{!partialCatalogue && t.count !== undefined ? ` (${t.count})` : ''}
 </span>
 </button>
 ))}
 </div>

 {/* Search */}
 <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
 <Search size={18} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
 <input
 type="text"
 placeholder="Rechercher..."
 value={search}
 onChange={e => setSearch(e.target.value)}
 style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
 />
 </div>

 {/* ─── CAGNOTTES ─── */}
 {partialCatalogue && <p role="status" style={{ color: '#57534e', margin: '1rem 0' }}>{tab === 'voyages'
   ? 'Les fiches de voyages humanitaires n’ont pas encore été rétablies.'
   : 'Affichage temporaire : seules les fiches rétablies sont visibles dans cette rubrique.'}</p>}
 {tab === 'cagnottes' && (
 <>
 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
 {CAGNOTTE_CATS.map(cat => {
 const color = cat.key !== 'all' ? CAGNOTTE_CAT_COLORS[cat.key] : '#ef4444';
 const isActive = catFilter === cat.key;
 return (
 <button key={cat.key} onClick={() => setCatFilter(cat.key)}
 style={{ padding: '0.4rem 0.9rem', borderRadius: '999px', border: isActive ? `2px solid ${color}` : '1.5px solid var(--border-color)', backgroundColor: isActive ? color : 'white', color: isActive ? 'white' : 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: isActive ? 700 : 400, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s' }}>
 <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>{cat.icon}{cat.label}</span>
 </button>
 );
 })}
 </div>

 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
 {filteredCagnottes.map(c => {
 const pct = progressPct(c.raised, c.goal);
 const color = CAGNOTTE_CAT_COLORS[c.category];
 return (
 <div key={c.id} data-item-id={c.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
 <div style={{ position: 'relative', height: '180px', overflow: 'hidden' }}>
 <img src={getUnsplashUrl(c.imageKeyword)} alt={c.title}
 style={{ width: '100%', height: '100%', objectFit: 'cover' }}
 onError={e => { (e.target as HTMLImageElement).src = `https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=400&h=220&fit=crop&q=80`; }} />
 <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 60%)' }} />
 <span style={{ position: 'absolute', top: '0.75rem', left: '0.75rem', backgroundColor: color, color: 'white', padding: '0.2rem 0.65rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
 {CAGNOTTE_CAT_LABELS[c.category]}
 </span>
 {c.featured && (
 <span style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', backgroundColor: '#f59e0b', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700 }}>
 ⭐ En avant
 </span>
 )}
 <p style={{ position: 'absolute', bottom: '0.75rem', left: '0.75rem', color: 'rgba(255,255,255,0.85)', fontSize: '0.75rem', margin: 0 }}>
 {c.country || 'France'} • via {c.platform}
 </p>
 </div>

 <div style={{ padding: '1.25rem' }}>
 <h3 style={{ fontSize: '1rem', fontWeight: 700, lineHeight: 1.3, marginBottom: '0.5rem' }}>{listingTitle(c.id, c.title)}</h3>
 <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1rem' }}>{c.description}</p>

 {c.goal && c.raised !== undefined && (
 <div style={{ marginBottom: '1rem' }}>
 <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
 <span style={{ fontWeight: 700, color }}>{formatAmount(c.raised, c.currency)} collectés</span>
 <span style={{ color: 'var(--text-secondary)' }}>objectif {formatAmount(c.goal, c.currency)}</span>
 </div>
 <div style={{ height: '6px', backgroundColor: '#f5f5f4', borderRadius: '999px', overflow: 'hidden' }}>
 <div style={{ height: '100%', width: `${pct}%`, backgroundColor: color, borderRadius: '999px', transition: 'width 0.3s' }} />
 </div>
 <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
 <span>{pct}% atteint</span>
 <span>{typeof c.backers === 'number' && Number.isFinite(c.backers) ? `${c.backers.toLocaleString('fr-FR')} donateurs` : ''}</span>
 </div>
 </div>
 )}
 {checkedDate(c.campaignStatsCheckedAt || c.statsCheckedAt) && <p style={{ fontSize: '.72rem', color: 'var(--text-secondary)', margin: '.25rem 0 1rem' }}>Chiffres relevés le {checkedDate(c.campaignStatsCheckedAt || c.statsCheckedAt)}.</p>}

 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
 <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
 par <strong style={{ color: 'var(--text-primary)' }}>{c.organizer}</strong>
 </span>
 <a href={c.url} target="_blank" rel="noopener noreferrer"
 style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', backgroundColor: color, color: 'white', padding: '0.45rem 0.9rem', borderRadius: '0.5rem', fontSize: '0.82rem', fontWeight: 700, textDecoration: 'none' }}>
 Donner <ExternalLink size={12} />
 </a>
 </div>
 <InstagramProfileLink value={c.instagramUrl} spaced />
 </div>
 </div>
 );
 })}
 </div>
 </>
 )}

 {tab === 'actions' && (
 <section id="actions" aria-label="Actions solidaires">
 <p style={{ marginBottom: '1.1rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
 Des projets et services à vocation solidaire, distincts des cagnottes. Une prestation payante est signalée comme telle.
 </p>
 {themeFilters}
 <div style={ACTION_GRID_STYLE}>
 {filteredActions.map(renderActionCard)}
 {filteredActions.length === 0 && !partialCatalogue && <p>Aucune action solidaire ne correspond à la recherche.</p>}
 </div>
 </section>
 )}
 
 {/* ─── MARAUDES ─── */}
 {tab === 'maraudes' && (
 <>
 <div style={{ marginBottom: '1.5rem' }}>
 <DeptFilter value={deptFilter} onChange={value => { nearby.reset(); setDeptFilter(value); }} />
 </div>
 <div style={{ marginBottom: '1rem', padding: '0.875rem 1rem', backgroundColor: 'rgba(239,68,68,0.06)', borderRadius: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', borderLeft: '3px solid #ef4444' }}>
 Les maraudes sont des distributions nocturnes de repas et produits d&apos;hygiène aux personnes sans-abri. Renseignez-vous auprès de l’organisateur pour connaître les modalités et le point de rendez-vous.
 </div>
 <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
 {filteredMaraudes.map(ini => {
 const registration = ini.registrationVerified === true ? publicActionUrl(ini.registrationUrl) : undefined;
 const contact = publicActionUrl(ini.contactUrl, true);
 return (
 <div key={ini.id} data-item-id={ini.id} className="card" style={{ padding: 0, display: 'flex', overflow: 'hidden' }}>
 <div style={{ width: '130px', flexShrink: 0, overflow: 'hidden' }}>
 <img src={getUnsplashUrl(ini.imageKeyword, 280, 200)} alt={ini.title}
 style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
 </div>
 <div style={{ padding: '1.25rem', flex: 1 }}>
 <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
 <span style={{ backgroundColor: '#fef2f2', color: '#ef4444', padding: '0.15rem 0.6rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600 }}>
 {ini.recurring ? ' Récurrent' : ' Ponctuel'}
 </span>
 <span style={{ backgroundColor: '#f5f5f4', color: 'var(--text-secondary)', padding: '0.15rem 0.6rem', borderRadius: '4px', fontSize: '0.72rem' }}>
 <MapPin size={10} style={{ display: 'inline', marginRight: '2px' }} />{ini.city} ({ini.department})
 </span>
 </div>
 <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.4rem' }}>{listingTitle(ini.id, ini.title)}</h3>
 <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.75rem' }}>{ini.description}</p>
 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
 <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
 Par <strong style={{ color: 'var(--text-primary)' }}>{ini.organizer}</strong>
 {ini.nextDate && ` • Prochain : ${new Date(ini.nextDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`}
 </span>
 {(registration || contact) && (
 <a href={registration || contact} target="_blank" rel="noopener noreferrer"
 style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#ef4444', color: 'white', padding: '0.4rem 0.875rem', borderRadius: '0.5rem', fontSize: '0.8rem', fontWeight: 700, textDecoration: 'none' }}>
 {registration ? 'Je m’inscris' : 'Informations et contact'} <ExternalLink size={12} />
 </a>
 )}
 </div>
 </div>
 </div>
 );
 })}
 </div>
 </>
 )}

 {/* ─── VISITES MALADES ─── */}
 {tab === 'visites' && (
 <>
 <div style={{ marginBottom: '1.5rem' }}>
 <DeptFilter value={deptFilter} onChange={setDeptFilter} />
 </div>
 <div style={{ marginBottom: '1rem', padding: '0.875rem 1rem', backgroundColor: 'rgba(16,185,129,0.06)', borderRadius: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', borderLeft: '3px solid #c9b6ec' }}>
 Visiter un malade ou une personne âgée est une sunnah du Prophète ﷺ. Ces initiatives vous permettent de le faire de manière organisée, en EHPAD, hôpital, ou à domicile.
 </div>
 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
 {filteredVisites.map(v => {
 const registration = v.registrationVerified === true ? publicActionUrl(v.registrationUrl) : undefined;
 const contact = publicActionUrl(v.contactUrl, true);
 return (
 <div key={v.id} data-item-id={v.id} className="card" style={{ padding: '1.25rem' }}>
 <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
 <span style={{ backgroundColor: '#f0fff8', color: '#c9b6ec', padding: '0.15rem 0.65rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
 {TYPE_LIEU_LABELS[v.typeLieu]}
 </span>
 <span style={{ backgroundColor: '#f5f5f4', color: 'var(--text-secondary)', padding: '0.15rem 0.65rem', borderRadius: '4px', fontSize: '0.72rem' }}>
 {v.city} ({v.department})
 </span>
 {v.recurring && (
 <span style={{ backgroundColor: '#fef2f2', color: '#ef4444', padding: '0.15rem 0.65rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600 }}>
 Récurrent
 </span>
 )}
 </div>
 <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.4rem', lineHeight: 1.3 }}>{listingTitle(v.id, v.title)}</h3>
 <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.75rem' }}>{v.description}</p>
 <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
 <strong style={{ color: 'var(--text-primary)' }}>{v.lieu}</strong>
 {v.nextDate && ` • ${new Date(v.nextDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`}
 </div>
 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
 {v.tags.map(tag => (
 <span key={tag} style={{ backgroundColor: '#f5f5f4', color: 'var(--text-secondary)', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem' }}>#{tag}</span>
 ))}
 </div>
 {(registration || contact) && (
 <a href={registration || contact} target="_blank" rel="noopener noreferrer"
 style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '1rem', backgroundColor: '#543398', color: 'white', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontSize: '0.82rem', fontWeight: 700, textDecoration: 'none', width: 'fit-content' }}>
 {registration ? 'Je m’inscris' : 'Informations et contact'} <ExternalLink size={12} />
 </a>
 )}
 {v.phone && (
 <a href={`tel:${v.phone}`}
 style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.5rem', color: '#c9b6ec', fontSize: '0.82rem', textDecoration: 'none' }}>
 <Phone size={13} /> {v.phone}
 </a>
 )}
 </div>
 );
 })}
 </div>
 </>
 )}

 {/* ─── VOYAGES HUMANITAIRES ─── */}
 {tab === 'voyages' && (
 <>
 <div style={{ marginBottom: '1rem', padding: '0.875rem 1rem', backgroundColor: 'rgba(59,130,246,0.06)', borderRadius: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', borderLeft: '3px solid #3b82f6' }}>
 Des voyages organisés pour aller aider là où c&apos;est le plus nécessaire. Distribution alimentaire, chantiers solidaires, soutien psychosocial. Cliquez pour vous inscrire directement auprès de l&apos;organisateur.
 </div>
 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
 {filteredVoyages.map(v => (
 <div key={v.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
 <div style={{ position: 'relative', height: '180px', overflow: 'hidden' }}>
 <img src={getUnsplashUrl(v.imageKeyword)} alt={v.title}
 style={{ width: '100%', height: '100%', objectFit: 'cover' }}
 onError={e => { (e.target as HTMLImageElement).src = `https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=400&h=220&fit=crop&q=80`; }} />
 <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 60%)' }} />
 <div style={{ position: 'absolute', bottom: '0.75rem', left: '0.75rem', right: '0.75rem' }}>
 <p style={{ color: 'white', fontWeight: 700, fontSize: '0.85rem', margin: 0 }}>
 {v.destination}
 </p>
 <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.75rem', margin: '0.15rem 0 0' }}>
 {v.duration}
 {v.price && ` • ${v.price}`}
 </p>
 </div>
 {v.places && (
 <span style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', backgroundColor: '#3b82f6', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
 {v.places} places
 </span>
 )}
 </div>
 <div style={{ padding: '1.25rem' }}>
 <h3 style={{ fontSize: '1rem', fontWeight: 700, lineHeight: 1.3, marginBottom: '0.5rem' }}>{listingTitle(v.id, v.title)}</h3>
 <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.75rem' }}>{v.description}</p>
 {v.nextDeparture && (
 <p style={{ fontSize: '0.8rem', color: '#3b82f6', fontWeight: 600, marginBottom: '0.75rem' }}>
 Prochain départ : {new Date(v.nextDeparture).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
 </p>
 )}
 <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
 {v.tags.map(tag => (
 <span key={tag} style={{ backgroundColor: '#eff6ff', color: '#3b82f6', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem' }}>#{tag}</span>
 ))}
 </div>
 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
 <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>par <strong style={{ color: 'var(--text-primary)' }}>{v.organizer}</strong></span>
 <a href={v.organizerUrl} target="_blank" rel="noopener noreferrer"
 style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#3b82f6', color: 'white', padding: '0.45rem 0.9rem', borderRadius: '0.5rem', fontSize: '0.82rem', fontWeight: 700, textDecoration: 'none' }}>
 Candidater <ExternalLink size={12} />
 </a>
 </div>
 </div>
 </div>
 ))}
 </div>
 </>
 )}

 {/* ─── ASSOCIATIONS ─── */}
 {tab === 'associations' && (
 <>
 <div style={{ marginBottom: '1rem', padding: '0.875rem 1rem', backgroundColor: 'rgba(107,114,128,0.06)', borderRadius: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', borderLeft: '3px solid #6b7280' }}>
 Associations et ONG où vous pouvez vous engager, donner ou participer. Liens directs vers leurs pages officielles.
 </div>
 {hasThematicProviders && (
 <section aria-labelledby="thematic-providers" style={{ marginBottom: '1.75rem' }}>
 <h2 id="thematic-providers" style={{ fontSize: '1.1rem', marginBottom: '.35rem' }}>Prestataires solidaires</h2>
 <p style={{ color: 'var(--text-secondary)', margin: '0 0 .85rem', fontSize: '.85rem' }}>Des entreprises qui proposent des actions à prix fixe, à distinguer des associations et des collectes de dons.</p>
 {themeFilters}
 <div style={ACTION_GRID_STYLE}>
 {thematicProviders.map(renderActionCard)}
 {thematicProviders.length === 0 && <p>Aucun prestataire ne correspond à la recherche.</p>}
 </div>
 </section>
 )}
 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
 {filteredAssociations.map(a => (
 <div key={a.id} data-item-id={a.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
 <AssociationVisual key={a.officialLogoUrl ?? 'illustration'} name={a.name} domaine={a.domaine} officialLogoUrl={a.officialLogoUrl} />
 <div style={{ padding: '1.25rem' }}>
 <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}>
 <div>
 <h3 style={{ fontSize: '0.95rem', fontWeight: 700, lineHeight: 1.3, marginBottom: '0.25rem' }}>{listingTitle(a.id, a.name)}</h3>
 <span style={{ fontSize: '0.72rem', backgroundColor: '#f5f5f4', color: 'var(--text-secondary)', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
 {a.national ? ' National' : ' International'}
 </span>
 </div>
 </div>
 <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.75rem' }}>{a.description}</p>
 <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.875rem' }}>
 {a.tags.map(tag => (
 <span key={tag} style={{ backgroundColor: '#f5f5f4', color: 'var(--text-secondary)', padding: '0.15rem 0.45rem', borderRadius: '4px', fontSize: '0.7rem' }}>#{tag}</span>
 ))}
 </div>
 <a href={a.url} target="_blank" rel="noopener noreferrer"
 style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary-color)', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none' }}>
 <Globe size={13} /> Visiter le site <ExternalLink size={11} />
 </a>
 <InstagramProfileLink value={a.instagramUrl} spaced />
 </div>
 </div>
 ))}
 </div>
 </>
 )}

 {/* CTA */}
 <div style={{ marginTop: '3rem', padding: '2rem', borderRadius: '1rem', backgroundColor: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)', textAlign: 'center' }}>
 <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Tu organises une initiative ou une cagnotte ?</h3>
 <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
 Référencie-la gratuitement pour toucher toute la communauté.
 </p>
 <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
 <Link href="/contact?type=cagnotte" className="btn btn-primary" style={{ textDecoration: 'none' }}>Proposer une cagnotte</Link>
 <Link href="/contact?type=initiative" className="btn btn-outline" style={{ textDecoration: 'none' }}>Proposer une initiative</Link>
 </div>
 </div>
 </div>
 </div>
 );
}
