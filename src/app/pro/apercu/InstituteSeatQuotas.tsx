'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useDemoCatalog } from './InstituteSettings';

export type SeatStatus = 'pending' | 'confirmed' | 'cancelled';
export type SeatBooking = { id: string; courseId: string; channel: 'al-wasil' | 'direct'; status: SeatStatus; expiresAt?: number };
export type SeatState = { quotas: Record<string, number>; bookings: SeatBooking[] };
const MAX = 1000;
const HOLD_MS = 15 * 60 * 1000;
const KEY = 'aw-pro-demo-allocation-v1';

export function seatCounts(state: SeatState, courseId: string, now: number) {
 const quota = state.quotas[courseId] ?? 0;
 const unique = new Map(state.bookings.filter(b => b.courseId === courseId && b.channel === 'al-wasil').map(b => [b.id,b]));
 const confirmed = [...unique.values()].filter(b => b.status === 'confirmed').length;
 const pending = [...unique.values()].filter(b => b.status === 'pending' && Number.isFinite(b.expiresAt) && b.expiresAt! > now).length;
 return { quota, confirmed, pending, remaining: Math.max(0, quota-confirmed-pending) };
}
export function updateQuota(state: SeatState, courseId: string, quota: number, now: number): SeatState {
 const used = seatCounts(state,courseId,now);
 if (!Number.isInteger(quota) || quota < 0 || quota > MAX) throw new Error('Renseignez un nombre entier de places entre 0 et 1 000.');
 if (quota < used.confirmed+used.pending) throw new Error('Le plafond ne peut pas être inférieur aux places confirmées et aux réservations de paiement encore actives.');
 return {...state,quotas:{...state.quotas,[courseId]:quota}};
}
export function holdSeat(state: SeatState, courseId: string, id: string, now: number): SeatState {
 if (state.bookings.some(b=>b.id===id)) return state;
 if (seatCounts(state,courseId,now).remaining < 1) throw new Error('Aucune place Al-Wasil disponible.');
 return {...state,bookings:[...state.bookings,{id,courseId,channel:'al-wasil',status:'pending',expiresAt:now+HOLD_MS}]};
}
export function confirmSeat(state: SeatState, id: string, now: number): SeatState {
 const found=state.bookings.find(b=>b.id===id);
 if (!found || found.channel!=='al-wasil') throw new Error('Réservation Al-Wasil introuvable.');
 if (found.status==='confirmed') return state;
 if(found.status!=='pending'||!Number.isFinite(found.expiresAt)||found.expiresAt!<=now) throw new Error('Réservation expirée ou annulée. Ne pas confirmer automatiquement le paiement.');
 const count=seatCounts(state,found.courseId,now);
 if(count.confirmed+count.pending>count.quota) throw new Error('Quota dépassé. Vérification manuelle requise.');
 return {...state,bookings:state.bookings.map(b=>b.id===id?{...b,status:'confirmed',expiresAt:undefined}:b)};
}
export function cancelHold(state: SeatState,id: string): SeatState {
 return {...state,bookings:state.bookings.map(b=>b.id===id&&b.channel==='al-wasil'&&b.status==='pending'?{...b,status:'cancelled',expiresAt:undefined}:b)};
}
const initial: SeatState={quotas:{arabe:10,coran:6},bookings:[
 {id:'quota-demo-1',courseId:'arabe',channel:'al-wasil',status:'confirmed'},
 {id:'quota-demo-2',courseId:'arabe',channel:'al-wasil',status:'confirmed'},
 {id:'quota-demo-3',courseId:'coran',channel:'al-wasil',status:'confirmed'},
 {id:'quota-demo-direct',courseId:'arabe',channel:'direct',status:'confirmed'},
]};
function read(): SeatState {
 try {
  const raw=sessionStorage.getItem(KEY); if(!raw)return initial;
  const parsed=JSON.parse(raw) as SeatState;
  if(!parsed||typeof parsed.quotas!=='object'||!parsed.quotas||Array.isArray(parsed.quotas)||Object.values(parsed.quotas).some(n=>!Number.isInteger(n)||n<0||n>MAX)||!Array.isArray(parsed.bookings)||parsed.bookings.length>2000)return initial;
  if(!parsed.bookings.every(b=>b&&typeof b.id==='string'&&typeof b.courseId==='string'&&['al-wasil','direct'].includes(b.channel)&&['pending','confirmed','cancelled'].includes(b.status)&&(b.status!=='pending'||Number.isFinite(b.expiresAt))))return initial;
  if(new Set(parsed.bookings.map(b=>b.id)).size!==parsed.bookings.length)return initial;
  return parsed;
 }catch{return initial;}
}
const moneyControl={border:'1px solid #dedbe4',borderRadius:8,minHeight:40,padding:'7px 10px',font:'inherit',background:'#fff',color:'#21172d'};

export default function InstituteSeatQuotas() {
 const {catalog}=useDemoCatalog();
 const [state,setState]=useState(initial);
 const [ready,setReady]=useState(false);
 const [now,setNow]=useState(0);
 const [message,setMessage]=useState('');
 useEffect(()=>{
  setState(read());setNow(Date.now());setReady(true);
  const timer=window.setInterval(()=>setNow(Date.now()),1000*15);
  return ()=>window.clearInterval(timer);
 },[]);
 function apply(change:(current:SeatState, timestamp:number)=>SeatState, success:string) {
  try {
   const timestamp=Date.now(), next=change(read(),timestamp);
   sessionStorage.setItem(KEY,JSON.stringify(next));
   setState(next);setNow(timestamp);setMessage(success+' Modifié dans cet onglet de démonstration.');
  } catch(error) {setMessage(error instanceof Error?error.message:'Impossible de sauvegarder la modification.');}
 }
 function save(event:FormEvent<HTMLFormElement>, courseId:string) {
  event.preventDefault();
  const value=String(new FormData(event.currentTarget).get('quota')??'').trim();
  if(!/^\d+$/.test(value)){setMessage('Renseignez un nombre entier de places.');return;}
  apply((current,timestamp)=>updateQuota(current,courseId,Number(value),timestamp),'Quota enregistré.');
 }
 return <section className="aw-pro-section aw-quota" aria-labelledby="aw-quota-title">
  <style>{`
   .aw-quota{margin-bottom:1rem}.aw-quota-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));margin-top:1rem}
   .aw-quota-card{background:white;border:1px solid #dedbe4;border-radius:12px;padding:1rem;min-width:0}.aw-quota-card h3{margin:0;font-size:1.05rem}.aw-quota-muted{font-size:.85rem;color:#61586b}
   .aw-quota-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.aw-quota-stat{background:#f6f3fa;border-radius:8px;padding:10px;min-width:0}.aw-quota-stat strong{font-size:1.5rem;display:block;color:#503184}.aw-quota-stat span{font-size:.84rem}
   .aw-quota-form{display:flex;align-items:end;gap:8px;flex-wrap:wrap}.aw-quota-form label{display:grid;gap:4px;font-size:.85rem;flex:1}.aw-quota-form input{width:100%;min-width:70px}
   .aw-quota button{min-height:40px;border:1px solid #503184;border-radius:8px;background:#fff;color:#503184;font:inherit;font-size:.87rem;font-weight:700;padding:7px 11px;cursor:pointer}.aw-quota button[type=submit]{background:#6543a1;color:#fff}.aw-quota button:disabled{opacity:.5;cursor:not-allowed}
   .aw-quota details{border-top:1px solid #dedbe4;margin-top:12px;padding-top:9px}.aw-quota summary{cursor:pointer;font-weight:700;font-size:.87rem;color:#503184}.aw-quota details p{font-size:.83rem;margin:.65rem 0}.aw-quota-actions{display:flex;gap:6px;flex-wrap:wrap}
   .aw-quota-progress{width:100%;height:9px;display:flex;background:#eeebf2;border-radius:10px;overflow:hidden;margin:8px 0}.aw-quota-progress i{display:block;height:100%}
  `}</style>
  <h2 id="aw-quota-title">Places réservées à Al-Wasil</h2>
  <p>Définissez le nombre maximal de places que l’institut accepte d’attribuer à Al-Wasil pour chaque offre de cours et promotion. Les inscriptions directes de l’institut ne sont pas comptées ici.</p>
  <p className="aw-quota-muted">Démonstration : les nombres sont fictifs, conservés dans cet onglet uniquement. Stripe et les inscriptions réelles ne sont pas connectés à ce registre. Une réservation de paiement bloque une place pendant 15 minutes, indépendamment des inscriptions confirmées.</p>
  <div className="aw-quota-grid">{catalog.courses.map(course=>{
   const counts=seatCounts(state,course.id,now), holds=state.bookings.filter(b=>b.courseId===course.id&&b.channel==='al-wasil'&&b.status==='pending'&&b.expiresAt!>now);
   const used=counts.confirmed+counts.pending;
   return <article key={course.id} className="aw-quota-card">
    <h3>{course.name}</h3><p className="aw-quota-muted">Promotion {course.promo}</p>
    <div className="aw-quota-stats">
      <div className="aw-quota-stat"><strong>{counts.quota}</strong><span>Places attribuées à Al-Wasil</span></div>
      <div className="aw-quota-stat"><strong>{counts.confirmed}</strong><span>Inscriptions confirmées</span></div>
      <div className="aw-quota-stat"><strong>{counts.pending}</strong><span>Paiements en attente (bloquées)</span></div>
      <div className="aw-quota-stat"><strong>{counts.remaining}</strong><span>Places encore disponibles</span></div>
    </div>
    <div className="aw-quota-progress" aria-hidden="true"><i style={{background:'#6543a1',width:(counts.quota?Math.min(100,counts.confirmed/counts.quota*100):0)+'%'}}/><i style={{background:'#e0ba57',width:(counts.quota?Math.min(100,counts.pending/counts.quota*100):0)+'%'}}/></div>
    <form className="aw-quota-form" onSubmit={e=>save(e,course.id)}>
      <label>Quota maximal <input key={course.id+':'+counts.quota} style={moneyControl} type="number" min={used} max="1000" step="1" name="quota" defaultValue={counts.quota} required disabled={!ready}/></label>
      <button type="submit" disabled={!ready}>Enregistrer</button>
    </form>
    <details><summary>Tester les règles de réservation (démo)</summary><p>Aucun argent ni compte réel. Une confirmation fictive consomme une place ; une annulation d’attente la libère.</p>
      <div className="aw-quota-actions"><button type="button" disabled={!ready||counts.remaining===0||state.bookings.length>=2000} onClick={()=>apply((cur,t)=>holdSeat(cur,course.id,crypto.randomUUID(),t),'Réservation fictive en attente.')}>Simuler une réservation</button></div>
      {holds.map(hold=><div key={hold.id} className="aw-quota-actions"><p>Réservation fictive active · expiration à {new Date(hold.expiresAt!).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</p><button type="button" onClick={()=>apply((cur,t)=>confirmSeat(cur,hold.id,t),'Paiement fictif confirmé.')}>Confirmer fictivement</button><button type="button" onClick={()=>apply(cur=>cancelHold(cur,hold.id),'Réservation fictive annulée.')}>Annuler l’attente</button></div>)}
    </details>
   </article>;
  })}</div>
  {!catalog.courses.length&&<p>Aucune offre de cours. Ajoutez d’abord une matière avec une promotion dans Configuration pédagogique.</p>}
  <p role="status" aria-live="polite" className="aw-quota-muted">{message}</p>
 </section>;
}
