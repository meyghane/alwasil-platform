import 'server-only';
import { readPublicCatalog } from './public-catalog-snapshot';
import { point, type NearbyLocations } from './nearby';
import type { MapPin } from '@/components/home/HomeNearbyMap';
export async function getHomeMapPins():Promise<MapPin[]>{
 const snapshot=await readPublicCatalog();
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 return snapshot.homeMapPins.filter(pin=>{const detail=snapshot.detailsById[pin.itemId];return Object.hasOwn(snapshot.publicItemsById,pin.itemId)&&(detail?.category!=='event'||((detail.endDate??detail.date??'')>=today));});
}
export async function getNearbyLocations(category:'institute'|'event'|'pool'|'solidarity',ids:string[]):Promise<NearbyLocations>{
 const snapshot=await readPublicCatalog();const points=snapshot.nearbyByCategory[category]??{};const selected:NearbyLocations={};
 for(const id of new Set(ids)){if(!Object.hasOwn(snapshot.publicItemsById,id)||!Object.hasOwn(points,id))continue;const p=point(points[id].lat,points[id].lng);if(p)selected[id]=p;}
 return selected;
}
