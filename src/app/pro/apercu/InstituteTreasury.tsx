'use client';
import { useState } from 'react';
type Invoice={id:string;student:string;course:string;year:string;due:string;total:number;paid:number};
const rows:Invoice[]=[
 {id:'DEMO-101',student:'Aya Verne',course:'Arabe débutant',year:'2026-2027',due:'2026-12-10',total:120,paid:120},
 {id:'DEMO-102',student:'Adam Loisel',course:'Tajwid',year:'2026-2027',due:'2026-12-12',total:120,paid:60},
 {id:'DEMO-103',student:'Nour Clairmont',course:'Lecture du Coran',year:'2026-2027',due:'2026-12-29',total:90,paid:0},
 {id:'DEMO-104',student:'Yasmine Loisel',course:'Tajwid',year:'2026-2027',due:'2026-12-15',total:90,paid:0},
 {id:'DEMO-105',student:'Idriss Méran',course:'Sciences islamiques',year:'2025-2026',due:'2026-05-22',total:120,paid:120},
];
const demoDate='2026-12-18';
const money=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const date=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeZone:'UTC'});
const fmt=(x:string)=>date.format(new Date(x+'T12:00:00Z'));
const remaining=(x:Invoice)=>x.total-x.paid;
const status=(x:Invoice)=>remaining(x)===0?'Payé':x.due<demoDate?'En retard':'À venir';
const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
const cell={textAlign:'left' as const,padding:'.7rem .55rem',borderBottom:'1px solid #e8e1ee'};
const button={padding:'.5rem .65rem',minHeight:44,border:'1px solid #ded5e9',borderRadius:7,background:'#f4eef9',color:'#503184',fontWeight:800};
export default function InstituteTreasury(){
 const [year,setYear]=useState('2026-2027');
 const [criterion,setCriterion]=useState('Tous');
 const [selected,setSelected]=useState<Invoice|null>(null);
 const [notice,setNotice]=useState('');
 const invoices=rows.filter(x=>x.year===year);
 const paid=sum(invoices.map(x=>x.paid)),due=sum(invoices.map(remaining)),late=sum(invoices.filter(x=>status(x)==='En retard').map(remaining));
 const results=invoices.filter(x=>criterion==='Tous'||status(x)===criterion);
 return <div className="aw-pro-sections">
  <section className="aw-pro-section"><h2>Bilan de l’année scolaire</h2><p>Montants fictifs au 18 décembre 2026. Ici, « encaissé » désigne les paiements reçus, pas le solde d’un compte bancaire.</p>
   <label>Année scolaire <select value={year} onChange={e=>{setYear(e.target.value);setSelected(null);setNotice('');}} style={button}><option>2026-2027</option><option>2025-2026</option></select></label>
   <dl style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(9rem,1fr))',gap:12,margin:'1rem 0 0'}}>
    {[['Encaissé',paid],['Reste à payer',due],['Dont en retard',late]].map(([label,value])=><div key={label} style={{padding:'.5rem 0',borderTop:'2px solid #7652ca'}}><dt>{label}</dt><dd style={{fontWeight:850,margin:0,fontSize:'1.4rem'}}>{money.format(Number(value))}</dd></div>)}
   </dl>
  </section>
  <section className="aw-pro-section"><h2>Détail des paiements</h2><label>État <select value={criterion} onChange={e=>{setCriterion(e.target.value);setSelected(null);setNotice('');}} style={button}>{['Tous','Payé','En retard','À venir'].map(option=><option key={option}>{option}</option>)}</select></label>
   <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:700,borderCollapse:'collapse'}}>
   <caption style={{textAlign:'left',padding:'.65rem 0'}}>Échéances fictives par dossier</caption>
   <thead><tr>{['Élève','Échéance','Attendu','Reçu','Reste','État','Action'].map(k=><th key={k} scope="col" style={cell}>{k}</th>)}</tr></thead>
   <tbody>{results.map(x=><tr key={x.id}><th scope="row" style={cell}>{x.student}<br/><small>{x.course}</small></th><td style={cell}>{fmt(x.due)}</td><td style={cell}>{money.format(x.total)}</td><td style={cell}>{money.format(x.paid)}</td><td style={cell}>{money.format(remaining(x))}</td><td style={cell}>{status(x)}</td>
    <td style={cell}><button type="button" aria-label={'Voir le dossier de '+x.student} onClick={()=>{setSelected(x);setNotice('');}} style={button}>Voir le dossier</button></td></tr>)}</tbody>
   </table></div>
   {results.length===0&&<p>Aucun dossier pour cet état.</p>}
  </section>
  {selected&&<section className="aw-pro-section" aria-label="Dossier de paiement">
   <h2>{selected.student} · {selected.id}</h2><p>{selected.course} · échéance du {fmt(selected.due)}.</p><p>Reste à payer : {money.format(remaining(selected))}.</p>
   {status(selected)==='En retard'&&<details><summary style={{...button,cursor:'pointer'}}>Prévisualiser la relance</summary>
    <p>Objet : Rappel de paiement pour {selected.course}</p>
    <p>Bonjour, il reste {money.format(remaining(selected))} à régler pour le cours {selected.course}. L’échéance était le {fmt(selected.due)}. Vous pourrez consulter la facture et le lien de paiement dans votre espace.</p>
    <button type="button" style={button} onClick={()=>setNotice('Relance simulée. Aucun e-mail ni lien de paiement réel envoyé.')}>Simuler la relance</button>
    <p role="status">{notice}</p>
   </details>}
  </section>}
 </div>;
}
