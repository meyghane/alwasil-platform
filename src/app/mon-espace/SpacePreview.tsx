'use client';
import { useState } from 'react';
import { terrain, type SectionId } from './sections';
import styles from './space.module.css';

export default function SpacePreview() {
  const [active, setActive] = useState<SectionId>('learning');
  const [notes, setNotes] = useState('');
  const [plan, setPlan] = useState('');
  const [done, setDone] = useState(false);
  const current = terrain.find(section => section.id === active) ?? terrain[0];

  return (
    <main className={styles.main}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Aperçu de développement</p>
        <h1>Mon espace Al-Wasil</h1>
        <p>Retrouve tes cours, tes sorties et tes engagements au même endroit.</p>
      </header>
      <p className={styles.preview}>Démonstration sans compte, sans paiement et sans sauvegarde. N’y saisis rien de personnel.</p>
      <nav className={styles.nav} aria-label="Rubriques de Mon espace">
        {terrain.map(section => (
          <button key={section.id} type="button" aria-pressed={section.id === current.id}
            aria-controls="space-panel" onClick={() => setActive(section.id)}>{section.title}</button>
        ))}
      </nav>
      <section id="space-panel" className={styles.section} aria-labelledby="space-heading">
        <h2 id="space-heading">{current.title}</h2>
        <p>{current.description}</p>
        <div className={styles.cards}>
          {current.cards.map(card => <article key={card.title} className={styles.card}>
            <h3>{card.title}</h3><p>{card.body}</p>
          </article>)}
        </div>
        {current.id === 'learning' && <div className={styles.demo}>
          <div><label htmlFor="demo-notes">Notes de cours (simulation)</label>
            <textarea id="demo-notes" rows={4} maxLength={1500} value={notes}
              placeholder="Exemple : revoir la règle de récitation" onChange={event => setNotes(event.target.value)} />
          </div>
          <div><label htmlFor="demo-plan">Prochaine séance (simulation)</label>
            <input id="demo-plan" type="datetime-local" value={plan} onChange={event => setPlan(event.target.value)} />
          </div>
          <label className={styles.check}><input type="checkbox" checked={done}
            onChange={event => setDone(event.target.checked)} /> Exercice de démonstration terminé</label>
        </div>}
      </section>
    </main>
  );
}
