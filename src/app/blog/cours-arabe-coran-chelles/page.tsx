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
      <p>À Chelles, <strong>Averoes présente des cours d’arabe et de Coran pour enfants et adultes</strong>. La mosquée Aboubaker Essadik annonce pour sa part des cours d’arabe et de Coran pour adultes. Son annonce de soutien scolaire 2026–2027 est distincte : elle ne suffit pas à confirmer un cours de Coran pour enfants. Les places et les tarifs de la session en cours ne sont pas confirmés.</p>
      <Illustration img={cover} hero />
      <h2>Quelle adresse pour quel cours ?</h2>
      <dl style={{ display: 'grid', gap: '0.8rem' }}>
        <div style={{ background: '#f6f1ff', padding: '1rem', borderRadius: 12 }}>
          <dt><strong>Association Averoes</strong> · 2 ter rue de la Briqueterie, 77500 Chelles</dt>
          <dd style={{ margin: '0.35rem 0 0' }}>Arabe et Coran : groupes enfants, femmes et hommes dans le catalogue. À consulter : <a href={averoes + '/trainings/'}>catalogue officiel</a> et <a href={averoes + '/registrations/'}>modalités d’inscription</a>.</dd>
        </div>
        <div style={{ background: '#f6f1ff', padding: '1rem', borderRadius: 12 }}>
          <dt><strong>Mosquée Aboubaker Essadik</strong> · 101 chemin de la Guette, 77500 Chelles</dt>
          <dd style={{ margin: '0.35rem 0 0' }}>Arabe et Coran annoncés pour adultes ; annonce séparée de soutien scolaire. Consultez les <a href={mosque}>annonces de la mosquée sur Mawaqit</a> et la <Link href={fiche}>fiche Al-Wasil avec itinéraire</Link>.</dd>
        </div>
      </dl>
      <h2>Pour les adultes : arabe, récitation ou sciences religieuses ?</h2>
      <p>Si votre objectif est de travailler l’expression orale, le catalogue d’Averoes distingue un <a href={averoes + '/trainings/specialty/pole-arabe/16/'}>cours d’oral et des cursus d’arabe</a>. Si vous cherchez plutôt à travailler votre lecture du Coran, consultez les <a href={averoes + '/trainings/specialty/pole-coran/15/'}>parcours Coran pour femmes et pour hommes</a>. Demandez si le groupe correspond à votre niveau et si la correction de la récitation fait partie des séances.</p>
      <p>Si vous cherchez du <strong>fiqh</strong> (jurisprudence islamique) ou du <strong>tafsir</strong> (explication du Coran), le <a href={averoes + '/trainings/specialty/pole-sciences-religieuses/17/'}>pôle Sciences religieuses d’Averoes</a> les présente dans des parcours distincts. Pour la mosquée, le programme détaillé, la répartition des groupes et les créneaux actuels n’ont pas été confirmés.</p>
      <Illustration img={materials} />
      <h2>Pour un enfant : débutant en lecture ou déjà lecteur ?</h2>
      <p>Le catalogue d’Averoes distingue deux parcours Coran pour enfants, dont un pour les enfants qui lisent déjà. Un <a href={averoes + '/trainings/specialty/pole-arabe/16/'}>cours d’arabe pour enfants</a> figure aussi à part. Avant de choisir, vérifiez l’âge minimum, le niveau de lecture attendu et le nombre de séances par semaine. Ne déduisez pas l’existence d’un cours religieux pour enfants d’une annonce de soutien scolaire de la mosquée.</p>
      <Illustration img={family} compact />
      <h2>Peut-on rejoindre un groupe en cours d’année ?</h2>
      <p>Les dates qu’Averoes affiche concernent la rentrée 2026–2027 : pour les nouvelles inscriptions, le portail indiquait une ouverture le 22 juin 2026. Cela ne prouve pas qu’une place soit disponible en décembre. Le plus utile est de <a href={averoes + '/contact/'}>demander à l’association</a> un créneau et le prix total de votre parcours. À la mosquée, vérifiez le tarif et la prochaine inscription avant de vous déplacer.</p>
      <p>Vous pouvez poser une question précise : « Je cherche un cours de Coran pour un enfant qui déchiffre déjà. Avez-vous une place cette année, quel est le prochain créneau et quel est le prix total ? » Pour un adulte, précisez la matière, votre niveau et les jours où vous êtes disponible.</p>
      <p>Pas de créneau qui convient ? Consultez <Link href="/education">les cours et instituts sur Al-Wasil</Link> ou notre <Link href="/blog/trouver-cours-arabe-islamique-ville">guide pour chercher par ville</Link>.</p>
      <p style={{ color: '#555', fontSize: '0.875rem' }}>Programmes et modalités publiques consultés le 11 décembre 2026. Les offres présentées ne constituent pas une liste exhaustive des cours à Chelles.</p>
    </article>
  );
}
