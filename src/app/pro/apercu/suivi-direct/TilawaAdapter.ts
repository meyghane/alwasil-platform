/** Optional Tilawa v2.5.1 bridge. No package is loaded until a reviewed local factory is supplied. */
export const pinnedTilawa={sdkVersion:'2.5.1',modelId:'tilawa-v3-lite-c16-l256-int8',modelRelease:'1',modelSha256:'532f6195f75e4801ce4f99797de891debc5dc6bde27d9cfc4d9a8ab87409533a',referenceVersion:'ref-v3',referenceSha256:'9e9cdfa8e6cf394306b0980d9a0db33040aa187fbb1ad2c797271eaf555ed077',ortVersion:'1.30.0',assetBase:'/tilawa/v3/'} as const;
type Word={surah:number;ayah:number;word:number};
type Candidate={word:Word;span:{start:Word;end:Word};confidence:number;cost:number;per:number;prefix?:string};
type Position={type:'position';v:1;referenceVersion:string;state:'acquiring'|'locked'|'ambiguous'|'lost';timeMs:number;observed:readonly Candidate[];hold?:string;spanHold?:boolean;relocated?:unknown;hypotheses?:readonly unknown[]};
type Capability={type:'capabilities';v:1;sdkVersion?:string;modelVersion:string;modelRelease?:string;referenceVersion:string;modelSha256?:string};
type EngineEvent=Capability|Position|{type:string;v?:number};
export type Gate={trusted:boolean;lastTimeMs:number;pending:Word|null;confirmedId:string|null;status:'off'|'ready'|'uncertain'|'silence'|'candidate'|'confirmed'};
export const emptyGate:Gate={trusted:false,lastTimeMs:-1,pending:null,confirmedId:null,status:'off'};
export type WordCounts=Readonly<Record<string,number>>;
const key=(word:Word)=>word.surah+':'+word.ayah;
function validWord(word:Word|undefined,counts:WordCounts):word is Word{
 if(!word||!Number.isSafeInteger(word.surah)||word.surah<1||word.surah>114||!Number.isSafeInteger(word.ayah)||word.ayah<1||!Number.isSafeInteger(word.word)||word.word<1)return false;
 const limit=counts[key(word)];return Number.isSafeInteger(limit)&&limit>0&&word.word<=limit;
}
const hide=(s:Gate,status:Gate['status']):Gate=>({...s,confirmedId:null,pending:null,status});
export function silenceGate(s:Gate,captureClockMs=s.lastTimeMs):Gate{return {...hide(s,'silence'),lastTimeMs:Math.max(s.lastTimeMs,Number.isFinite(captureClockMs)?captureClockMs:s.lastTimeMs)};}
export function expireGate(s:Gate,speech:boolean,captureClockMs:number):Gate{
 if(!speech)return silenceGate(s,captureClockMs);
 if(!Number.isFinite(captureClockMs)||captureClockMs<s.lastTimeMs||captureClockMs-s.lastTimeMs>1500)return hide(s,'uncertain');return s;
}
export function eventGate(s:Gate,event:EngineEvent,counts:WordCounts,speech:boolean,captureClockMs:number):Gate{
 if(event.type==='capabilities'){
  const c=event as Capability;
  const trusted=c.v===1&&c.sdkVersion===pinnedTilawa.sdkVersion&&c.modelVersion===pinnedTilawa.modelId&&c.modelRelease===pinnedTilawa.modelRelease&&c.modelSha256===pinnedTilawa.modelSha256&&c.referenceVersion===pinnedTilawa.referenceVersion;
  return {...emptyGate,trusted,status:trusted?'ready':'uncertain'};
 }
 if(event.type!=='position')return expireGate(s,speech,captureClockMs);
 const e=event as Position;
 if(!speech)return silenceGate(s,captureClockMs);
 if(!s.trusted||e.v!==1||e.referenceVersion!==pinnedTilawa.referenceVersion||!Number.isFinite(e.timeMs)||e.timeMs<=s.lastTimeMs||!Number.isFinite(captureClockMs)||captureClockMs<e.timeMs||captureClockMs-e.timeMs>1500)return hide(s,'uncertain');
 const base={...s,lastTimeMs:e.timeMs};
 if(e.state!=='locked'||e.hold||e.spanHold||e.relocated||e.hypotheses?.length||!Array.isArray(e.observed)||!e.observed.length)return hide(base,'uncertain');
 if(e.observed.some(c=>!validWord(c.word,counts)||!validWord(c.span?.start,counts)||!validWord(c.span?.end,counts)||!Number.isFinite(c.confidence)||c.confidence<0||c.confidence>1||!Number.isFinite(c.per)||c.per<0||!Number.isFinite(c.cost)||c.cost<0))return hide(base,'uncertain');
 const candidates=[...e.observed].sort((a,b)=>b.confidence-a.confidence);
 const [best,runner]=candidates;
 if(best.prefix||best.confidence<.93||best.per>.15||(runner&&best.confidence-runner.confidence<.15)||key(best.span.start)!==key(best.word)||key(best.span.end)!==key(best.word)||best.span.end.word<best.span.start.word||best.word.word<best.span.start.word||best.word.word>best.span.end.word||best.span.end.word-best.span.start.word+1<3)return hide(base,'uncertain');
 // Two distinct progressing observations in the same verse are required; never predict next.
 if(!s.pending||key(s.pending)!==key(best.word)||s.pending.word>=best.word.word)return {...hide(base,'candidate'),pending:best.word};
 return {...base,pending:best.word,confirmedId:key(best.word),status:'confirmed'};
}
export type ReviewedLocalRelease={sdkVersion:string;modelSha256:string;referenceSha256:string;ortVersion:string;tarballIntegrityVerified:boolean;assetIntegrityVerified:boolean;corpusAlignedAndRightsReviewed:boolean;wasmAndNetworkInspected:boolean};
type ModelStorage={get:(k:string)=>Promise<Uint8Array|null>;put:(k:string,b:Uint8Array)=>Promise<void>;delete:(k:string)=>Promise<void>;keys:()=>Promise<string[]>};
type SdkOptions={tier:'lite';models:'v3';telemetry:false;recordEvidence:false;wordVerifier:false;assetBase:string;wasmPaths:string;providers:['wasm'];threads:1;storage:ModelStorage;signal:AbortSignal};
type Engine={model:{id:string;version:string;sha256:string;backend:string};dispose:()=>Promise<void>};
export type LocalSdk={createTilawa:(options:SdkOptions)=>Promise<Engine>};
export type Consent={operatorIntended:boolean;mosquePermission:boolean;onScreenDisclosure:boolean};
export function releaseReady(r:ReviewedLocalRelease|null):boolean{return Boolean(r&&r.sdkVersion===pinnedTilawa.sdkVersion&&r.modelSha256===pinnedTilawa.modelSha256&&r.referenceSha256===pinnedTilawa.referenceSha256&&r.ortVersion===pinnedTilawa.ortVersion&&r.tarballIntegrityVerified&&r.assetIntegrityVerified&&r.corpusAlignedAndRightsReviewed&&r.wasmAndNetworkInspected);}
function volatileStorage():ModelStorage{
 const map=new Map<string,Uint8Array>();
 return {get:async k=>map.get(k)??null,put:async(k,b)=>{map.set(k,b);},delete:async k=>{map.delete(k);},keys:async()=>[...map.keys()]};
}
// Explicit prepare action only. No getUserMedia, no live stream, no uploads in this adapter.
// A future audited, pinned package factory can be loaded lazily; today no factory is mounted.
export async function prepareLocalEngine(loadSdk:()=>Promise<LocalSdk>,review:ReviewedLocalRelease|null,consent:Consent,signal:AbortSignal):Promise<{ok:true;engine:Engine;release:()=>Promise<void>}|{ok:false;reason:'review'|'consent'|'aborted'|'unavailable'|'integrity'}>{
 if(!releaseReady(review))return {ok:false,reason:'review'};
 if(!consent.operatorIntended||!consent.mosquePermission||!consent.onScreenDisclosure)return {ok:false,reason:'consent'};
 if(signal.aborted)return {ok:false,reason:'aborted'};
 const storage=volatileStorage();
 let engine:Engine|undefined;
 const release=async()=>{try{if(engine)await engine.dispose();}finally{for(const k of await storage.keys())await storage.delete(k);}};
 try{
  const sdk=await loadSdk();if(signal.aborted)return {ok:false,reason:'aborted'};
  engine=await sdk.createTilawa({tier:'lite',models:'v3',telemetry:false,recordEvidence:false,wordVerifier:false,assetBase:pinnedTilawa.assetBase,wasmPaths:pinnedTilawa.assetBase+'runtime/ort/'+pinnedTilawa.ortVersion+'/',providers:['wasm'],threads:1,storage,signal});
  if(signal.aborted){await release();return {ok:false,reason:'aborted'};}
  if(engine.model.id!==pinnedTilawa.modelId||engine.model.version!==pinnedTilawa.modelRelease||engine.model.sha256!==pinnedTilawa.modelSha256||engine.model.backend!=='onnxruntime-web/wasm'){await release();return {ok:false,reason:'integrity'};}
  return {ok:true,engine,release};
 }catch{await release().catch(()=>{});return {ok:false,reason:signal.aborted?'aborted':'unavailable'};}
}
// Metadata-only mock fixture: counts are for gate mechanics, not actual Quran metadata.
export function simulateTilawaGate(){
 const caps:Capability={type:'capabilities',v:1,modelVersion:pinnedTilawa.modelId,modelRelease:'1',referenceVersion:'ref-v3',sdkVersion:'2.5.1',modelSha256:pinnedTilawa.modelSha256};
 const word=(n:number)=>({surah:1,ayah:1,word:n});
 const position=(timeMs:number,n:number):Position=>({type:'position',v:1,referenceVersion:'ref-v3',state:'locked',timeMs,observed:[{word:word(n),span:{start:word(1),end:word(n)},confidence:.99,cost:.01,per:.01}]});
 let s=eventGate(emptyGate,caps,{'1:1':5},true,0);
 s=eventGate(s,position(100,3),{'1:1':5},true,100);
 s=eventGate(s,position(200,4),{'1:1':5},true,200);
 return {locked:s.status==='confirmed',silenceCleared:silenceGate(s).confirmedId===null};
}
