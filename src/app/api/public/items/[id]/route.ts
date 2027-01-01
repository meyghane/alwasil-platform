import { readPublicCatalog } from '@/lib/public-catalog-snapshot';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9-]{36}$/i.test(id))return Response.json({error:'Introuvable'},{status:404});
 try{const item=(await readPublicCatalog()).publicItemsById[id.toLowerCase()];return item?Response.json(item,{headers:{'Cache-Control':'no-store'}}):Response.json({error:'Introuvable'},{status:404,headers:{'Cache-Control':'no-store'}});}
 catch{return Response.json({error:'Indisponible'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
