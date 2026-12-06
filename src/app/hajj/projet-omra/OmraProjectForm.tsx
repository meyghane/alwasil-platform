'use client';

import { useState, type CSSProperties, type FormEvent } from 'react';
import Link from 'next/link';
import { OMRA_PROJECT_TYPE, validateContactFields } from '@/lib/contact-validation';

const inputStyle: CSSProperties = {
  boxSizing: 'border-box', width: '100%', minHeight: 44, padding: '.6rem .75rem',
  border: '1px solid #6d627d', borderRadius: '.6rem', background: 'white',
  color: '#080808', font: 'inherit', marginTop: '.3rem',
};

const fields = [
  { name: 'nom', label: 'Votre nom', type: 'text', maxLength: 120, autoComplete: 'name' },
  { name: 'email', label: 'Votre e-mail', type: 'email', maxLength: 240, autoComplete: 'email' },
  { name: 'periode', label: 'Dates ou période souhaitées', type: 'text', maxLength: 120, placeholder: 'Ex. du 15 au 23 janvier, ou dates flexibles en février' },
  { name: 'ville_depart', label: 'Ville de départ souhaitée', type: 'text', maxLength: 80, placeholder: 'Ex. Lyon' },
  { name: 'personnes', label: 'Nombre de voyageurs', type: 'number', min: 1, max: 50 },
] as const;

export default function OmraProjectForm({ departure }: { departure?: { id: string; period: string; airport: string } }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'saved' | 'duplicate'>('idle');
  const [error, setError] = useState('');
  const [unknownBudget, setUnknownBudget] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const data = new FormData(event.currentTarget);
    const values: Record<string, string> = Object.fromEntries(fields.map(field => [field.name, String(data.get(field.name) || '').trim()]));
    values.budget = unknownBudget ? 'À définir' : String(data.get('budget') || '').trim();
    values.consentFollowUp = data.get('consent') === 'on' ? 'true' : 'false';
    const validationError = validateContactFields(OMRA_PROJECT_TYPE, values);
    if (validationError) return setError(validationError);

    setError('');
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: OMRA_PROJECT_TYPE, editorialDeparture: departure?.id, fields: values, honeypot: data.get('website_confirm'), provenance: { page: '/hajj/projet-omra' } }),
      });
      if (response.status === 409) {
        setStatus('duplicate');
        return;
      }
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error || 'Impossible d’envoyer la demande.');
      setStatus('saved');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Impossible d’envoyer la demande pour le moment.');
      setStatus('idle');
    }
  }

  if (status === 'saved' || status === 'duplicate') return (
    <div role="status" style={{ padding: '1rem', border: '1px solid #7652CA', borderRadius: '.8rem', background: '#f0ebfa' }}>
      <h2 style={{ margin: '0 0 .4rem', fontSize: '1.25rem' }}>{status === 'duplicate' ? 'Demande déjà reçue' : 'Votre projet a bien été enregistré'}</h2>
      <p style={{ margin: 0 }}>Ne renvoyez pas la même demande. Rien n’est réservé ni payé à ce stade.</p>
    </div>
  );

  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: '1rem', marginTop: '1.35rem' }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>Site web<input name="website_confirm" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {fields.map(field => (
        <label key={field.name} style={{ display: 'block', fontWeight: 600 }}>
          {field.label}
          <input required name={field.name} type={field.type} defaultValue={field.name === 'periode' ? departure?.period : field.name === 'ville_depart' ? departure?.airport : undefined} maxLength={'maxLength' in field ? field.maxLength : undefined} autoComplete={'autoComplete' in field ? field.autoComplete : undefined}
            placeholder={'placeholder' in field ? field.placeholder : undefined} min={'min' in field ? field.min : undefined} max={'max' in field ? field.max : undefined} style={inputStyle} />
        </label>
      ))}
      <div>
        <label style={{ display: 'block', fontWeight: 600 }}>Budget indicatif par personne (€)
          <input name="budget" type="number" step={1} min={1} max={99999} required={!unknownBudget} disabled={unknownBudget} style={inputStyle} />
        </label>
        <label style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline', marginTop: '.45rem' }}><input type="checkbox" checked={unknownBudget} onChange={event => setUnknownBudget(event.target.checked)} />Mon budget reste à définir</label>
      </div>
      <label style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}><input name="consent" type="checkbox" required />J’accepte qu’Al-Wasil me recontacte au sujet de ce projet. Aucun partage avec une agence sans mon accord ultérieur.</label>
      <p style={{ margin: 0, fontSize: '.85rem' }}><Link href="/legal#confidentialite" style={{ color: '#543398', textDecoration: 'underline' }}>Politique de confidentialité</Link></p>
      {error && <p role="alert" style={{ margin: 0, color: '#932521', fontWeight: 600 }}>{error}</p>}
      <button type="submit" disabled={status === 'sending'} style={{ minHeight: 48, border: '1px solid #080808', borderRadius: '999px', background: '#ECFF58', color: '#080808', font: 'inherit', fontWeight: 700, padding: '.6rem 1rem', cursor: status === 'sending' ? 'wait' : 'pointer' }}>
        {status === 'sending' ? 'Envoi en cours…' : departure ? 'Envoyer ma demande pour ce départ' : 'Envoyer mon projet'}
      </button>
    </form>
  );
}
