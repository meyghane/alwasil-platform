'use client';
import {useEffect,useState} from 'react';
import {blankOffer,changeKind,kidNoorOffers,kinds,offerMissing,previewOffer,removeOffer,sampleOffers,updateOffer,validOfferList,type Offer,type OfferKind} from './MultiOfferModel';
import {defaultTicketSettings,draftEvidence,ticketDecision,type TicketSettings,type Evidence} from './TicketingPreviewModel';
const ticketStorage='aw-ux-ticketing-kidnoor-v1';
const storage='aw-ux-offers-kidnoor-v1';
const fields: {key:keyof Offer; label:string;type?:string}[]=[
 {key:'title',label:'Intitulé'},{key:'subject',label:'Matière / cursus'},{key:'audience',label:'Public / âge'},{key:'format',label:'Format'},{key:'schedule',label:'Créneaux / période'},
 {key:'amount',label:'Prix total en euros',type:'decimal'},{key:'frequency',label:'Fréquence'},{key:'hours',label:'Nombre d’heures',type:'numeric'},{key:'trialSessions',label:'Nombre de cours gratuits',type:'numeric'},{key:'quota',label:'Quota confié',type:'numeric'},{key:'terms',label:'Conditions et durée de validité'}
];
function showField(k:keyof Offer, kind:OfferKind){
 return k==='amount'?['oneoff','subscription','credits'].includes(kind):k==='frequency'?kind==='subscription':k==='hours'?kind==='credits':k==='trialSessions'?kind==='trial':k==='quota'?kind!=='waitlist':true;
}
function OfferCard({offer,settings,evidence=draftEvidence}:{offer:Offer;settings:TicketSettings;evidence?:Evidence}){
 const p=previewOffer(offer);
 const ticket=ticketDecision(offer.kind,settings,evidence);
 return <article className="offer-summary"><p className="muted">{p.kind} · {p.quota}</p><h4>{p.title}</h4><p>{p.subject||'Matière à préciser'} · {p.audience||'Public à préciser'}</p><p><strong>{p.amount}</strong> · {p.period}</p><p>{p.format||'Format à confirmer'} · {p.schedule||'Créneaux à confirmer'}</p><p className="muted">{p.terms||'Conditions à confirmer'}</p><button disabled type="button" aria-describedby={'reason-'+offer.id}>{ticket.kind==='none'?p.action:ticket.label}</button><p className="muted" id={'reason-'+offer.id}>{ticket.reason} · aperçu uniquement</p></article>;
}
export default function MultiOfferWorkspace(){
 const [offers,setOffers]=useState(kidNoorOffers),[selected,setSelected]=useState<string|null>('coran'),[status,setStatus]=useState('');
 const [fixtures,setFixtures]=useState(false);
 const [ticketSettings,setTicketSettings]=useState<TicketSettings>(defaultTicketSettings);
 useEffect(()=>{try{const enabled=sessionStorage.getItem(ticketStorage);if(enabled==='true')setTicketSettings({...defaultTicketSettings,enabled:true});}catch{}},[]);
 function toggleTicketing(enabled:boolean){setTicketSettings({...defaultTicketSettings,enabled});try{sessionStorage.setItem(ticketStorage,String(enabled));setStatus('Préférence enregistrée uniquement dans cette démo. Aucun paiement activé.');}catch{setStatus('Préférence non enregistrée hors de cette page.');}}
 const current=offers.find(o=>o.id===selected);
 useEffect(()=>{try{const raw=sessionStorage.getItem(storage);if(raw){const data:unknown=JSON.parse(raw);if(validOfferList(data)){setOffers(data);setSelected(data[0]?.id??null);}}}catch{}},[]);
 function save(){try{sessionStorage.setItem(storage,JSON.stringify(offers));setStatus('Brouillon enregistré dans cet onglet. Rien n’est publié.');}catch{setStatus('Sauvegarde locale indisponible. Gardez cet onglet ouvert.');}}
 function add(){if(offers.length>=60){setStatus('Limite de 60 offres pour la démo.');return;}const id=crypto.randomUUID();setOffers(old=>[...old,blankOffer(id)]);setSelected(id);setStatus('Nouvelle offre en brouillon.');}
 function edit(next:Offer){setOffers(old=>updateOffer(old,next));setStatus('Modifications non enregistrées.');}
 return <div className="multi-offers">
 <style>{`
 .multi-offers{min-width:0} .multi-offers .offer-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.multi-offers .offer-list{display:grid;gap:5px}.multi-offers .offer-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:1px solid #dedbe4;padding:8px 0}.multi-offers .offer-row>span{min-width:0;overflow-wrap:anywhere;flex:1}.multi-offers .offer-row button,.multi-offers .offer-tools button{border-radius:999px;min-height:44px}.multi-offers .offer-row button[aria-pressed=true]{background:#ECFF58;color:#080808}.multi-offers .offer-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}.multi-offers input,.multi-offers select,.multi-offers textarea{width:100%;min-width:0;box-sizing:border-box;font:inherit;border:1px solid #d8d0e3;padding:10px;min-height:44px;border-radius:7px}.multi-offers .offer-summary{border:1px solid #dedbe4;padding:12px;border-radius:9px;min-width:0;overflow-wrap:anywhere}.multi-offers .offer-summary h4{margin:4px 0}.multi-offers .offer-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px}.multi-offers .offer-item-title{font-weight:750}.multi-offers button:focus-visible,.multi-offers input:focus-visible,.multi-offers select:focus-visible,.multi-offers textarea:focus-visible{outline:3px solid #7652CA;outline-offset:2px}.multi-offers label{min-width:0}.multi-offers .muted{overflow-wrap:anywhere}@media(max-width:600px){.multi-offers .offer-form{grid-template-columns:minmax(0,1fr)}}
 `}</style>
 <h2>Cours et offres</h2><p className="muted">Les informations publiques relevées servent de référence ; aucun prix ni quota commercial n’est approuvé. Démo locale, ne saisissez pas de données personnelles.</p>
 <div style={{borderBottom:'1px solid #dedbe4',paddingBottom:12,marginBottom:12}}><label style={{display:'flex',alignItems:'center',gap:10,fontWeight:700}}><input type="checkbox" role="switch" style={{width:22,minHeight:22,accentColor:'#7652CA'}} checked={ticketSettings.enabled} onChange={e=>toggleTicketing(e.target.checked)} aria-describedby="ticketing-help" />Activer la billetterie Al-Wasil</label><p className="muted" id="ticketing-help">{ticketSettings.enabled?'Préférence activée en démo ; paiement bloqué tant que Stripe, les offres et les places ne sont pas validés.':'Désactivée par défaut. Les liens officiels d’inscription ou les contacts publics vérifiés restent possibles si l’offre le permet.'} Sortir du site peut ajouter une étape et réduire le taux de finalisation des inscriptions. Les inscriptions gratuites vérifiées restent distinctes des encaissements.</p></div><div className="offer-tools"><button type="button" onClick={add}>Ajouter une offre</button><button type="button" onClick={save}>Enregistrer les offres</button></div>
 <div className="offer-list">{offers.map(o=><div key={o.id} className="offer-row"><span><span className="offer-item-title">{o.title||'Nouvelle offre'}</span><br/><span className="muted">{kinds[o.kind]} · {offerMissing(o).length?'À compléter':'Brouillon complet, à vérifier'}</span></span><button type="button" aria-pressed={selected===o.id} aria-label={'Modifier '+(o.title||'nouvelle offre')} onClick={()=>setSelected(o.id)}>Modifier</button></div>)}</div>
 {current&&<fieldset style={{marginTop:12}}><legend>Modifier {current.title||'l’offre'}</legend>
 <div className="offer-form"><label>Type de formule<select value={current.kind} onChange={e=>edit(changeKind(current,e.target.value as OfferKind))}>{Object.entries(kinds).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
 {fields.filter(f=>showField(f.key,current.kind)).map(f=><label key={f.key}>{f.label}{f.key==='terms'?<textarea rows={2} maxLength={1000} value={current[f.key]} onChange={e=>edit({...current,[f.key]:e.target.value})}/>:<input inputMode={f.type==='numeric'?'numeric':f.type==='decimal'?'decimal':'text'} maxLength={1000} value={current[f.key]} onChange={e=>edit({...current,[f.key]:e.target.value})}/>}</label>)}</div>
 <p className="muted">Le quota n’est pas une disponibilité réelle. L’essai ne devient pas automatiquement payant.</p>
 {offerMissing(current).length>0&&<p className="muted">À compléter : {offerMissing(current).join(', ')}.</p>}
 <div className="offer-tools"><button type="button" onClick={()=>{setOffers(old=>removeOffer(old,current.id));setSelected(null);setStatus('Brouillon retiré de l’aperçu. Rien n’est supprimé du catalogue.');}}>Retirer ce brouillon</button><button type="button" onClick={()=>setSelected(null)}>Fermer</button></div>
 </fieldset>}
 <p role="status" className="muted">{status}</p>
 <h3>Aperçu des offres de la fiche</h3><p className="muted">Brouillons non publiés, coût total uniquement. Aucun bouton ne réserve ni ne paie.</p>
 <div className="offer-cards">{offers.map(o=><OfferCard key={o.id} offer={o} settings={ticketSettings}/>)}</div>
 <button style={{marginTop:12}} type="button" aria-expanded={fixtures} onClick={()=>setFixtures(x=>!x)}>{fixtures?'Masquer':'Voir'} les exemples fictifs</button>
 {fixtures&&<div><h3>Exemples synthétiques séparés</h3><p className="muted">Ces exemples ne sont pas des offres de KidNoor.</p><div className="offer-cards">{sampleOffers.map(o=><OfferCard key={o.id} offer={o} settings={ticketSettings} evidence={{offerPublished:true,open:true,seats:2,termsValidated:true,freeRegistrationVerified:o.kind==='trial'||o.kind==='waitlist',externalRegistration:o.kind==='subscription'?{url:'https://example.invalid/inscription',verified:true}:undefined}}/>)}</div></div>}
 </div>;
}
