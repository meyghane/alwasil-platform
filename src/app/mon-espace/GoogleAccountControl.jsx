'use client';
import {useState} from 'react';
export default function GoogleAccountControl({signedIn}) {
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function act(){
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/account-auth/'+(signedIn?'sign-out':'sign-in/social'),{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
   if(!response.ok) throw new Error('Auth unavailable');
   if(signedIn){location.assign('/mon-espace');return;}
   const url=new URL((await response.json()).url);
   if(url.origin!=='https://accounts.google.com' || url.pathname!=='/o/oauth2/v2/auth') throw new Error('Unexpected authorization URL');
   location.assign(url.href);
  }catch{setError('Connexion indisponible. Réessaie dans un instant.');setBusy(false);}
 }
 return <div><button type="button" disabled={busy} onClick={act}>{signedIn?'Se déconnecter':'Continuer avec Google'}</button>{error&&<p role="status">{error}</p>}</div>;
}
