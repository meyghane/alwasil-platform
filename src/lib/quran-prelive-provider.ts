/** Server-side adapter only. No UI import, route or production path is mounted. */
export type RightsReview={resourceId:number;translationName:string;reference:string;reviewedUntilMs:number;displayAllowed:boolean;cacheMaxAgeSeconds:number};
export type QfConfig={clientId?:string;clientSecret?:string;environment?:string;scopeMode?:'granular'|'legacy';rights?:RightsReview};
export type VerifiedVerse={key:string;arabic:string;translation:string;translationName:string;resourceId:number;provider:'Quran Foundation';environment:'prelive';rightsReference:string;rightsReviewedUntilMs:number;fetchedAtMs:number;expiresAtMs:number};
type Fetcher=(input:string, init?:RequestInit)=>Promise<Response>;
type Result={ok:true;verse:VerifiedVerse}|{ok:false;reason:'configuration'|'rights'|'invalid-id'|'unavailable'|'invalid-content'};
const fail=(reason:Exclude<Result,{ok:true}>['reason']):Result=>({ok:false,reason});
const allowedKey=(key:string)=>/^(1:[1-7]|2:[1-9][0-9]{0,2})$/.test(key)&&Number(key.split(':')[1])<=(key.startsWith('1:')?7:286);
const plain=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<20000&&!/[<>\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v);
function record(v:unknown):Record<string,unknown>|null{return v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:null;}
const tokenURL='https://prelive-oauth2.quran.foundation/oauth2/token';
const apiBase='https://apis-prelive.quran.foundation/content/api/v4';
export function createPreliveQuranProvider(config:QfConfig,fetcher:Fetcher=fetch,now:()=>number=Date.now){
 let token:{value:string;expires:number}|null=null;
 const cache=new Map<string,VerifiedVerse>();
 const rights=config.rights?{...config.rights}:undefined;
 const validConfig=()=>config.environment==='prelive'&&Boolean(config.clientId?.trim()&&config.clientSecret?.trim())&&(config.scopeMode===undefined||config.scopeMode==='granular'||config.scopeMode==='legacy');
 const validRights=()=>Boolean(rights&&rights.displayAllowed&&Number.isSafeInteger(rights.resourceId)&&rights.resourceId>0&&plain(rights.translationName)&&plain(rights.reference)&&Number.isFinite(rights.reviewedUntilMs)&&rights.reviewedUntilMs>now()&&Number.isSafeInteger(rights.cacheMaxAgeSeconds)&&rights.cacheMaxAgeSeconds>=0);
 async function accessToken():Promise<string|null>{
  const t=now();if(token&&token.expires>t)return token.value;
  token=null;
  try{
   const credentials=Buffer.from(config.clientId+':'+config.clientSecret).toString('base64');
   const body=new URLSearchParams({grant_type:'client_credentials',scope:config.scopeMode==='legacy'?'content':'content.quran.read content.translations.read'});
   const result=await fetcher(tokenURL,{method:'POST',headers:{Authorization:'Basic '+credentials,'Content-Type':'application/x-www-form-urlencoded'},body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!result.ok)return null;
   const data=record(await result.json());
   if(!data||typeof data.access_token!=='string'||!data.access_token||typeof data.expires_in!=='number'||!Number.isFinite(data.expires_in)||data.expires_in<=0)return null;
   token={value:data.access_token,expires:t+Math.max(0,Math.min(data.expires_in-30,3600))*1000};return token.value;
  }catch{return null;}
 }
 async function getVerse(key:string):Promise<Result>{
  if(!validConfig())return fail('configuration');
  if(!validRights()||!rights){cache.clear();return fail('rights');}
  if(!allowedKey(key))return fail('invalid-id');
  const current=cache.get(key);
  if(current&&current.expiresAtMs>now())return {ok:true,verse:{...current}};
  cache.delete(key);
  try{
   const url=apiBase+'/verses/by_key/'+encodeURIComponent(key)+'?'+new URLSearchParams({fields:'text_uthmani',translations:String(rights.resourceId),words:'false'});
   async function fetchVerse(){
    const t=await accessToken();if(!t)return null;
    return fetcher(url,{headers:{'x-auth-token':t,'x-client-id':config.clientId!},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
   }
   let res=await fetchVerse();
   if(res?.status===401){token=null;res=await fetchVerse();}
   if(!res?.ok)return fail('unavailable');
   const data=record(await res.json()),v=record(data?.verse);
   if(!v||v.verse_key!==key||!plain(v.text_uthmani)||!/[\u0600-\u06FF]/.test(v.text_uthmani)||!Array.isArray(v.translations))return fail('invalid-content');
   const match=v.translations.map(record).filter(x=>x?.resource_id===rights.resourceId);
   const selected=match[0];
   if(match.length!==1||!selected||!plain(selected.text))return fail('invalid-content');
   // Fail closed on translation HTML/footnotes until reviewed safe renderer is implemented.
   if(!validRights())return fail('rights');
   const fetchedAtMs=now(),expiresAtMs=Math.min(rights.reviewedUntilMs,fetchedAtMs+Math.min(rights.cacheMaxAgeSeconds,300)*1000);
   const verse:VerifiedVerse={key,arabic:v.text_uthmani,translation:selected.text,translationName:rights.translationName,resourceId:rights.resourceId,provider:'Quran Foundation',environment:'prelive',rightsReference:rights.reference,rightsReviewedUntilMs:rights.reviewedUntilMs,fetchedAtMs,expiresAtMs};
   if(expiresAtMs>fetchedAtMs){if(cache.size>=64){const first=cache.keys().next().value;if(first)cache.delete(first);}cache.set(key,verse);}
   return {ok:true,verse:{...verse}};
  }catch{return fail('unavailable');}
 }
 return {getVerse};
}
