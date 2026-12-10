'use client';
import { useMemo, useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { distanceKm, point, type GeoPoint, type NearbyLocations, type NearbyRadius } from '@/lib/nearby';

export function useNearby(locations: NearbyLocations) {
 const [origin, setOrigin] = useState<GeoPoint | null>(null);
 const [radius, setRadius] = useState<NearbyRadius>(10);
 const [pending, setPending] = useState(false);
 const [message, setMessage] = useState('');
 const request = useRef(0);

 const distances = useMemo(() => {
  const byId = new Map<string, number>();
  if (origin) for (const [id, place] of Object.entries(locations)) byId.set(id, distanceKm(origin, place));
  return byId;
 }, [locations, origin]);

 function reset() {
  request.current++;
  setOrigin(null);
  setPending(false);
  setMessage('');
 }

 function selectOrigin(origin: GeoPoint) {
  reset();
  setOrigin(origin);
 }

 function locate(onLocated?: () => void) {
  setMessage('');
  if (!navigator.geolocation) { setMessage('La géolocalisation est indisponible. Tu peux toujours chercher par ville ou département.'); return; }
  const attempt = ++request.current;
  setPending(true);
  navigator.geolocation.getCurrentPosition(({ coords }) => {
   if (attempt !== request.current) return;
   setPending(false);
   const p = point(coords.latitude, coords.longitude);
   if (!p) { setMessage('Position indisponible. Essaie la recherche par ville ou département.'); return; }
   setOrigin(p);
   onLocated?.();
  }, error => {
   if (attempt !== request.current) return;
   setPending(false);
   setMessage(error.code === 1
    ? 'Accès à ta position refusé. Tu peux chercher par ville ou département.'
    : 'Impossible de trouver ta position. Réessaie ou cherche par ville ou département.');
  }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 });
 }

 const distance = (id: string) => distances.get(id);
 const includes = (id: string) => origin === null || (distance(id) ?? Infinity) <= radius;
 const compare = (a: string, b: string) => origin ? (distance(a) ?? Infinity) - (distance(b) ?? Infinity) : 0;
 return { active: origin !== null, radius, setRadius, pending, message, locate, reset, selectOrigin, includes, compare, distance };
}

export default function NearbyFilter({ state, total, mapped, onLocated }: {
 state: ReturnType<typeof useNearby>;
 total: number;
 mapped: number;
 onLocated?: () => void;
}) {
 if (!mapped) return null;
 return (
  <div aria-label="Recherche autour de moi" style={{ display: 'flex', flexDirection: 'column', gap: '.45rem', color: '#383044' }}>
   <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem', alignItems: 'center' }}>
    <button type="button" onClick={() => state.locate(onLocated)} disabled={state.pending} style={{ border: '1px solid #7652ca', color: '#513399', background: '#f5f0ff', borderRadius: 999, padding: '.45rem .8rem', fontWeight: 700, display: 'inline-flex', gap: '.4rem', alignItems: 'center' }}><LocateFixed aria-hidden="true" size={16} />{state.pending ? 'Recherche de ta position…' : 'Autour de moi'}</button>
    <div role="group" aria-label="Distance à vol d’oiseau" style={{ display: 'flex', gap: '.35rem' }}>
     {([5, 10, 20] as const).map(km => <button key={km} type="button" aria-pressed={km === state.radius} onClick={() => state.setRadius(km)} style={{ border: '1px solid #d6c9f0', borderRadius: 999, padding: '.4rem .6rem', background: km === state.radius ? '#5d3bad' : 'white', color: km === state.radius ? 'white' : '#513399' }}>{km} km</button>)}
    </div>
    {(state.active || state.pending) && <button type="button" onClick={state.reset} style={{ border: 0, background: 'transparent', textDecoration: 'underline', color: '#513399' }}>Désactiver</button>}
   </div>
   <small style={{ lineHeight: 1.4 }}>{mapped} fiche{mapped > 1 ? 's' : ''} géolocalisée{mapped > 1 ? 's' : ''} sur {total}. Distance à vol d’oiseau. Ta position reste dans ton navigateur.</small>
   {state.message && <small role="status">{state.message}</small>}
  </div>
 );
}

export function NearbyDistance({ km }: { km: number | undefined }) {
 if (km === undefined) return null;
 return <small style={{ fontWeight: 700, color: '#513399' }}>{km < 0.1 ? 'À moins de 100 m' : `À ${Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(km)} km`}</small>;
}
