'use client';
import {useEffect,useState} from 'react';

export default function NewsletterAction(){
  const [input,setInput]=useState<{action:'confirm'|'unsubscribe';id:string;token:string}|null>(null);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const raw=window.location.hash.slice(1);
    const [action,id,token]=raw.split('.');
    if((action==='confirm'||action==='unsubscribe')&&/^[0-9a-f-]{36}$/i.test(id??'')&&/^[A-Za-z0-9_-]{43}$/.test(token??'')){
      setInput({action,id,token});
    }else setNotice('Lien invalide.');
    window.history.replaceState(null,'',window.location.pathname);
  },[]);
  async function submit(){
    if(!input||busy)return;
    setBusy(true);
    try{
      const r=await fetch('/api/newsletter/'+input.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:input.id,token:input.token})});
      const data=await r.json();
      setNotice(data.message??'Service indisponible.');
      if(r.ok)setInput(null);
    }catch{setNotice('Service indisponible. Réessaie plus tard.');}
    finally{setBusy(false);}
  }
  return <main style={{maxWidth:540,margin:'3rem auto',padding:'1rem'}}>
    <h1>Newsletter Al-Wasil</h1>
    <p>Les liens de newsletter nécessitent une confirmation explicite.</p>
    {input&&<button type="button" onClick={submit} disabled={busy} style={{minHeight:44,background:'#ECFF58',color:'#171717',padding:'0 16px',border:'1px solid #171717'}}>{input.action==='confirm'?'Confirmer mon inscription':'Me désabonner de cette newsletter'}</button>}
    <p role="status">{notice}</p>
  </main>;
}
