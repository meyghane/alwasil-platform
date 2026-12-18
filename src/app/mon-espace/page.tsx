import type { Metadata } from 'next';
import { headers } from 'next/headers';
import SpacePreview from './SpacePreview';
import GoogleAccountControl from './GoogleAccountControl';
import { getPreviewAccountAuth } from '@/lib/account-auth-preview.mjs';
import { verifiedAllowed } from '@/lib/account-auth-options.mjs';
export const dynamic='force-dynamic';
export const metadata: Metadata = { title:'Mon espace | Aperçu',robots:{index:false,follow:false} };
export default async function SpacePreviewPage({searchParams}:{searchParams:Promise<{connexion?:string}>}) {
 const requestHeaders=await headers();
 const host=requestHeaders.get('host');
 const account=getPreviewAccountAuth(host?'https://'+host:'');
 if(!account) return <SpacePreview />;
 let signedIn=false;
 try{
  const {auth,emails}=account;
  const session=await auth.api.getSession({headers:requestHeaders});
  signedIn=verifiedAllowed(session?.user,emails);
 }catch{ return <main><h1>Mon espace</h1><p>Connexion temporairement indisponible.</p></main>; }
 if(!signedIn) {
  const params=await searchParams;
  return <main><h1>Mon espace Al-Wasil</h1><p>Aperçu de test réservé aux comptes autorisés.</p>{params.connexion==='refusee'&&<p role="status">Cette connexion n’a pas abouti. Vérifie que le compte Google choisi est autorisé.</p>}<GoogleAccountControl signedIn={false} /></main>;
 }
 return <><GoogleAccountControl signedIn={true} /><SpacePreview /></>;
}
