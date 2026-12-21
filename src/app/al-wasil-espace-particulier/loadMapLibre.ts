'use client';
import 'maplibre-gl/dist/maplibre-gl.css';

export async function loadMapLibre(): Promise<unknown> {
 return import('maplibre-gl');
}
