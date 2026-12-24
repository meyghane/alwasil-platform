import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import LiveReadingDemo from './LiveReadingDemo';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Al-Wasil : prototype de suivi en direct',robots:{index:false,follow:false,noarchive:true}};
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/quran-live-tv-pilot')notFound();
 return <LiveReadingDemo/>;
}
