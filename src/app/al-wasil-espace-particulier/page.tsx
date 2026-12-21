import type { Metadata } from 'next';
import SpacePreview from './SpacePreview';
export const metadata: Metadata = { title:'Mon espace Al-Wasil | Démonstration',description:'Démonstration de l’espace particulier, sans compte ni paiement.',robots:{index:false,follow:false} };
export default function SpaceDemoPage() {
 return <><p role="status" style={{margin:'.6rem auto',padding:'.5rem .85rem',maxWidth:'74rem',fontSize:'.9rem'}}>Démonstration publique : données fictives, aucune inscription réelle, aucun paiement.</p><SpacePreview/></>;
}
