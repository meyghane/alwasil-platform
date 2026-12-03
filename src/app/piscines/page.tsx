import { getPublicPools } from '@/lib/public-places';
import PiscinesClient from './PiscinesClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Piscines avec burkini accepté ou créneaux femmes',
  description: 'Cherche une piscine par département. Distingue les créneaux réservés aux femmes des séances où le burkini est accepté, et confirme les horaires avant de te déplacer.',
  alternates: { canonical: 'https://al-wasil.fr/piscines' },
  openGraph: { title: 'Piscines avec burkini accepté ou créneaux femmes | Al-Wasil', description: 'Consultez les piscines référencées et leurs conditions d’accès.', url: 'https://al-wasil.fr/piscines', type: 'website' },
};

export default async function PiscinesPage() {
  return <PiscinesClient piscines={await getPublicPools()} />;
}
