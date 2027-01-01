import type { HajjPackage } from '@/data/hajj';
import type { PublicListingDetail } from './public-listing-details';
import type { MapPin } from '@/components/home/HomeNearbyMap';
import type { NearbyLocations } from './nearby';

export type PublicCatalogSnapshot = {
 version: 2; revision: string; publishedAt: string;
 rawByKey: Record<string, Record<string, unknown>[]>;
 hajjPackages: HajjPackage[];
 detailsById: Record<string, Omit<PublicListingDetail, 'updatedAt' | 'lastVerifiedAt'> & { updatedAt: string | null; lastVerifiedAt: string | null }>;
 homeMapPins: MapPin[];
 nearbyByCategory: Record<string, NearbyLocations>;
 publicItemsById: Record<string, { id: string; title: string; categoryPath: string }>;
};
export type Head = {version:2;sha256:string;publishedAt:string;revision:string;path:string;byteLength:number};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=['event:event','institute:institut','library:librairie','pool:piscine','health:psy','health:hijama','health:medical','health:roqya','justice:legal_resource','solidarity:cagnotte','solidarity:initiative','solidarity:visite_malade','solidarity:voyage_humanitaire','solidarity:association','hajj:agence'];
const MAX_BYTES=24*1024*1024;
export function validHead(value:unknown):value is Head {
 return record(value)&&value.version===2&&typeof value.sha256==='string'&&/^[a-f0-9]{64}$/.test(value.sha256)&&value.path==='snapshots/'+value.sha256+'.json'&&typeof value.revision==='string'&&value.revision.length>0&&typeof value.publishedAt==='string'&&Number.isFinite(Date.parse(value.publishedAt))&&typeof value.byteLength==='number'&&Number.isInteger(value.byteLength)&&value.byteLength>0&&value.byteLength<=MAX_BYTES;
}
export function validatePublicCatalog(value:unknown, head:Head): PublicCatalogSnapshot {
 if(!record(value)||value.version!==2||value.revision!==head.revision||value.publishedAt!==head.publishedAt||!record(value.rawByKey)||!Array.isArray(value.hajjPackages)||!record(value.detailsById)||!Array.isArray(value.homeMapPins)||!record(value.nearbyByCategory)||!record(value.publicItemsById)) throw new Error('Invalid public catalog envelope');
 const groups=value.rawByKey as Record<string,unknown>;
 if(keys.some(key=>!Array.isArray(groups[key]))||Object.entries(groups).some(([key,rows])=>key.startsWith('job:')||!Array.isArray(rows)||rows.some(row=>!record(row)||typeof row.id!=='string'))) throw new Error('Invalid public catalog groups');
 const publicItems=value.publicItemsById as Record<string,unknown>;
 for(const [id,item] of Object.entries(publicItems)) if(!record(item)||item.id!==id||typeof item.title!=='string'||typeof item.categoryPath!=='string'||!/^\/(events|education|lieux-priere|librairies|solidarity|piscines|hajj|justice|sante)$/.test(item.categoryPath)) throw new Error('Invalid public item');
 for(const [id,detail] of Object.entries(value.detailsById)) if(!record(detail)||detail.id!==id||typeof detail.title!=='string'||typeof detail.path!=='string'||!detail.path.startsWith('/fiches/'+id+'/')||!Object.hasOwn(publicItems,id)) throw new Error('Invalid public detail');
 for(const rows of Object.values(groups)) for(const row of rows as Record<string,unknown>[]) {
  if(typeof row.id!=='string'||!Object.hasOwn(publicItems,row.id))throw new Error('Public row absent from current item index');
 }
 for(const offer of value.hajjPackages) if(!record(offer)||typeof offer.id!=='string'||!Object.hasOwn(publicItems,offer.id))throw new Error('Public offer absent from current item index');
 for(const pin of value.homeMapPins) if(!record(pin)||typeof pin.itemId!=='string'||!Object.hasOwn(publicItems,pin.itemId))throw new Error('Public map pin absent from current item index');
 for(const points of Object.values(value.nearbyByCategory)) {
  if(!record(points))throw new Error('Invalid public nearby map');
  for(const [id,p] of Object.entries(points))if(!Object.hasOwn(publicItems,id)||!record(p)||typeof p.lat!=='number'||typeof p.lng!=='number'||!Number.isFinite(p.lat)||!Number.isFinite(p.lng)||Math.abs(p.lat)>90||Math.abs(p.lng)>180)throw new Error('Invalid public nearby point');
 }
 return value as unknown as PublicCatalogSnapshot;
}
