'use client';
import { useState } from 'react';
import { useDemoCatalog } from './InstituteSettings';

export const institutePlannerTeachers = [{ id: 'maryam', name: 'S. Maryam', blockedDay: 3, blockedStart: 14, blockedEnd: 17 }, { id: 'youssef', name: 'Pr. Youssef', blockedDay: 6, blockedStart: 9, blockedEnd: 12 }];
export const institutePlannerCourses = [{ id: 'arabe', name: 'Arabe débutant', teacher: 'maryam', promo: '2026-2027', room: 'A1', duration: 2, pupils: 12 }, { id: 'coran', name: 'Coran et tajwid', teacher: 'youssef', promo: 'Janvier 2027', room: 'B2', duration: 1, pupils: 8 }];
const fields = [{ key: 'teacher', label: 'Professeur' }, { key: 'id', label: 'Cours' }, { key: 'promo', label: 'Promotion' }, { key: 'room', label: 'Classe' }] as const;
type Field = typeof fields[number]['key'];
type View = 'jour' | 'semaine' | 'mois';
type Entry = { id: string; course: string; day: string; start: number; instructor?: string; meet?: string };
const demo: Entry[] = [{ id: 'e1', course: 'arabe', day: '2026-12-21', start: 10 }, { id: 'e2', course: 'coran', day: '2026-12-23', start: 15 }, { id: 'e3', course: 'arabe', day: '2026-12-26', start: 11 }];
const format = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' });
const labelDay = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const labelMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateKey = (d: Date) => d.toISOString().slice(0, 10);
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const fromKey = (s: string) => new Date(s + 'T12:00:00Z');
const at = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), n, 12));
const shift = (d: Date, n: number) => at(d, d.getUTCDate() + n);
const monday = (d: Date) => shift(d, -((d.getUTCDay()+6)%7));
const slots = Array.from({length:24},(_,i)=>8+i/2);
const hourLabel=(hour:number)=>String(Math.floor(hour)).padStart(2,'0')+' h'+(hour%1?' 30':'');
const border = '1px solid #dedbe4';
const control = { border, background: '#fff', borderRadius: 8, minHeight: 40, padding: '7px 10px', color: '#080808', font: 'inherit' };
const selected = { ...control, background: '#ecff58', fontWeight: 700, borderColor: '#080808' };

export default function InstitutePlanner({ initialView = 'week', initialCourse }: { initialView?: 'day' | 'week' | 'month'; initialCourse?: string } = {}) {
 const { catalog: { teachers, courses } } = useDemoCatalog();
 const [view,setView] = useState<View>(({ day: 'jour', week: 'semaine', month: 'mois' } as const)[initialView]);
 const [date,setDate] = useState('2026-12-21');
 const [entries,setEntries] = useState(demo);
 const defaultFilters:Record<Field,string[]|null>={teacher:null,id:null,promo:null,room:null};
 const [filters,setFilters] = useState(defaultFilters);
 const [chosen,setChosen] = useState(initialCourse??'arabe');
 const [addDate,setAddDate] = useState('2026-12-23');
 const [hour,setHour] = useState(14);
 const [meet,setMeet] = useState('');
 const [instructor,setInstructor] = useState('__course__');
 const [message,setMessage] = useState('');
 const [detail,setDetail] = useState<Entry|null>(null);
 const day = fromKey(date), week = monday(day);
 const first = at(day,1), nextMonth = new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,1,12));
 const gridStart = view==='mois' ? monday(first) : view==='semaine' ? week : day;
 const monthDays = Math.ceil((nextMonth.getTime()-gridStart.getTime()) / (7*86400000))*7;
 const days = Array.from({length: view==='mois'?monthDays:view==='semaine'?7:1},(_,i)=>shift(gridStart,i));
 const active = courses.find(c=>c.id===chosen)??courses[0];
 const lookup = (id: string) => courses.find(c=>c.id===id)!;
 const teacherFor=(entry:Entry)=>{const id=entry.instructor??lookup(entry.course).teacher;return teachers.some(t=>t.id===id)?id:'';};
 const options = (key:Field) => [...new Set(key==='teacher'?['',...teachers.map(t=>t.id)]:courses.map(c=>c[key]))];
 const optionLabel = (key:Field,value:string) => key==='teacher'?(value?teachers.find(t=>t.id===value)?.name??value:'Non attribué'):key==='id'?lookup(value).name:value;
 const visible = entries.filter(e=>fields.every(({key})=>filters[key] === null || filters[key]?.includes(key==='teacher'?teacherFor(e):lookup(e.course)[key])));
 function toggleFilter(key:Field,value:string){setFilters(current=>{const chosen=current[key]??options(key);return {...current,[key]:chosen.includes(value)?chosen.filter(x=>x!==value):[...chosen,value]};});}
 const showPrivate = detail && lookup(detail.course);
 function changePeriod(direction: number) {
  setDate(dateKey(view==='mois' ? new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+direction,1,12)) : shift(day,direction*(view==='semaine'?7:1))));
 }
 function hasConflict(entry:Entry) {
  const course=lookup(entry.course),id=teacherFor(entry),teacher=teachers.find(t=>t.id===id);
  const dayIndex=fromKey(entry.day).getUTCDay(), hour=entry.start;
  const blocked=Boolean(teacher&&(teacher.weekly?.length
    ? !teacher.weekly.some(slot=>slot.day===dayIndex&&slot.start<=hour*60&&slot.end>=(hour+course.duration)*60)
    : dayIndex===teacher.blockedDay&&hour<teacher.blockedEnd&&hour+course.duration>teacher.blockedStart));
  const clash=entries.some(e=>e.id!==entry.id&&e.day===entry.day&&((Boolean(id)&&teacherFor(e)===id)||lookup(e.course).room===course.room)
    &&hour<e.start+lookup(e.course).duration&&hour+course.duration>e.start);
  return blocked||clash;
 }
 function changeTeacher(entry:Entry,value:string){
  const next={...entry,instructor:value==='__course__'?undefined:value};
  setEntries(list=>list.map(x=>x.id===entry.id?next:x));setDetail(next);
  setMessage(hasConflict(next)?'Conflit de disponibilité : vérifie la séance.':teacherFor(next)?'Professeur mis à jour.':'Séance non attribuée. Le cours et son horaire sont conservés.');
 }
 function add() {
  if (!addDate || Number.isNaN(fromKey(addDate).getTime()) || !slots.includes(hour) || hour+active.duration>20) { setMessage('Choisis une date et un horaire compris dans la journée du planning.'); return; }
  const link=meet.trim();
  if(link&&!/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(link)){setMessage('Utilise un lien de réunion Google Meet au format https://meet.google.com/abc-defg-hij.');return;}
  const entry:Entry={id:'local-'+crypto.randomUUID(),course:active.id,day:addDate,start:hour,instructor:instructor==='__course__'?undefined:instructor,meet:link||undefined};
  const conflict=hasConflict(entry);
  setEntries(list=>[...list,entry]); setDate(addDate); setDetail(entry);
  setMessage(conflict ? 'Conflit de disponibilité : cours ajouté comme simulation à revoir, aucune notification envoyée.' : 'Cours ajouté dans cette simulation uniquement.');
 }
 const entryButton = (e: Entry) => <button key={e.id} type="button" onClick={()=>setDetail(e)} title={lookup(e.course).name} style={{width:'100%',overflowWrap:'anywhere',font:'inherit',fontSize:'.76rem',textAlign:'left',border: border,borderRadius:6,background:hasConflict(e)?'#fff1c8':'#f1e8ff',color:'#2d194c',padding:'3px 4px',marginBottom:2}}>{hourLabel(e.start)} · {lookup(e.course).name}{!teacherFor(e)?' · Non attribué':''}{hasConflict(e)?' · Conflit':''}</button>;
 return <section className="aw-pro-planner" aria-labelledby="institute-planner" style={{padding:'clamp(12px,3vw,26px)',background:'#fff',border,borderRadius:18,color:'#080808'}}>
  <h2 id="institute-planner">Planning de l’institut</h2><p>Démonstration avec des comptes et cours fictifs. Fuseau : Paris.</p>
  <div style={{display:'flex',flexWrap:'wrap',gap:6,alignItems:'center',marginBottom:14}}>
   <button type="button" onClick={()=>changePeriod(-1)} aria-label="Période précédente" style={control}>‹</button>
   <button type="button" onClick={()=>changePeriod(1)} aria-label="Période suivante" style={control}>›</button>
   <button type="button" onClick={()=>setDate(today())} style={control}>Aujourd’hui</button>
   <strong aria-live="polite">{view==='mois'?labelMonth.format(day):view==='semaine'?'Du '+format.format(week)+' au '+format.format(shift(week,6)):format.format(day)}</strong>
   <div role="group" aria-label="Vue du planning" style={{display:'flex',flexWrap:'wrap',gap:4}}>
    {(['jour','semaine','mois'] as const).map(v=><button type="button" key={v} aria-pressed={view===v} onClick={()=>setView(v)} style={view===v?selected:control}>{v[0].toUpperCase()+v.slice(1)}</button>)}
   </div>
  </div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',gap:8,marginBottom:12}} aria-label="Filtres du planning">
   {fields.map(({key,label})=>{
     const list=options(key).sort((a,b)=>optionLabel(key,a).localeCompare(optionLabel(key,b),'fr'));
     const chosen=filters[key]??list;
     const count=chosen.length===list.length?'Tout':chosen.length===0?'Aucun':chosen.length+' sélectionné'+(chosen.length>1?'s':'');
     return <details key={key} style={{border,borderRadius:8,minWidth:0,padding:8}}>
       <summary style={{cursor:'pointer',fontWeight:750}} aria-label={'Filtrer : '+label}>{label} · {count}</summary>
       <div style={{maxHeight:180,overflowY:'auto',marginTop:8}} role="group" aria-label={'Options : '+label}>
         {list.map(value=><label key={value} style={{display:'block',paddingBlock:3}}><input type="checkbox" checked={filters[key]===null||filters[key]?.includes(value)===true} onChange={()=>toggleFilter(key,value)} /> {optionLabel(key,value)}</label>)}
       </div>
       <div style={{display:'flex',flexWrap:'wrap',gap:5,marginTop:8}}>
        <button type="button" style={control} onClick={()=>setFilters(current=>({...current,[key]:null}))}>Tout cocher</button>
        <button type="button" style={control} onClick={()=>setFilters(current=>({...current,[key]:[]}))}>Tout décocher</button>
       </div>
     </details>;
   })}
  </div>
  <p style={{fontSize:'.83rem'}}>Tout est coché au départ. Si tu décoches toutes les valeurs d’un filtre, aucune séance ne s’affiche.</p>
  <button type="button" onClick={()=>setFilters(defaultFilters)} style={control}>Réinitialiser les filtres</button>
  {!visible.length&&<p role="status">Aucune séance ne correspond aux filtres.</p>}
  <div style={{overflowX:'auto',marginBottom:16}}>
   {view==='mois' ? <div style={{display:'grid',gridTemplateColumns:'repeat(7,minmax(0,1fr))',minWidth:680,border}}>
    {['Lun.','Mar.','Mer.','Jeu.','Ven.','Sam.','Dim.'].map(x=><strong style={{padding:5}} key={x}>{x}</strong>)}
    {days.map(d=><div key={dateKey(d)} style={{minHeight:78,borderTop:border,borderRight:border,padding:4,background:d.getUTCMonth()===day.getUTCMonth()?'#fff':'#f7f6f7'}}>
     <button type="button" style={{...control,padding:'1px 5px',minHeight:27}} aria-label={'Voir le '+format.format(d)} onClick={()=>{setDate(dateKey(d));setView('jour');}}>{d.getUTCDate()}</button>
     {visible.filter(e=>e.day===dateKey(d)).map(entryButton)}
    </div>)}
   </div>:<table aria-label="Horaires et cours" style={{width:'100%',minWidth:view==='semaine'?700:0,tableLayout:'fixed',borderCollapse:'collapse'}}>
   <thead><tr><th scope="col" style={{width:56,textAlign:'left'}}>Heure</th>{days.map(d=><th key={dateKey(d)} scope="col" style={{textAlign:'left'}}>{labelDay.format(d)}</th>)}</tr></thead>
   <tbody>{slots.map(slot=><tr key={slot}><th scope="row" style={{fontSize:'.8rem',textAlign:'left',borderTop:border}}>{hourLabel(slot)}</th>
    {days.map(d=><td key={dateKey(d)} style={{height:32,border,verticalAlign:'top',padding:2}}>{visible.filter(e=>e.day===dateKey(d)&&e.start===slot).map(entryButton)}</td>)}</tr>)}</tbody>
   </table>}
  </div>
  <details open={initialCourse?true:undefined} style={{border,borderRadius:10,padding:10}}>
   <summary><strong>Simuler une séance</strong></summary>
   <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'end',marginTop:8}}>
    <label>Cours<br/><select value={active.id} onChange={e=>setChosen(e.target.value)} style={control}>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label>Professeur de la séance<br/><select value={instructor} onChange={e=>setInstructor(e.target.value)} style={control}>
      <option value="__course__">Professeur du cours</option><option value="">Non attribué</option>
      {teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
    </select></label>
    <label>Date<br/><input type="date" value={addDate} onChange={e=>setAddDate(e.target.value)} style={control}/></label>
    <label>Début<br/><select value={hour} onChange={e=>setHour(Number(e.target.value))} style={control}>{slots.map(x=><option key={x} value={x}>{hourLabel(x)}</option>)}</select></label>
    <label>Lien Meet fictif (facultatif)<br/><input type="url" maxLength={70} value={meet} onChange={e=>setMeet(e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" style={control}/></label>
    <button type="button" style={selected} onClick={add}>Simuler l’ajout</button>
   </div>
   <p>{teachers.find(x=>x.id===(instructor==='__course__'?active.teacher:instructor))?.name??'Non attribué'} · {active.promo} · Classe {active.room} · {active.duration} h</p>
   <p>Le planning utilise les indisponibilités renseignées dans Professeurs.</p>
   {message && <p role="status">{message}</p>}
  </details>
  {detail&&showPrivate&&<aside aria-label="Détail privé fictif" style={{marginTop:12,padding:10,border,borderRadius:10,background:'#f7f4fb'}}>
   <strong>{showPrivate.name}</strong> · {format.format(fromKey(detail.day))} · {hourLabel(detail.start)} à {hourLabel(detail.start+showPrivate.duration)}{hasConflict(detail)?' · Conflit à résoudre':''}
   <p>Professeur de la séance : <strong>{teachers.find(x=>x.id===teacherFor(detail))?.name??'Non attribué'}</strong></p>
   <form onSubmit={event=>{event.preventDefault();changeTeacher(detail,String(new FormData(event.currentTarget).get('teacher')??'__course__'));}} style={{display:'flex',flexWrap:'wrap',gap:6,marginBlock:8}}>
    <label>Modifier l’attribution <select key={detail.id} name="teacher" defaultValue={detail.instructor??'__course__'} style={control}>
     <option value="__course__">Professeur du cours</option><option value="">Non attribué</option>
     {teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
    </select></label><button type="submit" style={selected}>Appliquer à cette séance</button>
   </form>
   {message&&<p role="status">{message}</p>}
   <p>{detail.meet ? <>Lien saisi pour la simulation : <code>{detail.meet}</code>. Il n’a pas été envoyé.</> : 'Aucun lien de visio ajouté à cette séance de démonstration.'}</p>
   <details><summary>Aperçu de la notification</summary><p>{showPrivate.name}, {format.format(fromKey(detail.day))} à {hourLabel(detail.start)}. {detail.meet ? 'Le lien Meet serait disponible dans le détail de séance de la classe.' : 'Le lien de connexion n’est pas encore renseigné.'}</p></details>
   <p>Destinataires simulés : {teacherFor(detail)?(teachers.find(t=>t.id===teacherFor(detail))?.name??'Professeur')+' et ':''}{showPrivate.pupils} inscrits de la classe {showPrivate.room}. Aucun envoi.</p>
   <button type="button" onClick={()=>setDetail(null)} style={control}>Fermer le détail</button>
  </aside>}
 </section>;
}
