import { getNearbyLocations } from '@/lib/public-nearby';
import {
  getCagnottes,
  getInitiatives,
  getVisiteMalades,
  getVoyagesHumanitaires,
  getAssociations,
} from '@/lib/db-queries';
import SolidarityClient from './SolidarityClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Solidarité musulmane : initiatives, associations et collectes | Al-Wasil',
  description: 'Trouvez des initiatives solidaires, associations et collectes liées à la communauté musulmane, avec leurs sources et modalités officielles.',
  alternates: { canonical: 'https://al-wasil.fr/solidarity' },
  openGraph: { title: 'Solidarité musulmane | Al-Wasil', description: 'Initiatives, associations et collectes avec leurs modalités.', url: 'https://al-wasil.fr/solidarity', type: 'website' },
};

// New associations and initiatives should appear immediately after publication.
export const dynamic = 'force-dynamic';

export default async function SolidarityPage() {
  const [cagnottes, initiatives, visiteMalades, voyagesHumanitaires, associations] =
    await Promise.all([
      getCagnottes(),
      getInitiatives(),
      getVisiteMalades(),
      getVoyagesHumanitaires(),
      getAssociations(),
    ]);

  const locations = await getNearbyLocations('solidarity', [...initiatives.filter(item => item.type === 'maraude'), ...associations].map(item => item.id));
  return (
    <SolidarityClient
      cagnottes={cagnottes}
      initiatives={initiatives}
      visiteMalades={visiteMalades}
      voyagesHumanitaires={voyagesHumanitaires}
      associations={associations}
      locations={locations}
    />
  );
}
