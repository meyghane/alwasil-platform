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
function nextAdhan(prayers: Prayer[], clock: string) {
  const minutes = (value: string) => {
    const [hour, minute] = value.split(':').map(Number);
    return hour * 60 + minute;
  };
  if (!hours(clock) || !prayers.length) return null;
  const current = minutes(clock);
  const ordered = [...prayers].sort((a, b) => minutes(a.adhan) - minutes(b.adhan));
  const pending = ordered.find(prayer => minutes(prayer.adhan) >= current);
  const prayer = pending ?? ordered[0];
  return { prayer, tomorrow: !pending };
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

  const clock = now ? fmtTime.format(now) : '';
  const next = nextAdhan(values.prayers, clock);

  return <section className="mq-workspace" aria-label="Outils de démonstration de la mosquée">
    <style>{styles}</style>

    {view === 'screen' && <>
      <div className="mq-intro">
        <p>Ouvre cet aperçu dans le navigateur relié à ton écran. Le plein écran démarre uniquement quand tu le demandes.</p>
      </div>
      <div className="mq-tv" ref={screen}>
        <header className="mq-tv-head">
          <div className="mq-wordmark"><span>AL<span className="mq-wordmark-accent">-</span>WASIL</span><small>PRO</small></div>
          <div className="mq-tv-meta"><strong>Mosquée exemple</strong>{now && <span className="mq-date">{fmtDay.format(now)}</span>}</div>
          <button type="button" className="mq-button mq-tv-toggle" onClick={toggleFullscreen}>{full ? 'Quitter le plein écran' : 'Plein écran'}</button>
        </header>
        {screenHint && <p role="status">{screenHint}</p>}
        <div className="mq-tv-primary">
          <div className="mq-tv-now">
            <span className="mq-kicker">Heure locale · Paris</span>
            <time className="mq-clock" aria-label="Heure de Paris">{clock || '··:··'}</time>
          </div>
          <div className="mq-tv-next">
            <span className="mq-kicker">Prochaine prière{next?.tomorrow ? ' · Demain' : ''}</span>
            <h2>{next?.prayer.name ?? 'Horaires du jour'}</h2>
            {next && <div className="mq-tv-next-times"><span>Adhan <strong>{next.prayer.adhan}</strong></span><span>Iqama <strong>{next.prayer.iqama}</strong></span></div>}
          </div>
        </div>
        <div className="mq-prayer-grid" aria-label="Horaires de prière de démonstration">
          {values.prayers.map(p => <article key={p.name} data-current={next && next.prayer.name === p.name && !next.tomorrow ? 'true' : undefined}>
            <h3>{p.name}</h3>
            <dl><div><dt>Adhan</dt><dd className="mq-adhan">{p.adhan}</dd></div><div><dt>Iqama</dt><dd>{p.iqama}</dd></div></dl>
          </article>)}
        </div>
        <footer className="mq-tv-foot">
          <div className="mq-friday"><strong>Jumu’a</strong><span>Vendredi à {values.jumua}</span></div>
          <p className="mq-warning">Démonstration · Horaires fictifs. Ne pas utiliser pour prier.</p>
          {full && <small className="mq-exit-hint">Échap pour quitter</small>}
        </footer>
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
.mq-tv{background:#111014;color:#fff;padding:clamp(.85rem,2.4vw,2rem);border-radius:1rem;box-sizing:border-box;container-type:inline-size}
.mq-tv:fullscreen{width:100%;height:100%;overflow:auto;border-radius:0;padding:clamp(1rem,3.8vw,4rem);display:flex;flex-direction:column;justify-content:safe center}
.mq-tv-head{display:flex;align-items:center;justify-content:space-between;gap:.65rem 1rem;flex-wrap:wrap;padding-bottom:.9rem;border-bottom:1px solid #3b3449}
.mq-wordmark{display:flex;align-items:center;gap:.35rem;font-size:1.05rem;font-weight:900;letter-spacing:.08em}
.mq-wordmark-accent{color:var(--mq-lime)}.mq-wordmark small{font-size:.64rem;background:#3c2d56;color:#f1e8ff;padding:.25rem .4rem;border-radius:.2rem}
.mq-tv-meta{display:grid;gap:.2rem;font-size:.95rem}.mq-date{color:#e4d9f1;text-transform:capitalize}
.mq-button{background:var(--mq-lime);color:#17131e;border:1px solid #30283b}
.mq-tv .mq-tv-toggle{background:#24212c;border:1px solid #605472;color:#fff;font-size:.85rem}
.mq-tv-primary{display:grid;grid-template-columns:1fr 1.15fr;align-items:stretch;gap:clamp(.7rem,2cqw,1.5rem);padding:clamp(1rem,2.6cqw,2rem) 0}
.mq-tv-now,.mq-tv-next{min-width:0;display:grid;align-content:center;gap:.45rem;padding:clamp(.65rem,2cqw,1.6rem)}
.mq-kicker{display:block;font-weight:750;font-size:clamp(.72rem,1.5cqw,1.25rem);letter-spacing:.07em;text-transform:uppercase}
.mq-tv-now .mq-kicker{color:#e4d9f1}.mq-clock{font-size:clamp(3rem,12cqw,10rem);font-weight:850;font-variant-numeric:tabular-nums;letter-spacing:-.06em;line-height:1}
.mq-tv-next{background:var(--mq-lime);color:#151317;border-radius:.55rem}
.mq-tv .mq-tv-next h2{color:#151317;font-size:clamp(1.7rem,5.3cqw,4.7rem);line-height:1.06;margin:0}
.mq-tv-next-times{display:flex;align-items:baseline;gap:.35rem 1rem;flex-wrap:wrap;font-size:clamp(.8rem,1.65cqw,1.45rem)}
.mq-tv-next-times strong{font-variant-numeric:tabular-nums}
.mq-prayer-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:1px;background:#40394b;border:1px solid #40394b;border-radius:.5rem;overflow:hidden}
.mq-prayer-grid article{min-width:0;background:#201c27;padding:clamp(.55rem,1.5cqw,1.2rem)}
.mq-prayer-grid article[data-current=true]{background:#352949;box-shadow:inset 0 3px var(--mq-lime)}
.mq-prayer-grid h3{margin:0 0 .45rem;color:#f5ebff;font-size:clamp(.92rem,2cqw,1.8rem)}
.mq-prayer-grid dl,.mq-prayer-grid dd{margin:0}.mq-prayer-grid dl{display:grid;gap:.3rem}
.mq-prayer-grid dt{color:#ebddff;font-size:clamp(.7rem,1.25cqw,1.05rem)}
.mq-prayer-grid dd{color:#fff;font-size:clamp(1rem,2.5cqw,2.15rem);font-weight:750;line-height:1.13;font-variant-numeric:tabular-nums}
.mq-prayer-grid .mq-adhan{font-size:clamp(1.25rem,3.3cqw,3rem);font-weight:900}
.mq-tv-foot{display:flex;gap:.5rem 1rem;align-items:center;flex-wrap:wrap;padding-top:1rem}
.mq-friday{display:flex;gap:.5rem .85rem;align-items:baseline;flex-wrap:wrap;border-left:3px solid #bc9af4;padding-left:.6rem}
.mq-friday strong{color:#ebddff}.mq-friday span{font-size:clamp(.92rem,2cqw,1.6rem);font-weight:800}
.mq-warning{color:#edddff;font-size:.83rem;margin:0 0 0 auto}.mq-exit-hint{color:#dfcfed}
@container (max-width:560px){
  .mq-tv-primary{grid-template-columns:1fr}.mq-tv-now{grid-template-columns:1fr auto;align-items:center}.mq-clock{font-size:clamp(2rem,10cqw,4.5rem)}
  .mq-prayer-grid{grid-template-columns:1fr}.mq-prayer-grid article{display:grid;grid-template-columns:.8fr 1.2fr;align-items:center}.mq-prayer-grid h3{margin:0}
  .mq-prayer-grid dl{grid-template-columns:1fr 1fr}.mq-warning{margin-left:0}
}
.mq-form{display:grid;gap:.6rem;max-width:48rem}.mq-form p{margin:.15rem 0}
.mq-form fieldset{margin:0;display:flex;gap:.65rem 1rem;align-items:center;flex-wrap:wrap;border:1px solid #e6deed;border-radius:.5rem;padding:.55rem .7rem;background:white}
.mq-form legend,.mq-form label{font-weight:750}.mq-form label{display:flex;gap:.45rem;align-items:center}.mq-form input{font:inherit;min-height:44px;border:1px solid #8a7a9c;border-radius:.3rem;padding:.25rem .4rem;color:var(--mq-ink);background:#fff}
.mq-form button{justify-self:start}
.mq-cal-controls{display:flex;gap:.4rem;flex-wrap:wrap;margin:.6rem 0}.mq-button-neutral{border:1px solid #decdeb;background:#fff;color:var(--mq-purple)}.mq-button-neutral[aria-pressed=true]{background:#eee5fa;border-color:#7857aa}
.mq-period{font-size:1.2rem;margin:.75rem 0}.mq-week,.mq-list{display:grid;gap:.55rem}.mq-week{grid-template-columns:repeat(7,minmax(94px,1fr));overflow:auto}.mq-list{grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr))}
.mq-week article,.mq-list article{background:#fff;border:1px solid #e6deed;border-radius:.45rem;padding:.65rem;overflow-wrap:anywhere}
.mq-week h3,.mq-list h3,.mq-week p,.mq-list p{margin:.2rem 0}.mq-week small,.mq-list small{display:block;color:var(--mq-purple);font-weight:700}
@media(max-width:700px){.mq-tv:fullscreen{justify-content:flex-start}}
`;
