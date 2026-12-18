'use client';

import { useId, useState, type FormEvent } from 'react';
import { useDemoCatalog } from './InstituteSettings';

const courses = ['Arabe débutant', 'Lecture du Coran', 'Tajwid', 'Sciences islamiques'] as const;
const promos = ['2026-2027', '2025-2026'] as const;
const classes = ['Groupe A', 'Groupe B', 'Groupe C', 'Groupe D'] as const;
const payments = ['Payé', 'Partiel', 'À payer', 'En retard'] as const;
const attendanceOptions = ['Présent', 'Absent', 'Excusé', 'Non renseigné'] as const;

type Student = {
  id: string;
  first: string;
  last: string;
  courses: readonly string[];
  promo: string;
  group: string;
  payment: (typeof payments)[number];
  attendance: (typeof attendanceOptions)[number];
  lastSession: string | null;
};

const students: Student[] = [
  { id: 'DEMO-01', first: 'Aya', last: 'Verne', courses: ['Arabe débutant', 'Lecture du Coran'], promo: '2026-2027', group: 'Groupe A', payment: 'Payé', attendance: 'Présent', lastSession: '12 déc. 2026' },
  { id: 'DEMO-02', first: 'Adam', last: 'Loisel', courses: ['Tajwid'], promo: '2026-2027', group: 'Groupe B', payment: 'En retard', attendance: 'Absent', lastSession: '13 déc. 2026' },
  { id: 'DEMO-03', first: 'Inès', last: 'Sorel', courses: ['Arabe débutant', 'Tajwid'], promo: '2025-2026', group: 'Groupe C', payment: 'Partiel', attendance: 'Excusé', lastSession: '14 déc. 2026' },
  { id: 'DEMO-04', first: 'Nour', last: 'Clairmont', courses: ['Lecture du Coran'], promo: '2026-2027', group: 'Groupe A', payment: 'À payer', attendance: 'Non renseigné', lastSession: null },
  { id: 'DEMO-05', first: 'Idriss', last: 'Méran', courses: ['Sciences islamiques'], promo: '2025-2026', group: 'Groupe D', payment: 'Payé', attendance: 'Présent', lastSession: '11 déc. 2026' },
  { id: 'DEMO-06', first: 'Yasmine', last: 'Loisel', courses: ['Lecture du Coran', 'Tajwid'], promo: '2026-2027', group: 'Groupe B', payment: 'Partiel', attendance: 'Présent', lastSession: '13 déc. 2026' },
  { id: 'DEMO-07', first: 'Naël', last: 'Durant', courses: ['Arabe débutant', 'Sciences islamiques'], promo: '2025-2026', group: 'Groupe C', payment: 'En retard', attendance: 'Non renseigné', lastSession: null },
  { id: 'DEMO-08', first: 'Lina', last: 'Rivière', courses: ['Sciences islamiques', 'Tajwid'], promo: '2026-2027', group: 'Groupe D', payment: 'Payé', attendance: 'Excusé', lastSession: '11 déc. 2026' },
];

type FilterKey = 'courses' | 'promo' | 'group' | 'payment' | 'attendance';
type Filters = Record<FilterKey, string[]>;
type Sort = { key: 'first' | 'last'; direction: 'ascending' | 'descending' };
const emptyFilters = (): Filters => ({ courses: [], promo: [], group: [], payment: [], attendance: [] });
const defaultSort: Sort = { key: 'last', direction: 'ascending' };
const collator = new Intl.Collator('fr', { sensitivity: 'base' });
const normalize = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function filterAndSort(records: readonly Student[], query: string, filters: Filters, sort: Sort) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  return records.filter((student) => {
    const name = normalize(student.first + ' ' + student.last);
    return tokens.every(token => name.includes(token))
      && (filters.courses.length === 0 || student.courses.some(course => filters.courses.includes(course)))
      && (['promo', 'group', 'payment', 'attendance'] as const).every(key => filters[key].length === 0 || filters[key].includes(student[key]));
  }).sort((a, b) => {
    const secondary = sort.key === 'last' ? 'first' : 'last';
    const result = collator.compare(a[sort.key], b[sort.key]) || collator.compare(a[secondary], b[secondary]) || collator.compare(a.id, b.id);
    return sort.direction === 'ascending' ? result : -result;
  });
}

function FilterMenu({ label, options, selected, onToggle, onClear }: {
  label: string;
  options: readonly string[];
  selected: string[];
  onToggle: (value: string) => void;
  onClear: () => void;
}) {
  const panelId = useId();
  return <details className="aw-inst-filter">
    <summary aria-label={'Filtrer : ' + label + (selected.length ? ' (' + selected.length + ')' : '')} aria-controls={panelId}>
      {selected.length ? 'Filtrer · ' + selected.length : 'Filtrer'}
    </summary>
    <div id={panelId} className="aw-inst-filter-panel" role="group" aria-label={'Choix : ' + label}>
      {options.map(option => <label key={option}>
        <input type="checkbox" checked={selected.includes(option)} onChange={() => onToggle(option)} />
        <span>{option}</span>
      </label>)}
      <button type="button" className="aw-inst-clear" onClick={onClear} disabled={selected.length === 0}>Effacer ce filtre</button>
    </div>
  </details>;
}

const requiredColumns = [
  { key: 'courses', label: 'Cours', options: courses },
  { key: 'promo', label: 'Promotion', options: promos },
  { key: 'group', label: 'Classe', options: classes },
  { key: 'payment', label: 'Paiement', options: payments },
] as const;

export default function InstituteStudents() {
  const { catalog } = useDemoCatalog();
  const courseOptions = [...new Set([...courses, ...catalog.courses.map(course=>course.name)])];
  const promoOptions = [...new Set([...promos, ...catalog.courses.map(course=>course.promo)])];
  const groupOptions = [...new Set([...classes, ...catalog.courses.map(course=>course.room)])];
  const columnOptions: Record<string,readonly string[]> = { courses:courseOptions,promo:promoOptions,group:groupOptions,payment:payments };
  const [records, setRecords] = useState(students);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState<Sort>(defaultSort);
  const [showAttendance, setShowAttendance] = useState(false);
  const titleId = useId();
  const searchId = useId();
  const hintId = useId();
  const rows = filterAndSort(records, query, filters, sort);
  const hasFilters = Object.values(filters).some(values => values.length > 0) || Boolean(query.trim());

  function addStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const first = String(values.get('first') ?? '').trim();
    const last = String(values.get('last') ?? '').trim();
    const selectedCourses = courseOptions.filter(course => values.getAll('course').includes(course));
    const promo = promoOptions.find(choice => values.get('promo') === choice);
    const group = groupOptions.find(choice => values.get('group') === choice);
    const payment = payments.find(choice => values.get('payment') === choice);
    if (!first || !last || first.length > 60 || last.length > 60 || !promo || !group || !payment || !selectedCourses.length) {
      setMessage('Renseigne tous les champs et sélectionne au moins un cours.');
      return;
    }
    setRecords(previous => [...previous, {
      id: 'DEMO-' + (previous.length + 1), first, last, promo, group, payment,
      courses: selectedCourses, attendance: 'Non renseigné', lastSession: null,
    }]);
    setQuery('');
    setFilters(emptyFilters());
    setMessage(first + ' ' + last + ' a été ajouté au tableau de cette démo.');
    form.reset();
  }

  function toggle(key: FilterKey, value: string) {
    setFilters(previous => ({
      ...previous,
      [key]: previous[key].includes(value) ? previous[key].filter(choice => choice !== value) : [...previous[key], value],
    }));
  }
  function clear(key: FilterKey) {
    setFilters(previous => ({ ...previous, [key]: [] }));
  }
  function sortBy(key: Sort['key']) {
    setSort(previous => ({
      key,
      direction: previous.key === key && previous.direction === 'ascending' ? 'descending' : 'ascending',
    }));
  }
  function filterHeader(key: FilterKey, label: string, options: readonly string[]) {
    return <th scope="col" key={key}>
      <span>{label}</span>
      <FilterMenu label={label} options={options} selected={filters[key]} onToggle={value => toggle(key, value)} onClear={() => clear(key)} />
    </th>;
  }

  return (
    <section className="aw-inst-students" aria-labelledby={titleId}>
      <style>{styles}</style>
      <header className="aw-inst-top">
        <p className="aw-inst-demo">DÉMONSTRATION</p>
        <h2 id={titleId}>Registre des élèves</h2>
        <p>Identités et statuts fictifs. Aucun compte, paiement ou suivi réel.</p>
      </header>
      <details className="aw-inst-add">
        <summary>Ajouter un élève</summary>
        <form onSubmit={addStudent}>
          <p>Cette démo ne conserve rien après rechargement. Utilise uniquement des noms fictifs.</p>
          <div className="aw-inst-form-grid">
            <label>Prénom <input name="first" autoComplete="off" maxLength={60} required /></label>
            <label>Nom <input name="last" autoComplete="off" maxLength={60} required /></label>
            <label>Promotion <select name="promo" defaultValue="" required>
              <option value="" disabled>Choisir une promotion</option>
              {promoOptions.map(promo => <option key={promo}>{promo}</option>)}
            </select></label>
            <label>Classe <select name="group" defaultValue="" required>
              <option value="" disabled>Choisir une classe</option>
              {groupOptions.map(group => <option key={group}>{group}</option>)}
            </select></label>
            <label>Paiement <select name="payment" defaultValue="À payer">
              {payments.map(payment => <option key={payment}>{payment}</option>)}
            </select></label>
          </div>
          <fieldset><legend>Cours <span>(au moins un)</span></legend>
            {courseOptions.map(course => <label key={course}><input type="checkbox" name="course" value={course} /> {course}</label>)}
          </fieldset>
          <button type="submit">Ajouter au tableau</button>
          <p className="aw-inst-form-message" role="status">{message}</p>
        </form>
      </details>
      <div className="aw-inst-toolbar">
        <div className="aw-inst-search">
          <label htmlFor={searchId}>Rechercher un élève</label>
          <input id={searchId} type="search" value={query} placeholder="Prénom ou nom" onChange={event => setQuery(event.target.value)} />
        </div>
        <button type="button" className="aw-inst-reset" disabled={!hasFilters} onClick={() => { setQuery(''); setFilters(emptyFilters()); }}>Effacer la recherche et les filtres</button>
        <label className="aw-inst-attendance"><input type="checkbox" checked={showAttendance} onChange={event => {
          setShowAttendance(event.target.checked);
          if (!event.target.checked) clear('attendance');
        }} /> Afficher les présences et la dernière séance</label>
      </div>
      <div className="aw-inst-context">
        <p role="status">{rows.length} {rows.length === 1 ? 'élève affiché' : 'élèves affichés'} sur {records.length}</p>
        <p id={hintId}>Choisis plusieurs options dans une colonne si besoin. Sur petit écran, fais défiler le tableau horizontalement.</p>
      </div>
      <div className="aw-inst-scroll" role="region" aria-label="Tableau des élèves" aria-describedby={hintId} tabIndex={0}>
        <table>
          <caption className="aw-inst-sr">Registre des élèves fictifs</caption>
          <thead><tr>
            {([['last', 'Nom'], ['first', 'Prénom']] as const).map(([key, label]) => <th key={key} scope="col" aria-sort={sort.key === key ? sort.direction : undefined}>
              <button type="button" className="aw-inst-sort" onClick={() => sortBy(key)}>
                {label}<span aria-hidden="true">{sort.key === key ? (sort.direction === 'ascending' ? '↑' : '↓') : '↕'}</span>
              </button>
            </th>)}
            {requiredColumns.map(({ key, label }) => filterHeader(key, label, columnOptions[key]))}
            {showAttendance && filterHeader('attendance', 'Présence', attendanceOptions)}
            {showAttendance && <th scope="col">Dernière séance</th>}
          </tr></thead>
          <tbody>
            {rows.map(student => <tr key={student.id}>
              <th scope="row">{student.last}</th>
              <td>{student.first}</td>
              <td><ul aria-label="Cours inscrits">{student.courses.map(course => <li key={course}>{course}</li>)}</ul></td>
              <td>{student.promo}</td>
              <td>{student.group}</td>
              <td><span className={'aw-inst-payment ' + (student.payment === 'En retard' ? 'aw-inst-late' : '')}>{student.payment}</span></td>
              {showAttendance && <td>{student.attendance}</td>}
              {showAttendance && <td>{student.lastSession ?? 'Non renseignée'}</td>}
            </tr>)}
            {rows.length === 0 && <tr><td className="aw-inst-empty" colSpan={showAttendance ? 8 : 6}>Aucun élève ne correspond. Essaie un autre nom ou efface un filtre.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const styles = `
.aw-inst-students{--is-ink:#18151e;--is-faint:#f6f1fb;--is-line:#e4daed;--is-violet:#54348a;--is-yellow:#efff71; margin:.2rem clamp(1rem,3vw,2rem) 2rem; min-width:0; color:var(--is-ink); background:#fff; border:1px solid var(--is-line); border-radius:.8rem}
.aw-inst-top{background:var(--is-ink); color:#fff; padding:1rem clamp(.8rem,2.4vw,1.35rem); border-radius:.75rem .75rem 0 0}
.aw-inst-top h2{color:#fff;margin:.2rem 0 .25rem;font-size:1.35rem}
.aw-inst-top p{margin:0}.aw-inst-top .aw-inst-demo{color:var(--is-yellow);font-size:.72rem;letter-spacing:.08em;font-weight:800}
.aw-inst-add{margin:.75rem clamp(.8rem,2.4vw,1.35rem) 0}
.aw-inst-add summary{display:list-item;padding:.65rem .82rem;min-height:44px;width:fit-content;background:var(--is-yellow);color:var(--is-ink);font-weight:850;border-radius:.45rem;cursor:pointer}
.aw-inst-add form{margin:.65rem 0 0;padding:.75rem;border:1px solid var(--is-line);border-radius:.5rem}.aw-inst-add p{margin:0 0 .55rem;font-size:.85rem}
.aw-inst-form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:.5rem .7rem}
.aw-inst-form-grid label{display:grid;gap:.22rem;font-weight:720;font-size:.88rem}
.aw-inst-form-grid :is(input,select){background:white;color:var(--is-ink);font:inherit;border:1px solid #816d99;border-radius:.4rem;padding:.38rem .55rem;min-width:0;min-height:44px}
.aw-inst-add fieldset{margin:.75rem 0;border:1px solid var(--is-line);border-radius:.45rem;padding:.15rem .55rem;min-width:0}
.aw-inst-add legend{font-weight:750}.aw-inst-add legend span{font-size:.82rem;font-weight:500}
.aw-inst-add fieldset label{display:inline-flex;align-items:center;gap:.35rem;min-height:44px;margin-right:.65rem;font-size:.88rem}
.aw-inst-add button{min-height:44px;background:var(--is-violet);color:white;border:0;border-radius:.42rem;padding:.4rem .68rem;font:inherit;font-weight:800;cursor:pointer}.aw-inst-add .aw-inst-form-message{margin:.45rem 0 0;font-weight:720}
.aw-inst-toolbar{display:flex;align-items:end;gap:.6rem 1rem;flex-wrap:wrap;padding:1rem clamp(.8rem,2.4vw,1.35rem) .5rem}
.aw-inst-search{min-width:min(100%,16rem);display:grid;gap:.3rem}.aw-inst-search label{font-weight:750}.aw-inst-search input{width:100%; min-height:44px;padding:.4rem .65rem;border:1px solid #816d99;border-radius:.45rem;background:#fff;color:var(--is-ink);font:inherit}
.aw-inst-reset,.aw-inst-clear,.aw-inst-sort{min-height:44px;border:0;border-radius:.35rem;font:inherit;color:inherit;cursor:pointer}.aw-inst-reset{background:var(--is-faint);color:var(--is-violet);font-weight:750;padding:.4rem .65rem}.aw-inst-reset:disabled,.aw-inst-clear:disabled{opacity:.55;cursor:default}
.aw-inst-attendance{display:flex;gap:.48rem;min-height:44px;align-items:center;font-size:.88rem}.aw-inst-students input[type=checkbox]{accent-color:var(--is-violet);width:1rem;height:1rem;flex:none}
.aw-inst-context{padding:.25rem clamp(.8rem,2.4vw,1.35rem) .65rem;display:flex;flex-wrap:wrap;gap:.25rem .75rem;align-items:baseline;color:#514663}.aw-inst-context p{margin:0;font-size:.86rem}.aw-inst-context p:first-child{font-weight:800;color:var(--is-ink)}
.aw-inst-scroll{overflow:auto;max-width:100%;border-radius:0 0 .75rem .75rem;scrollbar-color:#ad9cb9 #f8f2fb}
.aw-inst-students table{min-width:42rem;width:100%;border-collapse:separate;border-spacing:0;text-align:left;font-size:.88rem}
.aw-inst-students th,.aw-inst-students td{padding:.55rem .65rem;border-bottom:1px solid var(--is-line);border-right:1px solid var(--is-line);vertical-align:top}
.aw-inst-students th:last-child,.aw-inst-students td:last-child{border-right:0}
.aw-inst-students thead th{background:var(--is-faint);color:#322248;font-weight:800;vertical-align:top}
.aw-inst-students tbody tr:nth-child(even)>*{background:#fcfaff}.aw-inst-students tbody tr:nth-child(odd)>*{background:#fff}
.aw-inst-students th:first-child:not(.aw-inst-empty){position:sticky;left:0;min-width:7rem}
.aw-inst-students thead th:first-child{z-index:1}
.aw-inst-students ul{display:grid;gap:.15rem;list-style:none;padding:0;margin:0}
.aw-inst-sort{display:inline-flex;align-items:center;justify-content:space-between;gap:.42rem;padding:0 .22rem;background:none;font-weight:800;white-space:nowrap}.aw-inst-sort span{color:var(--is-violet)}
.aw-inst-filter summary{display:list-item;cursor:pointer;font-size:.78rem;color:var(--is-violet);font-weight:700;min-height:44px;padding-top:.45rem;white-space:nowrap}.aw-inst-filter-panel{border:1px solid var(--is-line);border-radius:.4rem;background:#fff;padding:.2rem .35rem;min-width:8rem;margin-bottom:.3rem}.aw-inst-filter-panel label{display:flex;gap:.35rem;min-height:40px;align-items:center;font-size:.8rem;font-weight:550;cursor:pointer}.aw-inst-filter-panel span{overflow-wrap:normal}
.aw-inst-clear{background:var(--is-faint);color:var(--is-violet);font-size:.75rem;padding:.2rem .35rem}
.aw-inst-payment{display:inline-block;white-space:nowrap;background:#eee6fa;color:#39216b;font-weight:750;padding:.15rem .4rem;border-radius:.3rem}.aw-inst-payment.aw-inst-late{background:#ffeadf;color:#78340b}
.aw-inst-students :is(button,input,select,summary,[tabindex]):focus-visible{outline:2px solid var(--is-violet);outline-offset:2px}
.aw-inst-students .aw-inst-scroll:focus-visible{outline-offset:-2px}
.aw-inst-empty{padding:1.15rem!important;color:#514663}.aw-inst-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(max-width:600px){.aw-inst-search{width:100%}.aw-inst-toolbar{align-items:flex-start}.aw-inst-students table{min-width:37.5rem}.aw-inst-students th,.aw-inst-students td{padding:.48rem .53rem}}
`;
