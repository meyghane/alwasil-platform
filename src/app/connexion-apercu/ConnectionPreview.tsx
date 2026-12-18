'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Building2, UserRound, LogIn } from 'lucide-react';

type Mode = 'connexion' | 'particulier' | 'pro';
type Profile = 'personnel' | 'pro' | 'double';
const options: Array<{id:Profile;title:string;email:string}> = [
  {id:'personnel',title:'Un particulier',email:'particulier@example.test'},
  {id:'pro',title:'Un responsable avec accès Pro',email:'responsable@example.test'},
  {id:'double',title:'Une personne avec les deux accès',email:'deux-acces@example.test'},
];
const proLink = 'https://alwasil-platform-git-feat-al-wasil-pro-apercu-meyghane.vercel.app/pro/apercu';
const black = '#111014';
const violet = '#eadffd';
const lime = '#ecff58';
const linkStyle = { color:black, fontWeight:750, textDecoration:'underline', textUnderlineOffset:4 };
const primary = {background:lime,color:black,border:'1px solid #919e14',borderRadius:8,padding:'12px 16px',fontWeight:800,minHeight:44,cursor:'pointer'};
const column = {display:'grid',gap:12,fontSize:15};

export default function ConnectionPreview({initial}:{initial:Mode}) {
  const [mode,setMode] = useState<Mode>(initial);
  const [profile,setProfile] = useState<Profile>('personnel');
  const [kind,setKind] = useState('mosquée');
  const [result,setResult] = useState<Profile|'demandé'|null>(null);
  const choose = (next:Mode) => {setMode(next);setResult(null)};
  return <section aria-label="Test de connexion Al-Wasil" style={{maxWidth:760,margin:'0 auto',padding:'32px 18px 56px',color:black}}>
    <header style={{background:black,color:'white',padding:'24px clamp(18px, 5vw, 36px)',borderRadius:12,marginBottom:16}}>
      <span style={{color:lime,fontSize:13,fontWeight:800,letterSpacing:'.06em'}}>AL-WASIL · APERÇU</span>
      <h1 style={{fontSize:'clamp(1.7rem,5vw,2.55rem)',lineHeight:1.1,margin:'8px 0'}}>{mode==='pro'?'Créer un compte Pro':mode==='particulier'?'Créer mon compte particulier':'Se connecter'}</h1>
      <p style={{margin:0,color:'#eee5f8'}}>Test avec des profils fictifs. Aucun e-mail, mot de passe ou compte réel n’est demandé.</p>
    </header>
    <div style={{border:'1px solid #ded5e7',padding:'clamp(16px,4vw,27px)',borderRadius:12,background:'#fff'}}>
      {result ? <div style={column}>
        <h2 tabIndex={-1} role="status" style={{fontSize:20,margin:0}}>{result==='demandé'?'Demande Pro simulée':'Connexion simulée'}</h2>
        {result==='demandé' ? <p style={{margin:0}}>La demande de compte pour {kind==='mosquée'?'ta mosquée':'ton institut'} est simulée. L’accès Pro n’est pas attribué automatiquement : il devra être validé avant la première connexion.</p> : <>
          <p style={{margin:0}}>Voici les espaces autorisés pour ce profil fictif.</p>
          {result!=='pro'&&<Link href="/mon-espace" style={linkStyle}>Ouvrir Mon espace <ArrowUpRight size={15} aria-hidden="true"/></Link>}
          {result!=='personnel'&&<a href={proLink} style={linkStyle}>Ouvrir l’aperçu Al-Wasil Pro <ArrowUpRight size={15} aria-hidden="true"/></a>}
        </>}
        <button type="button" onClick={()=>choose('connexion')} style={{...primary,background:violet,justifySelf:'start'}}>Revenir à la connexion</button>
      </div> : <form style={column} onSubmit={e=>{e.preventDefault();setResult(mode==='pro'?'demandé':mode==='particulier'?'personnel':profile);}}>
        {mode==='connexion'&&<>
          <label htmlFor="account-demo-identity" style={{fontWeight:800}}>Choisir un profil fictif</label>
          <select id="account-demo-identity" value={profile} onChange={e=>setProfile(e.target.value as Profile)} style={{minHeight:46,maxWidth:'100%',padding:8,border:'1px solid #aaa',borderRadius:6}}>
            {options.map(o=><option key={o.id} value={o.id}>{o.title} ({o.email})</option>)}
          </select>
          <p style={{margin:0}}>La même entrée sert aux adresses personnelles et professionnelles. Ce sont les droits du compte qui ouvrent l’espace Pro.</p>
        </>}
        {mode==='particulier'&&<p style={{margin:0}}>Exemple : particulier@example.test. Ce compte de démonstration donne accès à Mon espace.</p>}
        {mode==='pro'&&<>
          <label htmlFor="account-demo-org" style={{fontWeight:800}}>Type d’établissement</label>
          <select id="account-demo-org" value={kind} onChange={e=>setKind(e.target.value)} style={{minHeight:46,padding:8,maxWidth:260,border:'1px solid #aaa',borderRadius:6}}>
            <option value="mosquée">Mosquée</option><option value="institut">Institut</option>
          </select>
          <p style={{margin:0}}>Adresse de démonstration : responsable@example.test.</p>
        </>}
        <button type="submit" style={{...primary,justifySelf:'start',display:'inline-flex',alignItems:'center',gap:8}}>
          {mode==='pro'?<Building2 size={17} aria-hidden="true"/>:mode==='particulier'?<UserRound size={17} aria-hidden="true"/>:<LogIn size={17} aria-hidden="true"/>}
          {mode==='pro'?'Simuler la demande Pro':mode==='particulier'?'Simuler la création du compte':'Se connecter en démo'}
        </button>
        {mode==='connexion'?<button style={{...linkStyle,background:'none',border:0,cursor:'pointer',padding:0,minHeight:44,justifySelf:'start'}} type="button" onClick={()=>choose('particulier')}>Créer un compte particulier</button>:
          <button style={{...linkStyle,background:'none',border:0,cursor:'pointer',padding:0,minHeight:44,justifySelf:'start'}} type="button" onClick={()=>choose('connexion')}>J’ai déjà un compte</button>}
      </form>}
    </div>
  </section>;
}
