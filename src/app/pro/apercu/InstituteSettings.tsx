'use client';
import { Fragment, useEffect, useState, type FormEvent } from 'react';

export type WeeklySlot={day:number;start:number;end:number};
export type DemoTeacher={id:string;name:string;blockedDay:number;blockedStart:number;blockedEnd:number;weekly?:WeeklySlot[]};
export type StudyGroup={id:string;year:1|2|3;name:string;day:number;start:number;end:number};
export const studyYears={1:'Première année',2:'Deuxième année',3:'Troisième année'} as const;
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
export const studyGroupLabel=(group:StudyGroup)=>group.name+' · '+days[group.day]+' '+clock(group.start)+' à '+clock(group.end);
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
type Catalog={teachers:DemoTeacher[];courses:DemoCourse[];promos:string[];rooms:string[];studyGroups:StudyGroup[]};
const initial:Catalog={teachers:demoTeachers,courses:demoCourses,promos:['2026-2027','Janvier 2027'],rooms:['A1','B2'],studyGroups:initialGroups};
function valueIsText(v:unknown){return typeof v==='string'&&v.trim().length>0&&v.length<=120;}
function read():Catalog{
 try {
  const item=sessionStorage.getItem(key);if(!item)return initial;
  const p=JSON.parse(item) as Catalog;
  const teachers=p?.teachers;
  const courses=p?.courses;
  if(!Array.isArray(teachers)||!Array.isArray(courses)||teachers.length>80||courses.length>100)return initial;
  if(!teachers.every(x=>x&&valueIsText(x.id)&&valueIsText(x.name)&&Number.isInteger(x.blockedDay)&&x.blockedDay>=-1&&x.blockedDay<=6&&Number.isInteger(x.blockedStart)&&Number.isInteger(x.blockedEnd)&&x.blockedStart>=0&&x.blockedEnd<=24&&x.blockedEnd>x.blockedStart&&(x.weekly===undefined||(Array.isArray(x.weekly)&&x.weekly.length<=7&&x.weekly.every(s=>s&&weekdays.includes(s.day)&&Number.isInteger(s.start)&&Number.isInteger(s.end)&&s.start>=0&&s.end<1440&&s.start<s.end)))))return initial;
  if(!courses.every(x=>x&&valueIsText(x.id)&&valueIsText(x.name)&&valueIsText(x.promo)&&valueIsText(x.room)&&[1,2,3].includes(x.duration)&&Number.isInteger(x.pupils)&&x.pupils>=0&&(x.teacher===''||teachers.some(t=>t.id===x.teacher))))return initial;
  if(demoCourses.some(x=>!courses.some(y=>y.id===x.id)))return initial;
  const options=(values:unknown,fallback:string[],used:string[])=>[...new Set([...(Array.isArray(values)?values.filter(value=>valueIsText(value)).slice(0,100) as string[]:fallback),...used])];
  const groupData=Array.isArray(p.studyGroups)?p.studyGroups.slice(0,100):initialGroups;
  const studyGroups=groupData.filter(g=>g&&valueIsText(g.id)&&valueIsText(g.name)&&[1,2,3].includes(g.year)&&weekdays.includes(g.day)&&Number.isInteger(g.start)&&Number.isInteger(g.end)&&g.start>=0&&g.end<1440&&g.start<g.end);
  return {teachers,courses,promos:options(p.promos,initial.promos,courses.map(c=>c.promo)),rooms:options(p.rooms,initial.rooms,courses.map(c=>c.room)),studyGroups};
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
type SetupView='cours'|'professeurs'|'promotions';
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
 const [view,setView]=useState<SetupView>(initialView);
 const [message,setMessage]=useState('');
 const [generation,setGeneration]=useState(0);
 const [teacherAction,setTeacherAction]=useState<{id:string;action:'assign'|'availability'}|null>(null);
 function openTeacherAction(id:string,action:'assign'|'availability'){
  setTeacherAction(old=>old?.id===id&&old.action===action?null:{id,action});
 }
 const textButton={minHeight:36,border:0,background:'transparent',padding:'0 .2rem',color:'#503184',fontWeight:750,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'};
 function navigate(next:SetupView){setView(next);setTeacherAction(null);setMessage('');setGeneration(n=>n+1);}
 const tabs=<nav className="aw-pro-section" aria-label="Configuration pédagogique" style={{display:'flex',flexWrap:'wrap',gap:6}}>
  {([['cours','Cours et groupes'],['professeurs','Professeurs'],['promotions','Promotions et classes']] as const).map(([id,title])=><button type="button" key={id} aria-pressed={view===id} style={{...fieldControl,background:view===id?'#efff71':'white',fontWeight:800}} onClick={()=>navigate(id)}>{title}</button>)}
 </nav>;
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
   const weekly=parseWeekly(data);
   if(!weekly){setMessage('Indique une fin après le début de chaque plage cochée.');return;}
   const t:DemoTeacher={id:'teacher-'+crypto.randomUUID(),name:title,blockedDay:-1,blockedStart:0,blockedEnd:1,weekly:weekly.length?weekly:undefined};
   const stored=save({...catalog,teachers:[...catalog.teachers,t]});setMessage(stored?'Professeur fictif ajouté. Associe un cours depuis sa ligne ci-dessous.':'Professeur ajouté ici. La sauvegarde dans l’onglet est indisponible.');
  }else{
   if(catalog.courses.length>=100){setMessage('Capacité de la démonstration atteinte.');return;}
   const teacher=input('teacher'),promo=input('promo'),room=input('room'),duration=Number(input('duration'));
   if((teacher!==''&&!catalog.teachers.some(x=>x.id===teacher))||!catalog.promos.includes(promo)||!catalog.rooms.includes(room)||![1,2,3].includes(duration)){setMessage('Renseigne la promotion, la classe et la durée.');return;}
   const c={id:'course-'+crypto.randomUUID(),name:title,teacher,promo,room,duration,pupils:0};
   const stored=save({...catalog,courses:[...catalog.courses,c]});setMessage(stored?'Cours fictif ajouté. Tu peux maintenant le sélectionner dans le planning.':'Cours ajouté ici. La sauvegarde dans l’onglet est indisponible.');
  }
  e.currentTarget.reset();setGeneration(generation+1);
 }
 const control={minHeight:44,border:'1px solid #dcd5e6',borderRadius:7,padding:'.45rem .65rem',width:'100%'};
 const label={display:'grid',gap:4,fontWeight:700};
 function manageLabel(field:'promos'|'rooms',oldName:string,action:'rename'|'remove'|'move',newName=''){
  const groupKey=field==='promos'?'promo':'room';
  const other=field==='promos'?'rooms':'promos';
  const linked=catalog.courses.filter(course=>course[groupKey]===oldName).length;
  if(!catalog[field].includes(oldName))return;
  if(action!=='rename'&&linked){setMessage('Ce libellé est utilisé par '+linked+' cours. Change leur rattachement avant de le retirer.');return;}
  if(action==='rename'){
   const name=newName.trim();
   if(!valueIsText(name)){setMessage('Saisis un nouveau nom.');return;}
   if(name===oldName){setMessage('Le nom est inchangé.');return;}
   if(catalog[field].some(x=>x!==oldName&&x.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'))){setMessage('Ce libellé existe déjà.');return;}
   const ok=save({...catalog,[field]:catalog[field].map(x=>x===oldName?name:x),courses:catalog.courses.map(course=>course[groupKey]===oldName?{...course,[groupKey]:name}:course)});
   setMessage(ok?'Libellé renommé'+(linked?' et mis à jour dans les cours associés.':'.'):'Libellé renommé ici, sans sauvegarde dans l’onglet.');
   return;
  }
  if(action==='move'&&catalog[other].some(x=>x.toLocaleLowerCase('fr')===oldName.toLocaleLowerCase('fr'))){setMessage('Ce libellé existe déjà dans l’autre liste.');return;}
  if(action==='move'&&catalog[other].length>=100){setMessage('Capacité de la démonstration atteinte.');return;}
  const ok=save({...catalog,[field]:catalog[field].filter(x=>x!==oldName),[other]:action==='move'?[...catalog[other],oldName]:catalog[other]});
  setMessage(ok?(action==='move'?'Libellé déplacé vers '+(other==='rooms'?'Classes.':'Promotions.'):'Libellé supprimé.'):'Modification locale, sans sauvegarde dans l’onglet.');
 }
 function labels(field:'promos'|'rooms'){
  const title=field==='promos'?'Promotions':'Classes';
  const target=field==='promos'?'Classes':'Promotions';
  const courseField=field==='promos'?'promo':'room';
  const values=[...catalog[field]].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
  return <details className="aw-pro-section">
   <summary style={{cursor:'pointer',minHeight:39,fontWeight:850}}>{title} ({values.length})</summary>
   {!values.length&&<p>Aucun libellé dans cette liste.</p>}
   {values.map(name=>{
    const linked=catalog.courses.filter(c=>c[courseField]===name).length;
    return <details key={name} style={{padding:'.5rem 0',borderTop:'1px solid #e8e1ee'}}>
     <summary style={{cursor:'pointer',minHeight:34}}><strong>{name}</strong>{linked?' · '+linked+' cours associé'+(linked>1?'s':''):''}</summary>
     <form onSubmit={e=>{e.preventDefault();const value=String(new FormData(e.currentTarget).get('rename')??'');manageLabel(field,name,'rename',value);}} style={{display:'flex',flexWrap:'wrap',alignItems:'end',gap:6,marginBottom:8}}>
      <label>Nouveau nom <input aria-label={'Nouveau nom pour '+name} name="rename" defaultValue={name} required maxLength={100} style={fieldControl}/></label>
      <button type="submit" style={fieldControl}>Renommer</button>
     </form>
     {linked?<p>Ce libellé est utilisé. Tu peux le renommer, mais pas le déplacer ni le supprimer tant qu’il est lié à un cours.</p>:<>
      <button type="button" style={fieldControl} onClick={()=>manageLabel(field,name,'move')}>Déplacer vers {target}</button>
      <details style={{marginTop:6}}><summary style={{cursor:'pointer'}}>Supprimer</summary>
       <p>Retirer « {name} » de {title.toLowerCase()} ?</p>
       <button type="button" style={fieldControl} onClick={()=>manageLabel(field,name,'remove')}>Confirmer la suppression</button>
      </details>
     </>}
    </details>;
   })}
  </details>;
 }
 if(view==='promotions')return <div className="aw-pro-sections">{tabs}
  <section className="aw-pro-section"><h2>Ajouter une promotion ou une classe</h2><p>Choisis tes propres noms, par exemple « Rentrée 2027 » pour une promotion, et « A1 » pour une classe. Exemples fictifs uniquement.</p>
   <form onSubmit={add} style={{display:'grid',gap:9,maxWidth:560}}>
    <label style={label}>Type<select name="kind" style={control}><option value="promo">Promotion</option><option value="room">Classe</option></select></label>
    <label style={label}>Libellé<input name="name" required maxLength={100} style={control}/></label>
    <button type="submit" style={{...control,width:'fit-content',borderColor:'#17151e',background:'#efff71',fontWeight:850}}>Ajouter le libellé fictif</button>
   </form>
  </section>
  <p role="status" style={{margin:0}}>{message}</p>
  <section className="aw-pro-section"><h2>Années et créneaux d’inscription</h2>
   <p>Les groupes ci-dessous sont proposés uniquement pour leur année.</p>
   <div>{([1,2,3] as const).map(year=><section key={year}><h3>{studyYears[year]}</h3><ul>{catalog.studyGroups.filter(g=>g.year===year).map(group=><li key={group.id}>{studyGroupLabel(group)}</li>)}</ul></section>)}</div>
   <details><summary>Ajouter un groupe et son créneau</summary>
   <form style={{display:'grid',gap:9,maxWidth:560}} onSubmit={e=>{
    e.preventDefault();const form=e.currentTarget, data=new FormData(form);
    const name=String(data.get('groupName')??'').trim();
    const year=Number(data.get('year')) as StudyGroup['year'], day=Number(data.get('day'));
    const start=timeValue(data.get('start')),end=timeValue(data.get('end'));
    if(!valueIsText(name)||![1,2,3].includes(year)||!weekdays.includes(day)||!Number.isFinite(start)||!Number.isFinite(end)||start>=end){setMessage('Vérifie le nom, l’année et le créneau du groupe.');return;}
    if(catalog.studyGroups.length>=100||catalog.studyGroups.some(g=>g.year===year&&g.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'))){setMessage('Ce groupe existe déjà dans cette année, ou la démo est pleine.');return;}
    const stored=save({...catalog,studyGroups:[...catalog.studyGroups,{id:'group-'+crypto.randomUUID(),year,name,day,start,end}]});
    setMessage(stored?'Groupe ajouté aux inscriptions de cette année.':'Groupe ajouté ici, sans sauvegarde dans l’onglet.');
    form.reset();
   }}>
    <label style={label}>Nom du groupe<input name="groupName" maxLength={100} required style={control}/></label>
    <label style={label}>Année<select name="year" style={control}><option value="1">Première année</option><option value="2">Deuxième année</option><option value="3">Troisième année</option></select></label>
    <label style={label}>Jour<select name="day" defaultValue="6" style={control}>{weekdays.map(day=><option key={day} value={day}>{days[day]}</option>)}</select></label>
    <label style={label}>Début<input name="start" type="time" required style={control}/></label>
    <label style={label}>Fin<input name="end" type="time" required style={control}/></label>
    <button type="submit" style={fieldControl}>Enregistrer le groupe</button>
   </form></details>
  </section>
  {labels('promos')}
  {labels('rooms')}
 </div>;
 return <div className="aw-pro-sections">{tabs}
  <section className="aw-pro-section"><h2>{view==='professeurs'?'Ajouter un professeur':'Ajouter un cours'}</h2><p>Utilise uniquement des exemples fictifs. Ils restent dans cet onglet et alimentent le planning de démonstration.</p>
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
       setMessage(stored?'Nom modifié. Les cours et disponibilités sont conservés.':'Nom modifié ici, sans sauvegarde dans l’onglet.');
      }}>
       <label>Nouveau nom <input aria-label={'Nouveau nom du professeur '+t.name} name="teacherName" defaultValue={t.name} required maxLength={100} style={fieldControl}/></label>
       <button type="submit" style={fieldControl}>Enregistrer le nom</button>
      </form>
     </details>
     {!catalog.courses.some(c=>c.teacher===t.id)&&<details><summary>Supprimer le professeur</summary>
      <p>Supprimer définitivement « {t.name} » de cette démo ?</p>
      <button type="button" style={fieldControl} onClick={()=>{if(catalog.courses.some(c=>c.teacher===t.id))return;const stored=save({...catalog,teachers:catalog.teachers.filter(x=>x.id!==t.id)});
       setMessage(stored?'Professeur fictif supprimé.':'Professeur retiré ici, sans sauvegarde dans l’onglet.');}}>Confirmer la suppression</button>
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
    </Fragment>)}</tbody></>:<><thead><tr><th scope="col">Cours</th><th scope="col">Professeur</th><th scope="col">Promo / classe</th><th scope="col">Durée</th><th scope="col">Planning</th></tr></thead><tbody>{catalog.courses.map(c=><tr key={c.id}><th scope="row">{c.name}</th><td>{catalog.teachers.find(t=>t.id===c.teacher)?.name??'Non attribué'}</td><td>{c.promo} / {c.room}</td><td>{c.duration} h</td><td><a href={'/pro/apercu?organisme=institut&rubrique=planning&cours='+encodeURIComponent(c.id)}>Planifier une séance</a></td></tr>)}</tbody></>}
   </table></div>
  </section>
 </div>;
}
