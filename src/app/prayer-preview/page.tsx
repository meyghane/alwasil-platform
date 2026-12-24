import {notFound} from 'next/navigation';
import Link from 'next/link';
import {aladhan,parisPlace,franceConfig,civilDay,dayAfter,localTime,nextPrayer,prayerKeys,type PrayerDay} from '@/lib/aladhan-client';
export const dynamic='force-dynamic';
export const metadata={title:'Horaires AlAdhan - aperçu isolé',robots:{index:false,follow:false}};
export default async function PrayerPreview({searchParams}:{searchParams:Promise<{view?:string;method?:string}>}){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='test/aladhan-prayer-calendar-adapter')notFound();
 const {view,method}=await searchParams;
 const config={...franceConfig,method:method==='3'?3:12};
 const now=new Date(),date=civilDay(now,parisPlace.timezone);
 let days:PrayerDay[]=[];let countdown:string|undefined;
 try{
  if(view==='ramadan')days=await aladhan.ramadan(parisPlace,config,1448);
  else if(view==='month'){const [year,month]=date.split('-').map(Number);days=await aladhan.monthly(parisPlace,config,year,month);}
  else {const day=await aladhan.daily(parisPlace,config,date);days=[day];let tomorrow:PrayerDay|undefined;try{tomorrow=await aladhan.daily(parisPlace,config,dayAfter(date));}catch{/* do not guess tomorrow */}const n=nextPrayer(now,day,tomorrow);if(n)countdown=n.name+' dans '+n.minutes+' min';}
 }catch{/* never substitute yesterday or an unverified local approximation */}
 const q='&method='+config.method;
 return <main style={{maxWidth:1000,margin:'2rem auto',padding:'1rem'}}>
  <h1>Horaires de prière - Paris</h1>
  <p>Aperçu de calcul AlAdhan. Pas une annonce officielle de mosquée. Aucun accès à votre position.</p>
  <nav aria-label="Calendrier" style={{display:'flex',gap:12,flexWrap:'wrap',margin:'1rem 0'}}>
    <Link href={'?view=day'+q}>Aujourd’hui</Link><Link href={'?view=month'+q}>Mois courant</Link><Link href={'?view=ramadan'+q}>Ramadan 1448 (prévision)</Link>
    <Link href={'?view='+ (view??'day')+'&method='+(config.method===12?'3':'12')}>Changer : {config.method===12?'MWL':'UOIF'}</Link>
  </nav>
  <section style={{background:'#080808',color:'white',padding:'1.2rem',borderRadius:8}}>
   <p style={{color:'#ECFF58',fontWeight:700}}>Paris · {config.method===12?'UOIF (12)':'Muslim World League (3)'} · Europe/Paris</p>
   <p>Asr standard · règle hautes latitudes angle · calendrier Hijri {config.calendarMethod}</p>
   {countdown&&<p>{countdown} (au chargement)</p>}
   {view==='ramadan'&&<p>Dates calculées, à confirmer selon l’annonce locale du début et de la fin de Ramadan. Fajr et Maghrib sont les repères; aucun horaire de mosquée n’est inventé.</p>}
   {days.length===0?<p role="status">Horaires indisponibles pour le moment. Aucun horaire estimé de secours n’est affiché.</p>:
    <div style={{overflowX:'auto'}}><table style={{borderCollapse:'collapse',width:'100%',fontSize:14}}><thead><tr><th>Date</th>{prayerKeys.map(key=><th key={key} style={{padding:8,color:'#ECFF58'}}>{key}</th>)}</tr></thead><tbody>
    {days.map(day=><tr key={day.date}><th style={{padding:8,textAlign:'left'}}>{day.date}</th>{prayerKeys.map(key=><td key={key} style={{padding:8,textAlign:'center'}}>{localTime(day.times[key],day.timezone)}</td>)}</tr>)}
    </tbody></table></div>}
  </section>
  <p style={{marginTop:16}}>Source : AlAdhan, calcul indicatif. Les horaires d’iqama et de Jumua restent ceux annoncés par l’organisme. Aucun son n’est activé dans cet aperçu.</p>
 </main>
}
