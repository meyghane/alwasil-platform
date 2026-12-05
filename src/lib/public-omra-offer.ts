import type { HajjPackage } from '@/data/hajj';

// Explicit, non-identifying public projection. Never spread a DB offer into client props.
export function toPublicOmraOffer(p: HajjPackage) {
  return {
    id: p.id, type: p.type, name: p.name, stars: p.stars, duration: p.duration,
    departCities: p.departCities, price: p.price, priceDouble: p.priceDouble,
    distanceMasjidNabawi: p.distanceMasjidNabawi, distanceMasjidHaram: p.distanceMasjidHaram,
    includes: p.includes, excludes: p.excludes, description: p.description,
    places: p.places, placesRestantes: p.placesRestantes, departure: p.departure,
    featured: p.featured, promo: p.promo, hotelMakkah: p.hotelMakkah, hotelMadinah: p.hotelMadinah, seasonYear: p.seasonYear,
  };
}
export type PublicOmraOffer = ReturnType<typeof toPublicOmraOffer>;
