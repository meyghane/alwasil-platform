import Link from 'next/link';
import EmergencyCatalog from '@/components/EmergencyCatalog';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { getLibrairies } from '@/lib/db-queries';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import LibrairiesClient from './LibrairiesClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Librairies arabes et musulmanes',
  description: 'Trouvez une librairie arabe ou musulmane par ville, département et spécialité : Coran, livres islamiques, langue arabe et jeunesse. Vérifiez les informations avant de vous déplacer.',
  alternates: { canonical: 'https://al-wasil.fr/librairies' },
  openGraph: { title: 'Librairies arabes et musulmanes | Al-Wasil', description: 'Trouvez une librairie par ville, département et spécialité.', url: 'https://al-wasil.fr/librairies', type: 'website' },
};

// Library records are added directly to Neon; render the current public set
// on each request instead of leaving the directory behind a one-hour snapshot.
export const dynamic = 'force-dynamic';

export default async function LibrairiesPage() {
  let directory;
  try { directory = await livePage(); } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    directory = <EmergencyCatalog category="library" />;
  }
  return <>{directory}
    <section className="container" aria-labelledby="library-local-guide" style={{ maxWidth: '75rem', padding: '0 1rem 2.5rem' }}>
      <h2 id="library-local-guide">Trouver des livres sur l’islam à Mantes-la-Jolie</h2>
      <p>Si tu cherches une adresse au Val Fourré ou dans le centre, retrouve les librairies et les options d’emprunt dans le <Link href="/blog/librairie-musulmane-mantes-la-jolie">guide des livres sur l’islam à Mantes-la-Jolie</Link>.</p>
    </section>
  </>;
}
async function livePage() {
  const [librairies, detailLinks] = await Promise.all([getLibrairies(true), getPublicListingLinks('library')]);
  return <LibrairiesClient librairies={librairies} detailLinks={detailLinks} />;
}
