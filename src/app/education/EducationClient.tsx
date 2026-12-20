'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
 Search, MapPin, Star, BookOpen, Building2, CheckCircle, ExternalLink,
 Landmark, Monitor, Users, User, Baby, GraduationCap, type LucideIcon,
} from 'lucide-react';
import { COURSE_LABELS, type Institut, type CourseType } from '@/data/institutes';
import NearbyFilter, { NearbyDistance, useNearby } from '@/components/NearbyFilter';
import type { NearbyLocations } from '@/lib/nearby';
import CommunePicker from '@/components/CommunePicker';
import type { CommuneOption } from '@/lib/commune-search';
import DeptFilter from '@/components/DeptFilter';
import cardStyles from './EducationClient.module.css';
import PageHeader from '@/components/PageHeader';
import LearningDirectoryNav from './LearningDirectoryNav';

type EducationClientProps = {
 initialDepartment?: 'Tout' | '00'; instituts: Institut[]; locations: NearbyLocations; listingLinks: Record<string, string> };
const normalizeSearch = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').trim();

const FORMAT_LABELS = {
 presentiel: 'Présentiel',
 distanciel: 'En ligne',
 hybride: 'Hybride',
};

const TYPE_LABELS = {
 'institut': 'Institut',
 'mosquee': 'Mosquée',
 'professeur': 'Professeur',
 'en-ligne': 'Formation en ligne',
 'cercle': 'Cercle de science',
};

const COURSE_FILTERS: { key: CourseType | 'all'; label: string }[] = [
 { key: 'all', label: 'Tout' },
 { key: 'coran', label: 'Coran' },
 { key: 'tajwid', label: 'Tajwid' },
 { key: 'arabe', label: 'Langue Arabe' },
 { key: 'sciences-islamiques', label: 'Sciences Islamiques' },
 { key: 'memorisation', label: 'Hifz' },
 { key: 'enfants', label: 'Enfants' },
];

// Imported public records can omit optional metadata despite the legacy TS type.
const strings = (value: unknown): string[] =>
 Array.isArray(value) ? value.filter((part): part is string => typeof part === 'string') : [];

function forDirectory(inst: Institut): Institut {
 const format = strings(inst.format).filter((value): value is Institut['format'][number] => Object.prototype.hasOwnProperty.call(FORMAT_LABELS, value));
 const onlineOnly = inst.type === 'en-ligne' || (format.includes('distanciel') && !format.includes('presentiel'));
 const rawDepartment = typeof inst.department === 'string' ? inst.department.trim().toUpperCase() : '';
 const department = onlineOnly ? '00' : /^(?:0[1-9]|[1-8][0-9]|9[0-5]|2[AB]|97[1-6])$/.test(rawDepartment) ? rawDepartment : '';
 return {
  ...inst,
  name: typeof inst.name === 'string' && inst.name.trim() ? inst.name : 'Établissement',
  tags: strings(inst.tags),
  courses: strings(inst.courses).filter((course): course is CourseType => Object.prototype.hasOwnProperty.call(COURSE_LABELS, course)),
  format,
  department,
  audience: strings(inst.audience).filter((audience): audience is Institut['audience'][number] =>
   audience === 'hommes' || audience === 'femmes' || audience === 'enfants' || audience === 'mixte'),
  imageUrl: typeof inst.imageUrl === 'string' ? inst.imageUrl : undefined,
 };
}

export default function EducationClient({ instituts: imported, locations, listingLinks, initialDepartment = 'Tout' }: EducationClientProps) {
 const instituts = useMemo(() => imported.map(forDirectory), [imported]);
 const nearby = useNearby(locations);
 const [commune, setCommune] = useState<CommuneOption | null>(null);
 const [search, setSearch] = useState('');
 const [selectedCourse, setSelectedCourse] = useState<CourseType | 'all'>('all');
 const [selectedType, setSelectedType] = useState<'all' | 'institut' | 'mosquee'>('all');
 const [selectedDept, setSelectedDept] = useState<string>(initialDepartment);
 const [showFilters, setShowFilters] = useState(false);

 const deptCounts: Record<string, number> = {};
 instituts.forEach(inst => {
 if (inst.department) deptCounts[inst.department] = (deptCounts[inst.department] ?? 0) + 1;
 });

 const filtered = instituts.filter(inst => {
 const q = normalizeSearch(search);
 const searchable = normalizeSearch([inst.name, inst.city, inst.address, inst.description, ...inst.tags, ...inst.courses.map(course => COURSE_LABELS[course])].join(' '));
 const matchSearch = !q || searchable.includes(q);
 const matchCourse = selectedCourse === 'all' || inst.courses.includes(selectedCourse);
 const matchType = selectedType === 'all' || (selectedType === 'mosquee' ? inst.type === 'mosquee' : inst.type !== 'mosquee');
 const matchDept = selectedDept === 'Tout' || inst.department === selectedDept;
 return matchSearch && matchCourse && matchType && matchDept && nearby.includes(inst.id);
 }).sort((a, b) => nearby.compare(a.id, b.id));

 return (
 <div style={{ backgroundColor: '#ffffff', minHeight: '100vh' }}>
 <PageHeader
 title="Apprentissage"
 titleAr="عِلْم"
 description="Trouvez des cours d’arabe, de Coran, de tajwid et de sciences islamiques par ville, département, public et format."
 color="#7652CA"
 emoji=""
 />

 <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1000px' }}>

 <LearningDirectoryNav active="instituts" />

 <p style={{ margin: '0 0 1.5rem', color: '#57534e', fontSize: '0.9rem', lineHeight: 1.65 }}>
 Vous cherchez un cours près de chez vous ou à distance ? Filtrez par matière et département, puis contactez directement l’établissement pour confirmer les horaires, les niveaux et les inscriptions. <Link href="/blog/trouver-cours-arabe-islamique-ville" style={{ color: '#7652CA', fontWeight: 700 }}>Consulter le guide de recherche</Link>.
 </p>

 {/* Search & Filters */}
 <div style={{ 
 display: 'flex', 
 flexDirection: 'column', 
 gap: '1.25rem',
 marginBottom: '2.5rem',
 padding: '1.5rem',
 backgroundColor: '#fafaf9',
 borderRadius: '12px',
 border: '1px solid #e7e5e4'
 }}>
 <div style={{ position: 'relative' }}>
 <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#a8a29e' }} />
 <input
 type="text"
 aria-label="Chercher un institut ou un cours"
 placeholder="Nom de l'institut, ville, enseignement..."
 value={search}
 onChange={e => setSearch(e.target.value)}
 style={{
 width: '100%',
 padding: '0.8rem 1rem 0.8rem 3rem',
 borderRadius: '8px',
 border: '1px solid #e7e5e4',
 fontSize: '0.95rem',
 outline: 'none',
 backgroundColor: 'white'
 }}
 />
 </div>

 <div className={cardStyles.filterRow}>
  <DeptFilter value={selectedDept} onChange={value => {
   nearby.reset(); setCommune(null);
   if (value === '00' && selectedType === 'mosquee') setSelectedType('all');
   setSelectedDept(value);
  }} counts={deptCounts} />
  {deptCounts['00'] > 0 && <button type="button" data-aw-filter="format" className={cardStyles.onlineToggle} aria-pressed={selectedDept === '00'}
    onClick={() => { nearby.reset(); setCommune(null); setSearch(''); setSelectedCourse('all'); setSelectedType('all'); setSelectedDept(selectedDept === '00' ? 'Tout' : '00'); }}>
    Cours en ligne <span aria-hidden="true">· {deptCounts['00']}</span>
  </button>}
 </div>
 {selectedDept !== '00' && Object.keys(locations).length > 0 && <CommunePicker selected={nearby.active ? commune : null}
  onSelect={option => { nearby.selectOrigin(option.center); setCommune(option); setSearch(''); setSelectedDept('Tout'); }}
  onClear={() => { nearby.reset(); setCommune(null); }} />}
 <NearbyFilter state={nearby} total={instituts.length} mapped={Object.keys(locations).length} onLocated={() => { setSelectedDept('Tout'); setCommune(null); }} />

 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }} aria-label="Filtrer par type de lieu">
 {([['all', 'Instituts et mosquées'], ['institut', 'Instituts / écoles'], ['mosquee', 'Mosquées']] as const).map(([key, label]) => {
 const isActive = selectedType === key;
 return <button key={key} data-aw-filter="type" onClick={() => setSelectedType(key)} style={{ padding: '0.4rem 0.8rem', borderRadius: '999px', border: `1px solid ${isActive ? '#7652CA' : '#e7e5e4'}`, backgroundColor: isActive ? '#7652CA' : 'white', color: isActive ? 'white' : '#57534e', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>{label}</button>;
 })}
 </div>

 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
 {COURSE_FILTERS.map(cf => {
 const isActive = selectedCourse === cf.key;
 return (
 <button
 key={cf.key} data-aw-filter="course"
 onClick={() => setSelectedCourse(cf.key)}
 style={{
 padding: '0.4rem 0.8rem',
 borderRadius: '6px',
 border: '1px solid #e7e5e4',
 backgroundColor: isActive ? '#080808' : 'white',
 color: isActive ? 'white' : '#57534e',
 fontSize: '0.8rem',
 fontWeight: 600,
 cursor: 'pointer',
 transition: 'all 0.15s'
 }}
 >
 {cf.label}
 </button>
 );
 })}
 </div>
 </div>

 <details style={{ marginBottom: '1.75rem', padding: '1rem 1.1rem', border: '1px solid #e8e1f7', borderRadius: '0.75rem', background: '#fcfbff' }}>
 <summary style={{ fontWeight: 700, cursor: 'pointer' }}>Programmes et inscriptions : sites officiels</summary>
 <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.1rem', lineHeight: 1.7 }}>
 <a href="https://institut-alfiya.fr/cursus" target="_blank" rel="noopener noreferrer" style={{ color: '#7652CA', fontWeight: 700 }}>Institut Alfiya : cursus</a>
 <a href="https://nadwi.fr/inscriptions-en-cours-pour-la-rentree-2026-27-module-langue-arabe-et-sciences-islamiques/" target="_blank" rel="noopener noreferrer" style={{ color: '#7652CA', fontWeight: 700 }}>Institut Nadwi : rentrée 2026/27</a>
 <a href="https://www.grandemosqueedeparis.fr/ibnbadis" target="_blank" rel="noopener noreferrer" style={{ color: '#7652CA', fontWeight: 700 }}>Grande Mosquée de Paris : École Ibn Badis</a>
 <a href="https://www.institut-anwar.fr/cours-darabe-gratuit/" target="_blank" rel="noopener noreferrer" style={{ color: '#7652CA', fontWeight: 700 }}>Institut Anwar : cours en ligne</a>
 </div>
 <small style={{ display: 'block', marginTop: '0.5rem', color: '#57534e' }}>Consultez les sites des organismes pour confirmer dates, inscriptions, formats et places disponibles.</small>
 </details>

 {/* Results Info */}
 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
 <p style={{ color: '#59565f', fontSize: '0.875rem', fontWeight: 500 }}>
 {filtered.length} établissement{filtered.length > 1 ? 's' : ''} référencé{filtered.length > 1 ? 's' : ''}
 </p>
 </div>

 {/* Results List */}
 {filtered.length === 0 && !search.trim() && !nearby.active && <i hidden data-aw-results-empty="" />}
 {filtered.length === 0 ? (
 <div style={{ textAlign: 'center', padding: '5rem 0', color: '#a8a29e' }}>
 <BookOpen size={48} style={{ margin: '0 auto 1.5rem', opacity: 0.2 }} />
 <p style={{ fontSize: '1.1rem', fontWeight: 500 }}>{nearby.active ? 'Aucun établissement géolocalisé dans ce rayon' : 'Aucun institut trouvé avec ces filtres'}</p>
 <button type="button" data-aw-filter="reset" className={cardStyles.onlineToggle} onClick={() => { nearby.reset(); setSearch(''); setSelectedCourse('all'); setSelectedType('all'); }}>Réinitialiser la recherche</button>
 </div>
 ) : (
 <div className="directory-grid" style={{
 display: 'grid',
 gridTemplateColumns: 'repeat(3, 1fr)',
 gap: '1rem',
 }}>
 {filtered.map(inst => (
 <InstitutCard key={inst.id} inst={inst} distance={nearby.distance(inst.id)} detailLink={listingLinks[inst.id]} />
 ))}
 </div>
 )}

 {/* CTA */}
 <div style={{
 marginTop: '5rem',
 padding: '3rem 2rem',
 borderRadius: '16px',
 backgroundColor: '#f0ebfa',
 border: '1px solid #f0ebfa',
 textAlign: 'center',
 }}>
 <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: '#134e4a' }}>Un institut manque à l'appel ?</h3>
 <p style={{ color: '#6540b5', fontSize: '0.95rem', marginBottom: '1.5rem', maxWidth: '500px', marginInline: 'auto' }}>
 Contribuez à l'annuaire Al-Wasil en proposant un nouvel établissement d'enseignement.
 </p>
 <Link href="/contact?type=general" className="btn btn-primary" style={{ 
 textDecoration: 'none',
 padding: '0.75rem 2rem',
 backgroundColor: '#6540b5',
 borderRadius: '8px',
 fontWeight: 600
 }}>
 Proposer un ajout
 </Link>
 </div>
 </div>
 </div>
 );
}

const TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; icon: LucideIcon }> = {
 'institut': { label: 'Institut', color: '#7652CA', bg: '#f0ebfa', icon: BookOpen },
 'mosquee': { label: 'Mosquée', color: '#080808', bg: '#ECFF58', icon: Landmark },
 'professeur': { label: 'Professeur', color: '#2F80ED', bg: '#eaf3ff', icon: GraduationCap },
 'en-ligne': { label: 'Formation en ligne', color: '#008f78', bg: '#e5fff8', icon: Monitor },
 'cercle': { label: 'Cercle de science', color: '#e0527d', bg: '#fff0f5', icon: Users },
};

const AUDIENCE_CONFIG: Record<string, { label: string; icon: LucideIcon; color: string; bg: string }> = {
 hommes: { label: 'Hommes', icon: User, color: '#4a0e58', bg: '#f8f0ff' },
 femmes: { label: 'Femmes', icon: User, color: '#7b2d6e', bg: '#fdf0f8' },
 enfants: { label: 'Enfants', icon: Baby, color: '#6540b5', bg: '#faf5e8' },
 mixte: { label: 'Mixte', icon: Users, color: '#543398', bg: '#faf3e0' },
};

function InstitutCard({ inst, distance, detailLink }: { inst: Institut; distance?: number; detailLink?: string }) {
 const cardRef = useRef<HTMLDivElement>(null);
 const descriptionRef = useRef<HTMLDivElement>(null);
 const descriptionTextRef = useRef<HTMLParagraphElement>(null);
 const thumbRef = useRef<HTMLSpanElement>(null);
 const [descriptionOverflows, setDescriptionOverflows] = useState(false);
 const hasDescription = Boolean(inst.description);

 useEffect(() => {
  const card = cardRef.current;
  const panel = descriptionRef.current;
  const text = descriptionTextRef.current;
  const thumb = thumbRef.current;
  if (!card || !panel || !text || !thumb) return;

  const syncScrollbar = () => {
   const viewport = panel.clientHeight;
   const content = panel.scrollHeight;
   const max = content - viewport;
   const overflowing = max > 1;
   setDescriptionOverflows(overflowing);
   if (!overflowing) return;
   const height = Math.min(viewport, Math.max(12, viewport * viewport / content));
   const offset = (viewport - height) * Math.max(0, Math.min(1, panel.scrollTop / max));
   thumb.style.height = `${height}px`;
   thumb.style.transform = `translateY(${offset}px)`;
  };

  const scrollFromCard = (event: WheelEvent) => {
   // Leave the native scroll gesture intact on the description itself.
   if (!(event.target instanceof Node) || panel.contains(event.target) ||
       event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey ||
       Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
   const viewport = panel.clientHeight;
   const max = panel.scrollHeight - viewport;
   if (max <= 1) return;
   const top = panel.scrollTop;
   if ((event.deltaY < 0 && top <= 0) || (event.deltaY > 0 && max - top <= 1)) return;
   const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? viewport : 1;
   event.preventDefault();
   panel.scrollTop = Math.max(0, Math.min(max, top + event.deltaY * unit));
  };

  const observer = new ResizeObserver(syncScrollbar);
  observer.observe(panel);
  observer.observe(text);
  syncScrollbar();
  panel.addEventListener('scroll', syncScrollbar, { passive: true });
  card.addEventListener('wheel', scrollFromCard, { passive: false });
  return () => {
   observer.disconnect();
   panel.removeEventListener('scroll', syncScrollbar);
   card.removeEventListener('wheel', scrollFromCard);
  };
 }, [hasDescription]);
 const tc = TYPE_CONFIG[inst.type] ?? TYPE_CONFIG['institut'];
 const isOnline = inst.type === 'en-ligne' || (inst.format.includes('distanciel') && !inst.format.includes('presentiel'));
 const fallbackImage = isOnline
  ? '/images/brand/student-library-v2.png'
  : '/images/page-banners/education-v1.webp';
 const rawSummary = (inst as Institut & { courseCard?: unknown }).courseCard;
 const summary = rawSummary && typeof rawSummary === 'object' && !Array.isArray(rawSummary)
  ? rawSummary as Record<string, unknown> : {};
 const field = (name: string) => {
  const value = summary[name];
  return typeof value === 'string' && value.trim().length <= 180 ? value.trim() : '';
 };
 const courseSubject = field('subject') || [...new Set(inst.courses.filter(c => c !== 'enfants').map(c => COURSE_LABELS[c]))].join(', ');
 const courseAudience = field('audience') || (courseSubject ? [...new Set(inst.audience.map(a => AUDIENCE_CONFIG[a]?.label).filter(Boolean))].join(', ') : '');
 const courseFormat = field('format') || (courseSubject ? [...new Set(inst.format.map(f => FORMAT_LABELS[f]))].join(', ') : '');
 const coursePrice = courseSubject ? field('price') : '';
 const approvedImage = !isOnline && inst.imageUrl && /^https:\/\//i.test(inst.imageUrl)
  ? inst.imageUrl
  : !isOnline && inst.imageUrl?.startsWith('/images/') ? inst.imageUrl : undefined;

 return (
 <div ref={cardRef} data-item-id={inst.id} style={{
 backgroundColor: 'white',
 borderRadius: '16px',
 border: '1px solid #e7e5e4',
 overflow: 'hidden',
 display: 'flex',
 flexDirection: 'column',
 boxShadow: '0 2px 8px rgba(8,8,8,0.05)',
 }}>
 <InstitutCardImage
  src={approvedImage || fallbackImage}
  fallback={fallbackImage}
  alt={approvedImage ? `Photo de ${inst.name}` : isOnline ? 'Illustration de formation en ligne' : 'Illustration de cours et d’apprentissage'}
  illustrative={!approvedImage}
 />
 {/* Header coloré */}
 <div style={{
 background: `linear-gradient(135deg, ${tc.color}18, ${tc.color}08)`,
 borderBottom: `3px solid ${tc.color}`,
 padding: '1.25rem 1.25rem 1rem',
 position: 'relative',
 minHeight: '90px',
 display: 'flex',
 flexDirection: 'column',
 justifyContent: 'space-between',
 }}>
 {/* Badges top */}
 <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
 {inst.featured && (
 <span style={{
 fontSize: '0.65rem', fontWeight: 800,
 color: 'white', backgroundColor: '#f59e0b',
 padding: '2px 8px', borderRadius: '20px',
 display: 'inline-flex', alignItems: 'center', gap: '3px',
 }}>
 <Star size={9} strokeWidth={2.5} /> Mis en avant
 </span>
 )}
 <span style={{
 fontSize: '0.65rem', fontWeight: 700,
 color: tc.color, backgroundColor: 'white',
 padding: '2px 8px', borderRadius: '20px',
 border: `1px solid ${tc.color}44`,
 display: 'inline-flex', alignItems: 'center', gap: '3px',
 }}>
 <tc.icon size={10} strokeWidth={2} /> {tc.label}
 </span>
 {inst.verified && (
 <span style={{
 fontSize: '0.65rem', fontWeight: 700,
 color: '#7652CA', backgroundColor: 'white',
 padding: '2px 8px', borderRadius: '20px',
 border: '1px solid #e2d7f5',
 display: 'inline-flex', alignItems: 'center', gap: '3px',
 }}>
 <CheckCircle size={10} strokeWidth={2} /> Vérifié
 </span>
 )}
 </div>

 {/* Icône + localisation */}
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.75rem' }}>
 <div style={{
 width: 44, height: 44, borderRadius: '10px', flexShrink: 0,
 backgroundColor: tc.bg, border: `1px solid ${tc.color}33`,
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
 }}>
 <tc.icon size={20} color={tc.color} strokeWidth={1.6} />
 </div>
 <div>
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: '#44403c', fontWeight: 600 }}>
 <MapPin size={12} color="#a8a29e" />
 {inst.city}
 {inst.department && inst.department !== '00' && <span style={{ color: '#a8a29e', fontWeight: 400 }}>({inst.department})</span>}
 </div>
 {inst.rating && (
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: '#d97706', fontWeight: 600, marginTop: '2px' }}>
 <Star size={11} fill="#d97706" color="#d97706" /> {inst.rating.toFixed(1)}
 </div>
 )}
 </div>
 </div>
 </div>

 {/* Corps de la carte */}
 <div style={{ padding: '1rem 1.25rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
 {/* Titre */}
 <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: '#080808', lineHeight: 1.35 }}>
 {detailLink ? <Link href={detailLink} style={{ textDecoration: 'underline', textUnderlineOffset: '.18em' }}>{inst.name}</Link> : inst.name}
 </h3>
 <NearbyDistance km={distance} />

 <div data-aw-course-summary style={{ display: 'grid', gap: '0.3rem', fontSize: '0.8rem', lineHeight: 1.45, color: '#44403c', overflowWrap: 'anywhere' }}>
  <span><strong>Cours :</strong> {courseSubject || 'Programme de cours non confirmé'}</span>
  {courseAudience && <span><strong>Public :</strong> {courseAudience}</span>}
  {courseFormat && <span><strong>Format :</strong> {courseFormat}</span>}
  {coursePrice && <span><strong>Tarif :</strong> {coursePrice}</span>}
 </div>

 {/* Description */}
 {hasDescription && (
 <div style={{ position: 'relative', margin: 0 }}>
  <div
   ref={descriptionRef}
   data-description-scroll
   aria-label={descriptionOverflows ? `Description de ${inst.name}` : undefined}
   role={descriptionOverflows ? 'region' : undefined}
   tabIndex={descriptionOverflows ? 0 : undefined}
   style={{
    maxHeight: '5.6em', overflowY: 'auto', scrollbarWidth: 'none',
    fontSize: '0.8rem', color: '#59565f', lineHeight: 1.55,
    paddingInlineEnd: '0.7rem', overflowWrap: 'anywhere',
   }}
  >
   <p ref={descriptionTextRef} style={{ margin: 0 }}>{inst.description}</p>
  </div>
  <span aria-hidden="true" data-description-scrollbar style={{
   visibility: descriptionOverflows ? 'visible' : 'hidden',
   position: 'absolute', insetBlock: 0, insetInlineEnd: 0, width: 4, borderRadius: 4,
   backgroundColor: '#eee8fa', pointerEvents: 'none',
  }}>
   <span ref={thumbRef} style={{
    position: 'absolute', insetBlockStart: 0, insetInline: 0, height: 12,
    borderRadius: 4, backgroundColor: '#7652ca',
   }} />
  </span>
 </div>
 )}

 </div>

 {/* Footer - CTA */}
 <div className={cardStyles.actions}>
 {detailLink && <Link href={detailLink} className={cardStyles.detail} aria-label={`Voir la fiche : ${inst.name}`}>Voir la fiche</Link>}
 {inst.website && inst.website !== '#' ? (
 <a data-aw-action="website" href={inst.website} target="_blank" rel="noopener noreferrer" style={{
 display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
 padding: '0.65rem', borderRadius: '10px', minWidth: 0, flex: '1 1 124px',
 backgroundColor: '#080808', color: 'white',
 fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none',
 }}>
 Voir le site <ExternalLink size={13} />
 </a>
 ) : !isOnline && (inst.address || inst.city) ? (
 <a data-aw-action="directions" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([inst.name, inst.address, inst.city].filter(Boolean).join(', '))}`} target="_blank" rel="noopener noreferrer" style={{
 display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
 padding: '0.65rem', borderRadius: '10px', width: '100%',
 border: '1.5px solid #080808', color: '#080808',
 fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none',
 }}>
 <MapPin size={13} /> Voir sur Google Maps <ExternalLink size={13} />
 </a>
 ) : null}
 </div>
 </div>
 );
}

function InstitutCardImage({ src, fallback, alt, illustrative }: { src: string; fallback: string; alt: string; illustrative: boolean }) {
 const [currentSrc, setCurrentSrc] = useState(src);
 const isIllustration = illustrative || currentSrc === fallback;
 return (
  <div style={{ position: 'relative', height: 150, overflow: 'hidden', backgroundColor: '#f0ebfa' }}>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img
    src={currentSrc}
    alt={isIllustration ? alt.replace(/^Photo de /, 'Illustration pour ') : alt}
    loading="lazy"
    onError={() => { if (currentSrc !== fallback) setCurrentSrc(fallback); }}
    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 42%', display: 'block' }}
   />
   {isIllustration && <span style={{ position: 'absolute', right: 10, bottom: 10, padding: '3px 9px', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.92)', color: '#080808', fontSize: '0.65rem', fontWeight: 700 }}>Illustration</span>}
  </div>
 );
}
