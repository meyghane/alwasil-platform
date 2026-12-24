import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import KidNoorWorkspace from '../KidNoorWorkspace';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'KidNoor · dossier institut pilote',robots:{index:false,follow:false,noarchive:true}};
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/pro-institut-tenant-kidnoor')notFound();
 return <KidNoorWorkspace/>;
}
