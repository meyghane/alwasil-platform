'use client';
import Link from 'next/link';
import { useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from 'react';
type EventRow={id:string;title:string;date:string;time:string;capacity:number;registered:number;description?:string;photo?:string;registrationUrl?:string;priceCents?:number;state?:'pending'|'demo-approved'};
const eventsPath='/pro/apercu?organisme=institut&rubrique=evenements';
const settingsPath='/pro/apercu?organisme=institut&rubrique=parametres';
const euro=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const dates=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'});
const key='aw-pro-institute-events-v1';
const seed:EventRow[]=[
 {id:'DEMO-PORTES',title:'Portes ouvertes de l’institut',date:'2027-01-16',time:'10:00',capacity:40,registered:28},
 {id:'DEMO-PARENTS',title:'Rencontre avec les familles',date:'2027-02-14',time:'15:00',capacity:24,registered:9},
];
const listeners=new Set<()=>void>();let cached=seed;let raw:string|null=null;
function subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};}
function snapshot(){
 try {const current=sessionStorage.getItem(key);if(current!==raw){const parsed=current?JSON.parse(current):seed;cached=Array.isArray(parsed)?parsed:seed;raw=current;}}catch{}
 return cached;
}
function write(next:EventRow[]){
 cached=next;try{const json=JSON.stringify(next);sessionStorage.setItem(key,json);raw=json;}catch{}
 listeners.forEach(fn=>fn());
}
const server=()=>seed;
const sort=(rows:EventRow[])=>[...rows].sort((a,b)=>(a.date+'T'+a.time).localeCompare(b.date+'T'+b.time));
function validDate(date:string) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const d=new Date(date+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===date;
}
function available(row:EventRow){return Math.max(0,row.capacity-row.registered);}
function validRegistrationUrl(value:string) {
 if(!value)return true;
 try {const u=new URL(value);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}
}
const imageTypes=['image/jpeg','image/png','image/webp'];
function readPhoto(file:File):Promise<string> {
 return createImageBitmap(file).then(image=>{
  try {
   const ratio=Math.min(1,1000/Math.max(image.width,image.height));
   const width=Math.max(1,Math.round(image.width*ratio)),height=Math.max(1,Math.round(image.height*ratio));
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('image');
   ctx.drawImage(image,0,0,width,height);
   const data=canvas.toDataURL('image/webp',.76);
   if(!data.startsWith('data:image/webp;base64,')||data.length>420000)throw Error('photo trop lourde');
   return data;
  }finally{image.close();}
 });
}
export function InstituteStripeSettings(){
 return <section className="aw-inst-event" aria-label="Paramètres Stripe Connect">
  <style>{styles}</style><div className="aw-inst-event-head"><h2>Billetterie et paiements</h2></div>
  <p><strong>Stripe Connect : non connecté</strong></p>
  <p>Lorsqu’Al-Wasil activera la connexion, la personne responsable de l’institut créera ou associera son compte sur l’écran sécurisé de Stripe. Ne saisis aucune clé ni coordonnée bancaire dans cet aperçu.</p>
  <button type="button" className="aw-event-submit" disabled>Connecter Stripe</button>
  <p>Les événements payants peuvent être préparés, mais aucun paiement ne peut être encaissé ici.</p>
  <Link href={eventsPath}>Retour aux événements</Link>
 </section>;
}
export default function InstituteEvents({summary=false}:{summary?:boolean}){
 const rows=useSyncExternalStore(subscribe,snapshot,server);
 const [message,setMessage]=useState('');
 const [paid,setPaid]=useState(false);
 const [photo,setPhoto]=useState('');
 const [photoBusy,setPhotoBusy]=useState(false);
 const photoRequest=useRef(0);
 async function pickPhoto(event:ChangeEvent<HTMLInputElement>) {
  const request=++photoRequest.current,input=event.currentTarget,file=input.files?.[0];
  setPhoto('');setMessage('');setPhotoBusy(false);
  if(!file)return;
  if(!imageTypes.includes(file.type)||file.size>6*1024*1024){setMessage('Choisis une image JPG, PNG ou WebP de 6 Mo maximum.');input.value='';return;}
  setPhotoBusy(true);
  try{const data=await readPhoto(file);if(photoRequest.current===request)setPhoto(data);}
  catch{if(photoRequest.current===request){setMessage('Cette photo n’a pas pu être préparée. Essaie une autre image.');input.value='';}}
  finally{if(photoRequest.current===request)setPhotoBusy(false);}
 }
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const upcoming=sort(rows).filter(row=>row.date>=today);
 const shown=summary?upcoming.slice(0,3):upcoming;
 if(summary)return <section className="aw-inst-event-showcase" aria-label="Événements à venir">
  <style>{styles}</style>
  <div className="aw-inst-event-showcase-head"><div><p>VIE DE L’INSTITUT</p><h2>Événements à venir</h2></div><Link href={eventsPath}>Planifier un événement <span aria-hidden="true">↗</span></Link></div>
  {!shown.length?<p className="aw-inst-event-showcase-empty">Aucun événement à venir.</p>:<ul className="aw-inst-event-tiles">
   {shown.map((row,index)=><li className={'aw-inst-event-tile aw-inst-event-tile-'+(index%3)} key={row.id}>
    <div className="aw-inst-event-art" aria-hidden="true" style={row.photo?.startsWith('data:image/webp;base64,')?{backgroundImage:'url('+row.photo+')',backgroundSize:'cover',backgroundPosition:'center'}:undefined}>{!row.photo&&<><span>{String(new Date(row.date+'T00:00:00Z').getUTCDate()).padStart(2,'0')}</span><i /><b /></>}</div>
    <div className="aw-inst-event-shade"><time dateTime={row.date+'T'+row.time}>{dates.format(new Date(row.date+'T00:00:00Z'))} à {row.time.replace(':',' h ')}</time>
      <h3>{row.title}</h3>
      {row.state==='pending'&&<p className="aw-inst-event-full">En attente de validation</p>}
      <div className="aw-inst-event-tile-metrics"><span><strong>{row.registered}</strong><small>{row.registered===1?'Inscrit':'Inscrits'}</small></span><span><strong>{available(row)}</strong><small>{available(row)===1?'Place restante':'Places restantes'}</small></span></div>
      {available(row)===0&&<p className="aw-inst-event-full">Complet</p>}
    </div>
   </li>)}
  </ul>}
 </section>;
 function add(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();const form=event.currentTarget,d=new FormData(form);
  const title=String(d.get('title')??'').trim(),date=String(d.get('date')??''),time=String(d.get('time')??'');
  const rawCapacity=String(d.get('capacity')??'').trim(),rawRegistered=String(d.get('registered')??'').trim();
  const capacity=Number(rawCapacity),registered=rawRegistered?Number(rawRegistered):0;
  const description=String(d.get('description')??'').trim();
  const registrationUrl=String(d.get('registrationUrl')??'').trim();
  const rawPrice=String(d.get('price')??'').trim();
  const priceCents=paid?Math.round(Number(rawPrice)*100):0;
  if(photoBusy)return;
  if(!description||description.length>1600||registrationUrl.length>1000||!validRegistrationUrl(registrationUrl)||!Number.isSafeInteger(priceCents)||(paid&&(!rawPrice||priceCents<1||priceCents>1000000))){
   setMessage('Renseigne la description. Si tu ajoutes un lien, utilise une adresse HTTPS valide. Vérifie aussi le prix choisi.');return;
  }
  if(!title||title.length>100||!validDate(date)||date<today||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)||!rawCapacity||!Number.isInteger(capacity)||capacity<1||capacity>10000||!Number.isInteger(registered)||registered<0||registered>capacity){setMessage('Vérifie la date, l’horaire et le nombre d’inscrits par rapport à la capacité.');return;}
  if(rows.length>=100){setMessage('La limite de la démonstration est atteinte.');return;}
  write([...snapshot(),{id:'DEMO-'+crypto.randomUUID(),title,date,time,capacity,registered,description,photo:photo||undefined,registrationUrl:registrationUrl||undefined,priceCents,state:'pending'}]);
  form.reset();setPaid(false);setPhoto('');setMessage('Demande enregistrée en démo : En attente de validation. Rien n’a été envoyé ni publié.');
 }
 function changeRegistered(event:FormEvent<HTMLFormElement>,row:EventRow){
  event.preventDefault();
  const value=String(new FormData(event.currentTarget).get('count')??'').trim();
  const n=Number(value);
  if(!value||!Number.isInteger(n)||n<0||n>row.capacity){setMessage('Le nombre d’inscrits doit rester entre 0 et '+row.capacity+'.');return;}
  write(snapshot().map(item=>item.id===row.id?{...item,registered:n}:item));setMessage('Nombre d’inscrits mis à jour pour '+row.title+'.');
 }
 return <section className="aw-inst-event" aria-label="Événements de l’institut">
  <style>{styles}</style>
  <div className="aw-inst-event-head"><h2>Événements à venir</h2>{summary&&<Link href={eventsPath}>Planifier un événement <span aria-hidden="true">↗</span></Link>}</div>
  <p>Prépare un événement et vérifie sa fiche avant de la soumettre. Cet aperçu ne transmet aucune demande réelle.</p>
  <details><summary>Planifier un événement</summary><form onSubmit={add} className="aw-inst-event-form aw-event-submit-form">
   <label className="aw-event-wide">Nom de l’événement <input name="title" maxLength={100} required /></label>
   <label className="aw-event-wide">Description <textarea name="description" rows={4} maxLength={1600} required placeholder="Présente l’événement, le public et ce qui est prévu." /></label>
   <label>Date <input name="date" type="date" min={today} required /></label>
   <label>Heure <input name="time" type="time" required /></label>
   <label>Capacité <input name="capacity" type="number" min="1" max="10000" required /></label>
   <label>Déjà inscrits (facultatif) <input name="registered" type="number" min="0" placeholder="0" /></label>
   <label className="aw-event-wide">Lien d’inscription (facultatif) <input name="registrationUrl" type="url" maxLength={1000} placeholder="https://" /></label>
   <label className="aw-event-wide">Photo (facultatif) <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} /></label>
   {photo&&<div className="aw-event-wide aw-event-photo-preview" role="img" aria-label="Aperçu de la photo de l’événement" style={{backgroundImage:'url('+photo+')'}}/>}
   <label>Accès <select value={paid?'paid':'free'} onChange={e=>setPaid(e.target.value==='paid')}><option value="free">Gratuit</option><option value="paid">Payant</option></select></label>
   {paid&&<><label>Prix du billet (€) <input name="price" type="number" min=".01" max="10000" step=".01" required /></label><p className="aw-event-wide"><Link href={settingsPath}>Stripe Connect non connecté</Link> : tu peux préparer le tarif, pas encaisser dans cette démo.</p></>}
   <p className="aw-event-wide">La demande passe en attente de validation. Elle n’apparaît pas dans l’agenda public de cet aperçu.</p>
   <button type="submit" className="aw-event-submit" disabled={photoBusy}>{photoBusy?'Préparation de la photo…':'Soumettre à validation (démo)'}</button>
  </form></details>
  {!shown.length&&<p>Aucun événement à venir.</p>}
  {shown.length>0&&<ul>{shown.map(row=><li key={row.id}><div>
    <strong>{row.title}</strong><time dateTime={row.date+'T'+row.time}>{dates.format(new Date(row.date+'T00:00:00Z'))} à {row.time.replace(':',' h ')}</time>
   </div><div className="aw-inst-event-count"><span><strong>{row.registered}</strong> {row.registered===1?'inscrit':'inscrits'}</span><span>{available(row)===0?'Complet':available(row)+(available(row)===1?' place restante':' places restantes')}</span>{row.state==='pending'&&<span>En attente de validation</span>}{typeof row.priceCents==='number'&&row.priceCents>0&&<span>{euro.format(row.priceCents/100)} · Stripe requis</span>}</div>
   {row.description&&<details><summary>Voir la demande</summary><p>{row.description}</p>{row.registrationUrl&&validRegistrationUrl(row.registrationUrl)&&<a href={row.registrationUrl} target="_blank" rel="noreferrer">Ouvrir le lien d’inscription</a>}</details>}
   {!summary&&<details><summary>Modifier les inscrits</summary><form onSubmit={e=>changeRegistered(e,row)} className="aw-inst-event-form"><label>Nombre d’inscrits <input name="count" type="number" min="0" max={row.capacity} defaultValue={row.registered} required /></label><button type="submit">Enregistrer</button></form></details>}
  </li>)}</ul>}
  {!summary&&<p role="status">{message}</p>}
 </section>;
}
const styles=`
.aw-inst-event-showcase{--event-yellow:#efff71;background:#141218;color:#fff;border-radius:.9rem;padding:clamp(.85rem,2.4vw,1.5rem);margin-bottom:1rem}
.aw-inst-event-showcase-head{display:flex;justify-content:space-between;align-items:end;gap:.65rem;flex-wrap:wrap;margin-bottom:1rem}.aw-inst-event-showcase-head p{margin:0 0 .25rem;color:var(--event-yellow);font-size:.72rem;letter-spacing:.13em;font-weight:850}
.aw-inst-event-showcase-head h2{color:#fff;font-size:clamp(1.65rem,4vw,2.65rem);letter-spacing:-.04em;margin:0;line-height:1.04}
.aw-inst-event-showcase-head a{min-height:44px;display:inline-flex;align-items:center;gap:.4rem;background:var(--event-yellow);color:#17131c;text-decoration:none;padding:.35rem .65rem;border-radius:.38rem;font-weight:800;font-size:.84rem}
.aw-inst-event-showcase-empty{color:#ece5f0;padding:.6rem 0}
.aw-inst-event-tiles{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:.75rem}
.aw-inst-event-tile{min-width:0;min-height:13rem;position:relative;display:grid;align-content:end;overflow:hidden;isolation:isolate;border-radius:.66rem;border:1px solid #6c5a79;background:#443051}
.aw-inst-event-tile-1{background:#5b462f;border-color:#836a46}.aw-inst-event-tile-2{background:#234e44;border-color:#5a7a6c}
.aw-inst-event-art{position:absolute;inset:0;z-index:-1;overflow:hidden;background:radial-gradient(ellipse at 10% 12%,#ffffff50,transparent 58%)}
.aw-inst-event-art span{position:absolute;right:.4rem;top:-.8rem;font-variant-numeric:tabular-nums;font-weight:900;font-size:clamp(4.5rem,10vw,8rem);letter-spacing:-.12em;color:#ffffff43}
.aw-inst-event-art i,.aw-inst-event-art b{position:absolute;inset:1rem auto auto 1.15rem;width:7.8rem;height:9rem;border:1px solid #ffffff50;border-radius:4rem 4rem .8rem .8rem;transform:rotate(-18deg)}.aw-inst-event-art b{transform:translate(.75rem,.45rem) rotate(-18deg)}
.aw-inst-event-shade{min-width:0;padding:2.4rem .76rem .78rem;background:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.72) 27%,rgba(0,0,0,.9) 100%);color:#fff}
.aw-inst-event-shade time{display:block;color:#f1e9f4;font-size:.74rem;line-height:1.25}.aw-inst-event-shade h3{color:#fff;font-size:clamp(1.05rem,2vw,1.27rem);margin:.21rem 0 .68rem;line-height:1.12;overflow-wrap:anywhere}
.aw-inst-event-tile-metrics{display:flex;flex-wrap:wrap;gap:.35rem}.aw-inst-event-tile-metrics span{display:inline-flex;align-items:baseline;gap:.28rem;background:rgba(0,0,0,.55);border:1px solid #ffffff68;padding:.28rem .4rem;border-radius:.3rem;color:#fff}
.aw-inst-event-tile-metrics small{font-size:.69rem}.aw-inst-event-tile-metrics span:last-child strong{color:var(--event-yellow)}
.aw-inst-event-full{font-size:.72rem;color:var(--event-yellow);margin:.3rem 0 0}
.aw-inst-event{background:#fff;border:1px solid #e6deee;border-radius:.72rem;padding:clamp(.65rem,2vw,1.05rem);margin-bottom:.8rem}
.aw-inst-event-head{display:flex;align-items:center;justify-content:space-between;gap:.45rem;flex-wrap:wrap}.aw-inst-event h2{margin:0;font-size:1.04rem}
.aw-inst-event-head a{min-height:44px;display:inline-flex;align-items:center;color:#523386;font-weight:780}.aw-inst-event p{margin:.55rem 0;color:#50445c}
.aw-inst-event ul{list-style:none;padding:0;margin:.55rem 0 0}.aw-inst-event li{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.3rem .8rem;border-top:1px solid #ede7f2;padding:.65rem 0}.aw-inst-event time{display:block;color:#554760;font-size:.81rem}
.aw-inst-event-count{display:flex;flex-wrap:wrap;gap:.4rem;font-size:.8rem}.aw-inst-event-count span{background:#f3eef8;border-radius:.32rem;padding:.27rem .42rem}
.aw-inst-event summary{cursor:pointer;min-height:40px;padding:.26rem 0;font-weight:750;color:#523386}.aw-inst-event-form{display:flex;align-items:end;gap:.4rem;flex-wrap:wrap;padding:.45rem;background:#faf7fd;border-radius:.45rem}.aw-inst-event-form label{display:grid;font-size:.83rem;font-weight:700;gap:.22rem}
.aw-event-submit-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));align-items:start;gap:.65rem}
.aw-event-wide{grid-column:1/-1}.aw-event-photo-preview{width:min(100%,18rem);aspect-ratio:3/2;background-size:cover;background-position:center;border-radius:.5rem;border:1px solid #dcd5e6}
.aw-inst-event .aw-event-submit{font:inherit;background:#efff71;border:1px solid #cec18c;border-radius:.38rem;padding:.35rem .7rem;min-height:44px;font-weight:800}.aw-inst-event .aw-event-submit:disabled{opacity:.55}
.aw-inst-event-form input,.aw-inst-event-form textarea,.aw-inst-event-form select,.aw-inst-event-form button{font:inherit;background:#fff;border:1px solid #dcd5e6;border-radius:.38rem;padding:.35rem .5rem;min-height:44px}.aw-inst-event-form input[type=number]{width:6rem}.aw-inst-event-form button{background:#efff71;font-weight:750;cursor:pointer}
`;
