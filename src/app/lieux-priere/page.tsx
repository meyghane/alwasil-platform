import EmergencyCatalog from '@/components/EmergencyCatalog';
import HomeNearbyMap from '@/components/home/HomeNearbyMap';
import { emergencyHomeMapPins } from '@/lib/emergency-home-map';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import PageHeader from '@/components/PageHeader';
import Link from 'next/link';
import LieuxPriereMap from '@/components/LieuxPriereMap';
import { getNearbyLocations } from '@/lib/public-nearby';
import { getPublicMosques } from '@/lib/public-places';
import { getPublicListingLinks } from '@/lib/public-listing-details';

// Mosque records change through Neon between deployments. Keep the page on the
// server request path so it cannot remain frozen at the last build snapshot.
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Lieux de prière en France | Al-Wasil',
  description: 'Mosquées et lieux de prière référencés en France, avec adresse et accès Google Maps.',
  alternates: { canonical: 'https://al-wasil.fr/lieux-priere' },
  openGraph: { title: 'Lieux de prière en France | Al-Wasil', description: 'Mosquées et salles de prière avec les informations disponibles.', url: 'https://al-wasil.fr/lieux-priere', type: 'website' },
};

export default async function LieuxPrierePage() {
  try { return await livePage(); } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    const pins = emergencyHomeMapPins();
    return <><EmergencyCatalog category="mosque" />{pins.length > 0 && <HomeNearbyMap pins={pins} />}</>;
  }
}
async function livePage() {
  const [lieux, listingLinks] = await Promise.all([getPublicMosques(true), getPublicListingLinks('institute')]);
  const locations = await getNearbyLocations('institute', lieux.map(lieu => lieu.id_osm));
  const points = lieux.flatMap(lieu => locations[lieu.id_osm] ? [{ id: lieu.id_osm, title: lieu.nom, ...locations[lieu.id_osm] }] : []);
  return <main>
    <PageHeader title="Lieux de prière" titleAr="أماكن الصلاة" description="Mosquées et salles de prière près de chez vous, avec les informations disponibles." color="#ECFF58" emoji="" />
    <div className="container" style={{ maxWidth: 1100, padding: '2rem 1rem 5rem' }}>
      <div style={{ background: '#ECFF58', borderRadius: 18, padding: '1rem 1.25rem', marginBottom: '1.5rem', color: '#080808' }}><strong>Trouver un lieu près de soi</strong><p style={{ margin: '.35rem 0 0', lineHeight: 1.5 }}>Sélectionne une fiche pour consulter son adresse et ouvrir l’itinéraire.</p></div>
      {!lieux.length ? <p style={{ color: '#57534e' }}>Les lieux sont en cours de référencement.</p> : <LieuxPriereMap lieux={lieux} listingLinks={listingLinks} points={points} />}
      <p style={{ marginTop: '2rem', color: '#57534e', fontSize: '.85rem' }}>Une information est incomplète ? <Link href="/contact?type=mosquee" style={{ color: '#7652CA', fontWeight: 700 }}>Nous la signaler</Link>.</p>
    </div>
  </main>;
}
