import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ConnectionPreview from './ConnectionPreview';

export const metadata: Metadata = {
  title: 'Connexion de démonstration',
  robots: { index: false, follow: false },
};

export default async function AccountDemoPage({ searchParams }: { searchParams: Promise<{ parcours?: string }> }) {
  if (process.env.VERCEL_ENV !== 'preview') notFound();
  const params = await searchParams;
  return <ConnectionPreview key={params.parcours ?? 'connexion'} initial={params.parcours === 'pro' ? 'pro' : 'connexion'} />;
}
