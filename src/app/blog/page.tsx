'use client';

import Link from 'next/link';
import { Clock, ArrowRight, PenLine } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { agendaIssuePath, weeklyAgendas } from '@/data/weekly-agenda';

const CAT_COLORS: Record<string, string> = {
 'Apprentissage': '#7652CA',
 'Justice & Droits': '#6540b5',
 'Bien-être': '#7652CA',
 'Santé': '#543398',
 'Communauté': '#543398',
};

type BlogCard = {
 slug: string; title: string; category: string; date: string; readTime: string;
 excerpt: string; tags: string[]; featured: boolean; image?: string; imageAlt?: string;
};
const articles: BlogCard[] = [
{"slug":"foie-gras-halal-certification-avs","title":"Foie gras et halal : pourquoi AVS ne le certifie pas ?","category":"Alimentation halal","date":"2026-12-22","readTime":"5 min","excerpt":"AVS explique son refus de certifier le foie gras. Découvrez ce que cela signifie, les enjeux du gavage et les questions à poser avant d’acheter.","tags":["foie gras","halal","AVS","bien-être animal"],"featured":true},
{"slug":"boucheries-restaurants-agrees-avs","title":"Boucheries et restaurants agréés AVS : comment les trouver et vérifier leur agrément ?","category":"Alimentation halal","date":"2026-12-22","readTime":"4 min","excerpt":"Trouver un commerce agréé près de chez soi, vérifier un numéro d’agrément et comprendre ce qui change lorsqu’un contrat AVS prend fin.","tags":["AVS","boucherie halal","restaurant halal","certification"],"featured":true},
 {"slug": "librairie-musulmane-mantes-la-jolie", "title": "Livres sur l’islam à Mantes-la-Jolie : où chercher et emprunter", "category": "Culture & livres", "date": "2026-12-15", "readTime": "3 min", "excerpt": "Au Val Fourré ou en centre-ville, retrouve les adresses pour chercher un Coran imprimé, commander un livre ou emprunter gratuitement à Mantes-la-Jolie.", "tags": ["Mantes-la-Jolie", "Yvelines", "Librairies"], "featured": true, "image": "/images/blog/livres-islam-mantes-la-jolie.webp", "imageAlt": "Une pile de livres et un sac en toile près d’une vitrine."},
 {"slug":"visiter-grande-mosquee-strasbourg","title":"Visiter la Grande Mosquée de Strasbourg : adresse, accès et horaires","category":"Visites","date":"2026-12-13","readTime":"3 min","excerpt":"Préparez votre visite au 6 rue Averroès : accès en bus, horaires à vérifier le jour même et contact pour les groupes.","tags":["Strasbourg","Bas-Rhin","Mosquées","Visites"],"featured":true,"image":"/images/blog/visiter-grande-mosquee-strasbourg.webp","imageAlt":"Une arche de pierre claire, au bord de l’eau, sous un ciel lilas."},
 {"slug":"librairie-islamique-corbeil-essonnes","title":"Librairie islamique à Corbeil-Essonnes : acheter ou emprunter un livre","category":"Culture & livres","date":"2026-12-12","readTime":"3 min","excerpt":"Coran, livres jeunesse et méthodes d’arabe : où acheter, retirer une commande ou chercher un livre à emprunter à Corbeil-Essonnes.","tags":["Essonne","Corbeil-Essonnes","Librairies"],"featured":true,"image":"/images/blog/librairie-islamique-corbeil-essonnes.webp","imageAlt":"Rayonnages en bois d’une librairie, éclairés par la lumière du jour."},
 {"slug":"cours-arabe-coran-toulouse-as-salam-mirail","title":"Cours d’arabe et de Coran à Toulouse : As-Salam et la bibliothèque du Mirail","category":"Apprentissage","date":"2026-12-12","readTime":"4 min","excerpt":"Cours pour enfants et adultes à Bellefontaine, bibliothèque gratuite au Mirail : adresses, créneaux et démarches pour apprendre à Toulouse.","tags":["Toulouse","arabe","Coran"],"featured":true,"image":"/images/blog/cours-arabe-coran-toulouse.webp","imageAlt":"Un cahier ouvert, un livre vert et un crayon violet sur une table en bois."},
 {"slug":"cours-arabe-coran-chelles","title":"Cours d’arabe et de Coran à Chelles : deux adresses à comparer","category":"Apprentissage","date":"2026-12-11","readTime":"4 min","excerpt":"Arabe, Coran ou fiqh : comparez les cursus d’Averoes et les cours adultes annoncés par la mosquée Aboubaker Essadik à Chelles.","tags":["Chelles","arabe","Coran"],"featured":true,"image":"/images/blog/cours-arabe-coran-chelles.webp","imageAlt":"Un cahier d’apprentissage ouvert et un carnet violet sur une table de cours."},
 ...weeklyAgendas.map(edition => ({
  slug: agendaIssuePath(edition.week).replace(/^\/blog\//, ''), title: edition.title, category: 'Événements',
  date: edition.issued, readTime: edition.readTime, excerpt: edition.excerpt, tags: edition.tags,
  featured: edition.featured, image: edition.cover.src, imageAlt: edition.cover.alt,
 })),
 {"slug":"debuter-islam-massy-creteil","title":"Débuter en islam près de Paris : deux adresses à Massy et Créteil","category":"Apprentissage","date":"2026-12-04","readTime":"3 min","excerpt":"Un premier contact à Massy ou des ateliers gratuits à Créteil : deux adresses pour découvrir l’islam à son rythme.","tags":["convertis","Massy","Créteil"],"featured":true,"image":"/images/blog/debuter-islam-massy-creteil.webp","imageAlt":"Cahier ouvert et deux fauteuils devant des arches stylisées."},
 { slug: 'trouver-librairie-arabe-musulmane', title: 'Librairie arabe ou musulmane : trouver les bons livres près de chez soi', category: 'Culture & livres', date: '2026-11-05', readTime: '4 min', excerpt: 'Une méthode simple pour chercher des livres en arabe ou sur l’islam, comparer les boutiques en ligne et vérifier une librairie avant de s’y rendre.', tags: ['librairie arabe', 'librairie musulmane', 'Coran'], featured: true, image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=700&q=80' },
 { slug: 'trouver-cours-arabe-islamique-ville', title: 'Cours d’arabe et cours islamiques : chercher un institut selon sa ville', category: 'Apprentissage', date: '2026-11-05', readTime: '5 min', excerpt: 'Comment trouver un cours d’arabe à Créteil, Versailles ou ailleurs : filtrez par matière et département, puis vérifiez les modalités auprès de l’institut.', tags: ['cours arabe', 'institut islamique', 'Coran'], featured: true, image: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?w=700&q=80' },
 { slug: 'cours-arabe-en-ligne-france', title: 'Cours d\'arabe en ligne : les meilleures options pour les musulmans en France (2026)', category: 'Apprentissage', date: '2026-03-20', readTime: '6 min', excerpt: 'Apprendre l\'arabe depuis chez soi est aujourd\'hui possible grâce à de nombreuses plateformes. On fait le tour des meilleures options francophones, arabophones et hybrides.', tags: ['arabe', 'en ligne', 'cours', 'apprentissage'], featured: true, image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=700&q=80' },
 { slug: 'porter-voile-travail-droits-france', title: 'Porter le voile au travail en France : vos droits expliqués clairement', category: 'Justice & Droits', date: '2026-03-15', readTime: '8 min', excerpt: 'Secteur privé, public, client final - les règles ne sont pas les mêmes partout. Ce guide résume vos droits, les cas de discrimination et les recours possibles.', tags: ['voile', 'travail', 'droits', 'laïcité'], featured: true, image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=700&q=80' },
 { slug: 'piscines-burkini-ile-de-france-2026', title: 'Piscines burkini en Île-de-France : créneaux, horaires et bons plans (2026)', category: 'Bien-être', date: '2026-03-10', readTime: '5 min', excerpt: 'Trouver un créneau burkini en IDF n\'est pas toujours simple. On recense toutes les piscines qui proposent des créneaux réservés, avec horaires et tarifs à jour.', tags: ['piscine', 'burkini', 'IDF', 'femmes'], featured: false, image: 'https://images.unsplash.com/photo-1575429198097-0414ec08e8cd?w=700&q=80' },
 { slug: 'prayer-space-travail-france', title: 'Espace de prière au travail : comment le demander et quels sont vos droits ?', category: 'Justice & Droits', date: '2026-03-05', readTime: '7 min', excerpt: 'La loi française ne prévoit pas d\'obligation pour l\'employeur, mais rien n\'interdit non plus. Voici comment négocier un espace de prière et ce que dit la jurisprudence.', tags: ['prière', 'travail', 'droits'], featured: false, image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=700&q=80' },
 { slug: 'instituts-islamiques-france-comparatif', title: 'Comparatif des instituts islamiques en France : IESH, Oussoul Eddine, Al-Kalam…', category: 'Apprentissage', date: '2026-02-28', readTime: '10 min', excerpt: 'Quel institut choisir pour apprendre les sciences islamiques ? Comparaison des programmes, formats (présentiel/distanciel), niveaux et tarifs.', tags: ['instituts', 'sciences islamiques', 'comparatif'], featured: true, image: 'https://images.unsplash.com/photo-1466442929976-97f336a657be?w=700&q=80' },
 { slug: 'hijama-paris-idf-guide', title: 'Hijama à Paris et en IDF : trouver un praticien sérieux - guide complet', category: 'Santé', date: '2026-02-20', readTime: '6 min', excerpt: 'La hijama (cupping thérapeutique) connaît un vrai renouveau. Mais comment trouver un praticien formé et sérieux ? Ce guide répond à toutes vos questions.', tags: ['hijama', 'santé', 'Paris', 'IDF'], featured: false, image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=700&q=80' },
];

function formatDate(iso: string) {
 return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

const featured = articles.filter(a => a.featured);
const rest = articles.filter(a => !a.featured);

function ArticleCard({ article, large = false }: { article: typeof articles[0]; large?: boolean }) {
 const color = CAT_COLORS[article.category] ?? '#7652CA';
 return (
 <Link href={`/blog/${article.slug}`} style={{ textDecoration: 'none', display: 'block', height: '100%' }}>
 <article style={{
 backgroundColor: 'white',
 borderRadius: '16px',
 border: '1px solid #e4e4e7',
 overflow: 'hidden',
 display: 'flex', flexDirection: 'column',
 height: '100%',
 boxShadow: '0 2px 8px rgba(118,82,202,0.06)',
 transition: 'transform 0.22s ease, box-shadow 0.22s ease',
 }}
 onMouseOver={e => {
 (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)';
 (e.currentTarget as HTMLElement).style.boxShadow = '0 12px 32px rgba(118,82,202,0.18)';
 }}
 onMouseOut={e => {
 (e.currentTarget as HTMLElement).style.transform = '';
 (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(118,82,202,0.06)';
 }}
 >
 {/* Image cover */}
 {article.image && (
 <div style={{ position: 'relative', height: large ? '200px' : '160px', overflow: 'hidden' }}>
 <img src={article.image} alt={article.imageAlt ?? article.title} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }}
 onMouseOver={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1.06)'; }}
 onMouseOut={e => { (e.currentTarget as HTMLElement).style.transform = ''; }}
 />
 <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.4) 100%)' }} />
 <span style={{ position: 'absolute', top: '0.75rem', left: '0.75rem', fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#fff', backgroundColor: color, padding: '2px 8px', borderRadius: '4px' }}>{article.category}</span>
 </div>
 )}
 {/* Barre catégorie (si pas d'image) */}
 {!article.image && <div style={{ height: '3px', backgroundColor: color }} />}

 <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
 {/* Header */}
 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
 <span style={{ backgroundColor: `${color}18`, color, padding: '2px 10px', borderRadius: '20px', fontSize: '0.67rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
 {article.category}
 </span>
 <span style={{ fontSize: '0.72rem', color: '#9a9a9a', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
 <Clock size={11} /> {article.readTime}
 </span>
 </div>

 {/* Titre */}
 <h3 style={{ fontSize: large ? '1.2rem' : '0.95rem', fontWeight: 800, lineHeight: 1.3, color: '#080808', margin: 0, flex: large ? 0 : 1 }}>
 {article.title}
 </h3>

 {/* Excerpt */}
 <p style={{ fontSize: '0.83rem', color: '#57534e', lineHeight: 1.65, margin: 0, flex: 1,
 display: '-webkit-box', WebkitLineClamp: large ? 4 : 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
 } as React.CSSProperties}>
 {article.excerpt}
 </p>

 {/* Tags */}
 <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
 {article.tags.slice(0, 4).map(t => (
 <span key={t} style={{ backgroundColor: '#f0ebfa', color: '#6540b5', padding: '2px 8px', borderRadius: '4px', fontSize: '0.67rem', fontWeight: 600 }}>#{t}</span>
 ))}
 </div>

 {/* Footer */}
 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
 <span style={{ fontSize: '0.73rem', color: '#a8a29e' }}>{formatDate(article.date)}</span>
 <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', backgroundColor: color, color: 'white', fontWeight: 700, fontSize: '0.78rem', padding: '0.4rem 0.875rem', borderRadius: '8px' }}>
 Lire <ArrowRight size={12} />
 </span>
 </div>
 </div>
 </article>
 </Link>
 );
}

export default function BlogPage() {
 return (
 <div>
 <PageHeader
 title="Blog"
 titleAr="المجلة"
 description="Guides pratiques, droits des musulmans en France, conseils apprentissage, bons plans IDF."
 count={articles.length}
 countLabel="articles publiés"
 />

 <div className="container" style={{ padding: '2.5rem 1rem' }}>

 {/* ── À La Une ─── */}
 <div style={{ marginBottom: '3rem' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
 <span style={{ width: '3px', height: '18px', backgroundColor: '#7652CA', borderRadius: '9999px', display: 'block' }} />
 <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', color: '#080808', textTransform: 'uppercase' }}>
 À la une
 </span>
 </div>
 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
 {featured.map((a, i) => <ArticleCard key={a.slug} article={a} large={i === 0} />)}
 </div>
 </div>

 {/* ── Tous les articles ─── */}
 <div>
 <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
 <span style={{ width: '3px', height: '18px', backgroundColor: '#7652CA', borderRadius: '9999px', display: 'block' }} />
 <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', color: '#080808', textTransform: 'uppercase' }}>
 Tous les articles
 </span>
 </div>
 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem', marginBottom: '3rem' }}>
 {rest.map(a => <ArticleCard key={a.slug} article={a} />)}
 </div>
 </div>

 {/* ── CTA ─── */}
 <div style={{ padding: '2rem', backgroundColor: '#f0ebfa', borderRadius: '16px', border: '1px solid #e2d7f5', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
 <div style={{ width: 44, height: 44, borderRadius: '12px', backgroundColor: '#7652CA', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
 <PenLine size={20} color="white" strokeWidth={1.8} />
 </div>
 <div>
 <p style={{ fontWeight: 700, marginBottom: '0.2rem', color: '#080808', fontSize: '1rem' }}>Tu veux contribuer au blog ?</p>
 <p style={{ color: '#57534e', fontSize: '0.85rem', margin: 0 }}>Partage ton expertise : droits, santé, apprentissage, bons plans…</p>
 </div>
 </div>
 <Link href="/contact?type=blog" style={{ padding: '0.7rem 1.5rem', backgroundColor: '#7652CA', color: 'white', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none', borderRadius: '10px', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
 Proposer un article <ArrowRight size={14} />
 </Link>
 </div>
 </div>
 </div>
 );
}
