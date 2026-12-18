'use client';
import { useEffect, useState, type FormEvent } from 'react';

export type DemoTeacher={id:string;name:string;blockedDay:number;blockedStart:number;blockedEnd:number};
export type DemoCourse={id:string;name:string;teacher:string;promo:string;room:string;duration:number;pupils:number};
export const demoTeachers:DemoTeacher[]=[{id:'maryam',name:'S. Maryam',blockedDay:3,blockedStart:14,blockedEnd:17},{id:'youssef',name:'Pr. Youssef',blockedDay:6,blockedStart:9,blockedEnd:12}];
export const demoCourses:DemoCourse[]=[{id:'arabe',name:'Arabe débutant',teacher:'maryam',promo:'2026-2027',room:'A1',duration:2,pupils:12},{id:'coran',name:'Coran et tajwid',teacher:'youssef',promo:'Janvier 2027',room:'B2',duration:1,pupils:8}];
const days=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
const key='aw-pro-preview-catalog-v1';
type Catalog={teachers:DemoTeacher[];courses:DemoCourse[];promos:string[];rooms:string[]};
const initial:Catalog={teachers:demoTeachers,courses:demoCourses,promos:['2026-2027','Janvier 2027'],rooms:['A1','B2']};
function valueIsText(v:unknown){return typeof v==='string'&&v.trim().length>0&&v.length<=120;}
function read():Catalog{
 try {
  const item=sessionStorage.getItem(key);if(!item)return initial;
  const p=JSON.parse(item) as Catalog;
  const teachers=p?.teachers;
  const courses=p?.courses;
  if(!Array.isArray(teachers)||!Array.isArray(courses)||teachers.length>80||courses.length>100)return initial;
  if(!teachers.every(x=>x&&valueIsText(x.id)&&valueIsText(x.name)&&Number.isInteger(x.blockedDay)&&x.blockedDay>=-1&&x.blockedDay<=6&&Number.isInteger(x.blockedStart)&&Number.isInteger(x.blockedEnd)&&x.blockedStart>=0&&x.blockedEnd<=24&&x.blockedEnd>x.blockedStart))return initial;
  if(!courses.every(x=>x&&valueIsText(x.id)&&valueIsText(x.name)&&valueIsText(x.promo)&&valueIsText(x.room)&&[1,2,3].includes(x.duration)&&Number.isInteger(x.pupils)&&x.pupils>=0&&(x.teacher===''||teachers.some(t=>t.id===x.teacher))))return initial;
  if(demoTeachers.some(x=>!teachers.some(y=>y.id===x.id))||demoCourses.some(x=>!courses.some(y=>y.id===x.id)))return initial;
  const options=(values:unknown,fallback:string[],used:string[])=>[...new Set([...fallback,...(Array.isArray(values)?values.filter(value=>valueIsText(value)).slice(0,100) as string[]:[]),...used])];
  return {teachers,courses,promos:options(p.promos,initial.promos,courses.map(c=>c.promo)),rooms:options(p.rooms,initial.rooms,courses.map(c=>c.room))};
 }catch{return initial;}
}
export function useDemoCatalog(){
 const [catalog,setCatalog]=useState(initial);
 useEffect(()=>{
  const refresh=()=>setCatalog(read());
  refresh(); window.addEventListener('aw-pro-demo-catalog',refresh);window.addEventListener('pageshow',refresh);
  return ()=>{window.removeEventListener('aw-pro-demo-catalog',refresh);window.removeEventListener('pageshow',refresh);};
 },[]);
 function save(next:Catalog){setCatalog(next);try{sessionStorage.setItem(key,JSON.stringify(next)); window.dispatchEvent(new Event('aw-pro-demo-catalog'));return true;}catch{return false;}}
 return {catalog,save};
}
export default function InstituteSettings({view}:{view:'cours'|'professeurs'|'promotions'}){
 const {catalog,save}=useDemoCatalog();
 const [message,setMessage]=useState('');
 const [blocking,setBlocking]=useState('-1');
 function add(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  const input=(key:string)=>String(data.get(key)??'').trim();
  const title=input('name');
  if(!valueIsText(title)){setMessage('Renseigne un nom.');return;}
  if(view==='promotions'){
   const field=input('kind')==='room'?'rooms':'promos';
   const list=catalog[field];
   if(list.length>=100){setMessage('Capacité de la démonstration atteinte.');return;}
   if(list.some(x=>x.toLocaleLowerCase('fr')===title.toLocaleLowerCase('fr'))){setMessage('Ce libellé existe déjà.');return;}
   const stored=save({...catalog,[field]:[...list,title]});
   setMessage(stored?'Libellé ajouté. Il est disponible dans les formulaires de cours et élèves.':'Libellé ajouté ici. La sauvegarde dans l’onglet est indisponible.');
  }else if(view==='professeurs'){
   if(catalog.teachers.length>=80){setMessage('Capacité de la démonstration atteinte.');return;}
   const blockedDay=Number(input('blockedDay')||'-1'), blockedStart=Number(input('blockedStart')||'9'), blockedEnd=Number(input('blockedEnd')||'10');
   if(blockedDay!==-1&&(!Number.isInteger(blockedStart)||!Number.isInteger(blockedEnd)||blockedStart<0||blockedEnd>24||blockedStart>=blockedEnd)){setMessage('Indique une fin après le début de l’indisponibilité.');return;}
   const t={id:'teacher-'+crypto.randomUUID(),name:title,blockedDay,blockedStart,blockedEnd};
   const stored=save({...catalog,teachers:[...catalog.teachers,t]});setMessage(stored?'Professeur fictif ajouté. Tu peux maintenant le choisir dans un cours.':'Professeur ajouté ici. La sauvegarde dans l’onglet est indisponible.');
  }else{
   if(catalog.courses.length>=100){setMessage('Capacité de la démonstration atteinte.');return;}
   const teacher=input('teacher'),promo=input('promo'),room=input('room'),duration=Number(input('duration'));
   if((teacher!==''&&!catalog.teachers.some(x=>x.id===teacher))||!catalog.promos.includes(promo)||!catalog.rooms.includes(room)||![1,2,3].includes(duration)){setMessage('Renseigne la promotion, la classe et la durée.');return;}
   const c={id:'course-'+crypto.randomUUID(),name:title,teacher,promo,room,duration,pupils:0};
   const stored=save({...catalog,courses:[...catalog.courses,c]});setMessage(stored?'Cours fictif ajouté. Tu peux maintenant le sélectionner dans le planning.':'Cours ajouté ici. La sauvegarde dans l’onglet est indisponible.');
  }
  e.currentTarget.reset();setBlocking('-1');
 }
 const control={minHeight:44,border:'1px solid #dcd5e6',borderRadius:7,padding:'.45rem .65rem',width:'100%'};
 const label={display:'grid',gap:4,fontWeight:700};
 if(view==='promotions')return <div className="aw-pro-sections">
  <section className="aw-pro-section"><h2>Ajouter une promotion ou une classe</h2><p>Choisis tes propres noms, par exemple « Rentrée 2027 » pour une promotion, et « A1 » pour une classe. Exemples fictifs uniquement.</p>
   <form onSubmit={add} style={{display:'grid',gap:9,maxWidth:560}}>
    <label style={label}>Type<select name="kind" style={control}><option value="promo">Promotion</option><option value="room">Classe</option></select></label>
    <label style={label}>Libellé<input name="name" required maxLength={100} style={control}/></label>
    <button type="submit" style={{...control,width:'fit-content',borderColor:'#17151e',background:'#efff71',fontWeight:850}}>Ajouter le libellé fictif</button>
    <p role="status">{message}</p>
   </form>
  </section>
  <section className="aw-pro-section"><h2>Promotions</h2><p>{catalog.promos.join(', ')}</p></section>
  <section className="aw-pro-section"><h2>Classes</h2><p>{catalog.rooms.join(', ')}</p></section>
 </div>;
 return <div className="aw-pro-sections">
  <section className="aw-pro-section"><h2>{view==='professeurs'?'Ajouter un professeur':'Ajouter un cours'}</h2><p>Utilise uniquement des exemples fictifs. Ils restent dans cet onglet et alimentent le planning de démonstration.</p>
   <form onSubmit={add} style={{display:'grid',gap:9,maxWidth:560}}>
    <label style={label}>{view==='professeurs'?'Nom ou prénom du professeur':'Intitulé du cours'}<input name="name" required maxLength={100} style={control}/></label>
    {view==='professeurs'?<>
      <label style={label}>Indisponibilité hebdomadaire (facultative)<select name="blockedDay" value={blocking} onChange={e=>setBlocking(e.target.value)} style={control}><option value="-1">Aucune renseignée</option>{days.map((day,i)=><option key={day} value={i}>{day}</option>)}</select></label>
      {blocking!=='-1'&&<div style={{display:'flex',flexWrap:'wrap',gap:9}}><label style={label}>Début (heure)<input name="blockedStart" type="number" step={1} min={0} max={23} required defaultValue={9} style={control}/></label><label style={label}>Fin (heure)<input name="blockedEnd" type="number" step={1} min={1} max={24} required defaultValue={10} style={control}/></label></div>}
    </>:<>
      <label style={label}>Professeur<select name="teacher" style={control}><option value="">Non attribué</option>{catalog.teachers.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label style={label}>Promotion<select name="promo" required style={control}><option value="">Choisir une promotion</option>{catalog.promos.map(x=><option key={x}>{x}</option>)}</select></label>
      <label style={label}>Classe<select name="room" required style={control}><option value="">Choisir une classe</option>{catalog.rooms.map(x=><option key={x}>{x}</option>)}</select></label>
      <label style={label}>Durée de séance<select name="duration" style={control}><option value="1">1 h</option><option value="2">2 h</option><option value="3">3 h</option></select></label>
    </>}
    <button type="submit" style={{...control,width:'fit-content',borderColor:'#17151e',background:'#efff71',fontWeight:850}}>{view==='professeurs'?'Ajouter le professeur fictif':'Ajouter le cours fictif'}</button>
    <p role="status">{message}</p>
   </form>
  </section>
  <section className="aw-pro-section"><h2>{view==='professeurs'?'Professeurs et cours associés':'Cours configurés'}</h2>
   <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:430,textAlign:'left',borderCollapse:'collapse'}}>
   {view==='professeurs'?<><thead><tr><th scope="col">Professeur</th><th scope="col">Cours associé</th><th scope="col">Indisponibilité</th></tr></thead><tbody>{catalog.teachers.map(t=><tr key={t.id}><th scope="row">{t.name}</th><td>{catalog.courses.filter(c=>c.teacher===t.id).map(c=>c.name).join(', ')||'Aucun'}</td><td>{t.blockedDay<0?'Aucune renseignée':days[t.blockedDay]+' de '+t.blockedStart+' h à '+t.blockedEnd+' h'}</td></tr>)}</tbody></>:<><thead><tr><th scope="col">Cours</th><th scope="col">Professeur</th><th scope="col">Promo / classe</th><th scope="col">Durée</th></tr></thead><tbody>{catalog.courses.map(c=><tr key={c.id}><th scope="row">{c.name}</th><td>{catalog.teachers.find(t=>t.id===c.teacher)?.name??'Non attribué'}</td><td>{c.promo} / {c.room}</td><td>{c.duration} h</td></tr>)}</tbody></>}
   </table></div>
  </section>
 </div>;
}
