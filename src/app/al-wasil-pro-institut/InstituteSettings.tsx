'use client';
import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';

import { useRawInstituteRegister, resolveStudentPromotion, linkedStudyGroup, updateRegister } from './InstituteRegister';

export type WeeklySlot={day:number;start:number;end:number};
export type DemoTeacher={id:string;name:string;blockedDay:number;blockedStart:number;blockedEnd:number;weekly?:WeeklySlot[]};
export type StudyGroup={id:string;year:1|2|3|4|5;name:string;day:number;start:number;end:number;promotion?:string;room?:string;capacity?:number;scheduled?:boolean};
export function effectiveGroupCapacity(group:StudyGroup, roomCapacity:number|undefined) {
 const limits=[group.capacity,roomCapacity].filter((n):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>0);
 return limits.length?Math.min(...limits):null;
}
export const studyYears={1:'Première année',2:'Deuxième année',3:'Troisième année',4:'Quatrième année',5:'Cinquième année'} as const;
const initialGroups:StudyGroup[]=[
 {id:'y1-init',year:1,name:'Groupe initiation',day:6,start:540,end:660},
 {id:'y2-a',year:2,name:'Groupe A',day:6,start:600,end:720},
 {id:'y2-b',year:2,name:'Groupe B',day:0,start:900,end:1020},
 {id:'y3-c',year:3,name:'Groupe C',day:6,start:840,end:960},
 {id:'y3-d',year:3,name:'Groupe D',day:0,start:600,end:720},
];
export type DemoCourse={id:string;name:string;teacher:string;promo:string;room:string;duration:number;pupils:number};
export const demoTeachers:DemoTeacher[]=[{id:'maryam',name:'S. Maryam',blockedDay:3,blockedStart:14,blockedEnd:17},{id:'youssef',name:'Pr. Youssef',blockedDay:6,blockedStart:9,blockedEnd:12}];
export const demoCourses:DemoCourse[]=[{id:'arabe',name:'Arabe débutant',teacher:'maryam',promo:'2026-2027',room:'A1',duration:2,pupils:12},{id:'coran',name:'Coran et tajwid',teacher:'youssef',promo:'Janvier 2027',room:'B2',duration:1,pupils:8}];
const days=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
const weekdays=[1,2,3,4,5,6,0];
const clock=(value:number)=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
export const studyGroupLabel=(group:StudyGroup)=>group.name+' · '+(group.scheduled===false?'Créneau à définir':days[group.day]+' '+clock(group.start)+' à '+clock(group.end));
const timeValue=(value:FormDataEntryValue|null)=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)?Number(value.slice(0,2))*60+Number(value.slice(3)):NaN;
function parseWeekly(data:FormData){
 const slots:WeeklySlot[]=[];
 for(const day of weekdays)if(data.has('available-'+day)){
   const start=timeValue(data.get('start-'+day)),end=timeValue(data.get('end-'+day));
   if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end)return null;
   slots.push({day,start,end});
 }
 return slots;
}
const key='aw-pro-preview-catalog-v1';
const unassignedPromotion='Promotion non attribuée';
const persistentKey='aw-pro-public-institut-config-v1';
type Catalog={teachers:DemoTeacher[];courses:DemoCourse[];promos:string[];rooms:string[];studyGroups:StudyGroup[];roomCapacities:Record<string,number>;promotionAliases:Record<string,string>};
const initial:Catalog={teachers:demoTeachers,courses:demoCourses,promos:['2026-2027','Janvier 2027'],rooms:['A1','B2'],studyGroups:initialGroups.map((g,i)=>({...g,promotion:'2026-2027',room:i%2===0?'A1':'B2',capacity:g.year===2?20:undefined})),roomCapacities:{A1:25,B2:18},promotionAliases:{}};
function valueIsText(v:unknown){return typeof v==='string'&&v.trim().length>0&&v.length<=120;}
function read():Catalog{
 try {
  let item:string|null=null;try{item=localStorage.getItem(persistentKey);}catch{} if(!item)item=sessionStorage.getItem(key);if(!item)return initial;
  const p=JSON.parse(item) as Catalog;
  const teachers=p?.teachers;
  const courses=p?.courses;
  if(!Array.isArray(teachers)||!Array.isArray(courses)||teachers.length>80||courses.length>100)return initial;
  if(!teachers.every(x=>x&&valueIsText(x.id)&&valueIsText(x.name)&&Number.isInteger(x.blockedDay)&&x.blockedDay>=-1&&x.blockedDay<=6&&Number.isInteger(x.blockedStart)&&Number.isInteger(x.blockedEnd)&&x.blockedStart>=0&&x.blockedEnd<=24&&x.blockedEnd>x.blockedStart&&(x.weekly===undefined||(Array.isArray(x.weekly)&&x.weekly.length<=7&&x.weekly.every(s=>s&&weekdays.includes(s.day)&&Number.isInteger(s.start)&&Number.isInteger(s.end)&&s.start>=0&&s.end<1440&&s.start<s.end)))))return initial;
  if(!courses.every(x=>x&&valueIsText(x.id)&&valueIsText(x.name)&&valueIsText(x.promo)&&valueIsText(x.room)&&[1,2,3,4,5].includes(x.duration)&&Number.isInteger(x.pupils)&&x.pupils>=0&&(x.teacher===''||teachers.some(t=>t.id===x.teacher))))return initial;
  if(demoCourses.some(x=>!courses.some(y=>y.id===x.id)))return initial;
  const options=(values:unknown,fallback:string[],used:string[])=>[...new Set([...(Array.isArray(values)?values.filter(value=>valueIsText(value)).slice(0,100) as string[]:fallback),...used])];
  const groupData=Array.isArray(p.studyGroups)?p.studyGroups.slice(0,100):initial.studyGroups;
  const studyGroups=groupData.filter(g=>g&&valueIsText(g.id)&&valueIsText(g.name)&&[1,2,3,4,5].includes(g.year)&&weekdays.includes(g.day)&&Number.isInteger(g.start)&&Number.isInteger(g.end)&&g.start>=0&&g.end<1440&&g.start<g.end);
  const roomCapacities=Object.fromEntries(Object.entries(p.roomCapacities??initial.roomCapacities).filter(([,n])=>Number.isInteger(n)&&n>0&&n<=1000));
  const restored={teachers,courses,promos:options(p.promos,initial.promos,courses.map(c=>c.promo).filter(name=>name!==unassignedPromotion)).filter(name=>name!==unassignedPromotion),rooms:options(p.rooms,initial.rooms,courses.map(c=>c.room)),studyGroups,roomCapacities,promotionAliases:Object.fromEntries(Object.entries(p.promotionAliases??{}).filter(([k,v])=>valueIsText(k)&&valueIsText(v)&&k!==v))};
  try{if(!localStorage.getItem(persistentKey))localStorage.setItem(persistentKey,JSON.stringify(restored));}catch{}
  return restored;
 }catch{return initial;}
}
export function useDemoCatalog(){
 const [catalog,setCatalog]=useState(initial);
 useEffect(()=>{
  const refresh=()=>setCatalog(read());
  refresh(); window.addEventListener('aw-pro-demo-catalog',refresh);window.addEventListener('pageshow',refresh);window.addEventListener('storage',refresh);
  return ()=>{window.removeEventListener('aw-pro-demo-catalog',refresh);window.removeEventListener('pageshow',refresh);window.removeEventListener('storage',refresh);};
 },[]);
 function save(next:Catalog){setCatalog(next);let stored=false;try{localStorage.setItem(persistentKey,JSON.stringify(next));stored=true;}catch{}try{sessionStorage.setItem(key,JSON.stringify(next));stored=true;}catch{}if(stored)window.dispatchEvent(new Event('aw-pro-demo-catalog'));return stored;}
 return {catalog,save};
}
type SetupView='cours'|'professeurs'|'promotions'|'groupes'|'salles';
const fieldControl={minHeight:40,border:'1px solid #dcd5e6',borderRadius:7,padding:'.35rem .55rem'};
function AvailabilityFields({weekly=[]}:{weekly?:WeeklySlot[]}){
 const [chosen,setChosen]=useState<number[]>(weekly.map(x=>x.day));
 return <fieldset style={{border:'1px solid #e8e1ee',borderRadius:7,minWidth:0,padding:8}}>
  <legend>Disponibilités hebdomadaires</legend>
  <p>Coche les jours disponibles, puis précise les heures. Si tu ne coches rien, le planning indiquera « Non renseigné ».</p>
  {weekdays.map(day=>{
   const recorded=weekly.find(s=>s.day===day),enabled=chosen.includes(day);
   return <div key={day} style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:6,marginBottom:6}}>
    <label style={{minWidth:'8.5rem'}}><input type="checkbox" name={'available-'+day} checked={enabled} onChange={()=>setChosen(list=>list.includes(day)?list.filter(x=>x!==day):[...list,day])}/> {days[day]}</label>
    {enabled&&<><label>De <input aria-label={days[day]+' début'} name={'start-'+day} type="time" required defaultValue={recorded?clock(recorded.start):'09:00'} style={fieldControl}/></label>
    <label>à <input aria-label={days[day]+' fin'} name={'end-'+day} type="time" required defaultValue={recorded?clock(recorded.end):'16:30'} style={fieldControl}/></label></>}
   </div>;
  })}
 </fieldset>;
}
export default function InstituteSettings({view:initialView}:{view:SetupView}){
 const {catalog,save}=useDemoCatalog();
 const roster=useRawInstituteRegister();
 const pupilsFor=(name:string)=>roster.filter(student=>resolveStudentPromotion(student,catalog.studyGroups,catalog.promotionAliases)===name).length;
 const [view,setView]=useState<SetupView>(initialView);
 const [message,setMessage]=useState('');
 const [generation,setGeneration]=useState(0);
 const [showAddRoom,setShowAddRoom]=useState(false);
 const [editingGroup,setEditingGroup]=useState<string|null>(null);
 const [addingGroup,setAddingGroup]=useState(false);
 const [newGroupName,setNewGroupName]=useState('');
 const [promotionFilter,setPromotionFilter]=useState('');
 const [scheduleGroupId,setScheduleGroupId]=useState<string|null>(null);
 const scheduleSection=useRef<HTMLElement>(null);
 useEffect(()=>{if(scheduleGroupId)scheduleSection.current?.scrollIntoView({block:'nearest'});},[scheduleGroupId]);
 const visibleGroups=catalog.studyGroups.filter(group=>!promotionFilter||group.promotion===promotionFilter);
 const activeScheduleGroup=visibleGroups.find(group=>group.id===scheduleGroupId);
 const [removeGroupId,setRemoveGroupId]=useState<string|null>(null);
 const groupDialog=useRef<HTMLDialogElement>(null);
 const removalGroup=catalog.studyGroups.find(item=>item.id===removeGroupId);
 useEffect(()=>{const dialog=groupDialog.current;if(!dialog)return;if(removalGroup&&!dialog.open)dialog.showModal();if(!removalGroup&&dialog.open)dialog.close();},[removalGroup]);
 const groupPupils=(id:string)=>roster.filter(student=>linkedStudyGroup(student,catalog.studyGroups)?.id===id).length;
 const [promoAction,setPromoAction]=useState<{name:string;kind:'rename'|'remove'}|null>(null);
 const dialogRef=useRef<HTMLDialogElement>(null);
 const [deleteMode,setDeleteMode]=useState<'leave'|'move'>('leave');
 const unlinkedGroups=catalog.studyGroups.filter(group=>!group.promotion||!catalog.promos.includes(group.promotion));
 const unlinkedCourses=catalog.courses.filter(course=>!catalog.promos.includes(course.promo));
 const deletePromo=promoAction?.kind==='remove'?promoAction.name:null;
 useEffect(()=>{
  const dialog=dialogRef.current;if(!dialog)return;
  if(deletePromo&&!dialog.open)dialog.showModal();
  if(!deletePromo&&dialog.open)dialog.close();
 },[deletePromo]);
 const [roomAction,setRoomAction]=useState<{room:string;kind:'edit'|'remove'}|null>(null);
 const [teacherAction,setTeacherAction]=useState<{id:string;action:'assign'|'availability'}|null>(null);
 function openTeacherAction(id:string,action:'assign'|'availability'){
  setTeacherAction(old=>old?.id===id&&old.action===action?null:{id,action});
 }
 const textButton={minHeight:36,border:0,background:'transparent',padding:'0 .2rem',color:'#503184',fontWeight:750,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'};
 function navigate(next:SetupView){setView(next);setTeacherAction(null);setRoomAction(null);setPromoAction(null);setEditingGroup(null);setAddingGroup(false);setNewGroupName('');setScheduleGroupId(null);setPromotionFilter('');setRemoveGroupId(null);setShowAddRoom(false);setMessage('');setGeneration(n=>n+1);}
 const tabs=<nav className="aw-pro-config-tabs" aria-label="Configuration pédagogique" style={{display:'flex',flexWrap:'wrap',gap:6}}>
  {([['promotions','Promotions'],['groupes','Groupes'],['cours','Matières'],['professeurs','Professeurs'],['salles','Salles']] as const).map(([id,title])=><button type="button" key={id} aria-pressed={view===id} style={{...fieldControl,background:view===id?'#efff71':'white',fontWeight:800}} onClick={()=>navigate(id)}>{title}</button>)}
 </nav>;
 function add(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  const input=(key:string)=>String(data.get(key)??'').trim();
  const title=input('name');
  if(!valueIsText(title)||title.toLocaleLowerCase('fr')===unassignedPromotion.toLocaleLowerCase('fr')){setMessage('Renseigne un nom non réservé.');return;}
  if(view==='promotions'){
   const field=input('kind')==='room'?'rooms':'promos';
   const list=catalog[field];
   if(list.length>=100){setMessage('Capacité de la démonstration atteinte.');return;}
   if(list.some(x=>x.toLocaleLowerCase('fr')===title.toLocaleLowerCase('fr'))){setMessage('Ce libellé existe déjà.');return;}
   const stored=save({...catalog,[field]:[...list,title]});
   setMessage(stored?'Libellé ajouté. Il est disponible dans les formulaires de cours et élèves.':'Libellé ajouté ici. La sauvegarde dans ce navigateur est indisponible.');
  }else if(view==='professeurs'){
   if(catalog.teachers.length>=80){setMessage('Capacité de la démonstration atteinte.');return;}
   const weekly=parseWeekly(data);
   if(!weekly){setMessage('Indique une fin après le début de chaque plage cochée.');return;}
   const t:DemoTeacher={id:'teacher-'+crypto.randomUUID(),name:title,blockedDay:-1,blockedStart:0,blockedEnd:1,weekly:weekly.length?weekly:undefined};
   const stored=save({...catalog,teachers:[...catalog.teachers,t]});setMessage(stored?'Professeur fictif ajouté. Associe un cours depuis sa ligne ci-dessous.':'Professeur ajouté ici. La sauvegarde dans ce navigateur est indisponible.');
  }else{
   if(catalog.courses.length>=100){setMessage('Capacité de la démonstration atteinte.');return;}
   const teacher=input('teacher'),promo=input('promo'),room=input('room'),duration=Number(input('duration'));
   if((teacher!==''&&!catalog.teachers.some(x=>x.id===teacher))||!catalog.promos.includes(promo)||!catalog.rooms.includes(room)||![1,2,3,4,5].includes(duration)){setMessage('Renseigne la promotion, la classe et la durée.');return;}
   const c={id:'course-'+crypto.randomUUID(),name:title,teacher,promo,room,duration,pupils:0};
   const stored=save({...catalog,courses:[...catalog.courses,c]});setMessage(stored?'Cours fictif ajouté. Tu peux maintenant le sélectionner dans le planning.':'Cours ajouté ici. La sauvegarde dans ce navigateur est indisponible.');
  }
  e.currentTarget.reset();setGeneration(generation+1);
 }
 const control={minHeight:44,border:'1px solid #dcd5e6',borderRadius:7,padding:'.45rem .65rem',width:'100%'};
 const label={display:'grid',gap:4,fontWeight:700};
 function removePromotion(name:string,replacement:string){
  if(!catalog.promos.includes(name))return;
  const target=catalog.promos.includes(replacement)&&name!==replacement ? replacement : unassignedPromotion;
  const promotionAliases=Object.fromEntries([...Object.entries(catalog.promotionAliases).map(([k,v])=>[k,v===name?target:v] as const),[name,target] as const].filter(([k,v])=>k!==v));
  const ok=save({...catalog,promos:catalog.promos.filter(p=>p!==name),
   courses:catalog.courses.map(course=>course.promo===name?{...course,promo:target}:course),
   studyGroups:catalog.studyGroups.map(group=>group.promotion===name?{...group,promotion:target}:group),promotionAliases});
  setPromoAction(null);
  setMessage(ok?(target===unassignedPromotion?'Promotion supprimée. Les éventuels cours et classes sont conservés sans promotion.':'Promotion supprimée. Les rattachements passent à « '+target+' ».'):'Promotion supprimée ici, sans sauvegarde dans ce navigateur.');
 }
 function promoteList(){
  const values=[...catalog.promos].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
  return <section className="aw-pro-promo-list"><h2>Promotions ({values.length})</h2>
   <style>{roomStyles}</style>
   {!values.length&&<p>Aucune promotion pour l’instant.</p>}
   <ul className="aw-room-list" aria-label="Promotions">
   {values.map(name=>{
    const editing=promoAction?.name===name&&promoAction.kind==='rename';
    const groupsCount=catalog.studyGroups.filter(group=>group.promotion===name).length, pupils=pupilsFor(name);
    return <li key={name} className="aw-room-item">
     {editing ? <form className="aw-room-form aw-promo-edit" onSubmit={event=>{
      event.preventDefault();
      const nextName=String(new FormData(event.currentTarget).get('name')??'').trim();
      if(!valueIsText(nextName)||nextName.toLocaleLowerCase('fr')===unassignedPromotion.toLocaleLowerCase('fr')){setMessage('Indique un nouveau nom non réservé.');return;}
      if(nextName===name){setPromoAction(null);setMessage('Le nom est inchangé.');return;}
      if(catalog.promos.some(p=>p!==name&&p.toLocaleLowerCase('fr')===nextName.toLocaleLowerCase('fr'))){setMessage('Ce nom est déjà utilisé par une autre promotion.');return;}
      const promotionAliases=Object.fromEntries([...Object.entries(catalog.promotionAliases).map(([k,v])=>[k,v===name?nextName:v] as const),[name,nextName] as const].filter(([k,v])=>k!==v));
      const ok=save({...catalog,promos:catalog.promos.map(p=>p===name?nextName:p),
       courses:catalog.courses.map(course=>course.promo===name?{...course,promo:nextName}:course),
       studyGroups:catalog.studyGroups.map(group=>group.promotion===name?{...group,promotion:nextName}:group),promotionAliases});
      setPromoAction(null);setMessage(ok?'Promotion renommée : '+nextName+'.':'Promotion renommée ici, sans sauvegarde dans ce navigateur.');
     }}>
      <input name="name" aria-label={'Nouveau nom de '+name} autoFocus defaultValue={name} required maxLength={100} onFocus={e=>e.currentTarget.select()} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setPromoAction(null);}}}/>
      <button type="submit">Valider</button><button type="button" onClick={()=>setPromoAction(null)}>Annuler</button>
     </form>:<div className="aw-room-row aw-promo-row">
      <div><strong>{name}</strong><small className="aw-promo-counts">{groupsCount} {groupsCount===1?'groupe affecté':'groupes affectés'} · {pupils} {pupils===1?'élève':'élèves'}</small></div><div className="aw-room-actions">
       <button type="button" title="Renommer" aria-label={'Renommer '+name} onClick={()=>{setPromoAction({name,kind:'rename'});setMessage('');}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m15 6 3 3m-12 9 1-4L17 4a1.4 1.4 0 0 1 2 0l1 1a1.4 1.4 0 0 1 0 2L10 17l-4 1Z"/></svg>
       </button>
       <button type="button" title="Supprimer" aria-label={'Supprimer '+name} aria-expanded={promoAction?.name===name&&promoAction.kind==='remove'} onClick={()=>{setDeleteMode('leave');setPromoAction(promoAction?.name===name&&promoAction.kind==='remove'?null:{name,kind:'remove'});setMessage('');}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m2 0-.8 13H7.8L7 7m3 4v5m4-5v5"/></svg>
       </button>
      </div>
     </div>}
    </li>;
   })}
   </ul>
   {deletePromo&&<dialog ref={dialogRef} className="aw-promo-dialog" aria-labelledby="aw-promo-delete-title" onCancel={()=>setPromoAction(null)} onClose={()=>{if(deletePromo)setPromoAction(null);}}>
    <h3 id="aw-promo-delete-title">Supprimer « {deletePromo} » ?</h3>
    <p>{catalog.studyGroups.filter(group=>group.promotion===deletePromo).length} classe(s) et {catalog.courses.filter(course=>course.promo===deletePromo).length} cours rattaché(s) · {pupilsFor(deletePromo)} élève(s).</p>
    <p>Les classes, cours et dossiers existants restent en place. Tu peux choisir une promotion de remplacement ou laisser les rattachements sans promotion.</p>
    <form onSubmit={event=>{event.preventDefault();const choice=String(new FormData(event.currentTarget).get('replacement')??'');if(deleteMode==='move'&&(!choice||choice===deletePromo||!catalog.promos.includes(choice)))return;removePromotion(deletePromo,deleteMode==='move'?choice:'');}}>
     <fieldset><legend>Que faire des éléments rattachés ?</legend>
      <label className="aw-promo-radio"><input type="radio" name="deleteMode" checked={deleteMode==='leave'} onChange={()=>setDeleteMode('leave')}/> Laisser sans promotion</label>
      <label className="aw-promo-radio"><input type="radio" name="deleteMode" checked={deleteMode==='move'} disabled={!catalog.promos.some(name=>name!==deletePromo)} onChange={()=>setDeleteMode('move')}/> Réaffecter à une autre promotion</label>
      {deleteMode==='move'&&<label>Promotion de destination <select name="replacement" required defaultValue=""><option value="">Choisir</option>{catalog.promos.filter(name=>name!==deletePromo).map(name=><option key={name}>{name}</option>)}</select></label>}
     </fieldset>
     <div><button type="button" onClick={()=>setPromoAction(null)}>Annuler</button><button type="submit" className="aw-promo-danger">Supprimer la promotion</button></div>
    </form>
   </dialog>}
  </section>;
 }
 if(view==='promotions')return <div className="aw-pro-sections">{tabs}
   <section className="aw-pro-compact-add"><h2>Ajouter une promotion</h2>
   <form onSubmit={add} className="aw-room-form aw-promo-edit"><input type="hidden" name="kind" value="promo"/><label>Libellé<input name="name" required maxLength={100} placeholder="Ex. Première année"/></label><button type="submit">Ajouter la promotion</button></form></section>
   <p role="status">{message}</p>
  {(unlinkedGroups.length>0||unlinkedCourses.length>0)&&<section className="aw-pro-section"><h2>À réaffecter</h2><p>{unlinkedGroups.length} groupe(s) et {unlinkedCourses.length} matière(s) sans promotion.</p>
   <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{unlinkedGroups.length>0&&<button type="button" style={fieldControl} onClick={()=>navigate('groupes')}>Corriger les groupes</button>}{unlinkedCourses.length>0&&<button type="button" style={fieldControl} onClick={()=>navigate('cours')}>Corriger les matières</button>}</div>
  </section>}
  {promoteList()}
 </div>;
 function groupForm(existing?:StudyGroup){
  return <form key={existing?.id??'new'} className="aw-room-form aw-promo-edit" onSubmit={event=>{
   event.preventDefault();const form=event.currentTarget,data=new FormData(form);
   const name=String(data.get('groupName')??'').trim(),promotion=String(data.get('promotion')??'');
   const year=Number(data.get('year')) as StudyGroup['year'],raw=String(data.get('capacity')??'');
   const capacity=raw?Number(raw):undefined;
   if(!valueIsText(name)||![1,2,3,4,5].includes(year)||!catalog.promos.includes(promotion)||capacity!==undefined&&(!Number.isInteger(capacity)||capacity<1||capacity>1000)){setMessage('Vérifie le libellé, la promotion, l’année et le maximum d’élèves.');return;}
   if((!existing&&catalog.studyGroups.length>=100)||catalog.studyGroups.some(g=>g.id!==existing?.id&&g.promotion===promotion&&g.year===year&&g.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'))){setMessage('Ce groupe existe déjà dans cette promotion et cette année, ou la démo est pleine.');return;}
   const next:StudyGroup=existing?{...existing,name,year,promotion,capacity}:{id:'group-'+crypto.randomUUID(),name,year,promotion,capacity,scheduled:false,day:6,start:600,end:720};
   const stored=save({...catalog,studyGroups:existing?catalog.studyGroups.map(group=>group.id===existing.id?next:group):[...catalog.studyGroups,next]});
   if(promotionFilter&&promotionFilter!==promotion)setPromotionFilter(promotion);
   setMessage(stored?(existing?'Groupe mis à jour.':'Groupe ajouté. Tu peux régler ses horaires plus bas.'):'Groupe modifié ici, sans sauvegarde dans ce navigateur.');
   if(existing)setEditingGroup(null);else{form.reset();setAddingGroup(false);setNewGroupName('');}
  }}>
   <label>Libellé<input name="groupName" defaultValue={existing?.name??newGroupName} maxLength={100} required/></label>
   <label>Promotion<select name="promotion" defaultValue={existing?.promotion&&catalog.promos.includes(existing.promotion)?existing.promotion:promotionFilter} required><option value="">Choisir une promotion</option>{catalog.promos.map(promo=><option key={promo}>{promo}</option>)}</select></label>
   <label>Année<select name="year" defaultValue={existing?.year??1}>{([1,2,3,4,5] as const).map(y=><option key={y} value={y}>{studyYears[y]}</option>)}</select></label>
   <label>Maximum d’élèves<input name="capacity" defaultValue={existing?.capacity??''} type="number" min="1" max="1000" step="1" placeholder="Sans plafond propre"/></label>
   <button type="submit">{existing?'Enregistrer les modifications':'Ajouter le groupe'}</button>
   <button type="button" onClick={()=>existing?setEditingGroup(null):setAddingGroup(false)}>Annuler</button>
  </form>;
 }
 function saveSchedule(event:FormEvent<HTMLFormElement>,group:StudyGroup){
  event.preventDefault();const d=new FormData(event.currentTarget);
  const day=Number(d.get('day')),start=timeValue(d.get('start')),end=timeValue(d.get('end')),room=String(d.get('room')??'');
  if(!weekdays.includes(day)||!Number.isFinite(start)||!Number.isFinite(end)||start>=end||!catalog.rooms.includes(room)){setMessage('Choisis une salle et un créneau valide.');return;}
  if(catalog.studyGroups.some(other=>other.id!==group.id&&other.scheduled!==false&&other.room===room&&other.day===day&&start<other.end&&other.start<end)){setMessage('Cette salle est déjà réservée sur ce créneau.');return;}
  const stored=save({...catalog,studyGroups:catalog.studyGroups.map(other=>other.id===group.id?{...other,day,start,end,room,scheduled:true}:other)});
  setScheduleGroupId(null);setMessage(stored?'Horaires enregistrés.':'Horaires modifiés ici, sans sauvegarde dans ce navigateur.');
 }
 if(view==='groupes')return <div className="aw-pro-sections">{tabs}
  <style>{roomStyles}</style>
  <section className="aw-pro-group-overview" aria-label="Groupes par promotion"><h2>Groupes par promotion</h2>
   <div className="aw-pro-group-cards">
    <button type="button" aria-pressed={!promotionFilter} onClick={()=>{setPromotionFilter('');setScheduleGroupId(null);}}>Toutes les promotions <small>{catalog.studyGroups.length} groupes</small></button>
    {catalog.promos.map(name=><button type="button" key={name} aria-pressed={promotionFilter===name} onClick={()=>{setPromotionFilter(name);setScheduleGroupId(null);}}><strong>{name}</strong><small>{catalog.studyGroups.filter(group=>group.promotion===name).length} groupe(s) · {pupilsFor(name)} élève(s)</small></button>)}
   </div>
  </section>
  <section className="aw-pro-compact-add"><h2>Ajouter un groupe</h2>
   {!addingGroup&&<form className="aw-room-form aw-promo-edit" onSubmit={event=>{
    event.preventDefault();
    if(!valueIsText(newGroupName)){setMessage('Indique le libellé du groupe.');return;}
    if(!catalog.promos.length){setMessage('Ajoute une promotion avant de créer le groupe.');return;}
    setEditingGroup(null);setAddingGroup(true);setMessage('');
   }}>
    <label>Libellé<input maxLength={100} required value={newGroupName} onChange={event=>setNewGroupName(event.target.value)} placeholder="Ex. Groupe A"/></label>
    <button type="submit">Ajouter un groupe</button>
   </form>}
   {addingGroup&&<><p>Associe « {newGroupName} » à une promotion, une année et un créneau.</p>{groupForm()}<button type="button" style={fieldControl} onClick={()=>setAddingGroup(false)}>Annuler l’ajout</button></>}
  </section>
  <section className="aw-pro-promo-list"><h2>Groupes{promotionFilter?' · '+promotionFilter:''} ({visibleGroups.length})</h2>
   {!visibleGroups.length&&<p>Aucun groupe dans cette sélection.</p>}
   <ul className="aw-room-list" aria-label="Groupes de l’institut">{[...visibleGroups].sort((a,b)=>a.year-b.year||a.name.localeCompare(b.name,'fr')).map(group=>{
    const ref=group.promotion&&catalog.promos.includes(group.promotion);
    const count=groupPupils(group.id);
    return <li key={group.id} className="aw-room-item">
     <div className="aw-room-row aw-promo-row">
      <div><strong>{group.name}</strong><small className="aw-promo-counts">{studyYears[group.year]} · {ref?group.promotion:<strong style={{color:'#922735'}}>À réaffecter : promotion manquante</strong>} · {count} {count===1?'élève':'élèves'}{group.capacity?' · maximum '+group.capacity:''}{group.scheduled===false?' · horaires à régler':''}</small></div>
      <div className="aw-room-actions">
       <button type="button" title="Modifier" aria-label={'Modifier '+group.name} aria-expanded={editingGroup===group.id} onClick={()=>{setEditingGroup(editingGroup===group.id?null:group.id);setAddingGroup(false);setMessage('');}}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m15 6 3 3m-12 9 1-4L17 4a1.4 1.4 0 0 1 2 0l1 1a1.4 1.4 0 0 1 0 2L10 17l-4 1Z"/></svg></button>
       <button type="button" title="Supprimer" aria-label={'Supprimer '+group.name} onClick={()=>{setRemoveGroupId(group.id);setMessage('');}}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m2 0-.8 13H7.8L7 7m3 4v5m4-5v5"/></svg></button>
      </div>
     </div>
     {editingGroup===group.id&&groupForm(group)}
    </li>;
   })}</ul>
   {removalGroup&&<dialog ref={groupDialog} className="aw-promo-dialog" aria-labelledby="aw-group-delete-title" onCancel={()=>setRemoveGroupId(null)} onClose={()=>{if(removalGroup)setRemoveGroupId(null);}}>
    <h3 id="aw-group-delete-title">Supprimer « {removalGroup.name} » ?</h3>
    <p>{groupPupils(removalGroup.id)} élève(s) dans ce groupe. Aucun dossier élève ne sera supprimé.</p>
    <form onSubmit={event=>{
     event.preventDefault();const choice=String(new FormData(event.currentTarget).get('target')??'');
     const destination=catalog.studyGroups.find(item=>item.id===choice&&item.id!==removalGroup.id&&item.promotion&&catalog.promos.includes(item.promotion));
     if(choice&&!destination){setMessage('Choisis un groupe de destination valide.');return;}
     if(destination){const cap=effectiveGroupCapacity(destination,destination.room?catalog.roomCapacities[destination.room]:undefined);
      if(cap!==null&&groupPupils(destination.id)+groupPupils(removalGroup.id)>cap){setMessage('Le groupe de destination ne dispose pas d’assez de places.');return;}
     }
     updateRegister(previous=>previous.map(student=>linkedStudyGroup(student,catalog.studyGroups)?.id===removalGroup.id
      ? {...student,studyGroupId:destination?.id??'unassigned',studyYear:destination?.year,studySlot:undefined,
         group:destination?.name??'Groupe non attribué',promo:destination?.promotion??removalGroup.promotion??student.promo}
      :student));
     const ok=save({...catalog,studyGroups:catalog.studyGroups.filter(item=>item.id!==removalGroup.id)});
     setRemoveGroupId(null);setEditingGroup(null);setMessage(ok?'Groupe supprimé. Les dossiers élèves sont conservés.':'Groupe supprimé ici, sans sauvegarde dans ce navigateur.');
    }}>
     {groupPupils(removalGroup.id)>0&&<label>Réaffecter les élèves à <select name="target"><option value="">Laisser sans groupe</option>{catalog.studyGroups.filter(item=>item.id!==removalGroup.id&&item.promotion&&catalog.promos.includes(item.promotion)).map(item=><option key={item.id} value={item.id}>{item.name} · {item.promotion}</option>)}</select></label>}
     <p role="status">{message}</p>
     <div><button type="button" onClick={()=>{setRemoveGroupId(null);setMessage('');}}>Annuler</button><button type="submit" className="aw-promo-danger">Supprimer le groupe</button></div>
    </form>
   </dialog>}
  </section>
 <section className="aw-pro-promo-list aw-pro-group-hours" ref={scheduleSection}><h2>Horaires des groupes</h2>
   {!visibleGroups.length&&<p>Ajoute un groupe pour régler son créneau.</p>}
   <ul className="aw-room-list" aria-label="Horaires des groupes">{visibleGroups.map(group=><li className="aw-room-item" key={group.id}>
    <div className="aw-room-row aw-promo-row"><div><strong>{group.name}</strong><small className="aw-promo-counts">{studyGroupLabel(group)}{group.room?' · '+group.room:''}</small></div>
     <div className="aw-room-actions"><button type="button" aria-expanded={scheduleGroupId===group.id} onClick={()=>setScheduleGroupId(scheduleGroupId===group.id?null:group.id)}>{group.scheduled===false?'Régler les horaires':'Modifier les horaires'}</button></div></div>
    {activeScheduleGroup?.id===group.id&&<form key={group.id} className="aw-room-form aw-promo-edit" onSubmit={event=>saveSchedule(event,group)}>
     <label>Jour <select name="day" defaultValue={group.day}>{weekdays.map(day=><option key={day} value={day}>{days[day]}</option>)}</select></label>
     <label>Début <input name="start" type="time" defaultValue={group.scheduled===false?'':clock(group.start)} required/></label>
     <label>Fin <input name="end" type="time" defaultValue={group.scheduled===false?'':clock(group.end)} required/></label>
     <label>Salle <select name="room" required defaultValue={group.room??''}><option value="">Choisir une salle</option>{catalog.rooms.map(room=><option key={room}>{room}</option>)}</select></label>
     <button type="submit">Enregistrer les horaires</button><button type="button" onClick={()=>setScheduleGroupId(null)}>Annuler</button>
    </form>}
   </li>)}</ul>
 </section>
 <p role="status">{message}</p></div>;
 if(view==='salles')return <div className="aw-pro-sections">{tabs}
  <section className="aw-pro-section"><h2>Salles et capacités</h2>
   <style>{roomStyles}</style>
   <p>Modifie le nom et le nombre de places au même endroit.</p>
   <details className="aw-room-add" open={showAddRoom} onToggle={e=>setShowAddRoom(e.currentTarget.open)}>
    <summary>Ajouter une salle</summary>
    <form className="aw-room-form" onSubmit={e=>{e.preventDefault();const form=e.currentTarget,d=new FormData(form);const room=String(d.get('room')??'').trim(),n=Number(d.get('capacity'));
     if(!valueIsText(room)||!Number.isInteger(n)||n<1||n>1000){setMessage('Indique le nom et un nombre de places valide.');return;}
     if(catalog.rooms.some(r=>r.toLocaleLowerCase('fr')===room.toLocaleLowerCase('fr'))){setMessage('Cette salle existe déjà. Utilise Modifier dans sa ligne.');return;}
     if(catalog.rooms.length>=100){setMessage('Capacité de la démonstration atteinte.');return;}
     const ok=save({...catalog,rooms:[...catalog.rooms,room],roomCapacities:{...catalog.roomCapacities,[room]:n}});setMessage(ok?'Salle '+room+' ajoutée.':'Salle ajoutée ici, sans sauvegarde dans ce navigateur.');form.reset();setShowAddRoom(false);}}>
     <label>Nom <input name="room" maxLength={100} required /></label>
     <label>Places <input name="capacity" type="number" min="1" max="1000" step="1" required /></label>
     <button type="submit">Ajouter</button>
    </form>
   </details>
   {catalog.rooms.length===0 && <p>Aucune salle configurée.</p>}
   <ul className="aw-room-list" aria-label="Salles de l’institut">
   {[...catalog.rooms].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true})).map(room=>{
    const groups=catalog.studyGroups.filter(g=>g.room===room);
    const courses=catalog.courses.filter(c=>c.room===room);
    const used=groups.length+courses.length;
    return <li key={room} className="aw-room-item">
     <div className="aw-room-row"><strong>{room}</strong><span>{catalog.roomCapacities[room] ? catalog.roomCapacities[room]+' places' : 'Capacité à définir'}</span>
      <div className="aw-room-actions">
       <button type="button" aria-expanded={roomAction?.room===room&&roomAction.kind==='edit'} onClick={()=>{setRoomAction(roomAction?.room===room&&roomAction.kind==='edit'?null:{room,kind:'edit'});setMessage('');}}>Modifier<span className="aw-room-sr"> {room}</span></button>
       <button type="button" aria-expanded={roomAction?.room===room&&roomAction.kind==='remove'} onClick={()=>{setRoomAction(roomAction?.room===room&&roomAction.kind==='remove'?null:{room,kind:'remove'});setMessage('');}}>Supprimer<span className="aw-room-sr"> {room}</span></button>
      </div>
     </div>
     {roomAction?.room===room&&roomAction.kind==='edit'&&<form className="aw-room-form aw-room-inline" onSubmit={e=>{
       e.preventDefault();const d=new FormData(e.currentTarget),name=String(d.get('name')??'').trim(),n=Number(d.get('capacity'));
       if(!valueIsText(name)||!Number.isInteger(n)||n<1||n>1000){setMessage('Indique le nom et un nombre de places valide.');return;}
       if(catalog.rooms.some(r=>r!==room&&r.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'))){setMessage('Ce nom est déjà utilisé par une autre salle.');return;}
       const roomCapacities=Object.fromEntries(Object.entries(catalog.roomCapacities).filter(([label])=>label!==room));
       const ok=save({...catalog,rooms:catalog.rooms.map(r=>r===room?name:r),roomCapacities:{...roomCapacities,[name]:n},
        studyGroups:catalog.studyGroups.map(g=>g.room===room?{...g,room:name}:g),courses:catalog.courses.map(c=>c.room===room?{...c,room:name}:c)});
       setMessage(ok?'Salle '+name+' mise à jour : '+n+' places.':'Salle modifiée ici, sans sauvegarde dans ce navigateur.');setRoomAction(null);
     }}>
       <label>Nom <input name="name" defaultValue={room} maxLength={100} required /></label>
       <label>Places <input name="capacity" type="number" min="1" max="1000" step="1" defaultValue={catalog.roomCapacities[room]??''} required /></label>
       <button type="submit">Enregistrer</button><button type="button" onClick={()=>setRoomAction(null)}>Annuler</button>
     </form>}
     {roomAction?.room===room&&roomAction.kind==='remove'&&<div className="aw-room-inline">
       {used?<><p>Cette salle est utilisée par : {[...groups.map(g=>g.name),...courses.map(c=>c.name)].join(', ')}.</p>
         {catalog.rooms.some(r=>r!==room)&&<form className="aw-room-form" onSubmit={e=>{e.preventDefault();
          const target=String(new FormData(e.currentTarget).get('target')??'');
          if(target===room||!catalog.rooms.includes(target)){setMessage('Choisis la salle de remplacement.');return;}
          if(!catalog.roomCapacities[target]){setMessage('Renseigne d’abord la capacité de la salle de remplacement.');return;}
          if(catalog.roomCapacities[room]&&catalog.roomCapacities[target]<catalog.roomCapacities[room]){setMessage('La salle de remplacement doit offrir au moins autant de places pour ce déplacement groupé.');return;}
          if(groups.some(g=>catalog.studyGroups.some(o=>o.room===target&&o.day===g.day&&g.start<o.end&&o.start<g.end))){setMessage('Au moins un créneau est déjà occupé dans la salle de remplacement.');return;}
          const roomCapacities=Object.fromEntries(Object.entries(catalog.roomCapacities).filter(([label])=>label!==room));
          const ok=save({...catalog,rooms:catalog.rooms.filter(r=>r!==room),roomCapacities,
           studyGroups:catalog.studyGroups.map(g=>g.room===room?{...g,room:target}:g),courses:catalog.courses.map(c=>c.room===room?{...c,room:target}:c)});
          setRoomAction(null);setMessage(ok?'Rattachements déplacés vers '+target+' ; salle '+room+' supprimée.':'Modifications appliquées ici, sans sauvegarde dans ce navigateur.');
         }}>
          <label>Salle de remplacement <select name="target" required><option value="">Choisir</option>{catalog.rooms.filter(r=>r!==room).map(r=><option key={r}>{r}</option>)}</select></label>
          <button type="submit">Réaffecter et supprimer</button>
         </form>}
       </>:<>
        <p>Supprimer « {room} » de la démo ?</p>
        <button type="button" onClick={()=>{
         if(catalog.studyGroups.some(g=>g.room===room)||catalog.courses.some(c=>c.room===room))return;
         const roomCapacities=Object.fromEntries(Object.entries(catalog.roomCapacities).filter(([label])=>label!==room));
         const ok=save({...catalog,rooms:catalog.rooms.filter(r=>r!==room),roomCapacities});
         setRoomAction(null);setMessage(ok?'Salle '+room+' supprimée.':'Salle retirée ici, sans sauvegarde dans ce navigateur.');
        }}>Confirmer la suppression</button>
       </>}
       <button type="button" onClick={()=>setRoomAction(null)}>{used?'Fermer':'Annuler'}</button>
     </div>}
    </li>;
   })}
   </ul><p role="status">{message}</p>
  </section>
 </div>;
 return <div className="aw-pro-sections">{tabs}
  <section className="aw-pro-section"><h2>{view==='professeurs'?'Ajouter un professeur':'Ajouter un cours'}</h2><p>Utilise uniquement des exemples fictifs. Ils restent dans ce navigateur et alimentent le planning de démonstration.</p>
   <form onSubmit={add} style={{display:'grid',gap:9,maxWidth:560}}>
    <label style={label}>{view==='professeurs'?'Nom ou prénom du professeur':'Intitulé du cours'}<input name="name" required maxLength={100} style={control}/></label>
    {view==='professeurs'?<>
      <AvailabilityFields key={generation}/>
    </>:<>
      <label style={label}>Professeur<select name="teacher" defaultValue="" style={control}><option value="">Non attribué</option>{catalog.teachers.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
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
   {view==='professeurs'?<>
   <thead><tr><th scope="col">Professeur</th><th scope="col">Cours associés</th><th scope="col">Disponibilités</th><th scope="col">Actions</th></tr></thead>
   <tbody>{catalog.teachers.map(t=><Fragment key={t.id}><tr>
    <th scope="row">{t.name}</th><td>{catalog.courses.filter(c=>c.teacher===t.id).map(c=>c.name).join(', ')||'Aucun'}</td>
    <td>{t.weekly?.length?t.weekly.map(s=>days[s.day]+' '+clock(s.start)+' à '+clock(s.end)).join(', '):t.blockedDay<0?'Non renseignées':'Indisponibilité existante : '+days[t.blockedDay]+' de '+t.blockedStart+' h à '+t.blockedEnd+' h'}</td>
    <td><div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:8}}>
     <button type="button" style={textButton} aria-expanded={teacherAction?.id===t.id&&teacherAction.action==='assign'} onClick={()=>openTeacherAction(t.id,'assign')}>Associer un cours existant</button>
     <button type="button" style={textButton} aria-expanded={teacherAction?.id===t.id&&teacherAction.action==='availability'} onClick={()=>openTeacherAction(t.id,'availability')}>Modifier les disponibilités</button>
    </div>
     <details><summary>Renommer le professeur</summary>
      <form onSubmit={e=>{e.preventDefault();const name=String(new FormData(e.currentTarget).get('teacherName')??'').trim();
       if(!valueIsText(name)){setMessage('Indique un nom.');return;}
       if(catalog.teachers.some(x=>x.id!==t.id&&x.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'))){setMessage('Ce nom est déjà utilisé par un autre professeur de la démo.');return;}
       const stored=save({...catalog,teachers:catalog.teachers.map(x=>x.id===t.id?{...x,name}:x)});
       setMessage(stored?'Nom modifié. Les cours et disponibilités sont conservés.':'Nom modifié ici, sans sauvegarde dans ce navigateur.');
      }}>
       <label>Nouveau nom <input aria-label={'Nouveau nom du professeur '+t.name} name="teacherName" defaultValue={t.name} required maxLength={100} style={fieldControl}/></label>
       <button type="submit" style={fieldControl}>Enregistrer le nom</button>
      </form>
     </details>
     {!catalog.courses.some(c=>c.teacher===t.id)&&<details><summary>Supprimer le professeur</summary>
      <p>Supprimer définitivement « {t.name} » de cette démo ?</p>
      <button type="button" style={fieldControl} onClick={()=>{if(catalog.courses.some(c=>c.teacher===t.id))return;const stored=save({...catalog,teachers:catalog.teachers.filter(x=>x.id!==t.id)});
       setMessage(stored?'Professeur fictif supprimé.':'Professeur retiré ici, sans sauvegarde dans ce navigateur.');}}>Confirmer la suppression</button>
     </details>}
    </td></tr>
    {teacherAction?.id===t.id&&<tr><td colSpan={4} style={{padding:'.8rem',background:'#f7f1fb'}}>
     {teacherAction.action==='assign'?<><p>Associer un cours non attribué à {t.name}.</p>
      <form onSubmit={e=>{e.preventDefault();const id=String(new FormData(e.currentTarget).get('course')??'');if(!catalog.courses.some(c=>c.id===id&&!c.teacher))return;
       save({...catalog,courses:catalog.courses.map(c=>c.id===id?{...c,teacher:t.id}:c)});setMessage('Cours associé à '+t.name+'.');e.currentTarget.reset();}}>
       <label>Cours non attribué <select name="course" required style={fieldControl}><option value="">Choisir</option>{catalog.courses.filter(c=>!c.teacher).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
       <button type="submit" style={fieldControl}>Associer</button>
      </form>
     </>:<><p>Disponibilités de {t.name}</p>
      <form onSubmit={e=>{e.preventDefault();const weekly=parseWeekly(new FormData(e.currentTarget));if(!weekly){setMessage('Indique une fin après le début de chaque plage cochée.');return;}
       save({...catalog,teachers:catalog.teachers.map(x=>x.id===t.id?{...x,blockedDay:-1,weekly:weekly.length?weekly:undefined}:x)});setMessage('Disponibilités de '+t.name+' mises à jour dans la démo.');}}>
       <AvailabilityFields weekly={t.weekly}/>
       <button type="submit" style={fieldControl}>Enregistrer les plages</button>
      </form>
     </>}
    </td></tr>}
    </Fragment>)}</tbody></>:<><thead><tr><th scope="col">Cours</th><th scope="col">Professeur</th><th scope="col">Promo / classe</th><th scope="col">Durée</th><th scope="col">Planning</th></tr></thead><tbody>{catalog.courses.map(c=><tr key={c.id}><th scope="row">{c.name}</th><td>{catalog.teachers.find(t=>t.id===c.teacher)?.name??'Non attribué'}</td><td>{catalog.promos.includes(c.promo)?c.promo:<><strong style={{color:'#922735'}}>À réaffecter : promotion manquante</strong>
    <form onSubmit={event=>{event.preventDefault();const choice=String(new FormData(event.currentTarget).get('targetPromotion')??'');
     if(!catalog.promos.includes(choice))return;const ok=save({...catalog,courses:catalog.courses.map(course=>course.id===c.id?{...course,promo:choice}:course)});setMessage(ok?'Promotion associée à '+c.name+'.':'Modification locale, sans sauvegarde dans ce navigateur.');
    }}>
     <label>Promotion <select name="targetPromotion" aria-label={'Promotion pour '+c.name} required style={fieldControl}><option value="">Choisir</option>{catalog.promos.map(promotion=><option key={promotion}>{promotion}</option>)}</select></label>
     <button type="submit" style={fieldControl}>Associer</button>
    </form></>} / {c.room}</td><td>{c.duration} h</td><td><a href={'/pro/apercu?organisme=institut&rubrique=planning&cours='+encodeURIComponent(c.id)}>Planifier une séance</a></td></tr>)}</tbody></>}
   </table></div>
  </section>
 </div>;
}

const roomStyles=`
.aw-room-add{margin:.65rem 0}.aw-room-add summary{display:list-item;cursor:pointer;width:fit-content;padding:.55rem .7rem;border-radius:.38rem;background:#efff71;font-weight:800;min-height:44px}
.aw-room-list{list-style:none;padding:0;margin:.5rem 0}.aw-room-item{border-top:1px solid #e8e1ee}
.aw-room-row{display:grid;grid-template-columns:minmax(5rem,1fr) minmax(7rem,1fr) minmax(0,auto);align-items:center;gap:.45rem;padding:.3rem 0}
.aw-room-actions,.aw-room-form{display:flex;align-items:end;gap:.45rem;flex-wrap:wrap}
.aw-room-form label{display:grid;gap:.18rem;min-width:0;font-size:.86rem;font-weight:700}
.aw-room-form input,.aw-room-form select,.aw-room-list button,.aw-room-form button{font:inherit;min-height:44px;border:1px solid #dcd5e6;border-radius:.38rem;padding:.3rem .6rem;color:#211832;background:#fff}
.aw-room-form input{width:min(100%,13rem)}.aw-room-form input[type=number]{width:6.5rem}
.aw-room-list button,.aw-room-form button{cursor:pointer;font-size:.83rem;font-weight:750}.aw-room-form button[type=submit]{background:#efff71}
.aw-room-inline,.aw-room-add form{padding:.6rem;background:#f8f5fb;border-radius:.45rem;margin:.25rem 0 .45rem}.aw-room-inline p{margin:0 0 .35rem}
.aw-promo-counts{display:block;color:#544962;font-size:.81rem;margin-top:.17rem}.aw-promo-row{grid-template-columns:minmax(0,1fr) auto}.aw-promo-edit{padding:.35rem 0}.aw-promo-row button svg{display:block}.aw-pro-promo-list h2{margin:.25rem 0;font-size:1.04rem}
 .aw-promo-dialog{position:fixed;top:50%;left:50%;right:auto;bottom:auto;margin:0;transform:translate(-50%,-50%);max-height:calc(100dvh - 1.5rem);overflow:auto;width:min(28rem,calc(100% - 1.5rem));border:1px solid #e6deee;border-radius:.65rem;background:#fff;color:#18141e;padding:clamp(.65rem,3vw,1.15rem);box-shadow:0 12px 40px #0005}.aw-promo-dialog::backdrop{background:#0007}.aw-promo-dialog h3{margin:0 0 .45rem}.aw-promo-dialog p{color:#514663;margin:.25rem 0 .55rem}.aw-promo-dialog label{display:grid;gap:.22rem;font-size:.83rem;font-weight:720} .aw-promo-dialog fieldset{margin:.65rem 0 0;padding:.3rem .6rem;border:1px solid #e6deee;border-radius:.35rem}.aw-promo-dialog legend{font-size:.82rem;font-weight:800}.aw-promo-dialog label.aw-promo-radio{display:flex;align-items:center;gap:.45rem;min-height:44px}.aw-promo-dialog .aw-promo-radio input{accent-color:#62448e}.aw-promo-dialog form>div{display:flex;flex-wrap:wrap;justify-content:end;gap:.42rem;margin:.75rem 0 0}.aw-promo-dialog :is(select,button){min-height:44px;background:white;border:1px solid #d6cadf;border-radius:.38rem;padding:.3rem .6rem;color:#211832;font:inherit}.aw-promo-dialog .aw-promo-danger{background:#a51e2e;border-color:#a51e2e;color:white;font-weight:800}
.aw-pro-compact-add{background:none;border:0;padding:0;box-shadow:none}.aw-pro-compact-add h2{margin:.25rem 0;font-size:1.04rem}.aw-pro-compact-add .aw-promo-edit{margin:0}.aw-pro-group-overview h2{margin:.25rem 0 .45rem;font-size:1.04rem}.aw-pro-group-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:.5rem}.aw-pro-group-cards button{min-height:54px;text-align:left;background:#f3eef8;color:#251834;border:1px solid #e1d7ec;border-radius:.38rem;padding:.38rem .55rem;font:inherit;font-weight:770;cursor:pointer}.aw-pro-group-cards button[aria-pressed=true]{background:#efff71;border-color:#514730}.aw-pro-group-cards small{display:block;color:#544962;font-size:.78rem;margin-top:.17rem}.aw-pro-group-hours{scroll-margin:1rem}
.aw-room-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(max-width:500px){.aw-room-row{grid-template-columns:1fr 1fr}.aw-room-actions{grid-column:1/-1}.aw-promo-row .aw-room-actions{grid-column:2}.aw-room-row>span{text-align:right}}
`;
