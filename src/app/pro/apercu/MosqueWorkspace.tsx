'use client';

import { useEffect, useRef, useState } from 'react';

type View = 'screen' | 'prayers' | 'calendar';
type Prayer = { name: string; adhan: string; iqama: string };
const sample: Prayer[] = [
  { name: 'Fajr', adhan: '06:20', iqama: '06:40' },
  { name: 'Dhohr', adhan: '12:45', iqama: '13:00' },
  { name: 'Asr', adhan: '15:55', iqama: '16:05' },
  { name: 'Maghrib', adhan: '18:30', iqama: '18:40' },
  { name: 'Icha', adhan: '20:05', iqama: '20:20' },
];
const defaults = { prayers: sample, jumua: '13:30' };
const storeKey = 'alwasil-pro-demo-horaires-v1';
const fmtDay = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' });
const fmtTime = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtMonth = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const fmtCalDay = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'short', day: 'numeric' });
const calMock = [
  { day: 1, title: 'Accueil des bénévoles', time: '18:00', kind: 'Équipe' },
  { day: 4, title: 'Prière du vendredi', time: '', kind: 'Prière' },
  { day: 5, title: 'Atelier découverte', time: '14:00', kind: 'Activité' },
  { day: 6, title: 'Accueil des familles', time: '10:00', kind: 'Accueil' },
];
function hours(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);
}
function getWeek(now: Date, delta: number) {
  const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const localPart = (x: string) => Number(local.find(part => part.type === x)?.value);
  const date = new Date(Date.UTC(localPart('year'), localPart('month') - 1, localPart('day')));
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7) + delta * 7);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date);
    day.setUTCDate(date.getUTCDate() + index);
    return day;
  });
}

export default function MosqueWorkspace({ view = 'screen' }: { view?: View }) {
  const [values, setValues] = useState(defaults);
  const [draft, setDraft] = useState(defaults);
  const [message, setMessage] = useState('');
  const [screenHint, setScreenHint] = useState('');
  const [full, setFull] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [offset, setOffset] = useState(0);
  const [mode, setMode] = useState<'week' | 'list'>('list');
  const screen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storeKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (hours(saved?.jumua) && Array.isArray(saved.prayers) && saved.prayers.length === sample.length &&
          saved.prayers.every((row: Prayer, index: number) =>
            row?.name === sample[index]?.name && hours(row.adhan) && hours(row.iqama))) { setValues(saved); setDraft(saved); }
      }
    } catch { /* The prototype works even if storage is unavailable. */ }
    const change = () => setFull(document.fullscreenElement === screen.current && Boolean(screen.current));
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);

  useEffect(() => {
    if (view === 'prayers') return;
    const update = () => setNow(new Date());
    update();
    if (view !== 'screen') return;
    const timer = window.setInterval(update, 1000 * 20);
    return () => window.clearInterval(timer);
  }, [view]);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === screen.current && screen.current) {
        await document.exitFullscreen();
      } else if (screen.current?.requestFullscreen) {
        await screen.current.requestFullscreen();
      } else {
        setScreenHint('Le plein écran intégré n’est pas disponible sur ce navigateur. Essaie le mode plein écran du navigateur ou un ordinateur relié à la TV.');
        return;
      }
      setScreenHint('');
    } catch {
      setScreenHint('Le navigateur n’a pas autorisé le plein écran. Tu peux conserver cet aperçu ou utiliser le menu du navigateur.');
    }
  }

  return <section className="mq-workspace" aria-label="Outils de démonstration de la mosquée">
    <style>{styles}</style>

    {view === 'screen' && <>
      <div className="mq-intro">
        <p>Ouvre cet aperçu dans le navigateur relié à ton écran. Le plein écran démarre uniquement quand tu le demandes.</p>
      </div>
      <div className="mq-tv" ref={screen}>
        <div className="mq-tv-head">
          <div><p className="mq-mark">AL-WASIL PRO · DÉMONSTRATION</p><h2>Mosquée exemple</h2>{now && <p className="mq-date">{fmtDay.format(now)}</p>}</div>
          <div className="mq-tv-actions">
            {now && <span className="mq-clock" aria-label="Heure de Paris">{fmtTime.format(now)}</span>}
            <button type="button" className="mq-button" onClick={toggleFullscreen}>{full ? 'Quitter le plein écran' : 'Afficher en plein écran'}</button>
            {full && <small>Échap pour quitter</small>}
          </div>
        </div>
        {screenHint && <p role="status">{screenHint}</p>}
        <p className="mq-warning">Horaires fictifs. Ne pas utiliser pour prier.</p>
        <div className="mq-prayer-grid">
          {values.prayers.map(p => <article key={p.name}><h3>{p.name}</h3><span className="mq-adhan">{p.adhan}</span><span className="mq-label">Adhan</span><p>Iqama <strong>{p.iqama}</strong></p></article>)}
        </div>
        <div className="mq-friday"><strong>Jumu’a</strong><span>Vendredi à {values.jumua}</span><small>Horaire distinct de Dhohr</small></div>
      </div>
    </>}

    {view === 'prayers' && <form className="mq-form" onSubmit={(event) => {
      event.preventDefault();
      if (!hours(draft.jumua) || !draft.prayers.every(row => hours(row.adhan) && hours(row.iqama))) {
        setMessage('Renseigne tous les horaires au format HH:MM.'); return;
      }
      try {
        sessionStorage.setItem(storeKey, JSON.stringify(draft));
        setValues(draft);
        setMessage('Horaires fictifs appliqués à Mon écran mosquée, dans cet onglet seulement.');
      } catch {
        setMessage('Les horaires n’ont pas pu être mémorisés dans ce navigateur.');
      }
    }}>
      <p>Règle l’adhan et l’iqama séparément. Ce formulaire de test ne publie aucun horaire réel.</p>
      {draft.prayers.map((prayer, index) => <fieldset key={prayer.name}>
        <legend>{prayer.name}</legend>
        {(['adhan', 'iqama'] as const).map(field => <label key={field}>
          {field === 'adhan' ? 'Adhan' : 'Iqama'}
          <input type="time" aria-label={prayer.name + ' ' + field} required value={prayer[field]} onChange={event => {
            const value = event.target.value;
            setDraft(current => ({ ...current, prayers: current.prayers.map((row, i) => i === index ? { ...row, [field]: value } : row) }));
            setMessage('');
          }} />
        </label>)}
      </fieldset>)}
      <fieldset><legend>Jumu’a</legend><label>Vendredi<input type="time" aria-label="Jumu’a le vendredi" required value={draft.jumua} onChange={event => { setDraft({ ...draft, jumua: event.target.value }); setMessage(''); }} /></label><small>Renseigné indépendamment de Dhohr.</small></fieldset>
      <button type="submit" className="mq-button">Appliquer à l’écran démo</button>
      {message && <p role="status">{message}</p>}
    </form>}

    {view === 'calendar' && <>
      <p>Créneaux fictifs uniquement. La vue Liste est plus lisible sur téléphone.</p>
      <div className="mq-cal-controls" aria-label="Période et présentation">
        <button type="button" className="mq-button-neutral" onClick={() => setOffset(value => value - 1)}>Semaine précédente</button>
        <button type="button" className="mq-button-neutral" onClick={() => setOffset(0)}>Cette semaine</button>
        <button type="button" className="mq-button-neutral" onClick={() => setOffset(value => value + 1)}>Semaine suivante</button>
        <button type="button" className="mq-button-neutral" aria-pressed={mode === 'list'} onClick={() => setMode('list')}>Liste</button>
        <button type="button" className="mq-button-neutral" aria-pressed={mode === 'week'} onClick={() => setMode('week')}>Semaine</button>
      </div>
      {now && (() => {
        const days = getWeek(now, offset);
        return <>
          <h2 className="mq-period" aria-live="polite">{fmtCalDay.format(days[0])} au {fmtCalDay.format(days[6])} · {fmtMonth.format(days[6])}</h2>
          <div className={mode === 'week' ? 'mq-week' : 'mq-list'}>
            {days.map((day, index) => {
              const entries = offset === 0 ? calMock.filter(item => item.day === index) : [];
              if (!entries.length && mode === 'list') return null;
              return <article key={day.toISOString()}><h3><time dateTime={day.toISOString().slice(0, 10)}>{fmtCalDay.format(day)}</time></h3>
                {entries.length ? entries.map(item => <p key={item.title}><strong>{item.time || values.jumua}</strong> {item.title}<small>{item.kind}</small></p>) : <p>Aucun créneau</p>}
              </article>;
            })}
          </div>
          {mode === 'list' && offset !== 0 && <p>Aucun créneau de démonstration cette semaine.</p>}
        </>;
      })()}
    </>}
  </section>;
}

const styles = `
.mq-workspace{--mq-ink:#1d1928;--mq-lime:#eaff6c;--mq-purple:#5e3a9d;color:var(--mq-ink);min-width:0}
.mq-workspace button{min-height:44px;cursor:pointer;font:inherit;font-weight:750;border-radius:.45rem;padding:.45rem .7rem}
.mq-workspace :is(button,input):focus-visible{outline:2px solid #7e54cf;outline-offset:3px}
.mq-intro p{margin:.25rem 0 .85rem}
.mq-tv{background:#16131c;color:#fff;padding:clamp(.85rem,3vw,2.4rem);border-radius:.7rem;box-sizing:border-box}
.mq-tv:fullscreen{width:100%;height:100%;overflow:auto;border-radius:0;padding:clamp(1rem,3.8vw,4rem);display:flex;flex-direction:column;justify-content:center}
.mq-tv-head{display:flex;justify-content:space-between;align-items:flex-start;gap:.9rem;flex-wrap:wrap}
.mq-tv-head h2{color:#fff;font-size:clamp(1.7rem,5vw,4rem);line-height:1.04;margin:.25rem 0}
.mq-mark,.mq-warning{color:var(--mq-lime);font-weight:850;margin:.4rem 0}.mq-mark{font-size:.77rem;letter-spacing:.1em}
.mq-date,.mq-label{color:#e4d9f1}.mq-date{margin:.3rem 0}.mq-tv-actions{display:grid;justify-items:end;gap:.4rem}
.mq-clock{font-size:clamp(2rem,4vw,4rem);font-weight:850;font-variant-numeric:tabular-nums;line-height:1}
.mq-button{background:var(--mq-lime);color:#17131e;border:1px solid #30283b}
.mq-prayer-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.5rem;margin:.75rem 0}
.mq-prayer-grid article{min-width:0;background:#292333;padding:.65rem;border-radius:.45rem}
.mq-prayer-grid h3{margin:0;color:#e8ddff;font-size:clamp(.9rem,2.25vw,1.8rem)}
.mq-prayer-grid p{margin:.4rem 0 0}.mq-adhan{display:block;color:#fff;font-size:clamp(1.35rem,4vw,4rem);font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums}
.mq-label{display:block;font-size:.86rem}.mq-friday{display:flex;gap:.6rem 1rem;align-items:baseline;flex-wrap:wrap;padding:.65rem .8rem;border-left:3px solid var(--mq-lime);background:#292333}
.mq-friday span{font-size:clamp(1.15rem,2.5vw,2rem);font-weight:800}.mq-friday small{color:#e4d9f1}
.mq-form{display:grid;gap:.6rem;max-width:48rem}.mq-form p{margin:.15rem 0}
.mq-form fieldset{margin:0;display:flex;gap:.65rem 1rem;align-items:center;flex-wrap:wrap;border:1px solid #e6deed;border-radius:.5rem;padding:.55rem .7rem;background:white}
.mq-form legend,.mq-form label{font-weight:750}.mq-form label{display:flex;gap:.45rem;align-items:center}.mq-form input{font:inherit;min-height:44px;border:1px solid #8a7a9c;border-radius:.3rem;padding:.25rem .4rem;color:var(--mq-ink);background:#fff}
.mq-form button{justify-self:start}
.mq-cal-controls{display:flex;gap:.4rem;flex-wrap:wrap;margin:.6rem 0}.mq-button-neutral{border:1px solid #decdeb;background:#fff;color:var(--mq-purple)}.mq-button-neutral[aria-pressed=true]{background:#eee5fa;border-color:#7857aa}
.mq-period{font-size:1.2rem;margin:.75rem 0}.mq-week,.mq-list{display:grid;gap:.55rem}.mq-week{grid-template-columns:repeat(7,minmax(94px,1fr));overflow:auto}.mq-list{grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr))}
.mq-week article,.mq-list article{background:#fff;border:1px solid #e6deed;border-radius:.45rem;padding:.65rem;overflow-wrap:anywhere}
.mq-week h3,.mq-list h3,.mq-week p,.mq-list p{margin:.2rem 0}.mq-week small,.mq-list small{display:block;color:var(--mq-purple);font-weight:700}
@media(max-width:700px){.mq-prayer-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.mq-tv-actions{justify-items:start}.mq-tv:fullscreen{justify-content:flex-start}}
@media(max-width:350px){.mq-prayer-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
