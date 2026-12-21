'use client';
import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { useInstituteRegister } from './InstituteStudents';
import { useDemoCatalog } from './InstituteSettings';

import { countAbsences, periods, useInstituteAttendance } from './InstituteAttendance';

const types=['Oral','Écrit','Devoir','Examen','Quiz','Non noté','Autre'] as const;
type Grade={id:string;student:string;period:typeof periods[number];date:string;subject:string;kind:typeof types[number];title:string;value:number|null;outOf:number|null;note:string};
const fixtures:Grade[]=[
 {id:'DEMO-G1',student:'DEMO-01',period:'Trimestre 1',date:'2026-12-10',subject:'Arabe débutant',kind:'Écrit',title:'Vocabulaire de la semaine',value:16.8,outOf:20,note:'Vocabulaire acquis. Revoir les accords.'},
 {id:'DEMO-G2',student:'DEMO-01',period:'Trimestre 1',date:'2026-11-28',subject:'Lecture du Coran',kind:'Oral',title:'Lecture à voix haute',value:9,outOf:10,note:'Bonne fluidité.'},
 {id:'DEMO-G3',student:'DEMO-01',period:'Trimestre 1',date:'2026-11-14',subject:'Arabe débutant',kind:'Devoir',title:'Exercices de lecture',value:14,outOf:20,note:''},
 {id:'DEMO-G4',student:'DEMO-02',period:'Trimestre 1',date:'2026-12-05',subject:'Tajwid',kind:'Oral',title:'Prononciation',value:7.5,outOf:10,note:'Revoir les points d’articulation.'},
];
const storageKey='aw-pro-institute-gradebook-v1';
let lastSaved:string|null=null, labels=fixtures;
const listeners=new Set<()=>void>();
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
function snapshot(){
 try{const serialized=sessionStorage.getItem(storageKey);
  if(serialized!==lastSaved){const next=serialized?JSON.parse(serialized):fixtures;labels=Array.isArray(next)?next:fixtures;lastSaved=serialized;}
 }catch{}
 return labels;
}
const server=()=>fixtures;
function write(next:Grade[]){
 labels=next;try{const raw=JSON.stringify(next);sessionStorage.setItem(storageKey,raw);lastSaved=raw;}catch{}
 listeners.forEach(fn=>fn());
}
const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const dateFormat=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeZone:'UTC'});
const normalized=(value:number,outOf:number)=>outOf>0?value/outOf*100:0;
type ScoredGrade=Grade&{value:number;outOf:number};
const scored=(g:Grade):g is ScoredGrade=>g.value!==null&&g.outOf!==null&&g.outOf>0;
const average=(grades:readonly Grade[])=>{const notes=grades.filter(scored);return notes.length?notes.reduce((sum,g)=>sum+normalized(g.value,g.outOf),0)/notes.length:null;};
function validGrade(value:number,outOf:number){return Number.isFinite(value)&&Number.isFinite(outOf)&&outOf>0&&outOf<=1000&&value>=0&&value<=outOf;}
function asNumber(value:FormDataEntryValue|null){const raw=String(value??'').trim();return raw?Number(raw.replace(',','.')):NaN;}
const gradeOrder=(a:Grade,b:Grade)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id);
function validDate(date:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;const d=new Date(date+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===date;}

export default function InstituteGrades(){
 const records=useInstituteRegister();
 const {catalog}=useDemoCatalog();
 const grades=useSyncExternalStore(subscribe,snapshot,server);
 const attendance=useInstituteAttendance();
 const [group,setGroup]=useState('');
 const [student,setStudent]=useState('');
 const [period,setPeriod]=useState<Grade['period']>('Trimestre 1');
 const [editing,setEditing]=useState<Grade|null>(null);
 const [adding,setAdding]=useState(false);
 const [message,setMessage]=useState('');
 const [templateId,setTemplateId]=useState('');
 const [formKind,setFormKind]=useState<Grade['kind']>('Écrit');
 const [bulletin,setBulletin]=useState(false);
 const groupKey=(row:typeof records[number])=>row.studyGroupId??row.promo+'/'+row.group;
 const groups=Array.from(new Map(records.map(row=>[groupKey(row),row.group+' · '+row.promo])).entries());
 const activeGroup=groups.some(([id])=>id===group)?group:groups[0]?.[0]??'';
 const members=records.filter(row=>groupKey(row)===activeGroup);
 const active=members.find(row=>row.id===student)??members[0];
 const recent=grades.filter(g=>g.student===active?.id&&g.period===period).sort(gradeOrder);
 const subjectNames=Array.from(new Set([...(active?.courses??[]),...catalog.courses.map(course=>course.name)]));
 const datedNotes=recent.filter(scored),latest=datedNotes[0],best=[...datedNotes].sort((a,b)=>normalized(b.value,b.outOf)-normalized(a.value,a.outOf))[0];
 const mean=average(recent);
 const absences=active?countAbsences(attendance,active.id,period):null;
 const templates=grades.filter(row=>row.period===period).sort(gradeOrder).filter((row,index,all)=>all.findIndex(g=>g.title===row.title&&g.subject===row.subject&&g.kind===row.kind&&g.date===row.date&&g.outOf===row.outOf)===index);
 const source=editing??templates.find(row=>row.id===templateId);
 const forEachSubject=Array.from(new Set(recent.map(row=>row.subject))).map(subject=>({subject,summary:average(recent.filter(row=>row.subject===subject))}));
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date());
 function closeForm(){setAdding(false);setEditing(null);setTemplateId('');}
 function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!active)return;
  const d=new FormData(event.currentTarget),subject=String(d.get('subject')??''),kind=types.find(type=>type===d.get('kind'));
  const date=String(d.get('date')??''),title=String(d.get('title')??'').trim(),note=String(d.get('note')??'').trim();
  const value=kind==='Non noté'?null:asNumber(d.get('value')),outOf=kind==='Non noté'?null:asNumber(d.get('outOf'));
  if(!kind||!(subjectNames.includes(subject)||source?.subject===subject)||!validDate(date)||date>today||!title||title.length>100||note.length>400||(kind!=='Non noté'&&(value===null||outOf===null||!validGrade(value,outOf)))){setMessage('Vérifie la date, la matière et le barème : la note doit être comprise entre 0 et le maximum.');return;}
  if(!editing&&grades.length>=300){setMessage('Limite du cahier de notes de démonstration atteinte.');return;}
  const row:Grade={id:editing?.id??'DEMO-'+crypto.randomUUID(),student:active.id,period,date,subject,kind,title,value,outOf,note};
  const previous=snapshot();
  write(editing?previous.map(g=>g.id===editing.id?row:g):[...previous,row]);closeForm();setMessage('Note enregistrée dans cet onglet de démo.');
 }
 return <section className="aw-grades" aria-label="Suivi individuel des élèves">
  <style>{styles}</style><p className="aw-grade-intro">Choisis une classe, un élève et une période. Utilise uniquement des exemples fictifs.</p>
  <div className="aw-grade-controls">
   <label>Classe <select value={activeGroup} onChange={e=>{setGroup(e.target.value);setStudent('');setBulletin(false);closeForm();setMessage('');}}>{groups.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>Élève <select value={active?.id??''} onChange={e=>{setStudent(e.target.value);setBulletin(false);closeForm();setMessage('');}}>{members.map(row=><option key={row.id} value={row.id}>{row.first} {row.last}</option>)}</select></label>
   <label>Période <select value={period} onChange={e=>{setPeriod(periods.find(value=>value===e.target.value)??'Trimestre 1');setBulletin(false);closeForm();setMessage('');}}>{periods.map(value=><option key={value}>{value}</option>)}</select></label>
   <button type="button" className="aw-grade-primary" disabled={!active} onClick={()=>{setAdding(true);setEditing(null);setTemplateId('');setFormKind('Écrit');setBulletin(false);setMessage('');}}>Ajouter une évaluation</button>
   <button type="button" aria-expanded={bulletin} disabled={!active} onClick={()=>{closeForm();setBulletin(v=>!v);}}>Bulletin</button>
  </div>
  {(adding||editing)&&<div>
   {adding&&templates.length>0&&<div className="aw-grade-controls"><label>Réutiliser une évaluation <select value={templateId} onChange={event=>{
    const value=event.target.value;setTemplateId(value);setFormKind(templates.find(t=>t.id===value)?.kind??'Écrit');
   }}><option value="">Nouvelle évaluation</option>{templates.map(t=><option key={t.id} value={t.id}>{t.title} · {t.subject} · {t.date}</option>)}</select></label></div>}
   <form key={editing?.id??(templateId||'create')} onSubmit={save} className="aw-grade-controls aw-grade-form">
    <label>Date <input name="date" type="date" defaultValue={source?.date??today} max={today} required /></label>
    <label>Matière <select name="subject" defaultValue={source?.subject??subjectNames[0]} required>{Array.from(new Set([...subjectNames,...(source?[source.subject]:[])])).map(v=><option key={v}>{v}</option>)}</select></label>
    <label>Type d’évaluation <select name="kind" value={formKind} onChange={e=>setFormKind(types.find(type=>type===e.target.value)??'Écrit')}>{types.map(v=><option key={v}>{v}</option>)}</select></label>
    <label>Titre <input name="title" defaultValue={source?.title??''} placeholder="Ex. Sîra : examen 1" maxLength={100} required /></label>
    {formKind==='Non noté'?<p>Cette évaluation apparaît dans le suivi sans modifier la moyenne.</p>:<>
      <label>Note <input name="value" inputMode="decimal" defaultValue={editing&&editing.value!==null?number.format(editing.value):''} required /></label>
      <label>Sur <input name="outOf" inputMode="decimal" defaultValue={source&&source.outOf!==null?number.format(source.outOf):'20'} required /></label>
    </>}
    <label className="aw-grade-note">Commentaire (facultatif) <textarea name="note" defaultValue={editing?.note??''} rows={2} maxLength={400}/></label>
    <button className="aw-grade-primary" type="submit">Enregistrer l’évaluation</button><button type="button" onClick={closeForm}>Annuler</button>
   </form></div>}
  {bulletin&&active&&<section className="aw-grade-bulletin" aria-label="Bulletin de démonstration">
   <h2>Bulletin · {active.first} {active.last}</h2><p>{active.group} · {period} · Démonstration</p>
   <p>Absences : {absences??'Non renseignées'} · Moyenne générale : {mean===null?'Pas de note':number.format(mean/5)+'/20'}</p>
   {forEachSubject.length>0&&<ul>{forEachSubject.map(row=><li key={row.subject}>{row.subject} : {row.summary===null?'Évaluations non notées':number.format(row.summary/5)+'/20'}</li>)}</ul>}
   <button type="button" onClick={()=>window.print()}>Imprimer ou enregistrer en PDF</button>
  </section>}
  <p role="status">{message}</p>
  <h2>Cahier de notes{active?' · '+active.first+' '+active.last:''}</h2>
  {!recent.length?<p>Aucune note pour cette période.</p>:<div className="aw-grade-scroll" role="region" aria-label="Cahier de notes" tabIndex={0}><table>
   <thead><tr>{['Date','Matière','Type d’évaluation','Titre','Note','Sur','%','Commentaire','Actions'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
   <tbody>{recent.map(g=><tr key={g.id}><td><time dateTime={g.date}>{dateFormat.format(new Date(g.date+'T00:00:00Z'))}</time></td><td>{g.subject}</td><td>{g.kind}</td><th scope="row">{g.title}</th><td>{g.value===null?'Non noté':number.format(g.value)}</td><td>{g.outOf===null?'Sans barème':number.format(g.outOf)}</td><td>{scored(g)?<strong>{number.format(normalized(g.value,g.outOf))} %</strong>:'Non applicable'}</td><td>{g.note||'Non renseigné'}</td>
    <td><button type="button" aria-label={'Modifier '+g.title} onClick={()=>{setAdding(false);setEditing(g);setFormKind(g.kind);setBulletin(false);setMessage('');}}>Modifier</button></td></tr>)}</tbody>
  </table></div>}
  {active&&<dl className="aw-grade-kpis">
   <div><dt>Absences</dt><dd>{absences??'Non renseignées'}</dd></div>
   <div><dt>Dernière note</dt><dd>{latest?number.format(latest.value)+'/'+number.format(latest.outOf):'Pas de note'}</dd></div>
   <div><dt>Meilleure note</dt><dd>{best?number.format(normalized(best.value,best.outOf))+' %':'Pas de note'}</dd></div>
   <div><dt>Moyenne générale</dt><dd>{mean===null?'Pas de note':number.format(mean/5)+'/20 · '+number.format(mean)+' %'}</dd></div>
  </dl>}
  <p className="aw-grade-intro">Toutes les notes de la période ont le même poids dans la moyenne de la démo, quel que soit leur barème.</p>
 </section>;
}
const styles=`
.aw-grades{color:#18141e}.aw-grades h2{margin:.65rem 0;font-size:1.08rem}.aw-grade-intro{color:#5d506a;font-size:.86rem}
.aw-grade-controls{display:flex;flex-wrap:wrap;gap:.45rem;align-items:end;margin:.55rem 0}.aw-grade-controls label{display:grid;min-width:0;gap:.19rem;font-size:.82rem;font-weight:720}
.aw-grade-controls :is(input,select,textarea),.aw-grades button{border:1px solid #d6cadf;border-radius:.37rem;padding:.35rem .54rem;background:#fff;color:#18141e;font:inherit;min-height:44px}
.aw-grades button{font-size:.82rem;cursor:pointer;font-weight:780}.aw-grades button:disabled{opacity:.55}.aw-grades .aw-grade-primary{background:#efff71}
.aw-grade-form{padding:.52rem 0;border-block:1px solid #e6deee}.aw-grade-note{flex:1 1 11rem}
.aw-grade-scroll{overflow:auto}.aw-grade-scroll table{border-collapse:collapse;min-width:50rem;width:100%;font-size:.83rem;text-align:left;background:#fff}.aw-grade-scroll :is(th,td){padding:.46rem .58rem;border-bottom:1px solid #e7deee;text-align:left}.aw-grade-scroll thead{background:#f0e9f8}
.aw-grade-bulletin{border:1px solid #e6deee;border-radius:.5rem;padding:.7rem;margin:.5rem 0}.aw-grade-bulletin ul{padding-left:1rem}
@media print{body:has(.aw-grade-bulletin) *{visibility:hidden!important}body .aw-grade-bulletin,body .aw-grade-bulletin *{visibility:visible!important}body .aw-grade-bulletin{position:absolute;inset:0 auto auto 0;width:95%;border:0;color:#111;background:white}body .aw-grade-bulletin button{display:none!important}}
.aw-grade-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:.5rem}.aw-grade-kpis>div{background:#f4eef8;padding:.5rem .62rem;border-radius:.45rem}.aw-grade-kpis dt{font-size:.78rem;color:#524265}.aw-grade-kpis dd{font-weight:850;margin:.19rem 0 0}
`;
