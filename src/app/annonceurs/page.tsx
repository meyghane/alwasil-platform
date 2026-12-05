import { notFound } from 'next/navigation';
import { ADVERTISER_PAGE_PUBLIC } from '@/lib/public-features';

export default async function AnnonceursPage() {
  if (!ADVERTISER_PAGE_PUBLIC) notFound();
  const { default: AnnonceursClient } = await import('./AnnonceursClient');
  return <AnnonceursClient />;
}
