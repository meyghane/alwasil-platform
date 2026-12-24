export type InstituteSource = {listingId:string; title:string; description:string; website:string; country:string; city:string|null; publicPath:string; category:'institute'};
export type Workspace = {id:string; listingId:string; lifecycle:'unclaimed'|'active'; members:readonly {subject:string;role:'owner'|'editor';verified:boolean;active:boolean}[]; source:InstituteSource};
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function preProvision(source:InstituteSource, existing?:Workspace):Workspace {
 if(source.category!=='institute'||!UUID.test(source.listingId)||!source.publicPath.startsWith('/fiches/'+source.listingId+'/'))throw new Error('Invalid institute source');
 if(existing){
  if(existing.id!==source.listingId||existing.listingId!==source.listingId)throw new Error('Workspace mismatch');
  return {...existing,source};
 }
 return {id:source.listingId,listingId:source.listingId,lifecycle:'unclaimed',members:[],source};
}
// Production must call this only with a principal from a verified server session;
// browser-provided IDs or claims must never be used as authentication.
export function canEditWorkspace(workspace:Workspace, requestedId:string, verifiedSubject:string|null):boolean{
 return workspace.lifecycle==='active'&&workspace.id===requestedId&&workspace.listingId===requestedId&&Boolean(verifiedSubject)&&workspace.members.some(m=>m.subject===verifiedSubject&&m.verified&&m.active&&['owner','editor'].includes(m.role));
}
export type OfferType='subscription'|'oneoff'|'trial';
export function offerCTA(type:OfferType){return type==='subscription'?'Je m’abonne':type==='trial'?'2 cours d’essai gratuits':'Réserver ma place';}
export function paidCommission(amountCents:number,status:'pending'|'confirmed'|'refunded',type:OfferType){if(!Number.isSafeInteger(amountCents)||amountCents<0)throw new Error('Invalid amount');return status==='confirmed'&&type!=='trial'?Math.round(amountCents*5/100):0;}
export type DraftFields = {name:string; country:string; location:string; website:string; contact:string; format:string; audience:string; subjects:string; teacher:string; trial:string; language:string; timings:string; promotions:string; price:string; quota:string; offerType:OfferType; frequency:string; terms:string};
export const kidNoorSource:InstituteSource={
 listingId:'188da733-6777-45bd-951b-7a825c5ca12a',category:'institute',
 title:'KidNoor Global Online Academy',description:'Cours de Coran à distance pour différents âges. Soutien scolaire jusqu’à Class 10. Deux cours d’essai gratuits annoncés, réductions annoncées à confirmer.',
 country:'Pakistan',city:null,website:'https://kidnooracademy.com/france/',
 publicPath:'/fiches/188da733-6777-45bd-951b-7a825c5ca12a/kidnoor-global-online-academy-cours-de-coran-en-ligne'
};
export const kidNoorWorkspace=preProvision(kidNoorSource);
export const kidNoorDraft:DraftFields={
 name:kidNoorSource.title,country:'Pakistan',location:'100 % en ligne, aucun établissement en France',website:kidNoorSource.website,contact:'info@kidnooracademy.com',
 format:'Cours en direct, individuels, à distance',audience:'Enfants, adolescents et adultes',subjects:'Coran (Noorani Qaida, Nazra, tajwid, hifz) ; mathématiques, anglais et sciences, classes 1 à 10',
 teacher:'Enseignante disponible',trial:'Deux cours d’essai gratuits, évaluation écrite annoncée, sans carte bancaire',language:'Enseignement et échanges en anglais ; arabe pour la récitation',timings:'Séances Coran de 30 minutes ; créneaux selon disponibilité, heure France CET/CEST',promotions:'20 % premier mois forfait Coran ; 10 % deuxième enfant. Conditions à confirmer.',price:'',quota:'',offerType:'subscription',frequency:'Mensuelle',terms:'Tarifs et créneaux à confirmer ; annulation et reconduction à valider avec l’institut.'
};
export const verifiedSitePrices = [
 {sessions:8,coran:45,school:60},{sessions:12,coran:59,school:90},{sessions:20,coran:85,school:150}
] as const;
export function projectDraft(f:DraftFields) {
 // Single projection for editor preview only. Prices and quotas are not bookable
 // until explicitly validated and persistent authenticated state is in place.
 return {title:f.name,website:f.website,contact:f.contact,description:f.subjects,audience:f.audience,format:f.format,country:f.country,location:f.location,teacher:f.teacher,trial:f.trial,language:f.language,timings:f.timings,promotions:f.promotions,price:f.price||'À confirmer',quota:f.quota||'Non défini',offerType:f.offerType,frequency:f.frequency,terms:f.terms,cta:offerCTA(f.offerType)};
}
