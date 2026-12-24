import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InstituteBookingDemo } from '../InstituteSeatQuotas';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title:'Institut Démo · Réservation fictive',robots:{index:false,follow:false,noarchive:true}};
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||!['feat/pro-institut-quotas-alwasil','feat/pro-institut-tenant-kidnoor','feat/pro-ux-offres-multiples','feat/pro-institute-persistence-lab'].includes(process.env.VERCEL_GIT_COMMIT_REF||''))notFound();
 return <InstituteBookingDemo/>;
}
