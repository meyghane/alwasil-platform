import type {OfferKind} from './MultiOfferModel';
export type TicketSettings={enabled:boolean;stripe:'not_connected'|'pending'|'verified'};
export type Evidence={offerPublished:boolean;open:boolean;seats:number|null;termsValidated:boolean;externalRegistration?:{url:string;verified:boolean};contact?:{email:string;verified:boolean};freeRegistrationVerified?:boolean};
export type Decision={kind:'paid'|'free'|'external'|'contact'|'none';label:string;reason:string;destination?:string};
export const defaultTicketSettings:TicketSettings={enabled:false,stripe:'not_connected'};
const https=(url:string)=>{try {const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&Boolean(u.hostname);}catch{return false;}};
const email=(value:string)=>/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value);
export function ticketDecision(kind:OfferKind,settings:TicketSettings,evidence:Evidence):Decision{
 const isFree=kind==='trial'||kind==='waitlist';
 const seatsAvailable=Number.isSafeInteger(evidence.seats)&&Number(evidence.seats)>0;
 if(!evidence.offerPublished)return {kind:'none',label:'Offre non publiée',reason:'Les informations et conditions restent à valider.'};
 if(!evidence.open)return {kind:'none',label:'Inscriptions fermées',reason:'Aucune place ni inscription n’est proposée actuellement.'};
 if(kind!=='waitlist'&&evidence.seats===0)return {kind:'none',label:'Complet',reason:'Aucune nouvelle réservation pour cette offre.'};
 if(evidence.termsValidated&&(seatsAvailable||kind==='waitlist')){
  if(isFree&&evidence.freeRegistrationVerified)return {kind:'free',label:kind==='waitlist'?'Rejoindre la liste d’attente':'Réserver un essai gratuit',reason:'Inscription gratuite, sans paiement.'};
  if(!isFree&&settings.enabled&&settings.stripe==='verified')return {kind:'paid',label:kind==='subscription'?'Je m’abonne':'Réserver ma place',reason:'Billetterie Al-Wasil disponible pour cette offre.'};
 }
 const external=evidence.externalRegistration;
 if(external?.verified&&https(external.url))return {kind:'external',label:'S’inscrire sur le site officiel',reason:'Vous poursuivez auprès de l’organisme.',destination:external.url};
 // Evidence must identify an intentionally public professional contact; not a private account contact.
 const contact=evidence.contact;
 if(contact?.verified&&email(contact.email))return {kind:'contact',label:'Contacter l’organisme',reason:'Les inscriptions sont à confirmer auprès de l’organisme.',destination:'mailto:'+contact.email};
 return {kind:'none',label:'Inscription indisponible',reason:!settings.enabled?'Billetterie Al-Wasil non activée':!isFree&&settings.stripe!=='verified'?'Stripe doit être connecté et vérifié':!evidence.termsValidated?'Conditions à confirmer':'Disponibilité ou inscription gratuite non confirmée'};
}
// Preview intentionally supplies no verified live evidence or destination.
export const draftEvidence:Evidence={offerPublished:false,open:false,seats:null,termsValidated:false};
export function activationReady(settings:TicketSettings){return settings.enabled&&settings.stripe==='verified';}

export type ToggleIntent='request'|'confirmOff'|'cancel';
export type ToggleState={settings:TicketSettings;confirmingOff:boolean};
export function ticketingState(settings:TicketSettings){return !settings.enabled?'off':settings.stripe==='verified'?'active':'pending';}
export function transitionTicketToggle(state:ToggleState,action:ToggleIntent):ToggleState{
 if(action==='request')return state.confirmingOff?state:state.settings.enabled?{...state,confirmingOff:true}:{settings:{...state.settings,enabled:true},confirmingOff:false};
 if(action==='cancel')return {...state,confirmingOff:false};
 if(action==='confirmOff'&&state.confirmingOff)return {settings:{...state.settings,enabled:false},confirmingOff:false};
 return state;
}
