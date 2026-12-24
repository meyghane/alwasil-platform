import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Al-Wasil Pro : paramètres Stripe du pilote',robots:{index:false,follow:false,noarchive:true}};
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/pro-ux-offres-multiples')notFound();
 return <main className="container" style={{maxWidth:'44rem',padding:'2rem 1rem'}}>
  <Link href="/pro/apercu/kidnoor">Retour au dossier institut</Link>
  <h1>Connecter mon Stripe</h1>
  <p><strong>Démo : connexion indisponible.</strong> Aucun compte n’est connecté, aucune donnée bancaire ou pièce d’identité n’est collectée ici.</p>
  <ol><li>Préparer ou associer le compte de l’institut après vérification de son entité et de son pays.</li><li>Continuer sur le parcours hébergé par Stripe lorsque le lien d’onboarding sécurisé est disponible.</li><li>Revenir sur Al-Wasil. La billetterie reste en attente jusqu’à validation de Stripe et de chaque offre.</li></ol>
  <button type="button" disabled style={{background:'#080808',color:'#ffffff',borderRadius:999,padding:12}}>Continuer sur Stripe (démo uniquement)</button>
  <p id="assistance">Besoin de modifier votre fiche ou de faire vérifier le paiement ? <Link href="/contact">Contacter Al-Wasil</Link>.</p>
 </main>;
}
