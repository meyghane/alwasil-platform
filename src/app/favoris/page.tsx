import type { Metadata } from 'next';
import Link from 'next/link';
import { FavoritesList } from './favorites-client';

export const metadata: Metadata = {
  title: 'Mes favoris',
  description: 'Retrouve les fiches Al-Wasil enregistrées sur cet appareil.',
  robots: { index: false, follow: true },
};

export default function FavoritesPage() {
  return <section style={{ width: 'min(calc(100% - 2rem), 760px)', margin: '3rem auto', minHeight: '40vh' }}>
    <nav aria-label="Fil d’Ariane"><Link href="/">Al-Wasil</Link> / Mes favoris</nav>
    <h1>Mes <mark style={{ background: '#ECFF58', color: 'inherit' }}>favoris</mark></h1>
    <p>Retrouve ici les fiches enregistrées dans ce navigateur. Sans compte : les favoris ne sont pas synchronisés avec tes autres appareils et disparaissent si tu effaces les données du site.</p>
    <FavoritesList />
  </section>;
}
