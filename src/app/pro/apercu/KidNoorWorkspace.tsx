'use client';
import {useState,useEffect,type FormEvent} from 'react';
import Link from 'next/link';
import MultiOfferWorkspace from './MultiOfferWorkspace';
import {defaultTicketSettings,type TicketSettings} from './TicketingPreviewModel';
const ticketStorage='aw-ux-ticketing-kidnoor-v1';
import {kidNoorWorkspace,kidNoorDraft,projectDraft,verifiedSitePrices,type DraftFields} from './InstituteWorkspaceModel';
const fields:{key:keyof DraftFields;label:string;group:string}[]=[
 {key:'name',label:'Nom de l’institut',group:'Identité et coordonnées'},
 {key:'country',label:'Pays réel de l’organisme',group:'Identité et coordonnées'},
 {key:'location',label:'Présence locale / adresse',group:'Identité et coordonnées'},
 {key:'website',label:'Page officielle pour les familles',group:'Identité et coordonnées'},
 {key:'contact',label:'Contact professionnel publié',group:'Identité et coordonnées'},
 {key:'format',label:'Format',group:'Offre pédagogique'},
 {key:'audience',label:'Public concerné',group:'Offre pédagogique'},
 {key:'subjects',label:'Cours et matières',group:'Offre pédagogique'},
 {key:'teacher',label:'Enseignants / disponibilité',group:'Offre pédagogique'},
 {key:'language',label:'Langues d’enseignement',group:'Offre pédagogique'},
 {key:'timings',label:'Durée et créneaux',group:'Offre pédagogique'},
];
const key='aw-pro-local-workspace:'+kidNoorWorkspace.listingId;
const euro=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const control={width:'100%',minHeight:44,padding:10,borderRadius:7,border:'1px solid #d8d0e3',font:'inherit'};
function readDraft(){
 try{
  const raw=sessionStorage.getItem(key);if(!raw)return kidNoorDraft;
  const value=JSON.parse(raw) as DraftFields;
  if(fields.every(f=>typeof value[f.key]==='string'&&value[f.key].length<=1000)&&['subscription','oneoff','trial'].includes(value.offerType)) return value;
 }catch{/* Local draft only. */}
 return kidNoorDraft;
}
export default function KidNoorWorkspace(){
 const [draft,setDraft]=useState(kidNoorDraft),[saved,setSaved]=useState(kidNoorDraft),[status,setStatus]=useState('');
 useEffect(()=>{const value=readDraft();setDraft(value);setSaved(value);},[]);
 const [ticketSettings,setTicketSettings]=useState<TicketSettings>(defaultTicketSettings),[ticketStatus,setTicketStatus]=useState('');
 useEffect(()=>{try{if(sessionStorage.getItem(ticketStorage)==='true')setTicketSettings({...defaultTicketSettings,enabled:true});}catch{}},[]);
 function toggleTicketing(enabled:boolean){setTicketSettings({...defaultTicketSettings,enabled});try{sessionStorage.setItem(ticketStorage,String(enabled));setTicketStatus('Préférence enregistrée uniquement dans cette démo.');}catch{setTicketStatus('Préférence non enregistrée hors de cette page.');}}
 const projection=projectDraft(draft);
 function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  try{sessionStorage.setItem(key,JSON.stringify(draft));setSaved(draft);setStatus('Brouillon enregistré dans cet onglet uniquement. La fiche publique reste inchangée.');}
  catch{setStatus('Sauvegarde locale indisponible. Le brouillon est conservé tant que cette page reste ouverte.');}
 }
 return <div className="kw">
  <style>{`
  .kw{background:#f9f8fb;color:#20172b;display:grid;grid-template-columns:220px minmax(0,1fr);min-height:80vh}.kw aside{background:#16121b;color:#fff;padding:20px 16px;display:flex;flex-direction:column;gap:8px}.kw aside .ticketing-option{margin-top:auto;border-top:1px solid #777;padding-top:12px;max-width:100%;overflow-wrap:anywhere}.kw aside .ticketing-option button{width:100%;background:#ECFF58;color:#080808;border-radius:999px;min-height:44px;font-size:.88rem}.kw aside .ticketing-option p{font-size:.82rem;line-height:1.35}.kw aside .ticketing-option button[aria-pressed=true]{background:#fff;color:#080808}.kw aside a{display:block;color:white;padding:10px 0;text-decoration:underline}.kw main{min-width:0;padding:clamp(15px,3vw,36px)}.kw header{padding:24px;background:#251b35;color:white;border-radius:12px}.kw header h1{margin:12px 0;font-size:clamp(1.5rem,4vw,2.4rem)}.kw badge{display:inline-block;background:#efff71;color:#251b35;padding:5px 9px;border-radius:5px;font-weight:700}.kw section{background:white;border:1px solid #dedbe4;border-radius:10px;padding:20px;margin:16px 0;min-width:0}.kw-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px;align-items:start}.kw form{display:grid;gap:14px}.kw label{display:grid;gap:4px;font-size:.88rem;font-weight:650}.kw fieldset{border:1px solid #dedbe4;border-radius:9px;padding:13px;display:grid;gap:10px;min-width:0}.kw legend{font-weight:750;padding:0 5px}.kw p{margin:8px 0;overflow-wrap:anywhere}.kw button{padding:10px 15px;border:0;border-radius:8px;background:#6543a1;color:#fff;font:inherit;font-weight:700}.kw button:disabled{background:#e8e2ed;color:#5e536b}.kw a{color:#503184;font-weight:700;text-decoration:underline}.kw table{width:100%;border-collapse:collapse;text-align:left;font-size:.85rem}.kw th,.kw td{padding:8px 3px;border-bottom:1px solid #e7e1eb}.kw .muted{font-size:.85rem;color:#61586b}.kw dl{display:grid;gap:9px}.kw dt{font-weight:750}.kw dd{margin:0;overflow-wrap:anywhere}.kw a:focus-visible,.kw button:focus-visible,.kw input:focus-visible,.kw textarea:focus-visible{outline:3px solid #7652ca;outline-offset:2px}@media(max-width:850px){.kw{grid-template-columns:1fr}.kw aside{display:flex;flex-direction:row;gap:12px;flex-wrap:wrap}.kw aside .ticketing-option{flex:1 1 100%;margin-top:0}.kw-grid{grid-template-columns:1fr}}
  `}</style>
  <aside><strong>AL-WASIL PRO</strong><p>KidNoor · Prévisualisation</p><Link href="/pro/apercu?organisme=institut&rubrique=vue">Retour au tableau de bord</Link><a href="#pilot">Ma fiche</a><a href="#offres">Cours et offres</a><a href="#stripe">Paramètres de paiement</a><div className="ticketing-option"><strong>Billetterie Al-Wasil</strong><p id="ticketing-help">{ticketSettings.enabled?'Préférence activée en démo. Le paiement reste bloqué tant que Stripe, les offres et les places ne sont pas validés.':'Ne laissez pas une inscription vous échapper : la redirection vers un autre site ajoute une étape et peut faire abandonner une réservation. Activez la billetterie pour permettre aux visiteurs de s’inscrire sans quitter Al-Wasil.'}</p>{!ticketSettings.enabled&&<p>Les inscriptions externes vérifiées restent possibles.</p>}<button type="button" aria-pressed={ticketSettings.enabled} aria-describedby="ticketing-help" onClick={()=>toggleTicketing(!ticketSettings.enabled)}>{ticketSettings.enabled?'Désactiver la billetterie':'Activer la billetterie Al-Wasil'}</button><p role="status">{ticketStatus}</p></div></aside>
  <main><header><span style={{display:'inline-block',background:'#efff71',color:'#251b35',padding:'5px 9px',borderRadius:5,fontWeight:750}}>PILOTE · NON ATTRIBUÉ</span><h1>KidNoor Global Online Academy</h1><p>Modèle de dossier préparé, aucun accès institut ni compte créé. Les corrections sont locales à cet aperçu et ne publient rien.</p></header>
   <section><h2>Association entre fiche et dossier</h2><p>Référence unique : {kidNoorWorkspace.listingId}</p><p>État : en attente d’attribution à un responsable vérifié. Aucun membre autorisé.</p><p><a href={'https://al-wasil.fr'+kidNoorWorkspace.source.publicPath} target="_blank" rel="noopener noreferrer">Voir la fiche publique actuelle ↗</a></p><p className="muted">Une seule fiche identifiée par son UUID. La prévisualisation ci-dessous provient du même brouillon éditable. Le véritable catalogue public n’est pas connecté à cette démonstration.</p></section>
   <section id="offres"><MultiOfferWorkspace ticketSettings={ticketSettings} /></section><div className="kw-grid" id="pilot"><section><h2>Modifier ma fiche (aperçu local)</h2><p className="muted">Corrections adaptées des trois demandes reçues les 17, 23 et 24 décembre. Informations complémentaires issues de la page officielle France. Ne saisissez aucune donnée personnelle.</p>
    <form onSubmit={save}>{[...new Set(fields.map(f=>f.group))].map(group=><fieldset key={group}><legend>{group}</legend>{fields.filter(f=>f.group===group).map(field=><label key={field.key}>{field.label}{<textarea rows={field.key==='subjects'?3:1} style={control} value={draft[field.key]} maxLength={1000} onChange={e=>setDraft(previous=>({...previous,[field.key]:e.target.value}))}/>}</label>)}</fieldset>)}
    <button type="submit">Enregistrer le brouillon local</button><p role="status" className="muted">{status|| (JSON.stringify(draft)!==JSON.stringify(saved)?'Modifications non enregistrées.':'Aucune modification non enregistrée.')}</p></form>
   </section><section><h2>Aperçu de la future fiche</h2><p className="muted">Brouillon non publié · Le texte se met à jour depuis le formulaire, sans copie séparée.</p><h3>{projection.title}</h3><p>{projection.description}</p><dl>{[ ['Pays / localisation',projection.country+' : '+projection.location],['Public',projection.audience],['Format',projection.format],['Site officiel',projection.website],['Contact professionnel',projection.contact],['Enseignants',projection.teacher],['Langues',projection.language],['Créneaux',projection.timings] ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p className="muted">Consultez les offres distinctes dans Cours et offres. Aucune réservation active.</p></section></div>
   <section><details><summary>Tarifs de référence relevés (à confirmer)</summary><h2>Offres annoncées sur le site France</h2><p>Prix publics relevés sur <a href="https://kidnooracademy.com/france/" target="_blank" rel="noopener noreferrer">KidNoor France ↗</a> le 24 décembre 2026. Ils ne figurent pas dans les trois formulaires reçus et restent à confirmer par l’institut pour Al-Wasil.</p><table><thead><tr><th>Cours par mois</th><th>Coran</th><th>Scolaire (par matière)</th></tr></thead><tbody>{verifiedSitePrices.map(row=><tr key={row.sessions}><td>{row.sessions}</td><td>{euro.format(row.coran)}</td><td>{euro.format(row.school)}</td></tr>)}</tbody></table><p>Quota de réservation : non communiqué. Réservations, paiements et disponibilité réels : non connectés.</p></details></section>
   <section id="stripe"><h2>Paiements et Stripe</h2><p><strong>Éligibilité à confirmer.</strong> L’établissement indique être basé au Pakistan. Ce pays n’est pas dans la liste standard des pays Stripe Payments ; une entité juridique dans un autre pays ne peut pas être présumée. Aucun compte Stripe créé, aucun envoi de lien.</p><button disabled type="button">Connecter Stripe (indisponible)</button><p className="muted"><a href="https://stripe.com/global" target="_blank" rel="noopener noreferrer">Disponibilité officielle Stripe ↗</a></p></section>
  </main>
 </div>;
}
