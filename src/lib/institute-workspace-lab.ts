import { createHash } from 'node:crypto';
import type { DraftFields } from '../app/pro/apercu/InstituteWorkspaceModel';

export type VerifiedServerSession = Readonly<{subject:string;email:string;emailVerified:boolean;role:'member'|'reviewer'}>;
export interface QueryPort {
 query<T extends Record<string,unknown> = Record<string,unknown>>(sql:string,args?:unknown[]):Promise<{rows:T[]}>;
}
export interface TxPort extends QueryPort {
 transaction<T>(run:(tx:QueryPort)=>Promise<T>):Promise<T>;
}
export class WorkspaceAccessError extends Error {
 constructor(public code:'not_found'|'conflict'|'invalid'|'unavailable'){super(code);}
}
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const KEYS=['name','country','location','website','contact','format','audience','subjects','teacher','trial','language','timings','promotions','price','quota','offerType','frequency','terms'] as const;
type DraftKey=typeof KEYS[number];
export function validateDraft(input:unknown):DraftFields {
 if(!input||typeof input!=='object'||Array.isArray(input))throw new WorkspaceAccessError('invalid');
 const record=input as Record<string,unknown>;
 if(Object.keys(record).length!==KEYS.length||KEYS.some(k=>typeof record[k]!=='string'||(record[k] as string).length>1000))throw new WorkspaceAccessError('invalid');
 if(!['subscription','oneoff','trial'].includes(String(record.offerType))||!String(record.name).trim())throw new WorkspaceAccessError('invalid');
 if(record.quota!==''&&(!/^\d{1,4}$/.test(String(record.quota))||Number(record.quota)>1000))throw new WorkspaceAccessError('invalid');
 if(record.website!==''){
  try {const u=new URL(String(record.website));if(u.protocol!=='https:'||u.username||u.password)throw Error();}
  catch {throw new WorkspaceAccessError('invalid');}
 }
 return Object.fromEntries(KEYS.map(k=>[k,(record[k] as string).trim()])) as DraftFields;
}
export function publicFields(draft:DraftFields){
 const {quota:ignored,...fields}=validateDraft(draft);
 void ignored;
 return fields;
}
const hash=(token:string)=>createHash('sha256').update(token).digest('hex');
const normalize=(value:string)=>value.trim().toLowerCase();
const safeId=(id:string)=>{if(!UUID.test(id))throw new WorkspaceAccessError('not_found');return id.toLowerCase();};
function sessionOnly(session:VerifiedServerSession|null){
 if(!session||!session.emailVerified||!session.subject||session.subject.length>256||!session.email||session.email.length>320)throw new WorkspaceAccessError('not_found');
 return session;
}
function reviewerOnly(session:VerifiedServerSession|null){const s=sessionOnly(session);if(s.role!=='reviewer')throw new WorkspaceAccessError('not_found');return s;}
type Row={listing_id:string;draft:DraftFields;draft_version:number; lifecycle:string};
type StripeReadiness={connected:boolean|null;details_submitted:boolean|null;charges_enabled:boolean|null;payouts_enabled:boolean|null;verified_at:Date|null};
function stripeReady(row:StripeReadiness){
 const checked=row.verified_at==null?NaN:new Date(row.verified_at).getTime();
 return Number.isFinite(checked)&&checked<=Date.now()&&row.connected===true&&row.details_submitted===true&&row.charges_enabled===true&&row.payouts_enabled===true;
}
type Claim={listing_id:string;expected_email:string;role:'owner'|'editor';expires_at:Date;consumed_at:Date|null};
export class InstituteWorkspaceLab {
 constructor(private readonly db:TxPort){}
 // Provision ONLY from an existing eligible catalogue row. Idempotent; no owner automatically assigned.
 async provision(listingId:string,initialDraft:unknown){
  const id=safeId(listingId),draft=validateDraft(initialDraft);
  return this.db.transaction(async tx=>{
   const result=await tx.query<Row>(`INSERT INTO aw_pro_lab.workspaces(listing_id,draft)
    SELECT listing_id,$2::jsonb FROM aw_pro_lab.catalog WHERE listing_id=$1 AND category='institute'
    ON CONFLICT(listing_id) DO NOTHING RETURNING *`,[id,JSON.stringify(draft)]);
   const existing=result.rows[0]??(await tx.query<Row>('SELECT * FROM aw_pro_lab.workspaces WHERE listing_id=$1',[id])).rows[0];
   if(!existing)throw new WorkspaceAccessError('not_found');
   return {id:existing.listing_id,lifecycle:existing.lifecycle,version:existing.draft_version};
  });
 }
 // Internal reviewer operation to prepare one claim in a test fixture. No sending, no raw token returned or stored.
 async prepareClaim(session:VerifiedServerSession|null,listingId:string,email:string,token:string,expiresAt:Date){
  reviewerOnly(session);const id=safeId(listingId),expected=normalize(email);
  if(!/^[A-Za-z0-9_-]{43,128}$/.test(token)||!expected.includes('@')||expected.length>320||!Number.isFinite(expiresAt.getTime())||expiresAt.getTime()<=Date.now()||expiresAt.getTime()>Date.now()+7*86400000)throw new WorkspaceAccessError('invalid');
  await this.db.transaction(async tx=>{
   const ws=(await tx.query<Row>('SELECT * FROM aw_pro_lab.workspaces WHERE listing_id=$1 FOR UPDATE',[id])).rows[0];
   if(!ws||ws.lifecycle!=='unclaimed')throw new WorkspaceAccessError('not_found');
   const members=await tx.query('SELECT subject FROM aw_pro_lab.memberships WHERE listing_id=$1 AND revoked_at IS NULL',[id]);
   if(members.rows.length)throw new WorkspaceAccessError('conflict');
   const active=await tx.query('SELECT token_hash FROM aw_pro_lab.claims WHERE listing_id=$1 AND consumed_at IS NULL AND expires_at>now()',[id]);
   if(active.rows.length)throw new WorkspaceAccessError('conflict');
   await tx.query('INSERT INTO aw_pro_lab.claims(token_hash,listing_id,expected_email,role,expires_at) VALUES($1,$2,$3,$4,$5)',[hash(token),id,expected,'owner',expiresAt]);
  });
 }
 async acceptClaim(session:VerifiedServerSession|null,token:string){
  const actor=sessionOnly(session);
  if(!/^[A-Za-z0-9_-]{43,128}$/.test(token))throw new WorkspaceAccessError('not_found');
  return this.db.transaction(async tx=>{
   const entry=(await tx.query<Claim>('SELECT * FROM aw_pro_lab.claims WHERE token_hash=$1 FOR UPDATE',[hash(token)])).rows[0];
   if(!entry||entry.consumed_at||new Date(entry.expires_at).getTime()<=Date.now()||entry.expected_email!==normalize(actor.email))throw new WorkspaceAccessError('not_found');
   const row=(await tx.query<Row>('SELECT * FROM aw_pro_lab.workspaces WHERE listing_id=$1 FOR UPDATE',[entry.listing_id])).rows[0];
   if(!row||row.lifecycle!=='unclaimed')throw new WorkspaceAccessError('not_found');
   await tx.query('INSERT INTO aw_pro_lab.memberships(listing_id,subject,role,verified_at) VALUES($1,$2,$3,now())',[entry.listing_id,actor.subject,entry.role]);
   await tx.query('UPDATE aw_pro_lab.claims SET consumed_at=now() WHERE token_hash=$1 AND consumed_at IS NULL',[hash(token)]);
   await tx.query("UPDATE aw_pro_lab.workspaces SET lifecycle='active' WHERE listing_id=$1",[entry.listing_id]);
   await tx.query("INSERT INTO aw_pro_lab.audit(listing_id,subject,action,draft_version) VALUES($1,$2,'claim',$3)",[entry.listing_id,actor.subject,row.draft_version]);
   return {listingId:entry.listing_id};
  });
 }
 private async authorize(tx:QueryPort,id:string,subject:string,lock=false,ownerOnly=false){
  const ws=(await tx.query<Row>(`SELECT w.* FROM aw_pro_lab.workspaces w
    JOIN aw_pro_lab.memberships m ON w.listing_id=m.listing_id
    WHERE w.listing_id=$1 AND w.lifecycle='active' AND m.subject=$2 AND m.role IN ('owner','editor') AND m.verified_at IS NOT NULL AND m.revoked_at IS NULL
    ${ownerOnly?"AND m.role='owner'":""}
    ${lock?'FOR UPDATE OF w,m':''}`,[id,subject])).rows[0];
  if(!ws)throw new WorkspaceAccessError('not_found');return ws;
 }
 async readDraft(session:VerifiedServerSession|null,listingId:string){
  const actor=sessionOnly(session),id=safeId(listingId),row=await this.authorize(this.db,id,actor.subject);
  return {listingId:id,draft:row.draft,version:row.draft_version};
 }
 async editDraft(session:VerifiedServerSession|null,listingId:string,expectedVersion:number,input:unknown){
  const actor=sessionOnly(session),id=safeId(listingId),draft=validateDraft(input);
  if(!Number.isSafeInteger(expectedVersion)||expectedVersion<0)throw new WorkspaceAccessError('invalid');
  return this.db.transaction(async tx=>{
   const row=await this.authorize(tx,id,actor.subject,true);
   if(row.draft_version!==expectedVersion)throw new WorkspaceAccessError('conflict');
   const updated=(await tx.query<Row>('UPDATE aw_pro_lab.workspaces SET draft=$2::jsonb,draft_version=draft_version+1 WHERE listing_id=$1 AND draft_version=$3 RETURNING *',[id,JSON.stringify(draft),expectedVersion])).rows[0];
   if(!updated)throw new WorkspaceAccessError('conflict');
   await tx.query("INSERT INTO aw_pro_lab.audit(listing_id,subject,action,draft_version) VALUES($1,$2,'edit',$3)",[id,actor.subject,updated.draft_version]);
   return {listingId:id,draft:updated.draft,version:updated.draft_version};
  });
 }
 async publishReviewed(session:VerifiedServerSession|null,listingId:string,expectedDraftVersion:number){
  const actor=reviewerOnly(session),id=safeId(listingId);
  if(!Number.isSafeInteger(expectedDraftVersion)||expectedDraftVersion<1)throw new WorkspaceAccessError('invalid');
  return this.db.transaction(async tx=>{
   const row=(await tx.query<Row>('SELECT * FROM aw_pro_lab.workspaces WHERE listing_id=$1 FOR UPDATE',[id])).rows[0];
   if(!row||row.lifecycle!=='active')throw new WorkspaceAccessError('not_found');
   if(row.draft_version!==expectedDraftVersion)throw new WorkspaceAccessError('conflict');
   const projected=publicFields(row.draft);
   const result=await tx.query('UPDATE aw_pro_lab.catalog SET published=$2::jsonb,published_version=$3 WHERE listing_id=$1 AND published_version<$3 RETURNING listing_id',[id,JSON.stringify(projected),expectedDraftVersion]);
   if(result.rows.length!==1)throw new WorkspaceAccessError('conflict');
   await tx.query("INSERT INTO aw_pro_lab.audit(listing_id,subject,action,draft_version) VALUES($1,$2,'publish',$3)",[id,actor.subject,expectedDraftVersion]);
   return {listingId:id,version:expectedDraftVersion};
  });
 }
 async readQuota(session:VerifiedServerSession|null,listingId:string,offerId:string){
  const actor=sessionOnly(session),id=safeId(listingId);
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(offerId))throw new WorkspaceAccessError('not_found');
  return this.db.transaction(async tx=>{
   await this.authorize(tx,id,actor.subject,true);
   const row=(await tx.query<{quota:number;revision:number}>('SELECT quota,revision FROM aw_pro_lab.offers WHERE listing_id=$1 AND offer_id=$2 FOR UPDATE',[id,offerId])).rows[0];
   if(!row)throw new WorkspaceAccessError('not_found');
   const allocated=await this.allocated(tx,id,offerId);
   return {listingId:id,offerId,quota:row.quota,revision:row.revision,allocated,available:Math.max(0,row.quota-allocated)};
  });
 }
 private async allocated(tx:QueryPort,id:string,offerId:string){
  const row=(await tx.query<{total:number}>(`SELECT count(*)::integer AS total FROM aw_pro_lab.seat_holds
    WHERE listing_id=$1 AND offer_id=$2 AND (status='confirmed' OR (status='pending' AND (expires_at IS NULL OR expires_at>now())))`,[id,offerId])).rows[0];
  return row.total;
 }
 async setQuota(session:VerifiedServerSession|null,listingId:string,offerId:string,expectedRevision:number,quota:number){
  const actor=sessionOnly(session),id=safeId(listingId);
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(offerId))throw new WorkspaceAccessError('not_found');
  if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!Number.isSafeInteger(quota)||quota<0||quota>1000)throw new WorkspaceAccessError('invalid');
  return this.db.transaction(async tx=>{
   await this.authorize(tx,id,actor.subject,true,true);
   const row=(await tx.query<{quota:number;revision:number}>('SELECT quota,revision FROM aw_pro_lab.offers WHERE listing_id=$1 AND offer_id=$2 FOR UPDATE',[id,offerId])).rows[0];
   if(!row)throw new WorkspaceAccessError('not_found');
   if(row.revision!==expectedRevision)throw new WorkspaceAccessError('conflict');
   const allocated=await this.allocated(tx,id,offerId);
   if(quota<allocated)throw new WorkspaceAccessError('conflict');
   const changed=(await tx.query<{quota:number;revision:number}>('UPDATE aw_pro_lab.offers SET quota=$3,revision=revision+1 WHERE listing_id=$1 AND offer_id=$2 AND revision=$4 RETURNING quota,revision',[id,offerId,quota,expectedRevision])).rows[0];
   if(!changed)throw new WorkspaceAccessError('conflict');
   await tx.query(`INSERT INTO aw_pro_lab.quota_audit(listing_id,offer_id,subject,previous_quota,new_quota,revision) VALUES($1,$2,$3,$4,$5,$6)`,[id,offerId,actor.subject,row.quota,quota,changed.revision]);
   return {listingId:id,offerId,quota:changed.quota,revision:changed.revision,allocated,available:changed.quota-allocated};
  });
 }
 private async ticketingState(tx:QueryPort,id:string){
  const row=(await tx.query<StripeReadiness & {ticketing_enabled:boolean;ticketing_revision:number}>(`SELECT w.ticketing_enabled,w.ticketing_revision,s.connected,s.details_submitted,s.charges_enabled,s.payouts_enabled,s.verified_at
   FROM aw_pro_lab.workspaces w LEFT JOIN aw_pro_lab.stripe_capability s USING(listing_id) WHERE w.listing_id=$1`,[id])).rows[0];
  const ready=stripeReady(row);
  return {listingId:id,enabled:row.ticketing_enabled,revision:row.ticketing_revision,
   state:!row.ticketing_enabled?'off':ready?'active':'pending',stripeReady:ready};
 }
 async readTicketing(session:VerifiedServerSession|null,listingId:string){
  const actor=sessionOnly(session),id=safeId(listingId);
  return this.db.transaction(async tx=>{
   await this.authorize(tx,id,actor.subject,true);
   return this.ticketingState(tx,id);
  });
 }
 async setTicketing(session:VerifiedServerSession|null,listingId:string,expectedRevision:number,enabled:boolean,confirmOff=false){
  const actor=sessionOnly(session),id=safeId(listingId);
  if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||typeof enabled!=='boolean'||typeof confirmOff!=='boolean')throw new WorkspaceAccessError('invalid');
  return this.db.transaction(async tx=>{
   await this.authorize(tx,id,actor.subject,true,true);
   const old=(await tx.query<{ticketing_enabled:boolean;ticketing_revision:number}>('SELECT ticketing_enabled,ticketing_revision FROM aw_pro_lab.workspaces WHERE listing_id=$1',[id])).rows[0];
   if(old.ticketing_revision!==expectedRevision)throw new WorkspaceAccessError('conflict');
   if(old.ticketing_enabled===enabled)return this.ticketingState(tx,id);
   // A change from intent ON (pending or active) to OFF is explicit.
   // No update to seats, bookings, Stripe or prior payment state.
   if(old.ticketing_enabled&&!enabled&&!confirmOff)throw new WorkspaceAccessError('invalid');
   const row=(await tx.query<{ticketing_enabled:boolean;ticketing_revision:number}>('UPDATE aw_pro_lab.workspaces SET ticketing_enabled=$2,ticketing_revision=ticketing_revision+1 WHERE listing_id=$1 AND ticketing_revision=$3 RETURNING ticketing_enabled,ticketing_revision',[id,enabled,expectedRevision])).rows[0];
   if(!row)throw new WorkspaceAccessError('conflict');
   await tx.query('INSERT INTO aw_pro_lab.ticketing_audit(listing_id,subject,previous_enabled,new_enabled,revision) VALUES($1,$2,$3,$4,$5)',[id,actor.subject,old.ticketing_enabled,enabled,row.ticketing_revision]);
   return this.ticketingState(tx,id);
  });
 }
 // Public capability is based on reviewed active offer, not a private draft.
 // No real Stripe account is connected here; the isolated fixture represents
 // a server-verified state and cannot be changed through any client route.
 async publicOfferCapability(listingId:string,offerId:string){
  const id=safeId(listingId);
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(offerId))throw new WorkspaceAccessError('not_found');
  return this.db.transaction(async tx=>{
   const row=(await tx.query<{payment_kind:string;contact_allowed:boolean;quota:number;connected:boolean|null;details_submitted:boolean|null;charges_enabled:boolean|null;payouts_enabled:boolean|null;verified_at:Date|null;contact:string|null;ticketing_enabled:boolean;external_booking_url:string|null;external_booking_verified_at:Date|null}>(`SELECT p.payment_kind,p.contact_allowed,p.external_booking_url,p.external_booking_verified_at,w.ticketing_enabled,o.quota,s.connected,s.details_submitted,s.charges_enabled,s.payouts_enabled,s.verified_at,c.published->>'contact' AS contact
     FROM aw_pro_lab.public_offer_settings p JOIN aw_pro_lab.offers o USING(listing_id,offer_id)
     JOIN aw_pro_lab.workspaces w USING(listing_id) JOIN aw_pro_lab.catalog c USING(listing_id)
     LEFT JOIN aw_pro_lab.stripe_capability s USING(listing_id)
     WHERE p.listing_id=$1 AND p.offer_id=$2 AND p.active AND w.lifecycle='active' FOR UPDATE OF w,o`,[id,offerId])).rows[0];
   if(!row)return {paid:false,freeTrial:false,contact:false,externalBooking:false};
   const available=row.quota>await this.allocated(tx,id,offerId);
   const paid=row.ticketing_enabled===true&&available&&row.payment_kind==='paid'&&stripeReady(row);
   let externalBooking=false;
   if(!paid&&row.external_booking_url&&row.external_booking_verified_at&&Number.isFinite(new Date(row.external_booking_verified_at).getTime())){
    try{const u=new URL(row.external_booking_url);externalBooking=u.protocol==='https:'&&!u.username&&!u.password;}catch{/* invalid reviewed link remains unavailable */}
   }
   return {paid,freeTrial:available&&row.payment_kind==='free-trial',
    contact:row.contact_allowed&&Boolean(row.contact?.trim()),externalBooking};
  });
 }
 // Checkout callers must call this server-side; when booking is implemented
 // they must recheck inside the same offer-lock transaction as seat allocation.
 async assertPaidOfferAvailable(listingId:string,offerId:string){
  const capability=await this.publicOfferCapability(listingId,offerId);
  if(!capability.paid)throw new WorkspaceAccessError('unavailable');
 }
 async readPublished(listingId:string){
  const id=safeId(listingId);
  const row=(await this.db.query<{published:Record<string,unknown>;published_version:number}>('SELECT published,published_version FROM aw_pro_lab.catalog WHERE listing_id=$1',[id])).rows[0];
  if(!row)throw new WorkspaceAccessError('not_found');
  return {listingId:id,fields:row.published,version:row.published_version};
 }
 async revoke(session:VerifiedServerSession|null,listingId:string,subject:string){
  const reviewer=reviewerOnly(session),id=safeId(listingId);
  return this.db.transaction(async tx=>{
   const row=(await tx.query<Row>('SELECT * FROM aw_pro_lab.workspaces WHERE listing_id=$1 FOR UPDATE',[id])).rows[0];
   if(!row)throw new WorkspaceAccessError('not_found');
   const result=await tx.query('UPDATE aw_pro_lab.memberships SET revoked_at=now() WHERE listing_id=$1 AND subject=$2 AND revoked_at IS NULL RETURNING subject',[id,subject]);
   if(result.rows.length!==1)throw new WorkspaceAccessError('not_found');
   await tx.query("INSERT INTO aw_pro_lab.audit(listing_id,subject,action,draft_version) VALUES($1,$2,'revoke',$3)",[id,reviewer.subject,row.draft_version]);
  });
 }
}
