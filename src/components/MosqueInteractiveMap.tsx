'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LocateFixed } from 'lucide-react';
import type { Map as LibreMap, Marker as LibreMarker } from 'maplibre-gl';
import { loadMapLibre } from './home/loadMapLibre';
import styles from './LieuxPriereMap.module.css';

export type MosqueMapPoint = { id: string; title: string; lat: number; lng: number };
const FRANCE: [number, number] = [2.4, 46.6];
const FRANCE_ZOOM = 4.6;

export default function MosqueInteractiveMap({ points, renderPreview }: {
  points: MosqueMapPoint[];
  renderPreview: (id: string) => ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LibreMap | null>(null);
  const positionMarker = useRef<LibreMarker | null>(null);
  const markerClass = useRef<typeof LibreMarker | null>(null);
  const elements = useRef(new globalThis.Map<string, HTMLButtonElement>());
  const [selected, setSelected] = useState<string>();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef(0);

  useEffect(() => {
    const target = host.current;
    if (!target) return;
    let cancelled = false;
    let map: LibreMap | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let pinchLast = 1;
    let lastSafari = -Infinity;
    const markers: LibreMarker[] = [];
    const pinElements = elements.current;
    function zoomAt(delta: number, x?: number, y?: number) {
      if (!map || !Number.isFinite(delta)) return;
      const zoom = Math.min(18, Math.max(2, map.getZoom() + delta));
      if (typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y)) {
        const bounds = target!.getBoundingClientRect();
        map.zoomTo(zoom, { duration: 0, around: map.unproject([x - bounds.left, y - bounds.top]) });
      } else {
        map.zoomTo(zoom, { duration: 0 });
      }
    }
    function onWheel(event: WheelEvent) {
      if (!event.ctrlKey || !event.cancelable || event.deltaY === 0 || !map?.isStyleLoaded()) return;
      event.preventDefault();
      if (event.timeStamp - lastSafari < 400) return;
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? target!.clientHeight : 1);
      zoomAt(Math.max(-.6, Math.min(.6, -pixels / 110)), event.clientX, event.clientY);
    }
    function onGestureStart(event: Event) {
      if (!map?.isStyleLoaded() || !event.cancelable) return;
      event.preventDefault(); pinchLast = 1; lastSafari = event.timeStamp;
    }
    function onGestureChange(event: Event) {
      if (!map?.isStyleLoaded() || !event.cancelable) return;
      event.preventDefault();
      const pinch = event as Event & { scale?: number; clientX?: number; clientY?: number };
      if (!pinch.scale || pinch.scale <= 0) return;
      const delta = Math.log2(pinch.scale / pinchLast);
      pinchLast = pinch.scale; lastSafari = event.timeStamp;
      zoomAt(delta, pinch.clientX, pinch.clientY);
    }
    target.addEventListener('wheel', onWheel, { passive: false, capture: true });
    target.addEventListener('gesturestart', onGestureStart, { passive: false });
    target.addEventListener('gesturechange', onGestureChange, { passive: false });

    async function initialize() {
      timeout = setTimeout(() => { if (!cancelled) setFailed(true); }, 14000);
      try {
        const lib = await loadMapLibre() as typeof import('maplibre-gl');
        if (cancelled) return;
        map = new lib.Map({
          container: target!, style: 'https://tiles.openfreemap.org/styles/positron', center: FRANCE,
          zoom: FRANCE_ZOOM, minZoom: 2, maxZoom: 18, scrollZoom: false,
          dragRotate: false, pitchWithRotate: false, cooperativeGestures: true,
          attributionControl: { compact: true },
          locale: { 'CooperativeGesturesHandler.MobileHelp': 'Déplace la carte avec deux doigts' },
        });
        map.touchZoomRotate.disableRotation();
        mapRef.current = map;
        markerClass.current = lib.Marker;
        map.once('load', () => {
          if (cancelled || !map) return;
          clearTimeout(timeout);
          points.forEach(({ id, title, lat, lng }) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = styles.marker;
            button.setAttribute('aria-label', title);
            button.setAttribute('aria-pressed', 'false');
            button.title = title;
            button.textContent = '•';
            button.addEventListener('click', event => { event.stopPropagation(); setSelected(id); });
            pinElements.set(id, button);
            markers.push(new lib.Marker({ element: button }).setLngLat([lng, lat]).addTo(map!));
          });
          setReady(true); setFailed(false);
        });
      } catch {
        if (!cancelled) { clearTimeout(timeout); setFailed(true); }
      }
    }
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { observer?.disconnect(); void initialize(); }
    }, { rootMargin: '250px' }) : null;
    if (observer) observer.observe(target); else void initialize();
    return () => {
      cancelled = true;
      request.current++;
      observer?.disconnect();
      clearTimeout(timeout);
      target.removeEventListener('wheel', onWheel, true);
      target.removeEventListener('gesturestart', onGestureStart);
      target.removeEventListener('gesturechange', onGestureChange);
      markers.forEach(marker => marker.remove());
      pinElements.clear();
      positionMarker.current?.remove(); positionMarker.current = null;
      mapRef.current = null; markerClass.current = null;
      map?.remove();
    };
  }, [points]);

  useEffect(() => {
    for (const [id, node] of elements.current) node.setAttribute('aria-pressed', String(id === selected));
  }, [selected]);

  function locate() {
    if (!ready || !mapRef.current) return;
    if (!navigator.geolocation) { setMessage('Position indisponible sur ce navigateur.'); return; }
    const attempt = ++request.current;
    setLocating(true); setMessage('');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const map = mapRef.current, Marker = markerClass.current;
      if (request.current !== attempt || !map || !Marker) return;
      setLocating(false);
      positionMarker.current?.remove();
      const center: [number, number] = [coords.longitude, coords.latitude];
      positionMarker.current = new Marker({ color: '#155BC5' }).setLngLat(center).addTo(map);
      map.easeTo({ center, zoom: 12 });
    }, error => {
      if (request.current !== attempt) return;
      setLocating(false);
      setMessage(error.code === 1 ? 'Position non autorisée. Tu peux toujours naviguer sur la carte.' : 'Position introuvable. Tu peux toujours naviguer sur la carte.');
    }, { timeout: 10000, maximumAge: 60000 });
  }

  function reset() {
    request.current++;
    setLocating(false); setMessage(''); setSelected(undefined);
    positionMarker.current?.remove(); positionMarker.current = null;
    mapRef.current?.easeTo({ center: FRANCE, zoom: FRANCE_ZOOM });
  }

  return <section className={styles.frame} aria-label="Carte interactive des lieux de prière">
    <div className={styles.mapHeader}>
      <div><strong>Les lieux de prière sur la carte</strong><p>{points.length} lieux géolocalisés · Position facultative</p></div>
      <div className={styles.buttons}>
        <button type="button" disabled={!ready || locating} onClick={locate}><LocateFixed size={16} aria-hidden="true" />{locating ? 'Recherche…' : 'Me localiser'}</button>
        <button type="button" disabled={!ready} onClick={reset}>Recentrer</button>
      </div>
    </div>
    <div className={styles.mapZone}>
      <div ref={host} className={styles.mapHost} data-map-ready={ready} aria-describedby="prayer-map-help" />
      {ready && <div className={styles.controls} role="group" aria-label="Zoom de la carte">
        <button type="button" aria-label="Zoom avant" onClick={() => mapRef.current?.zoomIn()}>+</button>
        <button type="button" aria-label="Zoom arrière" onClick={() => mapRef.current?.zoomOut()}>−</button>
      </div>}
      {!ready && <p className={styles.status} role="status">{failed ? 'Le fond de carte n’a pas chargé. Les fiches restent disponibles ci-dessous.' : 'Chargement de la carte OpenFreeMap…'}</p>}
    </div>
    <p id="prayer-map-help" className={styles.mapHint}>Glisse la carte à la souris ou avec deux doigts sur mobile. Zoome avec + et − ou en pinçant sur la carte. Ta position n’est pas enregistrée ; OpenFreeMap reçoit la zone affichée.</p>
    {message && <p className={styles.mapHint} role="status">{message}</p>}
    {selected && <div className={styles.preview} aria-live="polite">{renderPreview(selected)}</div>}
  </section>;
}
