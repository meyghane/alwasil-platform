'use client';

import { useEffect, useId, useState } from 'react';
import { communeQuery, type CommuneOption } from '@/lib/commune-search';

export default function CommunePicker({ selected, onSelect, onClear }: {
 selected: CommuneOption | null;
 onSelect: (option: CommuneOption) => void;
 onClear: () => void;
}) {
 const id = useId();
 const listId = id + '-options';
 const [input, setInput] = useState('');
 const [result, setResult] = useState<{ query: string; options: CommuneOption[] | null } | null>(null);
 const [open, setOpen] = useState(false);
 const [active, setActive] = useState(-1);
 const query = communeQuery(input);
 const visible = Boolean(open && !selected && query);
 const current = result?.query === query ? result : null;
 const options = current?.options ?? [];

 useEffect(() => {
  if (!query || !visible) return;
  const controller = new AbortController();
  const timer = window.setTimeout(async () => {
   try {
    const response = await fetch('/api/communes?q=' + encodeURIComponent(query), { signal: controller.signal });
    const data = response.ok ? await response.json() : null;
    if (!controller.signal.aborted) setResult({ query, options: Array.isArray(data) ? data : null });
   } catch {
    if (!controller.signal.aborted) setResult({ query, options: null });
   }
  }, 250);
  return () => { window.clearTimeout(timer); controller.abort(); };
 }, [query, visible]);

 function choose(option: CommuneOption) {
  setInput('');
  setOpen(false);
  setActive(-1);
  onSelect(option);
 }

 return <div style={{ display: 'grid', gap: '.35rem' }}>
  <label htmlFor={id} style={{ color: '#383044', fontWeight: 700 }}>Chercher autour d’une ville</label>
  <input id={id} value={selected?.label ?? input} type="search" autoComplete="off" maxLength={70}
   placeholder="Ex. Choisy-le-Roi ou 94600" role="combobox" aria-autocomplete="list"
   aria-expanded={visible} aria-controls={visible ? listId : undefined}
   aria-activedescendant={visible && options[active] ? listId + '-' + active : undefined}
   onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
   onChange={event => {
    if (selected) onClear();
    setInput(event.target.value); setResult(null); setActive(-1); setOpen(true);
   }}
   onKeyDown={event => {
    if (event.key === 'Escape') { setOpen(false); setActive(-1); return; }
    if (!selected && query && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
     event.preventDefault(); setOpen(true);
     if (options.length) setActive(index => event.key === 'ArrowDown'
      ? (index + 1) % options.length : index <= 0 ? options.length - 1 : index - 1);
    }
    if (event.key === 'Enter' && visible && options.length) {
     event.preventDefault(); choose(options[active] ?? options[0]);
    }
   }}
   style={{ width: '100%', padding: '.7rem .85rem', border: '1px solid #d6c9f0', borderRadius: 8, background: '#fff', fontSize: '1rem' }} />
  {visible && <div>
   <div id={listId} role="listbox" aria-label="Communes proposées" style={{ display: 'grid', gap: '.2rem' }}>
    {options.map((option, index) => <div key={option.code} role="option" aria-selected={index === active} id={listId + '-' + index}
     onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}
     style={{ cursor: 'pointer', padding: '.65rem .8rem', minHeight: 44, display: 'flex', alignItems: 'center', borderRadius: 6, color: '#383044', background: index === active ? '#f0ebfa' : '#fff' }}>
     {option.label}
    </div>)}
   </div>
   {!options.length && <small role="status">{!current ? 'Recherche des villes…' : current.options === null
    ? 'Les suggestions sont indisponibles. La recherche par nom reste utilisable.'
    : 'Aucune commune trouvée. Essaie un autre nom ou un code postal.'}</small>}
  </div>}
  {selected && <small role="status">Distances depuis le centre de {selected.label}.</small>}
 </div>;
}
