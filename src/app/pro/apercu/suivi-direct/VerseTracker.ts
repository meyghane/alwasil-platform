export type Candidate = {id:string; confidence:number; matchedTokens:number; expectedTokens:number};
export type Frame = {seq:number; kind:'silence'|'speech'; candidates:readonly Candidate[]};
export type Tracker = {lastSeq:number; lastConfirmed:string|null; pending:string|null; visible:string|null; status:'idle'|'silence'|'uncertain'|'confirmed'|'manual'; movement:'start'|'repeat'|'next'|'jump'|'return'|null};
export const initialTracker:Tracker={lastSeq:-1,lastConfirmed:null,pending:null,visible:null,status:'idle',movement:null};
function movement(last:string|null,id:string,order:readonly string[]):Tracker['movement']{
 if(!last)return 'start';
 if(last===id)return 'repeat';
 const delta=order.indexOf(id)-order.indexOf(last);
 return delta===1?'next':delta>1?'jump':'return';
}
function hide(state:Tracker,seq:number,status:'uncertain'|'silence'):Tracker{
 return {...state,lastSeq:Math.max(state.lastSeq,seq),pending:null,visible:null,status,movement:null};
}
export function trackFrame(state:Tracker,frame:Frame,order:readonly string[]):Tracker {
 if(!Number.isSafeInteger(frame.seq)||frame.seq<=state.lastSeq)return hide(state,state.lastSeq,'uncertain');
 if(frame.kind==='silence')return hide(state,frame.seq,'silence');
 if(!frame.candidates.length||frame.candidates.some(c=>!order.includes(c.id)||!Number.isFinite(c.confidence)||c.confidence<0||c.confidence>1||!Number.isSafeInteger(c.matchedTokens)||!Number.isSafeInteger(c.expectedTokens)||c.matchedTokens<0||c.expectedTokens<=0||c.matchedTokens>c.expectedTokens))return hide(state,frame.seq,'uncertain');
 // Keep distinct candidate IDs; a duplicated report must never count as two observations.
 if(new Set(frame.candidates.map(c=>c.id)).size!==frame.candidates.length)return hide(state,frame.seq,'uncertain');
 const [best,runner]=[...frame.candidates].sort((a,b)=>b.confidence-a.confidence);
 // Conservative thresholds are provisional, not validated ASR confidence calibration.
 if(best.confidence<.93||best.matchedTokens<3||best.matchedTokens/best.expectedTokens<.8||(runner&&best.confidence-runner.confidence<.15))return hide(state,frame.seq,'uncertain');
 if(state.pending!==best.id)return {...hide(state,frame.seq,'uncertain'),pending:best.id};
 return {...state,lastSeq:frame.seq,lastConfirmed:best.id,pending:best.id,visible:best.id,status:'confirmed',movement:movement(state.lastConfirmed,best.id,order)};
}
export function chooseManual(state:Tracker,id:string,order:readonly string[]):Tracker{
 if(!order.includes(id))return hide(state,state.lastSeq,'uncertain');
 return {...state,lastConfirmed:id,pending:null,visible:id,status:'manual',movement:movement(state.lastConfirmed,id,order)};
}
export function advanceManual(state:Tracker,order:readonly string[]):Tracker{
 if(!state.lastConfirmed)return state;
 const i=order.indexOf(state.lastConfirmed);
 return i<0||i+1>=order.length?hide(state,state.lastSeq,'uncertain'):chooseManual(state,order[i+1],order);
}
// Only these neutral, invented phrases are included in demo, never Quran text.
export const demoItems=[
 {id:'demo-a',text:'une lampe éclaire cette pièce'},
 {id:'demo-b',text:'trois fenêtres donnent sur jardin'},
 {id:'demo-c',text:'le train traverse cette vallée'},
 {id:'demo-d',text:'le train traverse cette vallée'}
] as const;
export const demoOrder=demoItems.map(v=>v.id);
const normalize=(s:string)=>s.toLowerCase().normalize('NFC').trim().replace(/\s+/g,' ');
export function demoFrame(seq:number,text:string):Frame{
 const s=normalize(text);
 if(!s)return {seq,kind:'silence',candidates:[]};
 const candidates=demoItems.filter(v=>normalize(v.text)===s).map(v=>({id:v.id,confidence:1,expectedTokens:v.text.split(' ').length,matchedTokens:v.text.split(' ').length}));
 return {seq,kind:'speech',candidates};
}
