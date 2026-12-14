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
  try { return await livePage(); } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    return <EmergencyCatalog category="library" />;
  }
}
async function livePage() {
  const [librairies, detailLinks] = await Promise.all([getLibrairies(true), getPublicListingLinks('library')]);
  return <LibrairiesClient librairies={librairies} detailLinks={detailLinks} />;
}
