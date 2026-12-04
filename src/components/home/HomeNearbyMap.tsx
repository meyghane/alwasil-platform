'use client';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { distanceKm, point, type GeoPoint, type NearbyRadius } from '@/lib/nearby';
import styles from './homeNearbyMap.module.css';

const groups = {
 mosques: ['Mosquées', '#6840B7'], education: ['Apprentissage', '#AD398D'], events: ['Événements', '#B34320'],
 pools: ['Piscines', '#1A64AE'], maraudes: ['Maraudes', '#BE283C'], associations: ['Associations', '#007555'],
 libraries: ['Librairies', '#825621'], health: ['Santé', '#00636C'], justice: ['Accès au droit', '#414F69'],
} as const;
export type MapCategory = keyof typeof groups;
export type MapPin = GeoPoint & { id: string; itemId: string; kind: MapCategory; path: string; title: string; city: string; address: string; note: string };
const ids = Object.keys(groups) as MapCategory[];
const TILE = 256;
const rad = Math.PI / 180;
const world = (z: number) => TILE * 2 ** z;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
function project(p: GeoPoint, z: number) {
 const s = world(z), lat = clamp(p.lat, -85.051, 85.051) * rad;
 return { x: (p.lng + 180) / 360 * s, y: (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * s };
}
function unproject(x: number, y: number, z: number): GeoPoint {
 const s = world(z);
 return { lng: ((x / s * 360 + 360) % 360) - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, s) / s))) / rad };
}
function border(p: GeoPoint, km: number, z: number) {
 const lat = p.lat * rad, lng = p.lng * rad, d = km / 6371.0088;
 return Array.from({ length: 64 }, (_, i) => {
  const b = i * 2 * Math.PI / 64;
  const lat2 = Math.asin(Math.sin(lat) * Math.cos(d) + Math.cos(lat) * Math.sin(d) * Math.cos(b));
  const lng2 = lng + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat), Math.cos(d) - Math.sin(lat) * Math.sin(lat2));
  return project({ lat: lat2 / rad, lng: lng2 / rad }, z);
 });
}
function fitPlaces(places: MapPin[], box: { w: number; h: number }) {
 if (!places.length) return { center: { lat: 46.6, lng: 2.4 }, zoom: 6 };
 const pixels = places.map(p => project(p, 0));
 const xs = pixels.map(p => p.x).sort((a,b) => a-b), ys = pixels.map(p => p.y);
 // Find the narrowest longitude window, including points across the date line.
 let edge = 0, gap = -1;
 for (let i=0; i<xs.length; i++) {
  const following = i+1 < xs.length ? xs[i+1] : xs[0] + TILE;
  if (following-xs[i] > gap) { gap=following-xs[i]; edge=following; }
 }
 const width=Math.max(0,TILE-gap), maxY=Math.max(...ys), minY=Math.min(...ys);
 const z = clamp(Math.floor(Math.log2(Math.min(
  Math.max(100,box.w-112) / Math.max(.001,width),
  Math.max(100,box.h-112) / Math.max(.001,maxY-minY)
 ))), 1, 13);
 return { center: unproject(edge+width/2,(minY+maxY)/2,0), zoom:z };
}

function displayDistance(km: number) {
 return km < 0.1 ? 'À moins de 100 m' : 'À ' + new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(km) + ' km';
}

export default function HomeNearbyMap({ pins }: { pins: MapPin[] }) {
 const [loaded, setLoaded] = useState(false);
 const [touchPan, setTouchPan] = useState(false);
 const [selectedKinds, setKinds] = useState<MapCategory[]>(ids);
 const [selectedId, setSelectedId] = useState<string>();
 const [origin, setOrigin] = useState<GeoPoint | null>(null);
 const [radius, setRadius] = useState<NearbyRadius>(10);
 const [waiting, setWaiting] = useState(false);
 const [message, setMessage] = useState('');
 const [view, setView] = useState<{ center: GeoPoint; zoom: number } | null>(null);
 const [box, setBox] = useState({ w: 600, h: 460 });
 const mapRef = useRef<HTMLDivElement>(null);
 const req = useRef(0);
 const drag = useRef<{ id: number; x: number; y: number; cx: number; cy: number } | null>(null);
 const validPins = useMemo(() => pins.filter(p => point(p.lat,p.lng)), [pins]);
 const visible = useMemo(() => validPins.filter(p => selectedKinds.includes(p.kind)), [validPins, selectedKinds]);
 const selection = visible.find(p => p.id === selectedId);
 const nearCount = origin ? visible.filter(p => distanceKm(origin, p) <= radius).length : 0;
 const counts = useMemo(() => Object.fromEntries(ids.map(id => [id, validPins.filter(p => p.kind === id).length])), [validPins]);
 const fit = useMemo(() => fitPlaces(visible,box),[visible,box]);
 const { center, zoom } = view ?? fit;
 const c = project(center, zoom);
 const left = c.x - box.w / 2, top = c.y - box.h / 2;
 const xy = (p: GeoPoint) => {
  const projected = project(p, zoom), s = world(zoom);
  const x = c.x + ((((projected.x - c.x + s / 2) % s) + s) % s) - s / 2;
  return {x: x - left, y: projected.y - top};
 };
 const tiles = [];
 if (loaded) {
  const n = 2 ** zoom;
  for (let x = Math.floor(left / TILE); x < Math.ceil((left + box.w) / TILE); x++) {
   for (let y = Math.max(0, Math.floor(top / TILE)); y < Math.min(n, Math.ceil((top + box.h) / TILE)); y++) {
    tiles.push({ x, y, tx: ((x % n) + n) % n });
   }
  }
 }
 const circlePoints = origin ? border(origin, radius, zoom).map(p => {
  const s = world(zoom);
  const x = c.x + ((((p.x - c.x + s / 2) % s) + s) % s) - s / 2;
  return (x - left) + ',' + (p.y - top);
 }).join(' ') : '';
 const here = origin ? xy(origin) : null;

 useEffect(() => {
  const el = mapRef.current;
  if (!el) return;
  const observer = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
  observer.observe(el);
  return () => observer.disconnect();
 }, []);

 function locate() {
  setMessage('');
  if (!navigator.geolocation) { setMessage('La géolocalisation est indisponible sur ce navigateur.'); return; }
  setWaiting(true);
  const attempt = ++req.current;
  navigator.geolocation.getCurrentPosition(({coords}) => {
   if (attempt !== req.current) return;
   setWaiting(false);
   const p = point(coords.latitude, coords.longitude);
   if (!p) { setMessage('Position indisponible.'); return; }
   setOrigin(p); setView({ center:p, zoom:radius === 20 ? 10 : radius === 10 ? 11 : 12 });
  }, error => {
   if (attempt !== req.current) return;
   setWaiting(false); setMessage(error.code === 1 ? 'Position non autorisée. Tu peux toujours déplacer la carte.' : 'Position indisponible. Tu peux toujours déplacer la carte.');
  }, { timeout: 10000, maximumAge: 60000 });
 }
 function chooseRadius(km: NearbyRadius) {
  setRadius(km);
  if (origin) setView({ center:origin, zoom:km === 20 ? 10 : km === 10 ? 11 : 12 });
 }
 function toggleKind(kind: MapCategory) {
  setKinds(values => values.includes(kind) ? values.filter(k => k !== kind) : [...values, kind]);
  if (!origin) setView(null);
 }
 function select(pin: MapPin, pan = false) {
  setSelectedId(pin.id);
  if (pan) setView({ center:pin, zoom:Math.max(zoom, 12) });
 }
 function changeZoom(delta: number) {
  const nextZoom = clamp(zoom + delta, 1, 18);
  if (nextZoom !== zoom) setView({ center, zoom: nextZoom });
 }
 function navigate(e: KeyboardEvent<HTMLDivElement>) {
  if (e.currentTarget !== e.target) return;
  if (e.key === 'Escape' && touchPan) {
   e.preventDefault(); setTouchPan(false); return;
  }
  if (e.key === '+' || e.key === '=' || e.key === '-') {
   e.preventDefault(); changeZoom(e.key === '-' ? -1 : 1); return;
  }
  const dx = e.key === 'ArrowLeft' ? -80 : e.key === 'ArrowRight' ? 80 : 0;
  const dy = e.key === 'ArrowUp' ? -80 : e.key === 'ArrowDown' ? 80 : 0;
  if (dx || dy) {
   e.preventDefault();
   setView({ zoom, center:unproject(c.x+dx,c.y+dy,zoom) });
  }
 }
 function start(e: PointerEvent<HTMLDivElement>) {
  if (!e.isPrimary || e.button !== 0 || (e.pointerType === 'touch' && !touchPan) || (e.target as Element).closest('button,a')) return;
  drag.current = { id:e.pointerId, x:e.clientX, y:e.clientY, cx:c.x, cy:c.y };
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function move(e: PointerEvent<HTMLDivElement>) {
  const d = drag.current;
  if (d?.id === e.pointerId) setView({ zoom, center:unproject(d.cx - (e.clientX - d.x), d.cy - (e.clientY - d.y), zoom) });
 }

 const overlap = new Map<string, number>();
 return <section className={styles.section} aria-labelledby="nearby-map-title" id="autour-de-moi">
  <header className={styles.heading}>
   <p className={styles.label}>Qu’est-ce qu’il y a autour de moi ?</p>
   <h2 id="nearby-map-title">Les bonnes adresses,<br /><mark>juste à côté.</mark></h2>
   <p>Choisis les catégories qui t’intéressent. Seules les adresses exactes déjà vérifiées apparaissent sur cette carte.</p>
   <p id="manual-map-help">Pas besoin d’activer ta position : fais glisser la carte à la souris ou utilise les flèches du clavier. Sur mobile, touche « Déplacer la carte », puis fais-la glisser. Les boutons + et − permettent de zoomer.</p>
  </header>
  <div className={styles.layout}>
   <fieldset className={styles.filters}>
    <legend>Afficher sur la carte</legend>
    {ids.map(kind => <label key={kind}><input type="checkbox" checked={selectedKinds.includes(kind)} onChange={() => toggleKind(kind)} /> <i style={{ background: groups[kind][1] }} /> <span>{groups[kind][0]}</span><small>{counts[kind]}</small></label>)}
    <p>{new Set(validPins.map(pin => pin.itemId)).size} fiches géolocalisées pour le moment.</p>
    <div className={styles.radii} role="group" aria-label="Rayon autour de moi">
     {([5,10,20] as const).map(km => <button key={km} type="button" aria-pressed={km === radius} onClick={() => chooseRadius(km)}>{km} km</button>)}
    </div>
    <button className={styles.dark} type="button" disabled={waiting} onClick={locate}>{waiting ? 'Recherche…' : 'Me géolocaliser'}</button>
    {(origin || waiting) && <button className={styles.clear} type="button" onClick={() => { req.current++; setWaiting(false); setOrigin(null); setView(null); }}>Retirer ma position</button>}
    {message && <small role="status">{message}</small>}
    {origin && <small aria-live="polite">{nearCount} dans le rayon · {visible.length-nearCount} au-delà. À vol d’oiseau.</small>}
    <p>Ta position n’est pas enregistrée par Al-Wasil. Si tu actives le fond OpenStreetMap, il reçoit les zones affichées.</p>
   </fieldset>
   <div ref={mapRef} className={styles.map} data-map-loaded={loaded} tabIndex={0} role="region" aria-label="Carte interactive des adresses Al-Wasil" aria-describedby="manual-map-help"
     style={{ touchAction: touchPan ? 'none' : 'pan-y pinch-zoom' }} onKeyDown={navigate}
     onPointerDown={start} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
     {!loaded && <div className={styles.schematic} aria-hidden="true" />}
     {tiles.map(t => <img key={zoom+'/'+t.x+'/'+t.y} className={styles.tile} alt="" draggable={false} width="256" height="256" src={`https://tile.openstreetmap.org/${zoom}/${t.tx}/${t.y}.png`} style={{ left: t.x*TILE-left, top: t.y*TILE-top }} />)}
     {here && <svg className={styles.overlay} width={box.w} height={box.h} aria-hidden="true"><polygon points={circlePoints} fill="#6840B720" stroke="#5734a2" strokeWidth="2"/><circle cx={here.x} cy={here.y} r="7" fill="#135cc2" stroke="white" strokeWidth="3" /></svg>}
     {visible.map(pin => {
      const o = xy(pin);
      if (o.x < -18 || o.y < -18 || o.x > box.w+18 || o.y > box.h+18) return null;
      const key = Math.round(o.x / 25) + ':' + Math.round(o.y / 25);
      const n = overlap.get(key) ?? 0; overlap.set(key,n+1);
      const km = origin ? distanceKm(origin,pin) : undefined;
      const color = groups[pin.kind][1];
      const square = pin.kind === 'education';
      const angle = n * 2.39996323;
      const fan = n ? Math.min(42, 17 * Math.sqrt(n)) : 0;
      return <button key={pin.id} type="button" className={styles.pin} data-pin-kind={pin.kind} aria-label={pin.title + ' · ' + groups[pin.kind][0]} aria-pressed={selection?.id === pin.id} title={pin.title}
        onClick={() => select(pin)} style={{left:clamp(o.x+Math.cos(angle)*fan,14,box.w-14),top:clamp(o.y+Math.sin(angle)*fan,14,box.h-14),background:color,opacity:km!==undefined && km>radius ? .45 : 1}}><span>{square ? 'A' : groups[pin.kind][0].slice(0,1)}</span></button>;
     })}
     <div className={styles.zoom} aria-label="Zoom de la carte">
      <button type="button" aria-label="Zoom avant" disabled={zoom>=18} onClick={() => changeZoom(1)}>+</button>
      <button type="button" aria-label="Zoom arrière" disabled={zoom<=1} onClick={() => changeZoom(-1)}>−</button>
     </div>
     <div role="group" aria-label="Navigation manuelle de la carte" style={{position:'absolute',top:10,right:10,zIndex:4,display:'flex',justifyContent:'flex-end',gap:6,flexWrap:'wrap',maxWidth:'calc(100% - 60px)'}}>
      <button type="button" className={styles.dark} aria-pressed={touchPan} onClick={() => setTouchPan(active => !active)}>{touchPan ? 'Reprendre le défilement' : 'Déplacer la carte'}</button>
      <button type="button" className={styles.dark} onClick={() => setView(null)}>Voir toutes les adresses</button>
     </div>
     {!loaded && <div className={styles.layerSwitch} style={{ bottom: 26 }}><span>Repères sans fond de carte</span><button type="button" className={styles.dark} onClick={() => setLoaded(true)}>Afficher le fond OpenStreetMap</button></div>}
     <a className={styles.attribution} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
   </div>
   <aside className={styles.results} aria-label="Aperçu de la fiche">
    <article className={styles.card}>
     {selection ? <>
      <small style={{color:groups[selection.kind][1]}}>{groups[selection.kind][0]}</small>
      <h3>{selection.title}</h3>
      <p>{selection.address}{selection.city && !selection.address.toLocaleLowerCase('fr').includes(selection.city.toLocaleLowerCase('fr')) ? ', '+selection.city : ''}</p>
      {selection.note && <p>{selection.note}</p>}
      {origin && <p><strong>{displayDistance(distanceKm(origin,selection))}</strong> · {distanceKm(origin,selection)<=radius ? 'dans le rayon' : 'hors du rayon'}</p>}
      <a className={styles.dark} href={selection.path}>{selection.kind === 'education' ? 'Voir l’apprentissage' : selection.kind === 'mosques' ? 'Voir les lieux de prière' : 'Consulter sur Al-Wasil'}</a>
     </> : <><h3>Choisis une adresse</h3><p>Sélectionne un point sur la carte ou un lieu dans la liste pour afficher sa fiche.</p></>}
    </article>
    <div className={styles.list} aria-label="Adresses affichées">
     {!visible.length && <p>Aucune adresse dans les catégories sélectionnées.</p>}
     {(origin ? [...visible].sort((a,b) => distanceKm(origin,a)-distanceKm(origin,b)) : visible).map(pin => <button type="button" key={pin.id} aria-pressed={selection?.id===pin.id} onClick={() => select(pin,true)}><i style={{background:groups[pin.kind][1]}} /> <span>{pin.title}<small>{groups[pin.kind][0]}{origin ? ' · '+displayDistance(distanceKm(origin,pin)) : ''}</small></span></button>)}
    </div>
   </aside>
  </div>
 </section>;
}
