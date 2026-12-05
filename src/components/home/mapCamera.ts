import type { GeoPoint } from '../../lib/nearby';
export type View = { center: GeoPoint; zoom: number };
export type ScreenPoint = { x: number; y: number };

export const TILE = 256;
const rad = Math.PI / 180;
export const world = (z: number) => TILE * 2 ** z;
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export function project(p: GeoPoint, z: number) {
 const s = world(z), lat = clamp(p.lat, -85.051, 85.051) * rad;
 return { x: (p.lng + 180) / 360 * s, y: (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * s };
}
export function unproject(x: number, y: number, z: number): GeoPoint {
 const s = world(z);
 return { lng: ((x / s * 360 + 360) % 360) - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, s) / s))) / rad };
}
export function border(p: GeoPoint, km: number, z: number) {
 const lat = p.lat * rad, lng = p.lng * rad, d = km / 6371.0088;
 return Array.from({ length: 64 }, (_, i) => {
  const b = i * 2 * Math.PI / 64;
  const lat2 = Math.asin(Math.sin(lat) * Math.cos(d) + Math.cos(lat) * Math.sin(d) * Math.cos(b));
  const lng2 = lng + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat), Math.cos(d) - Math.sin(lat) * Math.sin(lat2));
  return project({ lat: lat2 / rad, lng: lng2 / rad }, z);
 });
}

export function localView(center: GeoPoint, radius: number, box: { w: number; h: number }): View {
 const middle = project(center, 0), s = world(0);
 let width = 0, height = 0;
 for (const p of border(center, radius, 0)) {
  const dx = ((((p.x - middle.x + s / 2) % s) + s) % s) - s / 2;
  width = Math.max(width, 2 * Math.abs(dx));
  height = Math.max(height, 2 * Math.abs(p.y - middle.y));
 }
 const scale = Math.min(Math.max(1, box.w - 88) / Math.max(.001, width), Math.max(1, box.h - 88) / Math.max(.001, height));
 return {center, zoom:clamp(Math.log2(scale),1,18)};
}

export function zoomBetween(view: View, before: ScreenPoint, after: ScreenPoint, step: number): View {
 const zoom = clamp(view.zoom + step, 1, 18);
 const center = project(view.center, view.zoom), scale = 2 ** (zoom - view.zoom);
 return {zoom, center:unproject((center.x + before.x) * scale - after.x, (center.y + before.y) * scale - after.y, zoom)};
}

export function touchFrame(points: ScreenPoint[]) {
 const [a,b] = points;
 if (!a) return null;
 if (!b) return {offset:a, span:0};
 return {offset:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}, span:Math.hypot(a.x-b.x,a.y-b.y)};
}
