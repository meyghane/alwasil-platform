export type OfferKind = 'trial' | 'oneoff' | 'subscription' | 'credits' | 'waitlist';
export type Offer = { id:string; title:string; kind:OfferKind; subject:string; audience:string; format:string; schedule:string; amount:string; frequency:string; hours:string; trialSessions:string; quota:string; terms:string };
export const kinds: Record<OfferKind,string> = {trial:'Essai gratuit',oneoff:'Paiement unique',subscription:'Abonnement',credits:'Crédit d’heures',waitlist:'Liste d’attente'};
export const blankOffer = (id:string):Offer => ({id,title:'',kind:'oneoff',subject:'',audience:'',format:'',schedule:'',amount:'',frequency:'',hours:'',trialSessions:'',quota:'',terms:''});
const digits=(s:string)=>/^\d+$/.test(s)&&Number.isSafeInteger(Number(s));
const positive=(s:string)=>digits(s)&&Number(s)>0;
const validAmount=(s:string)=>/^\d{1,6}(?:[.,]\d{1,2})?$/.test(s)&&Number(s.replace(',','.'))>0;
export function changeKind(offer:Offer,kind:OfferKind):Offer {
 return {...offer,kind,amount:'',frequency:'',hours:'',trialSessions:''};
}
export function updateOffer(offers:readonly Offer[],next:Offer):Offer[]{
 if(!offers.some(o=>o.id===next.id))throw Error('Offre inconnue');
 return offers.map(o=>o.id===next.id?next:o);
}
export function removeOffer(offers:readonly Offer[],id:string):Offer[]{return offers.filter(o=>o.id!==id);}
export function offerMissing(o:Offer):string[]{
 const fields: string[]=[];
 if(!o.title.trim())fields.push('intitulé');
 if(!o.subject.trim())fields.push('matière');
 if(!o.audience.trim())fields.push('public');
 if(!o.format.trim())fields.push('format');
 if(!o.schedule.trim())fields.push('créneaux');
 if(!o.terms.trim())fields.push('conditions');
 if(o.kind!=='waitlist'&&!digits(o.quota))fields.push('quota');
 if(['oneoff','subscription','credits'].includes(o.kind)&&!validAmount(o.amount))fields.push('prix');
 if(o.kind==='subscription'&&!o.frequency.trim())fields.push('fréquence');
 if(o.kind==='credits'&&!positive(o.hours))fields.push('nombre d’heures');
 if(o.kind==='trial'&&!positive(o.trialSessions))fields.push('nombre de cours d’essai');
 return fields;
}
export function previewOffer(o:Offer){
 const amount=o.kind==='trial'?'Gratuit':o.kind==='waitlist'?'Pas de paiement à la demande':validAmount(o.amount)?new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(Number(o.amount.replace(',','.'))):'Tarif à confirmer';
 const period=o.kind==='subscription'?(o.frequency.trim()||'Fréquence à confirmer'):o.kind==='credits'?(positive(o.hours)?o.hours+' heures':'Nombre d’heures à confirmer'):o.kind==='trial'?(positive(o.trialSessions)?o.trialSessions+' cours gratuits':'Durée à confirmer'):'Sans renouvellement automatique';
 const quota=o.kind==='waitlist'?'Demandes à examiner':!digits(o.quota)?'Quota non communiqué':Number(o.quota)===0?'Complet':'Quota proposé, non validé';
 const missing=offerMissing(o);
 const action=o.kind==='waitlist'?'Rejoindre la liste d’attente':o.kind==='trial'?'Réserver un essai':o.kind==='subscription'?'Je m’abonne':'Réserver ma place';
 const reason=missing.length?'Informations à confirmer':o.kind!=='waitlist'&&o.quota==='0'?'Complet':(['subscription','credits','oneoff'].includes(o.kind)?'Prix, quota et éligibilité Stripe non validés':'Offre non publiée');
 // A preview never authorizes booking or collection, regardless of editable draft.
 return {title:o.title||'Nouvelle offre',subject:o.subject,audience:o.audience,format:o.format,schedule:o.schedule,kind:kinds[o.kind],amount,period,quota,terms:o.terms,action,reason,disabled:true as const};
}
export const kidNoorOffers:Offer[]=[
 {...blankOffer('coran'),title:'Coran',kind:'subscription',subject:'Coran',audience:'Enfants, adolescents, adultes',format:'En ligne, individuel',schedule:'Créneaux à confirmer',frequency:'Mensuelle',terms:'Conditions et tarifs Al-Wasil à confirmer'},
 {...blankOffer('soutien'),title:'Soutien scolaire',kind:'subscription',subject:'Mathématiques, anglais, sciences',audience:'Classes 1 à 10',format:'En ligne',schedule:'Créneaux à confirmer',frequency:'Mensuelle',terms:'Conditions et tarifs Al-Wasil à confirmer'},
 {...blankOffer('essai'),title:'Essai gratuit',kind:'trial',subject:'Coran',audience:'Public à confirmer',format:'En ligne',schedule:'Créneaux à confirmer',trialSessions:'2',terms:'Deux cours d’essai annoncés, sans carte bancaire ; disponibilité à confirmer'}
];
// Non-real fixtures, independent of KidNoor.
export const sampleOffers:Offer[]=[
 {...blankOffer('fixture-credit'),title:'Exemple fictif : crédit d’heures',kind:'credits',subject:'Langue',audience:'Adultes',format:'En ligne',schedule:'À convenir',amount:'100',hours:'10',quota:'4',terms:'Crédit valable 3 mois'},
 {...blankOffer('fixture-cursus'),title:'Exemple fictif : cursus',kind:'oneoff',subject:'Langue',audience:'7 ans et plus',format:'Présentiel',schedule:'Mercredi',amount:'160',quota:'10',terms:'Année scolaire'},
 {...blankOffer('fixture-attente'),title:'Exemple fictif : demande d’inscription',kind:'waitlist',subject:'Cours',audience:'Enfant avec parent',format:'Présentiel',schedule:'Week-end',terms:'Examen du dossier, pas de paiement'},
 {...blankOffer('fixture-trial'),title:'Exemple fictif : essai',kind:'trial',subject:'Langue',audience:'Adultes',format:'En ligne',schedule:'À convenir',trialSessions:'1',quota:'2',terms:'Sans conversion automatique'},
 {...blankOffer('fixture-monthly'),title:'Exemple fictif : mensuel',kind:'subscription',subject:'Cours',audience:'Adultes',format:'En ligne',schedule:'À convenir',amount:'50',frequency:'Mensuelle',quota:'3',terms:'Conditions à valider avant paiement'}
];
export function validOfferList(value:unknown):value is Offer[]{
 if(!Array.isArray(value)||value.length>60)return false;
 const ids=new Set<string>(); const keys=Object.keys(blankOffer('')) as (keyof Offer)[];
 return value.every((o:unknown)=>{
  if(!o||typeof o!=='object')return false;
  const obj=o as Offer;
  if(!keys.every(k=>typeof obj[k]==='string'&&obj[k].length<=1000)||!Object.hasOwn(kinds,obj.kind)||!obj.id||ids.has(obj.id))return false;
  ids.add(obj.id);return true;
 });
}
