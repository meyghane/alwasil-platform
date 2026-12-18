'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { normalizeSearch, searchEntries, type SearchEntry } from '@/lib/site-search';

type SearchIndex = { entries: SearchEntry[]; partial: boolean };
let memo: { index: SearchIndex; until: number } | undefined;
let pending: Promise<SearchIndex> | undefined;
function loadIndex() {
  if (memo && memo.until > Date.now()) return Promise.resolve(memo.index);
  if (!pending) pending = fetch('/api/public/site-search').then(async response => {
    if (!response.ok) throw new Error('search unavailable');
    const index = await response.json() as SearchIndex;
    memo = { index, until: Date.now() + (index.partial ? 15_000 : 60_000) };
    return index;
  }).finally(() => { pending = undefined; });
  return pending;
}

export default function SiteSearch({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState(false);
  const [index, setIndex] = useState<SearchIndex>();
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const results = normalizeSearch(query).length >= 2;
  const matches = index && results ? searchEntries(index.entries, query) : [];
  function refresh() {
    setError(false);
    void loadIndex().then(setIndex, () => setError(true));
  }
  useEffect(() => { setOpened(false); setQuery(''); }, [pathname]);

  return <div role="search" aria-label="Recherche sur Al-Wasil" style={compact ? { flex: '0 1 clamp(155px, 16vw, 235px)', minWidth: 75, position: 'relative' } : { maxWidth: 850, margin: '0 auto', padding: '0 22px 10px', position: 'relative' }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpened(false); }}
    onKeyDown={event => { if (event.key === 'Escape') { setOpened(false); input.current?.focus(); setOpened(false); } }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #d5d5d5', borderRadius: 24, padding: '0 13px' }}>
      <Search size={18} aria-hidden="true" />
      <input ref={input} type="search" name="site-search" aria-label="Rechercher sur Al-Wasil"
        placeholder={compact ? "Rechercher…" : "Rechercher sur Al-Wasil"} autoComplete="off" maxLength={100} value={query}
        onFocus={() => { setOpened(true); refresh(); }}
        onChange={event => { setQuery(event.target.value); setOpened(true); }}
        style={{ border: 0, background: 'transparent', borderRadius: 24, flex: 1, minWidth: 0, padding: compact ? '7px 2px' : '9px 5px', font: 'inherit', fontSize: compact ? 14 : 16, color: '#080808' }} />
    </div>
    {opened && results && <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: compact ? 'auto' : 22, right: compact ? 0 : 22, width: compact ? 320 : undefined, whiteSpace: 'normal', maxHeight: '50vh', overflowY: 'auto', background: 'white',
      border: '1px solid #ddd', borderRadius: 16, boxShadow: '0 8px 18px #00000012', padding: '8px 12px' }}>
      {matches.length > 0 && <ul aria-label="Résultats de recherche" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {matches.map(result => <li key={result.path}><Link href={result.path} prefetch={false}
          onClick={() => { setOpened(false); setQuery(''); }}
          style={{ display: 'block', padding: '8px 5px', color: '#080808', textDecoration: 'none' }}>
          <strong>{result.title}</strong><small style={{ display: 'block', color: '#555' }}>{result.context}</small>
        </Link></li>)}
      </ul>}
      <p role="status" style={{ fontSize: 13, margin: '4px 5px' }}>
        {error ? 'Recherche temporairement indisponible.' : !index ? 'Recherche en cours…' :
          matches.length === 0 ? (index.partial ? 'Aucun résultat dans le catalogue actuellement disponible.' : 'Aucun résultat.') :
          index.partial ? 'Catalogue partiellement disponible.' : matches.length + (matches.length === 1 ? ' résultat.' : ' résultats affichés.')}
      </p>
    </div>}
  </div>;
}
