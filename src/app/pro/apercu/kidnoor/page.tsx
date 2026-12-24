import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import KidNoorWorkspace from '../KidNoorWorkspace';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'KidNoor · dossier institut pilote',robots:{index:false,follow:false,noarchive:true}};
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||!['feat/pro-institut-tenant-kidnoor','feat/pro-ux-offres-multiples','feat/pro-institute-persistence-lab'].includes(process.env.VERCEL_GIT_COMMIT_REF||''))notFound();
 return <KidNoorWorkspace/>;
}
