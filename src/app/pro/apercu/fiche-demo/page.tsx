import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InstituteBookingDemo } from '../InstituteSeatQuotas';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title:'Institut Démo · Réservation fictive',robots:{index:false,follow:false,noarchive:true}};
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/pro-institut-quotas-alwasil')notFound();
 return <InstituteBookingDemo/>;
}
