import { answerChat, type ChatRecord } from '@/lib/chat-search';
import { readPublicCatalog } from '@/lib/public-catalog-snapshot';
export async function POST(request:Request){
 return answerChat(request,async()=>{
  const snapshot=await readPublicCatalog();const results=new Map<string,ChatRecord>();
  for(const [key,rows] of Object.entries(snapshot.rawByKey)){
   const [category,subType]=key.split(':');if(category==='job'||category==='hajj')continue;
   for(const raw of rows){const id=String(raw.id);const item=snapshot.publicItemsById[id];if(!item)continue;const detail=snapshot.detailsById[id];
    results.set(id,{id,category,status:'approved',isSpam:false,title:item.title,city:String(raw.city??raw.ville??''),department:String(raw.department??''),dateStart:null,publicPath:detail?.path,metadata:{subType,raw:{type:raw.type,date:raw.date,courses:raw.courses,has_courses:raw.has_courses}}});
   }
  }
  for(const offer of snapshot.hajjPackages){results.set(offer.id,{id:offer.id,category:'hajj',status:'approved',isSpam:false,title:offer.name,city:offer.departCities[0]??null,dateStart:null,metadata:{publicOfferVerified:true}});}
  return [...results.values()];
 });
}
