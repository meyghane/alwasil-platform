import 'server-only';
import type { PublicListingDetail } from './public-listing-details';
import { readPublicCatalog } from './public-catalog-snapshot';
import { selectLearningSessions } from './learning-sessions';
export const PUBLIC_LISTING_UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export type { PublicListingDetail } from './public-listing-details';
type ListingCategory = PublicListingDetail['category'];
function localDate(): string {return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
const hydrate=(row:Awaited<ReturnType<typeof readPublicCatalog>>['detailsById'][string]):PublicListingDetail=>({...row,updatedAt:row.updatedAt?new Date(row.updatedAt):null,lastVerifiedAt:row.lastVerifiedAt?new Date(row.lastVerifiedAt):null});
async function listDetails(){return Object.values((await readPublicCatalog()).detailsById).map(hydrate);}
export async function getPublicListingDetail(id:string):Promise<PublicListingDetail|null>{
 if(!PUBLIC_LISTING_UUID.test(id))return null;
 const row=(await readPublicCatalog()).detailsById[id.toLowerCase()];
 return row?hydrate(row):null;
}
export async function getPublicListingLinks(category:ListingCategory):Promise<Record<string,string>>{
 return Object.fromEntries((await listDetails()).filter(row=>row.category===category).map(({id,path})=>[id,path]));
}
export async function getPublicListingSitemapEntries():Promise<Array<{url:string;lastModified?:Date}>>{
 return (await listDetails()).map(({path,updatedAt})=>({url:'https://al-wasil.fr'+path,...(updatedAt?{lastModified:updatedAt}:{})}));
}
export async function getPublicLearningSessions(organizerId?:string):Promise<PublicListingDetail[]>{
 if(organizerId&&!PUBLIC_LISTING_UUID.test(organizerId))return [];
 return selectLearningSessions((await listDetails()).filter(row=>row.category==='event'),localDate(),organizerId);
}
export async function getPublicListingSearchEntries(){
 return (await listDetails()).map(({title,city,categoryLabel,path})=>({title,context:[categoryLabel,city].filter(Boolean).join(' · '),path}));
}
