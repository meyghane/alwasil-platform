import {Pool} from '@neondatabase/serverless';
import {newsletterService} from '@/lib/newsletter-service.mjs';
import {postgresNewsletterStore} from '@/lib/newsletter-postgres.mjs';
import {lists} from '@/lib/newsletter-model.mjs';

// Staging-only endpoint, never uses DATABASE_URL or the existing catalog DB.
// No live mail, no real email. Activation requires separately reviewed change.
let service: ReturnType<typeof newsletterService> | undefined;
export function getStagingService(){
  if(process.env.VERCEL_ENV==='production'||process.env.NEWSLETTER_STAGING_ENABLED!=='true'||!process.env.NEWSLETTER_STAGING_DATABASE_URL||!process.env.NEWSLETTER_STAGING_SECRET)return null;
  const secret=Buffer.from(process.env.NEWSLETTER_STAGING_SECRET,'base64');
  if(secret.length!==32)return null;
  return service??=newsletterService({store:postgresNewsletterStore(new Pool({connectionString:process.env.NEWSLETTER_STAGING_DATABASE_URL,max:2})),secret});
}
const response=(status:number,message:string)=>Response.json({message},{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
export async function newsletterPost(req:Request,action:'request'|'confirm'|'unsubscribe'){
  let svc: ReturnType<typeof getStagingService>;
  try{svc=getStagingService();}catch{return response(503,'Service de test indisponible.');}
  if(!svc)return response(503,'Les inscriptions à la newsletter ne sont pas encore ouvertes.');
  if(req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return response(403,'Requête non autorisée.');
  try {
    const reader=req.body?.getReader();if(!reader)return response(400,'Requête invalide.');
    const chunks:Uint8Array[]=[];let bytes=0;
    while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2048){await reader.cancel();return response(413,'Requête trop volumineuse.');}chunks.push(value);}
    const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(action==='request'){
      // Public only until verified Pro auth is available; safe synthetic staging.
      if(typeof data?.email!=='string'||!data.email.trim().toLowerCase().endsWith('@example.invalid')||data.checked!==true)return response(400,'Adresse de test et consentement requis.');
      const ok=await svc.request({email:data.email,list:lists.public,verifiedOrganizationId:null,checked:true});
      return response(ok?202:400,ok?'Demande de test reçue. Aucun message réel envoyé.':'Requête invalide.');
    }
    const ok=await svc[action]({id:data?.id,token:data?.token});
    return response(ok?200:400,ok?(action==='confirm'?'Inscription de test confirmée.':'Désabonnement de test enregistré.'):'Lien invalide ou déjà utilisé.');
  } catch {return response(503,'Service de test indisponible.');}
}
