import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = 'Cours d’arabe et de Coran à Chelles : deux adresses à comparer';
const description = 'À Chelles (77), comparez les cours d’arabe et de Coran d’Averoes et de la mosquée Aboubaker Essadik : publics, adresses et démarches.';
const url = 'https://al-wasil.fr/blog/cours-arabe-coran-chelles';
const date = '2026-12-11';
const cover = { src: '/images/blog/cours-arabe-coran-chelles.webp', alt: 'Un cahier d’apprentissage ouvert et un carnet violet sur une table de cours.', width: 1200, height: 630 };
const materials = { src: '/images/blog/lecture-coran-carnet-chelles.webp', alt: 'Un livre violet fermé sur un support de lecture, à côté d’un carnet.', width: 960, height: 640 };
const family = { src: '/images/blog/recherche-cours-enfants-chelles.webp', alt: 'Un enfant et un adulte préparent des fiches et un cahier sur une table.', width: 720, height: 900 };
const socialImage = { url: new URL(cover.src, url), width: cover.width, height: cover.height, alt: cover.alt };
const averoes = 'https://averoes-chelles.org';
const mosque = 'https://admin.mawaqit.net/fr/m/mosquee-de-chelles-chelles-77500-france';
const fiche = '/fiches/10e9460b-7b45-4a37-ab9f-5d8cd8e22467/mosquee-aboubaker-essadik-de-chelles';

export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { type: 'article', title, description, url, publishedTime: date, images: [socialImage] },
  twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
};

function Illustration({ img, hero = false, compact = false }: { img: typeof cover; hero?: boolean; compact?: boolean }) {
  return (
    <figure style={{ margin: '1.5rem auto', maxWidth: compact ? 360 : undefined }}>
      <Image {...img} sizes={compact ? '(max-width: 400px) calc(100vw - 32px), 360px' : '(max-width: 780px) calc(100vw - 32px), 748px'} priority={hero} loading={hero ? undefined : 'lazy'} style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }} />
      <figcaption style={{ color: '#555', fontSize: '0.8rem' }}>Illustration générée pour Al-Wasil.</figcaption>
    </figure>
  );
}

export default function GuideCoursChelles() {
  const schema = {
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: title, description, mainEntityOfPage: url, datePublished: date, dateModified: date,
    inLanguage: 'fr-FR', image: [cover.src, materials.src, family.src].map(path => new URL(path, url).href),
    author: { '@type': 'Organization', name: 'Rédaction Al-Wasil', url: 'https://al-wasil.fr/blog' },
    publisher: { '@type': 'Organization', name: 'Al-Wasil', url: 'https://al-wasil.fr/' },
  };
  return (
    <article className="container" style={{ maxWidth: 780, padding: '2rem 1rem 4rem', lineHeight: 1.7 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
      <header style={{ margin: '1.25rem 0' }}>
        <p style={{ color: '#6540b5', fontWeight: 700 }}>Apprentissage · Seine-et-Marne (77)</p>
        <h1>{title}</h1>
        <p>Rédaction Al-Wasil · <time dateTime={date}>11 décembre 2026</time></p>
      </header>
      <p>À Chelles, <strong>l’association Averoes propose des cours d’arabe et de Coran pour enfants, femmes et hommes</strong>, au 2 ter rue de la Briqueterie. Pour les adultes, la mosquée Aboubaker Essadik annonce aussi des cours d’arabe et de Coran, au 101 chemin de la Guette.</p>
      <Illustration img={cover} hero />
      <h2>Quelle adresse pour quel cours ?</h2>
      <dl style={{ display: 'grid', gap: '0.8rem' }}>
        <div style={{ background: '#f6f1ff', padding: '1rem', borderRadius: 12 }}>
          <dt><strong>Association Averoes</strong> · 2 ter rue de la Briqueterie, 77500 Chelles</dt>
          <dd style={{ margin: '0.35rem 0 0' }}>Arabe et Coran : groupes enfants, femmes et hommes dans le catalogue. À consulter : <a href={averoes + '/trainings/'}>catalogue officiel</a> et <a href={averoes + '/registrations/'}>modalités d’inscription</a>.</dd>
        </div>
        <div style={{ background: '#f6f1ff', padding: '1rem', borderRadius: 12 }}>
          <dt><strong>Mosquée Aboubaker Essadik</strong> · 101 chemin de la Guette, 77500 Chelles</dt>
          <dd style={{ margin: '0.35rem 0 0' }}>Cours d’arabe et de Coran pour adultes. Consultez les <a href={mosque}>annonces de la mosquée sur Mawaqit</a> et la <Link href={fiche}>fiche Al-Wasil avec itinéraire</Link>.</dd>
        </div>
      </dl>
      <h2>Pour les adultes : arabe, récitation ou sciences religieuses ?</h2>
      <p>Si votre objectif est de travailler l’expression orale, le catalogue d’Averoes distingue un <a href={averoes + '/trainings/specialty/pole-arabe/16/'}>cours d’oral et des cursus d’arabe</a>. Si vous cherchez plutôt à travailler votre lecture du Coran, consultez les <a href={averoes + '/trainings/specialty/pole-coran/15/'}>parcours Coran pour femmes et pour hommes</a>. Demandez si le groupe correspond à votre niveau et si la correction de la récitation fait partie des séances.</p>
      <p>Si vous cherchez du <strong>fiqh</strong> (jurisprudence islamique) ou du <strong>tafsir</strong> (explication du Coran), le <a href={averoes + '/trainings/specialty/pole-sciences-religieuses/17/'}>pôle Sciences religieuses d’Averoes</a> les présente dans des parcours distincts.</p>
      <Illustration img={materials} />
      <h2>Pour un enfant : débutant en lecture ou déjà lecteur ?</h2>
      <p>Le catalogue d’Averoes distingue deux parcours Coran pour enfants, dont un pour les enfants qui lisent déjà. Un <a href={averoes + '/trainings/specialty/pole-arabe/16/'}>cours d’arabe pour enfants</a> figure aussi à part. Avant de choisir, vérifiez l’âge minimum, le niveau de lecture attendu et le nombre de séances par semaine.</p>
      <Illustration img={family} compact />
      <h2>Comment s’inscrire ?</h2>
      <p><strong>Chez Averoes :</strong> consultez le <a href={averoes + '/trainings/'}>catalogue des cours</a>, puis les <a href={averoes + '/registrations/'}>modalités d’inscription</a>. Le parcours des nouveaux élèves passe par la création d’un compte et un test de niveau si nécessaire.</p>
      <p><strong>À la mosquée Aboubaker Essadik :</strong> ouvrez la rubrique « Votre mosquée vous informe » sur <a href={mosque}>Mawaqit</a>, puis l’annonce des cours de Coran et d’arabe pour adultes.</p>
      <p>Pas de créneau qui convient ? Consultez <Link href="/education">les cours et instituts sur Al-Wasil</Link> ou notre <Link href="/blog/trouver-cours-arabe-islamique-ville">guide pour chercher par ville</Link>.</p>
      <p style={{ color: '#555', fontSize: '0.875rem' }}>Programmes et modalités publiques consultés le 11 décembre 2026. </p>
    </article>
  );
}
