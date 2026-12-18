'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Building2, UserRound, LogIn } from 'lucide-react';

type Mode = 'connexion' | 'particulier' | 'pro';
const black = '#111014';
const violet = '#eadffd';
const lime = '#ecff58';
const linkStyle = { color:black, fontWeight:750, textDecoration:'underline', textUnderlineOffset:4 };
const primary = {background:lime,color:black,border:'1px solid #919e14',borderRadius:8,padding:'12px 16px',fontWeight:800,minHeight:44,cursor:'pointer'};
const column = {display:'grid',gap:12,fontSize:15};

export default function ConnectionPreview({initial}:{initial:Mode}) {
  const [mode,setMode] = useState<Mode>(initial);
  const [kind,setKind] = useState('mosquée');
  const [result,setResult] = useState<'personnel'|'demandé'|null>(null);
  const choose = (next:Mode) => {setMode(next);setResult(null)};
  return <section aria-label="Test de connexion Al-Wasil" style={{maxWidth:760,margin:'0 auto',padding:'32px 18px 56px',color:black}}>
    <header style={{background:black,color:'white',padding:'24px clamp(18px, 5vw, 36px)',borderRadius:12,marginBottom:16}}>
      <span style={{color:lime,fontSize:13,fontWeight:800,letterSpacing:'.06em'}}>AL-WASIL · APERÇU</span>
      <h1 style={{fontSize:'clamp(1.7rem,5vw,2.55rem)',lineHeight:1.1,margin:'8px 0'}}>{mode==='pro'?'Créer un compte Pro':mode==='particulier'?'Créer mon compte particulier':'Se connecter à Al-Wasil'}</h1>
      <p style={{margin:0,color:'#eee5f8'}}>Aperçu : aucune connexion réelle, aucun compte créé.</p>
    </header>
    <div style={{border:'1px solid #ded5e7',padding:'clamp(16px,4vw,27px)',borderRadius:12,background:'#fff'}}>
      {result ? <div style={column}>
        <h2 tabIndex={-1} role="status" style={{fontSize:20,margin:0}}>{result==='demandé'?'Demande Pro simulée':'Connexion simulée'}</h2>
        {result==='demandé' ? <p style={{margin:0}}>La demande de compte pour {kind==='mosquée'?'ta mosquée':'ton institut'} est simulée. L’accès Pro n’est pas attribué automatiquement : il devra être validé avant la première connexion.</p> : <>
          <p style={{margin:0}}>Tu peux maintenant ouvrir l’aperçu de ton espace particulier.</p>
          <Link href="/mon-espace" style={linkStyle}>Ouvrir Mon espace <ArrowUpRight size={15} aria-hidden="true"/></Link>
        </>}
        <button type="button" onClick={()=>choose('connexion')} style={{...primary,background:violet,justifySelf:'start'}}>Revenir à la connexion</button>
      </div> : <form style={column} onSubmit={e=>{e.preventDefault();setResult(mode==='pro'?'demandé':'personnel');}}>
        {mode!=='pro'&&<>
          <Link href="/mon-espace" aria-describedby="google-preview-note" style={{...primary,background:'#fff',borderColor:'#dadce0',color:'#1f1f1f',textDecoration:'none',justifyContent:'center',display:'flex',alignItems:'center',gap:10}}>
            <span aria-hidden="true" style={{color:'#1a73e8',fontSize:18,fontWeight:850}}>G</span>
            Continuer avec Google
          </Link>
          <p id="google-preview-note" style={{color:'#595460',fontSize:13,margin:0}}>Pour ce test, le bouton ouvre directement Mon espace. Il ne te demande pas ton compte Google.</p>
          <span aria-hidden="true" style={{borderTop:'1px solid #ded5e7',margin:'4px 0'}}/>
          <label htmlFor="account-demo-email" style={{fontWeight:800}}>Adresse e-mail</label>
          <input id="account-demo-email" type="email" placeholder="toi@exemple.fr" autoComplete="off" required={!result} style={{boxSizing:'border-box',minHeight:46,width:'100%',padding:10,border:'1px solid #aaa',borderRadius:6}} />
          <p style={{margin:0,color:'#595460',fontSize:13}}>Pour tester par e-mail, utilise une adresse d’exemple. Rien n’est envoyé ni enregistré.</p>
        </>}
        {mode==='pro'&&<>
          <label htmlFor="account-demo-org" style={{fontWeight:800}}>Type d’établissement</label>
          <select id="account-demo-org" value={kind} onChange={e=>setKind(e.target.value)} style={{minHeight:46,padding:8,maxWidth:260,border:'1px solid #aaa',borderRadius:6}}>
            <option value="mosquée">Mosquée</option><option value="institut">Institut</option>
          </select>
          <p style={{margin:0}}>Adresse de démonstration : responsable@example.test.</p>
        </>}
        <button type="submit" style={{...primary,justifySelf:'start',display:'inline-flex',alignItems:'center',gap:8}}>
          {mode==='pro'?<Building2 size={17} aria-hidden="true"/>:mode==='particulier'?<UserRound size={17} aria-hidden="true"/>:<LogIn size={17} aria-hidden="true"/>}
          {mode==='pro'?'Simuler la demande Pro':mode==='particulier'?'Créer mon compte':'Continuer par e-mail'}
        </button>
        {mode==='connexion'?<button style={{...linkStyle,background:'none',border:0,cursor:'pointer',padding:0,minHeight:44,justifySelf:'start'}} type="button" onClick={()=>choose('particulier')}>Créer un compte particulier</button>:
          <button style={{...linkStyle,background:'none',border:0,cursor:'pointer',padding:0,minHeight:44,justifySelf:'start'}} type="button" onClick={()=>choose('connexion')}>J’ai déjà un compte</button>}
      </form>}
    </div>
  </section>;
}
