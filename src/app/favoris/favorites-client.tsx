'use client';
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Heart } from 'lucide-react';
import { favoriteSnapshot, readFavoriteIds, subscribeFavorites } from './storage';

import { setFavorite, useFavoriteAccount } from './account-client';

const serverSnapshot = () => '[]';
const categories = new Map([
  ['/lieux-priere', 'Mosquée'], ['/education', 'Apprentissage'], ['/events', 'Événements'],
  ['/librairies', 'Librairies'], ['/solidarity', 'Solidarité'], ['/piscines', 'Piscines'],
]);

function useSnapshot() {
  const local = useSyncExternalStore(subscribeFavorites, favoriteSnapshot, serverSnapshot);
  const account = useFavoriteAccount();
  return account.status === 'connected' ? JSON.stringify(account.ids) : local;
}

export function FavoriteButton({ id }: { id: string }) {
  const snapshot = useSnapshot();
  const saved = readFavoriteIds(snapshot).includes(id.toLowerCase());
  const [message, setMessage] = useState('');
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBlock: '1rem' }}>
    <button type="button" aria-pressed={saved} onClick={async () => setMessage(await setFavorite(id, !saved) ?? '')}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', minHeight: 44, padding: '0.5rem 1rem', font: 'inherit', fontWeight: 700, color: '#36216C', background: saved ? '#ECFF58' : 'white', border: '2px solid #7652CA', borderRadius: 10, cursor: 'pointer' }}>
      <Heart size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
      {saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    </button>
    <Link href="/favoris">Mes favoris</Link>
    {message && <span role="alert">{message}</span>}
  </div>;
}

type SavedRow = { id: string; title?: string; categoryPath?: string; path?: string };
type Result = { snapshot: string; rows: SavedRow[] };
export function FavoritesList() {
  const snapshot = useSnapshot();
  const [result, setResult] = useState<Result>({ snapshot: '[]', rows: [] });
  const [message, setMessage] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const ids = readFavoriteIds(snapshot);
    async function lookup(id: string): Promise<SavedRow> {
      try {
        const response = await fetch('/api/public/favoris/' + id, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) return { id };
        const item = await response.json();
        if (item.id !== id || !categories.has(item.categoryPath) || typeof item.title !== 'string' || typeof item.path !== 'string' || !item.path.startsWith('/fiches/' + id + '/')) return { id };
        return { id, title: item.title, categoryPath: item.categoryPath, path: item.path };
      } catch { return { id }; }
    }
    async function load() {
      const rows: SavedRow[] = [];
      for (let i = 0; i < ids.length && !controller.signal.aborted; i += 4) {
        rows.push(...await Promise.all(ids.slice(i, i + 4).map(lookup)));
      }
      if (!controller.signal.aborted) setResult({ snapshot, rows });
    }
    void load();
    return () => controller.abort();
  }, [snapshot]);
  if (result.snapshot !== snapshot) return <p role="status">Chargement de tes favoris…</p>;
  if (!result.rows.length) return <p>Tu n’as pas encore de favoris. Ouvre une fiche et choisis « Ajouter aux favoris ».</p>;
  return <>
    {message && <p role="alert">{message}</p>}
    <ul style={{ padding: 0, display: 'grid', gap: '0.75rem', listStyle: 'none' }}>
      {result.rows.map(row => <li key={row.id} style={{ border: '1px solid #DCD0F1', padding: '0.75rem 1rem', borderRadius: 12, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>{row.title ? <><Link href={row.path ?? '/'} prefetch={false}>{row.title}</Link><br /><small>{categories.get(row.categoryPath ?? '')}</small></> : 'Fiche indisponible pour le moment'}</div>
        <button type="button" onClick={async () => setMessage(await setFavorite(row.id, false) ?? '')}
          style={{ minHeight: 44, border: '1px solid #7652CA', borderRadius: 8, padding: '0.25rem 0.65rem', font: 'inherit', cursor: 'pointer', background: 'white' }}
          aria-label={row.title ? 'Retirer « ' + row.title + ' » des favoris' : 'Retirer cette fiche indisponible'}>Retirer</button>
      </li>)}
    </ul>
  </>;
}
