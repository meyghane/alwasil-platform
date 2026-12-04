export type GeoPoint = { lat: number; lng: number };
export type NearbyLocations = Record<string, GeoPoint>;
export type NearbyRadius = 5 | 10 | 20;

export function point(lat: unknown, lng: unknown): GeoPoint | null {
 if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) ||
     Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
 return { lat, lng };
}

export function distanceKm(a: GeoPoint, b: GeoPoint): number {
 const radians = (deg: number) => deg * Math.PI / 180;
 const sinLat = Math.sin(radians(b.lat - a.lat) / 2);
 const sinLng = Math.sin(radians(b.lng - a.lng) / 2);
 const h = sinLat * sinLat + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * sinLng * sinLng;
 return 12742.0176 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}
