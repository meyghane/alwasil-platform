'use client';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { distanceKm, point, type GeoPoint, type NearbyRadius } from '@/lib/nearby';
import styles from './homeNearbyMap.module.css';
import { loadMapLibre } from './loadMapLibre';
import { TILE, world, clamp, project, unproject, border, localView, zoomBetween, touchFrame, type ScreenPoint, type View } from './mapCamera';

type MapCamera = { center: [number, number]; zoom: number };
type Basemap = { resize(): void; jumpTo(camera: MapCamera): void; once(event: string, handler: () => void): void; getCanvas(): HTMLCanvasElement; remove(): void };
type BasemapConstructor = new (options: MapCamera & Record<string, unknown>) => Basemap;

const groups = {
 mosques: ['Mosquées', '#6840B7'], education: ['Apprentissage', '#AD398D'], events: ['Événements', '#B34320'],
 pools: ['Piscines', '#1A64AE'], maraudes: ['Maraudes', '#BE283C'], associations: ['Associations', '#007555'],
 libraries: ['Librairies', '#825621'], health: ['Santé', '#00636C'], justice: ['Accès au droit', '#414F69'],
} as const;
export type MapCategory = keyof typeof groups;
export type MapPin = GeoPoint & { id: string; itemId: string; kind: MapCategory; path: string; title: string; city: string; address: string; note: string };
const ids = Object.keys(groups) as MapCategory[];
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

export default function HomeNearbyMap({ pins, eventsPreview = false, onVisibleItemIds }: { pins: MapPin[]; eventsPreview?: boolean; onVisibleItemIds?: (ids: string[]) => void }) {
 const [background, setBackground] = useState(true);
 const [readyToLoad, setReadyToLoad] = useState(false);
 const [tileError, setTileError] = useState(false);
 const [basemapReady, setBasemapReady] = useState(false);
 const loaded = background && readyToLoad;
 const [touchPan, setTouchPan] = useState(true);
 const [selectedKinds, setKinds] = useState<MapCategory[]>(ids);
 const [selectedId, setSelectedId] = useState<string>();
 const [origin, setOrigin] = useState<GeoPoint | null>(null);
 const [radius, setRadius] = useState<NearbyRadius>(10);
 const [waiting, setWaiting] = useState(false);
 const [message, setMessage] = useState('');
 const [view, setView] = useState<View | null>(null);
 const [box, setBox] = useState({ w: 600, h: 460 });
 const mapRef = useRef<HTMLDivElement>(null);
 const basemapRef = useRef<HTMLDivElement>(null);
 const basemap = useRef<Basemap | null>(null);
 const req = useRef(0);
 const wheelPinch = useRef({ delta: 0, at: 0 });
 const drag = useRef<{ id: number; x: number; y: number; cx: number; cy: number } | null>(null);
 const touches = useRef(new Map<number, ScreenPoint>());
 const touchBase = useRef<{ view: View; frame: NonNullable<ReturnType<typeof touchFrame>> } | null>(null);
 const wantedRadius = useRef<NearbyRadius>(10);
 const size = useRef(box);
 size.current = box;
 const validPins = useMemo(() => pins.filter(p => (!eventsPreview || p.kind === 'events') && point(p.lat,p.lng)), [pins,eventsPreview]);
 const visible = useMemo(() => validPins.filter(p => selectedKinds.includes(p.kind) && (!eventsPreview || !origin || distanceKm(origin,p) <= radius)), [validPins, selectedKinds, eventsPreview, origin, radius]);
 useEffect(() => { if (onVisibleItemIds) onVisibleItemIds(visible.map(pin => pin.itemId)); }, [visible, onVisibleItemIds]);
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
 const circlePoints = origin ? border(origin, radius, zoom).map(p => {
  const s = world(zoom);
  const x = c.x + ((((p.x - c.x + s / 2) % s) + s) % s) - s / 2;
  return (x - left) + ',' + (p.y - top);
 }).join(' ') : '';
 const here = origin ? xy(origin) : null;
 const camera = useRef<View>({ center, zoom });
 camera.current = { center, zoom };

 useEffect(() => {
  const map = basemap.current;
  if (map) {
   map.resize();
   // MapLibre uses 512px for zoom level zero, while the markers use 256px.
   map.jumpTo({ center: [center.lng, clamp(center.lat, -85.051, 85.051)], zoom: zoom - 1 });
  }
 }, [center, zoom, box]);

 useEffect(() => {
  const host = basemapRef.current;
  if (!loaded || !host) return;
  let cancelled = false;
  let map: Basemap | null = null;
  const timeout = window.setTimeout(() => { if (!cancelled) setTileError(true); }, 12000);
  loadMapLibre().then(library => {
   const Map = (library as { Map: BasemapConstructor }).Map;
   if (cancelled) return;
   const initial = camera.current;
   map = new Map({
    container: host, style: 'https://tiles.openfreemap.org/styles/positron',
    center: [initial.center.lng, clamp(initial.center.lat, -85.051, 85.051)],
    zoom: initial.zoom - 1, minZoom: 0, maxZoom: 17,
    interactive: false, attributionControl: false, pitch: 0, bearing: 0,
    fadeDuration: 0, renderWorldCopies: true,
   });
   map.getCanvas().tabIndex = -1;
   basemap.current = map;
   map.once('load', () => {
    if (cancelled) return;
    clearTimeout(timeout);
    setTileError(false);
    setBasemapReady(true);
   });
  }).catch(() => {
   if (!cancelled) { clearTimeout(timeout); setTileError(true); }
  });
  return () => {
   cancelled = true;
   clearTimeout(timeout);
   basemap.current = null;
   map?.remove();
  };
 }, [loaded]);

 useEffect(() => {
  const el = mapRef.current;
  if (!el) return;
  if (!('IntersectionObserver' in window)) { setReadyToLoad(true); return; }
  const intersection = new IntersectionObserver(([entry]) => {
   if (entry.isIntersecting) { setReadyToLoad(true); intersection.disconnect(); }
  });
  intersection.observe(el);
  return () => intersection.disconnect();
 }, []);

 useEffect(() => {
  const el = mapRef.current;
  if (!el) return;
  let webkitScale: number | null = null;
  let webkitAt = 0;
  function zoomAt(step: number, x: number, y: number) {
   const bounds = el!.getBoundingClientRect();
   const ox = Number.isFinite(x) ? x - bounds.left - box.w / 2 : 0;
   const oy = Number.isFinite(y) ? y - bounds.top - box.h / 2 : 0;
   setView(current => {
    const start = current ?? fit;
    const target = clamp(start.zoom + step, 1, 18);
    if (target === start.zoom) return current;
    return zoomBetween(start, {x:ox,y:oy}, {x:ox,y:oy}, step);
   });
  }
  function onPinch(event: WheelEvent) {
   if (!event.ctrlKey || !event.cancelable || event.deltaY === 0) return;
   event.preventDefault();
   const now = event.timeStamp;
   if (webkitScale !== null && now - webkitAt < 500) return;
   const pending = wheelPinch.current;
   if (now - pending.at > 220) pending.delta = 0;
   pending.at = now;
   pending.delta += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.h : 1);
   if (Math.abs(pending.delta) < 70) return;
   const step = pending.delta < 0 ? 1 : -1;
   pending.delta %= 70;
   zoomAt(step, event.clientX, event.clientY);
  }
  function onWebKitStart(event: Event) {
   if (!event.cancelable) return;
   event.preventDefault();
   if (touches.current.size) return;
   webkitScale = 1;
   webkitAt = event.timeStamp;
  }
  function onWebKitChange(event: Event) {
   if (!event.cancelable) return;
   if (touches.current.size) { event.preventDefault(); return; }
   if (webkitScale === null) return;
   event.preventDefault();
   webkitAt = event.timeStamp;
   const gesture = event as Event & {scale?:number;clientX?:number;clientY?:number};
   if (!gesture.scale || gesture.scale <= 0) return;
   const amount = Math.log2(gesture.scale / webkitScale);
   if (Math.abs(amount) < .36) return;
   webkitScale = gesture.scale;
   zoomAt(amount > 0 ? 1 : -1, gesture.clientX ?? NaN, gesture.clientY ?? NaN);
  }
  function onWebKitEnd() { webkitScale = null; }
  el.addEventListener('wheel', onPinch, { passive: false });
  el.addEventListener('gesturestart', onWebKitStart, { passive: false });
  el.addEventListener('gesturechange', onWebKitChange, { passive: false });
  el.addEventListener('gestureend', onWebKitEnd);
  return () => {
   el.removeEventListener('wheel', onPinch);
   el.removeEventListener('gesturestart', onWebKitStart);
   el.removeEventListener('gesturechange', onWebKitChange);
   el.removeEventListener('gestureend', onWebKitEnd);
  };
 }, [box, fit]);

 useEffect(() => {
  const el = mapRef.current;
  if (!el) return;
  if (typeof ResizeObserver !== 'function') { setBox({w:el.clientWidth,h:el.clientHeight}); return; }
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
   setOrigin(p); setView(localView(p, wantedRadius.current, size.current));
   if (window.matchMedia('(max-width: 600px)').matches) mapRef.current?.scrollIntoView({block:'nearest'});
  }, error => {
   if (attempt !== req.current) return;
   setWaiting(false); setMessage(error.code === 1 ? 'Position non autorisée. Tu peux toujours déplacer la carte.' : 'Position indisponible. Tu peux toujours déplacer la carte.');
  }, { timeout: 10000, maximumAge: 60000 });
 }
 function chooseRadius(km: NearbyRadius) {
  wantedRadius.current = km;
  setRadius(km);
  if (origin) {
   setView(localView(origin, km, size.current));
   if (window.matchMedia('(max-width: 600px)').matches) mapRef.current?.scrollIntoView({block:'nearest'});
  }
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
 function resetTouchBase() {
  const frame = touchFrame([...touches.current.values()]);
  touchBase.current = frame ? {view:camera.current,frame} : null;
 }
 function touchOffset(e: PointerEvent<HTMLDivElement>) {
  const bounds = e.currentTarget.getBoundingClientRect();
  return {x:e.clientX-bounds.left-bounds.width/2,y:e.clientY-bounds.top-bounds.height/2};
 }
 function stop(e: PointerEvent<HTMLDivElement>) {
  if (touches.current.delete(e.pointerId)) resetTouchBase();
  if (drag.current?.id === e.pointerId) drag.current = null;
 }
 function start(e: PointerEvent<HTMLDivElement>) {
  if ((e.target as Element).closest('button,a')) return;
  if (e.pointerType === 'touch') {
   if (!touchPan || touches.current.size >= 2) return;
   touches.current.set(e.pointerId, touchOffset(e));
   resetTouchBase();
   e.currentTarget.setPointerCapture(e.pointerId);
   return;
  }
  if (!e.isPrimary || e.button !== 0) return;
  drag.current = { id:e.pointerId, x:e.clientX, y:e.clientY, cx:c.x, cy:c.y };
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function move(e: PointerEvent<HTMLDivElement>) {
  if (touches.current.has(e.pointerId) && touchBase.current) {
   touches.current.set(e.pointerId,touchOffset(e));
   const start = touchBase.current, end = touchFrame([...touches.current.values()]);
   if (!end) return;
   const step = start.frame.span > 0 && end.span > 0 ? Math.log2(end.span/start.frame.span) : 0;
   const next = zoomBetween(start.view,start.frame.offset,end.offset,step);
   camera.current = next;
   setView(next);
   return;
  }
  const d = drag.current;
  if (d?.id === e.pointerId) setView({ zoom, center:unproject(d.cx - (e.clientX - d.x), d.cy - (e.clientY - d.y), zoom) });
 }

 const overlap = new Map<string, number>();
 return <section className={styles.section} aria-labelledby="nearby-map-title" id="autour-de-moi" data-aw-section="nearby_map" data-events-preview={eventsPreview || undefined}>
  <header className={styles.heading}>
   <h2 id="nearby-map-title" className={styles.chapter}>Autour de moi</h2>
   <div className={styles.intro}>
    <p id="manual-map-help">{eventsPreview ? <><mark>Événements uniquement</mark> Repères fictifs pour tester la carte. Position facultative.</> : <><mark>Adresses vérifiées</mark> Mosquées, cours, événements et plus. Position facultative.</>}</p>
    <a className={styles.filterJump} href="#nearby-map-filters">Voir les filtres</a>
   </div>
  </header>
  <div className={styles.layout}>
   <div ref={mapRef} className={styles.map} data-map-loaded={basemapReady && background} tabIndex={0} role="region" aria-label="Carte interactive des adresses Al-Wasil" aria-describedby="manual-map-help"
     style={{ touchAction: touchPan ? 'none' : 'pan-y' }} onKeyDown={navigate}
     onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}>
     <div className={styles.schematic} aria-hidden="true" />
     {loaded && <div ref={basemapRef} aria-hidden="true" style={{position:'absolute',inset:0,pointerEvents:'none',opacity:basemapReady ? 1 : 0}} />}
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
      return <button key={pin.id} type="button" className={styles.pin} data-pin-kind={pin.kind} data-aw-pin={pin.kind} aria-label={pin.title + ' · ' + groups[pin.kind][0]} aria-pressed={selection?.id === pin.id} title={pin.title}
        onClick={() => select(pin)} style={{left:clamp(o.x+Math.cos(angle)*fan,14,box.w-14),top:clamp(o.y+Math.sin(angle)*fan,14,box.h-14),background:color,opacity:km!==undefined && km>radius ? .45 : 1}}><span>{square ? 'A' : groups[pin.kind][0].slice(0,1)}</span></button>;
     })}
     <div className={styles.zoom} aria-label="Zoom de la carte">
      <button type="button" aria-label="Zoom avant" disabled={zoom>=18} onClick={() => changeZoom(1)}>+</button>
      <button type="button" aria-label="Zoom arrière" disabled={zoom<=1} onClick={() => changeZoom(-1)}>−</button>
     </div>
     <div role="group" aria-label="Navigation manuelle de la carte" style={{position:'absolute',top:10,right:10,zIndex:4,display:'flex',justifyContent:'flex-end',gap:6,flexWrap:'wrap',maxWidth:'calc(100% - 60px)'}}>
      <button type="button" className={styles.dark} aria-pressed={touchPan} onClick={() => setTouchPan(active => !active)}>{touchPan ? 'Reprendre le défilement' : 'Déplacer la carte'}</button>
      <button type="button" className={styles.dark} onClick={() => setView(null)}>Recentrer</button>
     </div>
     <div className={styles.layerSwitch} style={{ bottom: 26 }}>
      {!background ? <span>Repères sans fond de carte</span> : tileError ? <span role="status">Une partie du fond n’a pas chargé. Les repères restent visibles.</span> : <span aria-hidden="true" style={{visibility:'hidden'}}>Fond de carte</span>}
      <button type="button" className={styles.dark} aria-pressed={background} onClick={() => { setTileError(false); setBasemapReady(false); setBackground(visible => !visible); }}>{background ? 'Masquer le fond de carte' : 'Afficher le fond OpenFreeMap'}</button>
     </div>
     <div className={styles.attribution} style={{display:'flex',justifyContent:'flex-end',gap:'0 6px',flexWrap:'wrap'}}>
      {background && <><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a><a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a></>}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
     </div>
   </div>
   <fieldset id="nearby-map-filters" tabIndex={-1} className={styles.filters}>
    <legend>Afficher sur la carte</legend>
    {!eventsPreview && ids.map(kind => <label key={kind}><input type="checkbox" checked={selectedKinds.includes(kind)} onChange={() => toggleKind(kind)} /> <i style={{ background: groups[kind][1] }} /> <span>{groups[kind][0]}</span><small>{counts[kind]}</small></label>)}
    <p>{new Set(validPins.map(pin => pin.itemId)).size} {eventsPreview ? "événements de démonstration" : "fiches géolocalisées pour le moment"}.</p>
    <div className={styles.radii} role="group" aria-label="Rayon autour de moi">
     {([5,10,20] as const).map(km => <button key={km} type="button" aria-pressed={km === radius} onClick={() => chooseRadius(km)}>{km} km</button>)}
    </div>
    <button className={styles.dark} type="button" disabled={waiting} onClick={locate}>{waiting ? 'Recherche…' : eventsPreview ? 'Autour de moi' : 'Me géolocaliser'}</button>
    {eventsPreview && <button className={styles.clear} type="button" onClick={() => {
      req.current++; setWaiting(false); setMessage('Point de départ fictif : centre de Paris.');
      const samplePoint = { lat:48.8566, lng:2.3522 };
      setOrigin(samplePoint); setView(localView(samplePoint, wantedRadius.current, size.current));
    }}>Tester depuis Paris sans géolocalisation</button>}
    {(origin || waiting) && <button className={styles.clear} type="button" onClick={() => { req.current++; setWaiting(false); setOrigin(null); setView(null); }}>Retirer ma position</button>}
    {message && <small role="status">{message}</small>}
    {origin && <small aria-live="polite">{nearCount} dans le rayon{!eventsPreview && <> · {visible.length-nearCount} au-delà</>}. À vol d’oiseau.</small>}
    <p>Position non enregistrée. OpenFreeMap reçoit la zone affichée.</p>
    <details className={styles.help}>
     <summary>Aide et confidentialité</summary>
     <p>Sur mobile, fais glisser la carte avec un doigt et pince avec deux doigts pour zoomer. Pour défiler la page depuis la carte, choisis « Reprendre le défilement ». À la souris ou au clavier, utilise le glisser, les flèches ou les boutons de zoom.</p>
     <p>Tu peux masquer le fond de carte avant de te géolocaliser pour ne pas envoyer la zone affichée à OpenFreeMap.</p>
    </details>
   </fieldset>
   <aside className={styles.results} aria-label="Aperçu de la fiche">
    <article className={styles.card}>
     {selection ? <>
      <small style={{color:groups[selection.kind][1]}}>{groups[selection.kind][0]}</small>
      <h3>{selection.title}</h3>
      <p>{selection.address}{selection.city && !selection.address.toLocaleLowerCase('fr').includes(selection.city.toLocaleLowerCase('fr')) ? ', '+selection.city : ''}</p>
      {selection.note && <p>{selection.note}</p>}
      {origin && <p><strong>{displayDistance(distanceKm(origin,selection))}</strong> · {distanceKm(origin,selection)<=radius ? 'dans le rayon' : 'hors du rayon'}</p>}
      {!eventsPreview && <a className={styles.dark} href={selection.path}>{selection.path.startsWith('/fiches/') ? 'Voir la fiche' : 'Consulter sur Al-Wasil'}</a>}
     </> : <><h3>Choisis une adresse</h3><p>Touche un repère pour voir sa fiche.</p></>}
    </article>
    <div className={styles.list} aria-label="Adresses affichées">
     {!visible.length && <p>{eventsPreview ? 'Aucun événement de démonstration dans ce rayon.' : 'Aucune adresse dans les catégories sélectionnées.'}</p>}
     {(origin ? [...visible].sort((a,b) => distanceKm(origin,a)-distanceKm(origin,b)) : visible).map(pin => <button type="button" key={pin.id} aria-pressed={selection?.id===pin.id} data-aw-pin={pin.kind} onClick={() => select(pin,true)}><i style={{background:groups[pin.kind][1]}} /> <span>{pin.title}<small>{groups[pin.kind][0]}{origin ? ' · '+displayDistance(distanceKm(origin,pin)) : ''}</small></span></button>)}
    </div>
   </aside>
  </div>
 </section>;
}
