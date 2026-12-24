'use client';

import { useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import styles from './newsletterPreview.module.css';

export default function NewsletterPreview({ audience='public', organizationLabel }: {
  audience?: 'public' | 'pro'; organizationLabel?: string
}) {
  const id=useId();
  const [consent,setConsent]=useState(false);
  const [step,setStep]=useState<'form'|'pending'|'confirmed'|'unsubscribed'>('form');
  const professional=audience==='pro';
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (consent) setStep('pending');
  }
  return <section className={styles.card} aria-labelledby={id+'-title'}>
    <span className={styles.badge}>Aperçu sans inscription réelle</span>
    <h2 id={id+'-title'}>{professional?'Newsletter Al-Wasil Pro':'Newsletter Al-Wasil'}</h2>
    <p>{professional?'Les nouveautés et fonctionnalités de votre espace '+(organizationLabel??'organisme')+'.':'Les dernières nouveautés, cours et événements de la communauté.'}</p>
    <p className={styles.note}>La newsletter n’est pas encore ouverte. Cette simulation ne collecte aucune adresse, ne stocke rien et n’envoie aucun message.</p>
    {step==='form'&&<form onSubmit={submit}>
      <label htmlFor={id+'-email'}>Adresse fictive de démonstration</label>
      <input id={id+'-email'} value="exemple@example.invalid" readOnly type="email"/>
      <label className={styles.check}><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)} required/>
        <span>Je souhaite recevoir {professional?'la newsletter Pro de mon organisme':'la newsletter Al-Wasil'}. Je peux me désabonner à tout moment.</span>
      </label>
      <button type="submit" disabled={!consent}>Simuler mon inscription</button>
    </form>}
    {step!=='form'&&<div role="status" aria-live="polite">
      {step==='pending'&&<><p>Simulation : confirmation par e-mail nécessaire. Aucun e-mail envoyé.</p><button type="button" onClick={()=>setStep('confirmed')}>Simuler la confirmation</button></>}
      {step==='confirmed'&&<><p>Simulation : préférence confirmée. Vous n’êtes pas réellement abonné.</p><button type="button" onClick={()=>setStep('unsubscribed')}>Simuler le désabonnement</button></>}
      {step==='unsubscribed'&&<><p>Simulation : désabonnement de cette newsletter uniquement.</p><button type="button" onClick={()=>{setConsent(false);setStep('form')}}>Recommencer</button></>}
    </div>}
    <p className={styles.note}><Link href="/legal#confidentialite">Confidentialité</Link> · Deux listes distinctes : public et Pro. Aucune inscription automatique.</p>
  </section>;
}
