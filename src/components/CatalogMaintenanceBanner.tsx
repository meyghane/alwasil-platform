'use client';
import { usePathname } from 'next/navigation';

export default function CatalogMaintenanceBanner(){
 const pathname=usePathname();
 if(pathname==='/pro/apercu'||pathname.startsWith('/pro/apercu/'))return null;
 return <aside aria-label="Maintenance du catalogue" data-aw-maintenance="catalogue" style={{ background: '#f0e9fa', borderBottom: '1px solid #e2d7f5', color: '#392266', padding: '.6rem 1rem' }}>
  <p style={{ maxWidth: '74rem', margin: '0 auto', fontSize: '.84rem', lineHeight: 1.5 }}>
   <strong>Catalogue en maintenance.</strong> Certaines fiches sont temporairement indisponibles. Reprise complète prévue à partir du 1er janvier.
  </p>
 </aside>;
}
