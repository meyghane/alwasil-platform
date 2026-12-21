'use client';
import { useState,useSyncExternalStore } from 'react';
import { useInstituteRegister } from './InstituteStudents';

export const periods=['Trimestre 1','Trimestre 2','Trimestre 3'] as const;
type Attendance={student:string;date:string;period:typeof periods[number];status:'Présent'|'Absent'|'Excusé'};
const types=['Présent','Absent','Excusé'] as const;
const fixtures:Attendance[]=[
 {student:'DEMO-01',date:'2026-12-10',period:'Trimestre 1',status:'Présent'},
 {student:'DEMO-02',date:'2026-12-12',period:'Trimestre 1',status:'Absent'},
];
const key='aw-pro-institute-attendance-v1';
let cached=fixtures,raw:string|null=null;
const listeners=new Set<()=>void>();
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
const server=()=>fixtures;
function read(){
 try{const item=sessionStorage.getItem(key);if(item!==raw){const parsed=item?JSON.parse(item):fixtures;cached=Array.isArray(parsed)?parsed:fixtures;raw=item;}}catch{}
 return cached;
}
function write(next:Attendance[]){
 cached=next;try{const json=JSON.stringify(next);sessionStorage.setItem(key,json);raw=json;}catch{}
 listeners.forEach(fn=>fn());
}
export function useInstituteAttendance(){return useSyncExternalStore(subscribe,read,server);}
export function countAbsences(rows:readonly Attendance[],student:string,period:Attendance['period']){
 const scoped=rows.filter(row=>row.student===student&&row.period===period);
 return scoped.length?scoped.filter(row=>row.status==='Absent').length:null;
}
export default function InstituteAttendance(){
 const records=useInstituteRegister();
 const marks=useInstituteAttendance();
 const [chosen,setChosen]=useState('');
 const [date,setDate]=useState('2026-12-12');
 const [period,setPeriod]=useState<Attendance['period']>('Trimestre 1');
 const [message,setMessage]=useState('');
 const groupKey=(row:typeof records[number])=>row.studyGroupId??row.promo+'/'+row.group;
 const groups=Array.from(new Map(records.map(row=>[groupKey(row),row.group+' · '+row.promo])).entries());
 const classId=groups.some(([id])=>id===chosen)?chosen:groups[0]?.[0]??'';
 const members=records.filter(row=>groupKey(row)===classId);
 function update(student:string,status:Attendance['status']|''){
  if(!date||!members.some(row=>row.id===student))return;
  const previous=read().filter(row=>!(row.student===student&&row.date===date));
  write(status?[...previous,{student,date,period,status}]:previous);setMessage('Feuille de présence enregistrée dans cet onglet. Le suivi individuel est à jour.');
 }
 return <section className="aw-attendance" aria-label="Feuille de présence">
  <style>{styles}</style><p>Choisis la classe, la date et le trimestre. Une case non renseignée ne compte pas comme une absence. Les entrées sont fictives.</p>
  <div className="aw-attendance-fields">
   <label>Classe <select value={classId} onChange={e=>{setChosen(e.target.value);setMessage('');}}>{groups.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>Date de la séance <input type="date" value={date} onChange={e=>{setDate(e.target.value);setMessage('');}} /></label>
   <label>Période <select value={period} onChange={e=>{setPeriod(periods.find(value=>value===e.target.value)??'Trimestre 1');setMessage('');}}>{periods.map(value=><option key={value}>{value}</option>)}</select></label>
  </div>
  <ul>{members.map(row=><li key={row.id}><label>{row.first} {row.last} <select aria-label={'Présence : '+row.first+' '+row.last} value={marks.find(mark=>mark.student===row.id&&mark.date===date)?.status??''} disabled={!date} onChange={e=>update(row.id,types.find(value=>value===e.target.value)??'')}>
    <option value="">Non renseignée</option>{types.map(value=><option key={value}>{value}</option>)}
  </select></label></li>)}</ul><p role="status">{message}</p>
 </section>;
}
const styles=`
.aw-attendance{color:#18141e}.aw-attendance>p{font-size:.87rem;color:#524265}.aw-attendance-fields{display:flex;flex-wrap:wrap;gap:.45rem;align-items:end}.aw-attendance-fields label{display:grid;gap:.2rem;font-size:.81rem;font-weight:750}.aw-attendance :is(input,select){min-height:44px;background:white;color:#18141e;border:1px solid #d6cadf;border-radius:.37rem;padding:.3rem .55rem;font:inherit}.aw-attendance ul{padding:0;list-style:none}.aw-attendance li{border-top:1px solid #e6deee;padding:.3rem 0}.aw-attendance li label{display:flex;align-items:center;justify-content:space-between;gap:.5rem;font-weight:750}
`;
