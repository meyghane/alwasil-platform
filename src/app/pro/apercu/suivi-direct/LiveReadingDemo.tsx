'use client';
import type {VerifiedVerse} from '@/lib/quran-prelive-provider';
import {resolveDisplay} from './ResolvedDisplay';
import {useState} from 'react';
import {advanceManual,chooseManual,demoFrame,demoItems,demoOrder,initialTracker,trackFrame} from './VerseTracker';

export default function LiveReadingDemo(){
 const [mode,setMode]=useState<'quran'|'khutba'>('quran');
 const [view,setView]=useState<'tv'|'mobile'>('tv');
 const [tracker,setTracker]=useState(initialTracker);
 const [localTest,setLocalTest]=useState('Non exécuté');
 async function testLocal(){setLocalTest('Test de logique en cours…');try{const adapter=await import('./TilawaAdapter');const result=adapter.simulateTilawaGate();setLocalTest(result.locked&&result.silenceCleared?'Test fictif réussi : position contrôlée puis retirée au silence. Aucun modèle réel chargé.':'Test fictif non réussi.');}catch{setLocalTest('Adaptateur indisponible.');}}
 const [manual,setManual]=useState(demoOrder[0]);
 const verifiedVerse:VerifiedVerse|null=null; // Provider deliberately not mounted in the preview.
 const display=resolveDisplay(tracker,verifiedVerse,Date.now());
 const result=demoItems.find(v=>v.id===tracker.visible);
 const status=tracker.status==='confirmed'?'Correspondance double contrôlée (texte fictif)':tracker.status==='manual'?'Sélection manuelle fictive':tracker.status==='silence'?'Silence : aucun verset affiché':tracker.status==='uncertain'?'Non confirmé : aucun verset affiché':'En attente';
 function simulate(text:string){setTracker(s=>trackFrame(s,demoFrame(s.lastSeq+1,text),demoOrder));}
 function changeMode(value:'quran'|'khutba'){setMode(value);setTracker(initialTracker);}
 return <main className="aw-live-demo">
 <style>{`
 .aw-live-demo{max-width:70rem;margin:auto;padding:clamp(12px,3vw,32px);color:#080808}.aw-live-demo h1{font-size:clamp(1.7rem,4vw,2.7rem);line-height:1.05}.aw-live-demo .live-controls{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.aw-live-demo button,.aw-live-demo select{min-height:44px;font:inherit;padding:8px 13px;border:1px solid #080808;border-radius:22px;background:#fff;color:#080808;max-width:100%;overflow-wrap:anywhere}.aw-live-demo button[aria-pressed=true]{background:#ECFF58;font-weight:700}.aw-live-demo button:focus-visible,.aw-live-demo select:focus-visible{outline:3px solid #7652CA;outline-offset:3px}.aw-live-demo section{margin-top:20px;min-width:0}.aw-live-demo .live-display{border-radius:16px;background:#080808;color:#fff;text-align:center;padding:clamp(18px,5vw,56px);min-height:220px;overflow-wrap:anywhere}.aw-live-demo .live-display.mobile{max-width:360px;margin-left:auto;margin-right:auto}.aw-live-demo .live-display .arabic-space{font-size:clamp(1.3rem,4vw,3rem);line-height:1.5;margin:20px 0;color:#ECFF58}.aw-live-demo .translation-space{font-size:clamp(1rem,3vw,1.8rem);line-height:1.5}.aw-live-demo .live-status{color:#5d506a;font-size:.95rem;min-height:1.5em}.aw-live-demo .live-label{font-size:.82rem;color:#7652CA;font-weight:700}.aw-live-demo .disclosure{border-left:3px solid #7652CA;padding-left:12px}.aw-live-demo .example{font-size:1.15rem;font-weight:700}.aw-live-demo .controls-group{border-top:1px solid #e8e4ed;padding-top:12px}.aw-live-demo label{display:block;font-weight:700;margin:8px 0}.aw-live-demo button:disabled{opacity:.6;cursor:not-allowed}
 `}</style>
 <p className="live-label">AL-WASIL · Prototype local non publié</p><h1>Suivre en direct</h1>
 <div className="live-controls" role="group" aria-label="Mode de suivi"><button type="button" aria-pressed={mode==='quran'} onClick={()=>changeMode('quran')}>Écouter le Coran</button><button type="button" aria-pressed={mode==='khutba'} onClick={()=>changeMode('khutba')}>Suivre la khutba/Jumu’ah</button></div>
 <div className="live-controls" role="group" aria-label="Format d’écran"><button type="button" aria-pressed={view==='tv'} onClick={()=>setView('tv')}>Écran TV</button><button type="button" aria-pressed={view==='mobile'} onClick={()=>setView('mobile')}>Mobile</button></div>
 <p className="disclosure"><strong>Micro désactivé.</strong> Aucun son n’est capté, enregistré, envoyé ni conservé. Un usage réel nécessitera l’accord explicite de la mosquée, une information sur place et l’autorisation du micro. Ce pilote ne les demande pas.</p>
 {mode==='quran'?<>
 <section className={'live-display '+view} aria-label="Aperçu de l’affichage du Coran">
  <p>Coran · Texte officiel et traduction référencée</p>
  <div className="arabic-space" dir="rtl" lang="ar" aria-label="Zone arabe réservée">{display?display.arabic:<span lang="fr" dir="ltr">Texte officiel non connecté</span>}</div>
  <p className="translation-space">{display?display.translation:"Traduction identifiée non disponible · Quran Foundation, accès et droits à vérifier"}</p>{display&&<p>Référence {display.key} · {display.translationName} · {display.provider}</p>}
  <p>Silence ou incertitude : affichage suspendu. Aucun verset prédit.</p>
 </section>
 <section className="controls-group"><h2>Reconnaissance locale expérimentale (Tilawa)</h2><p>Le moteur est à vérifier et ses fichiers à héberger localement. Pas de SDK réel chargé, de télémétrie ni de micro. Le contrôle ci-dessous utilise des événements fictifs, sans son.</p><div className="live-controls"><button type="button" onClick={()=>void testLocal()}>Tester le suivi Tilawa (sans micro)</button><button type="button" disabled>Activer le micro (indisponible)</button></div><p role="status">{localTest}</p></section><section className="controls-group"><h2>Démonstration de suivi, sans verset</h2><p>Les phrases ci-dessous sont des exemples ordinaires, pas du Coran. Deux observations concordantes sont nécessaires. Les exemples ambigus ne s’affichent pas.</p>
 <div className="live-controls"><button type="button" onClick={()=>simulate(demoItems[0].text)}>Exemple A</button><button type="button" onClick={()=>simulate(demoItems[1].text)}>Exemple B</button><button type="button" onClick={()=>simulate(demoItems[2].text)}>Ambigu</button><button type="button" onClick={()=>simulate('phrase sans correspondance')}>Non reconnu</button><button type="button" onClick={()=>simulate('')}>Silence</button><button type="button" onClick={()=>setTracker(initialTracker)}>Réinitialiser</button></div>
 <p className="live-status" role="status">{status}</p>
 <p className="example">{result?'Exemple fictif affiché : '+result.text:'Aucun exemple affiché'}</p>
 <label htmlFor="manual-id">Sélection manuelle de l’opérateur (exemple fictif)</label><div className="live-controls"><select id="manual-id" value={manual} onChange={e=>setManual(e.target.value as typeof manual)}>{demoItems.map(v=><option key={v.id} value={v.id}>{v.id}</option>)}</select><button type="button" onClick={()=>setTracker(s=>chooseManual(s,manual,demoOrder))}>Confirmer la sélection</button><button type="button" disabled={!tracker.lastConfirmed} onClick={()=>setTracker(s=>advanceManual(s,demoOrder))}>Exemple suivant (manuel)</button></div>
 </section></>:<>
 <section className={'live-display '+view} aria-label="Aperçu des sous-titres de khutba"><p>Khutba · discours parlé</p><div className="arabic-space">Transcription arabe non connectée</div><p className="translation-space">Traduction automatique : non connectée et à vérifier</p><p>Ce mode n’est pas une traduction officielle du Coran.</p></section>
 <section className="controls-group"><h2>Mode discours distinct</h2><p>La traduction automatique de la parole ne remplacera jamais le texte et la traduction référencée d’un verset. Aucun service de transcription ou traduction n’est actif dans cette démo.</p></section>
 </>}
 </main>;
}
