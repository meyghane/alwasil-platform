import Link from 'next/link';
import type { Metadata } from 'next';
import { ExternalLink, Utensils } from 'lucide-react';

export const metadata: Metadata = {
 title: 'Vie pratique : alimentation halal et adresses utiles',
 description: 'Trouve l’annuaire officiel des établissements agréés AVS et les ressources utiles au quotidien.',
 alternates: { canonical: 'https://al-wasil.fr/vie-pratique' },
};

export default function ViePratiquePage() {
 return <main className="container" style={{ maxWidth:'70rem', padding:'clamp(2rem, 5vw, 4rem) 1rem' }}>
   <p style={{color:'#7652CA',fontWeight:700,fontSize:'.8rem',letterSpacing:'.1em',textTransform:'uppercase'}}>Adresses utiles</p>
   <h1 style={{fontSize:'clamp(2rem,5vw,3.8rem)',lineHeight:1.12,margin:'0 0 1rem'}}>Vie <mark>pratique</mark></h1>
   <p style={{maxWidth:'44rem',lineHeight:1.7}}>Retrouve les adresses et ressources pour faciliter la vie au quotidien.</p>
   <div style={{display:'flex',gap:'1rem',flexWrap:'wrap',marginTop:'1.5rem'}}>
    <Link href="/sante">Santé</Link><Link href="/hijabi-friendly">Espace Hijabi friendly</Link><Link href="/justice">Justice &amp; droits</Link><a href="#alimentation">Alimentation halal</a>
   </div>
   <section id="alimentation" aria-labelledby="avs-directory" style={{scrollMarginTop:'8rem',marginTop:'2.5rem',padding:'clamp(1.25rem,3vw,2rem)',background:'#f0ebfa',borderRadius:'1.2rem',color:'#211233'}}>
    <Utensils size={30} aria-hidden="true"/>
    <h2 id="avs-directory" style={{fontSize:'clamp(1.5rem,3vw,2rem)'}}>Alimentation halal : annuaire des établissements agréés AVS</h2>
    <p>Recherche les boucheries, restaurants et fournisseurs par nom, ville ou code postal. Le statut des agréments est tenu par AVS, pas par Al-Wasil.</p>
    <a href="https://avs.fr/etablissements/" target="_blank" rel="noopener noreferrer" style={{display:'inline-flex',alignItems:'center',gap:'.6rem',background:'#ECFF58',color:'#080808',borderRadius:'999px',padding:'.8rem 1.15rem',fontWeight:750,textDecoration:'none'}}>Consulter l’annuaire officiel <ExternalLink size={16} aria-hidden="true"/></a>
    <p style={{fontSize:'.85rem',margin:'1.1rem 0 0'}}>Pour un agrément incertain, <a href="https://avs.fr/contact/" target="_blank" rel="noopener noreferrer">contacte AVS</a>. Al-Wasil ne délivre aucun agrément.</p>
   </section>
   <section aria-labelledby="avs-guides" style={{marginTop:'2.5rem'}}>
    <h2 id="avs-guides">Nos guides sur l’alimentation halal</h2>
    <ul style={{lineHeight:2}}>
      <li><Link href="/blog/boucheries-restaurants-agrees-avs">Boucheries et restaurants agréés AVS : comment les trouver</Link></li>
      <li><Link href="/blog/foie-gras-halal-certification-avs">Foie gras et halal : pourquoi AVS ne le certifie pas ?</Link></li>
    </ul>
   </section>
 </main>
}
