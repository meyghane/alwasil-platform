import HijabiFriendlyNav from '@/components/HijabiFriendlyNav';
import PageHeader from '@/components/PageHeader';
import EmergencyCatalog from '@/components/EmergencyCatalog';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { getNearbyLocations } from '@/lib/public-nearby';
import { getPublicPools } from '@/lib/public-places';
import PiscinesClient from './PiscinesClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Piscines et créneaux burkini en France | Al-Wasil',
  description: 'Consultez les piscines référencées et vérifiez auprès des gestionnaires les tenues autorisées, créneaux et conditions d’accès.',
  alternates: { canonical: 'https://al-wasil.fr/piscines' },
  openGraph: { title: 'Piscines et créneaux burkini | Al-Wasil', description: 'Consultez les piscines référencées et leurs conditions d’accès.', url: 'https://al-wasil.fr/piscines', type: 'website' },
};

// Listings are maintained in Neon independently from site builds.
export const revalidate = 300;

export default async function PiscinesPage() {
  let content;
  try { content = await livePage(); } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    content = <EmergencyCatalog category="pool" nested />;
  }
  return <><PageHeader title="Hijabi friendly" eyebrow="Espace" description="Les piscines qui acceptent les maillots couvrants et les créneaux réservés aux femmes lorsqu’ils sont confirmés." /><HijabiFriendlyNav active="piscines" />{content}</>;
}
async function livePage() {
  const piscines = await getPublicPools(true);
  const locations = await getNearbyLocations('pool', piscines.map(item => item.id));
  return <PiscinesClient piscines={piscines} locations={locations} />;
}
