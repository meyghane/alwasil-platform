'use client';

import {useId,useState,type FormEvent} from 'react';
import {ArrowUpRight} from 'lucide-react';
import Link from 'next/link';
import styles from './newsletterPreview.module.css';

export default function NewsletterPreview({audience='public',organizationLabel}:{
  audience?:'public'|'pro';organizationLabel?:string
}){
  const id=useId();
  const [notice,setNotice]=useState(false);
  const professional=audience==='pro';
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    setNotice(true);
    event.currentTarget.reset();
  }
  return <section className={professional?styles.pro:styles.public} aria-labelledby={id+'-title'}>
    <h2 id={id+'-title'}>{professional?'Newsletter Al-Wasil Pro':'Newsletter Al-Wasil'}</h2>
    <p>{professional?'Recevez les nouveautés et les fonctionnalités de votre espace '+(organizationLabel??'organisme')+'.':'Recevez les dernières nouveautés, cours et événements d’Al-Wasil.'}</p>
    <form onSubmit={submit}>
      <label className={styles.srOnly} htmlFor={id+'-email'}>Votre adresse e-mail</label>
      <input id={id+'-email'} placeholder="Votre adresse e-mail" type="email" autoComplete="off" required/>
      <label className={styles.check}><input type="checkbox" required/><span>J’accepte de recevoir cette newsletter. Désinscription à tout moment.</span></label>
      <button type="submit"><span>S’inscrire à la newsletter</span><span className={styles.arrow}><ArrowUpRight size={19} aria-hidden="true"/></span></button>
    </form>
    <small className={styles.note}><Link href="/legal#confidentialite">Confidentialité</Link> · Inscription pas encore ouverte.</small>
    {notice&&<p className={styles.notice} role="status">Aperçu : aucune adresse enregistrée ni aucun e-mail envoyé.</p>}
  </section>;
}
