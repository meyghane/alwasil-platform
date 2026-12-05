import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountControls } from './account-client';
import { FavoritesList } from './favorites-client';

export const metadata: Metadata = {
  title: 'Mes favoris',
  description: 'Retrouve les fiches enregistrées dans tes favoris Al-Wasil.',
  robots: { index: false, follow: true },
};

export default function FavoritesPage() {
  return <section style={{ width: 'min(calc(100% - 2rem), 760px)', margin: '3rem auto', minHeight: '40vh' }}>
    <nav aria-label="Fil d’Ariane"><Link href="/">Al-Wasil</Link> / Mes favoris</nav>
    <h1>Mes <mark style={{ background: '#ECFF58', color: 'inherit' }}>favoris</mark></h1>
    <p>Sans compte, les favoris restent dans ce navigateur et disparaissent si tu effaces les données du site.</p>
    <AccountControls />
    <FavoritesList />
  </section>;
}
