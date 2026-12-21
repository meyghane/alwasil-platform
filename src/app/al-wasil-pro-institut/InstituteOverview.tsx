'use client';
import Link from 'next/link';
import { countStudyGroup, useInstituteRegister } from './InstituteStudents';
import { effectiveGroupCapacity, studyGroupLabel, studyYears, useDemoCatalog, overlappingGroups } from './InstituteSettings';

const route=(tab:string)=>'/al-wasil-pro-institut?rubrique='+tab;
const euro=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2,minimumFractionDigits:0});
const percent=(value:number,total:number)=>total?Math.round(value*100/total):0;
type Segment={label:string;value:number;color:string};
function Chart({title,total,unit,segments,href,action}:{title:string;total:number;unit:string;segments:Segment[];href:string;action:string}) {
 let start=0;
 const arc=segments.filter(segment=>segment.value>0).map(segment=>{
  const end=start+100*segment.value/total;
  const entry=segment.color+' '+start+'% '+end+'%';start=end;return entry;
 }).join(', ');
 return <article className="aw-over-card">
  <h2>{title}</h2><div className="aw-over-chart">
   <div className="aw-over-pie" aria-hidden="true" style={{background:arc?'conic-gradient('+arc+')':'#e9e3ed'}}><div><strong>{total}</strong><small>{unit}</small></div></div>
   <ul>{segments.map(segment=><li key={segment.label}><span className="aw-over-dot" aria-hidden="true" style={{background:segment.color}}/><span>{segment.label}</span><strong>{segment.value} · {percent(segment.value,total)} %</strong></li>)}</ul>
  </div><Link href={href}>{action} <span aria-hidden="true">↗</span></Link>
 </article>;
}
export default function InstituteOverview() {
 const records=useInstituteRegister();
 const {catalog}=useDemoCatalog();
 const paid=records.filter(student=>student.paid>=student.total).length;
 const partial=records.filter(student=>student.paid>0&&student.paid<student.total).length;
 const unpaid=records.length-paid-partial;
 const late=records.filter(student=>student.due>student.paid);
 const arrears=late.reduce((sum,student)=>sum+Math.max(0,Math.round((student.due-student.paid)*100)),0)/100;
 const assigned=catalog.courses.filter(course=>!!course.teacher&&catalog.teachers.some(teacher=>teacher.id===course.teacher)).length;
 const unassigned=catalog.courses.filter(course=>!course.teacher||!catalog.teachers.some(teacher=>teacher.id===course.teacher));
 const groups=catalog.studyGroups.map(group=>({group,filled:countStudyGroup(records,group,group.promotion),cap:effectiveGroupCapacity(group,group.room?catalog.roomCapacities[group.room]:undefined)}));
 const full=groups.filter(item=>item.cap!==null&&item.filled>=item.cap);
 const noRoom=groups.filter(item=>!item.group.room||!catalog.rooms.includes(item.group.room));
 const needsCapacity=groups.filter(item=>item.group.room&&catalog.rooms.includes(item.group.room)&&!catalog.roomCapacities[item.group.room]);
 const collisions=catalog.studyGroups.flatMap((first,index)=>first.scheduled===false?[]:overlappingGroups(catalog.studyGroups.slice(index+1),first.id,first).map(second=>({first,second})));
 return <section className="aw-over" aria-label="Tableau de bord de l’institut">
  <style>{styles}</style>
  <div className="aw-over-charts">
   <Chart title="Paiements des élèves" total={records.length} unit="élèves" segments={[{label:'Réglé',value:paid,color:'#6541a2'},{label:'Payé en partie',value:partial,color:'#dca239'},{label:'Non payé',value:unpaid,color:'#c45c49'}]} href={route('eleves')} action="Ouvrir Élèves et paiements"/>
   <Chart title="Attribution des cours" total={catalog.courses.length} unit="cours" segments={[{label:'Professeur attribué',value:assigned,color:'#6541a2'},{label:'Sans professeur',value:unassigned.length,color:'#c45c49'}]} href={route('planning')} action="Ouvrir le planning"/>
  </div>
  <section className="aw-over-card aw-over-alerts" aria-labelledby="aw-over-alert-title">
   <h2 id="aw-over-alert-title">À traiter</h2>
   <div className="aw-over-alert">
    <strong>{late.length} {late.length===1?'élève en retard':'élèves en retard'} · {euro.format(arrears)}</strong>
    <Link href={route('eleves')}>Voir les paiements</Link>
   </div>
   <div className="aw-over-alert">
    <strong>{unassigned.length} cours sans professeur</strong>
    <Link href={route('configuration')}>Voir les matières</Link>
    {unassigned.length>0&&<ul>{unassigned.map(course=><li key={course.id}>{course.name}</li>)}</ul>}
   </div>
   <div className="aw-over-alert">
    <strong>{full.length} {full.length===1?'groupe complet ou au-dessus du plafond':'groupes complets ou au-dessus du plafond'}</strong>
    <Link href={route('configuration')}>Voir les groupes</Link>
    {full.length>0&&<ul>{full.map(({group,filled,cap})=><li key={group.id}>{studyYears[group.year]} · {studyGroupLabel(group)} : {filled}/{cap} places</li>)}</ul>}
   </div>
   {collisions.length>0&&<div className="aw-over-alert aw-over-clashes">
    <strong><span aria-hidden="true">⚠ </span>{collisions.length} {collisions.length===1?'chevauchement de groupes':'chevauchements de groupes'}</strong>
    <Link href={route('groupes')}>Vérifier les horaires</Link>
    <ul>{collisions.map(({first,second})=><li key={first.id+'/'+second.id}>{studyGroupLabel(first)}{first.promotion?' · '+first.promotion:''} et {studyGroupLabel(second)}{second.promotion?' · '+second.promotion:''}{first.room&&first.room===second.room?' (même salle : '+first.room+')':''}</li>)}</ul>
   </div>}
   {(noRoom.length>0||needsCapacity.length>0)&&<div className="aw-over-alert">
    <strong>{noRoom.length+needsCapacity.length} {noRoom.length+needsCapacity.length===1?'point salle à vérifier':'points salles à vérifier'}</strong>
    <Link href={route('configuration')}>Ouvrir la configuration</Link>
    <ul>{noRoom.map(({group})=><li key={'room-'+group.id}>{group.name} : salle non attribuée</li>)}
      {needsCapacity.map(({group})=><li key={'cap-'+group.id}>{group.name} : capacité de {group.room} non renseignée</li>)}</ul>
   </div>}
   <p className="aw-over-note">Les absences des professeurs ne sont pas encore enregistrées dans cet aperçu.</p>
  </section>
 </section>;
}
const styles=`
.aw-over{display:grid;gap:.8rem;margin-bottom:.9rem}.aw-over-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:.8rem}
.aw-over-card{min-width:0;background:#fff;border:1px solid #e6deee;border-radius:.72rem;padding:clamp(.65rem,2vw,1.05rem)}
.aw-over-card h2{margin:0 0 .58rem;font-size:1.04rem}.aw-over-card a{display:inline-flex;align-items:center;min-height:44px;color:#523386;font-weight:780;gap:.3rem}
.aw-over-chart{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:clamp(.35rem,2vw,.9rem)}
.aw-over-pie{display:grid;place-items:center;width:clamp(4.5rem,15vw,6.7rem);aspect-ratio:1;border-radius:50%}.aw-over-pie>div{display:grid;place-content:center;text-align:center;background:#fff;border-radius:50%;width:73%;height:73%;line-height:1.04}.aw-over-pie strong{font-size:clamp(1rem,3vw,1.5rem)}.aw-over-pie small{font-size:.72rem}
.aw-over-chart ul,.aw-over-clashes strong{color:#9a2034}.aw-over-alert ul{list-style:none;padding:0;margin:0}.aw-over-chart li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.34rem;border-bottom:1px solid #ede7f2;padding:.36rem 0;font-size:.81rem}.aw-over-chart li:last-child{border-bottom:0}.aw-over-dot{width:.58rem;height:.58rem;border-radius:100%}.aw-over-chart li strong{font-variant-numeric:tabular-nums;white-space:nowrap}
.aw-over-alert{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 .7rem;border-top:1px solid #ede7f2;padding:.22rem 0}.aw-over-alert ul{width:100%;padding-bottom:.35rem;color:#50445c}.aw-over-alert li{font-size:.83rem;margin:.13rem 0}
.aw-over-note{color:#50445c;font-size:.82rem;margin:.5rem 0 0}
@media(max-width:370px){.aw-over-chart{grid-template-columns:1fr}.aw-over-pie{justify-self:center}}
`;
