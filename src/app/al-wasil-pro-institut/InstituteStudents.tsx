'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { effectiveGroupCapacity, studyGroupLabel, studyYears, useDemoCatalog, type StudyGroup } from './InstituteSettings';

const courses = ['Arabe débutant', 'Lecture du Coran', 'Tajwid', 'Sciences islamiques'] as const;
const promos = ['2026-2027', '2025-2026'] as const;
const classes = ['Groupe A', 'Groupe B', 'Groupe C', 'Groupe D'] as const;
const payments = ['Payé', 'Partiel', 'À payer', 'En retard'] as const;
const attendanceOptions = ['Présent', 'Absent', 'Excusé', 'Non renseigné'] as const;

type Installment = { date: string; cents: number };
export type Student = {
  id: string;
  first: string;
  last: string;
  courses: readonly string[];
  promo: string;
  group: string;
  enrolledAt: string;
  total: number;
  paid: number;
  due: number;
  nextDue: string | null;
  plan?: Installment[];
  studyYear?: StudyGroup['year'];
  studyGroupId?: string;
  studySlot?: string;
  attendance: (typeof attendanceOptions)[number];
  lastSession: string | null;
};

const students: Student[] = [
  { id: 'DEMO-01', first: 'Aya', last: 'Verne', courses: ['Arabe débutant', 'Lecture du Coran'], promo: '2026-2027', group: 'Groupe A', enrolledAt: '2026-09-07', total: 450, paid: 450, due: 225, nextDue: null, attendance: 'Présent', lastSession: '12 déc. 2026' },
  { id: 'DEMO-02', first: 'Adam', last: 'Loisel', courses: ['Tajwid'], promo: '2026-2027', group: 'Groupe B', enrolledAt: '2026-09-14', total: 450, paid: 200, due: 300, nextDue: '2027-01-15', attendance: 'Absent', lastSession: '13 déc. 2026' },
  { id: 'DEMO-03', first: 'Inès', last: 'Sorel', courses: ['Arabe débutant', 'Tajwid'], promo: '2025-2026', group: 'Groupe C', enrolledAt: '2025-09-08', total: 450, paid: 300, due: 225, nextDue: '2027-01-15', attendance: 'Excusé', lastSession: '14 déc. 2026' },
  { id: 'DEMO-04', first: 'Nour', last: 'Clairmont', courses: ['Lecture du Coran'], promo: '2026-2027', group: 'Groupe A', enrolledAt: '2026-11-23', total: 360, paid: 0, due: 0, nextDue: '2027-01-10', attendance: 'Non renseigné', lastSession: null },
  { id: 'DEMO-05', first: 'Idriss', last: 'Méran', courses: ['Sciences islamiques'], promo: '2025-2026', group: 'Groupe D', enrolledAt: '2025-09-01', total: 450, paid: 450, due: 450, nextDue: null, attendance: 'Présent', lastSession: '11 déc. 2026' },
  { id: 'DEMO-06', first: 'Yasmine', last: 'Loisel', courses: ['Lecture du Coran', 'Tajwid'], promo: '2026-2027', group: 'Groupe B', enrolledAt: '2026-09-21', total: 480, paid: 240, due: 240, nextDue: '2027-01-15', attendance: 'Présent', lastSession: '13 déc. 2026' },
  { id: 'DEMO-07', first: 'Naël', last: 'Durant', courses: ['Arabe débutant', 'Sciences islamiques'], promo: '2025-2026', group: 'Groupe C', enrolledAt: '2025-10-06', total: 390, paid: 90, due: 195, nextDue: '2027-01-15', attendance: 'Non renseigné', lastSession: null },
  { id: 'DEMO-08', first: 'Lina', last: 'Rivière', courses: ['Sciences islamiques', 'Tajwid'], promo: '2026-2027', group: 'Groupe D', enrolledAt: '2026-09-28', total: 420, paid: 420, due: 210, nextDue: null, attendance: 'Excusé', lastSession: '11 déc. 2026' },
];

const registerKey = 'alwasil-pro:institut:registre-demo-v2';
let snapshotRecords = students;
let snapshotRaw: string | null = null;
const listeners = new Set<() => void>();
function subscribeRegister(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function getServerRegister() { return students; }
function getRegister() {
  try {
    const raw = sessionStorage.getItem(registerKey);
    if (raw !== snapshotRaw) {
      snapshotRaw = raw;
      snapshotRecords = raw ? JSON.parse(raw) as Student[] : students;
      if (!Array.isArray(snapshotRecords)) snapshotRecords = students;
    }
  } catch { /* The demo can still operate in memory if storage is unavailable. */ }
  return snapshotRecords;
}
function updateRegister(change: (previous: Student[]) => Student[]) {
  snapshotRecords = change(getRegister());
  try {
    const nextRaw = JSON.stringify(snapshotRecords);
    sessionStorage.setItem(registerKey, nextRaw);
    snapshotRaw = nextRaw;
  } catch { /* In-memory fallback. */ }
  listeners.forEach(listener => listener());
}
export function useInstituteRegister() {
  const records = useSyncExternalStore(subscribeRegister, getRegister, getServerRegister);
  const {catalog} = useDemoCatalog();
  return records.map(student => {
    const group=student.studyGroupId ? catalog.studyGroups.find(item=>item.id===student.studyGroupId) : undefined;
    const promo=Object.hasOwn(catalog.promotionAliases,student.promo)?catalog.promotionAliases[student.promo]:student.promo;
    return group?{...student,promo:group.promotion??promo,group:group.name,studyYear:group.year,studySlot:studyGroupLabel(group)}
      :promo!==student.promo?{...student,promo}:student;
  });
}
export function countStudyGroup(students: readonly Student[], group: StudyGroup, promotion?: string) {
  return students.filter(student => student.studyGroupId
      ? student.studyGroupId === group.id
      : student.group === group.name && student.promo === (group.promotion ?? promotion) && (!student.studyYear || student.studyYear === group.year)).length;
}
const demoDate = '2026-12-21';
const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const frenchDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const formatDate = (iso: string) => frenchDate.format(new Date(iso + 'T00:00:00Z'));
const balance = (student: Student) => Math.max(0, Math.round((student.total - student.paid) * 100) / 100);
const inCents = (euros: number) => Math.round(euros * 100);
const planTotal = (plan: readonly Installment[]) => plan.reduce((sum, line) => sum + line.cents, 0);
const validDate = (date: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
};
function remainingToSchedule(student: Student) {
  return Math.max(0, inCents(student.total) - Math.max(inCents(student.paid), inCents(student.due)));
}
function monthlyPlan(cents: number, count: number, first: string, day: number): Installment[] {
  if (!validDate(first) || first <= demoDate || day < 1 || day > 31 || !Number.isInteger(day) || ![1, 2, 4, 10].includes(count) || cents < count) return [];
  const [year, month] = first.split('-').map(Number);
  const base = Math.floor(cents / count);
  const remainder = cents % count;
  return Array.from({ length: count }, (_, index) => {
    const maxDay = new Date(Date.UTC(year, month + index, 0)).getUTCDate();
    const date = index === 0 ? first : new Date(Date.UTC(year, month + index - 1, Math.min(day, maxDay))).toISOString().slice(0, 10);
    return { date, cents: base + Number(index >= count - remainder) };
  });
}
function withPreferredDay(date: string, day: number) {
  if (!validDate(date) || !Number.isInteger(day) || day < 1 || day > 31) return date;
  const [year, month] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, Math.min(day, new Date(Date.UTC(year, month, 0)).getUTCDate()))).toISOString().slice(0, 10);
}
function planIsValid(plan: readonly Installment[], expected: number) {
  return plan.length > 0 && planTotal(plan) === expected && plan.every((line, i) =>
    Number.isInteger(line.cents) && line.cents > 0 && validDate(line.date) && line.date > demoDate && (i === 0 || line.date > plan[i - 1].date));
}
const arrears = (student: Student) => Math.max(0, inCents(student.due) - inCents(student.paid)) / 100;
function paymentStatus(student: Student): (typeof payments)[number] {
  return balance(student) === 0 ? 'Payé' : arrears(student) > 0 ? 'En retard' : student.paid > 0 ? 'Partiel' : 'À payer';
}
function seniority(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const [nowY, nowM, nowD] = demoDate.split('-').map(Number);
  const months = Math.max(0, (nowY - y) * 12 + nowM - m - Number(nowD < d));
  if (months < 1) return 'Moins d’un mois';
  if (months < 12) return months + ' mois';
  const years = Math.floor(months / 12);
  return years + ' an' + (years > 1 ? 's' : '') + (months % 12 ? ' et ' + (months % 12) + ' mois' : '');
}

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
      && (['promo', 'group', 'attendance'] as const).every(key => filters[key].length === 0 || filters[key].includes(student[key]))
      && (filters.payment.length === 0 || filters.payment.includes(paymentStatus(student)));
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
  { key: 'group', label: 'Classe', options: classes },
  { key: 'courses', label: 'Cours', options: courses },
  { key: 'promo', label: 'Promotion', options: promos },
] as const;

export default function InstituteStudents({ mode = 'register' }: { mode?: 'register' | 'enrollment' }) {
  const { catalog } = useDemoCatalog();
  const courseOptions = [...new Set([...courses, ...catalog.courses.map(course=>course.name)])];
  const promoOptions = [...new Set([...promos, ...catalog.promos])];
  const groupOptions = [...new Set([...classes, ...catalog.rooms, ...catalog.studyGroups.map(group=>group.name)])];
  const columnOptions = { courses:courseOptions,promo:promoOptions,group:groupOptions };
  const records = useInstituteRegister();
  const [message, setMessage] = useState('');
  const [year, setYear] = useState<StudyGroup['year'] | ''>('');
  const [groupId, setGroupId] = useState('');
  const [intakePromotionChoice, setIntakePromotion] = useState('');
  const intakePromotion = catalog.promos.includes(intakePromotionChoice) ? intakePromotionChoice : catalog.promos[0] ?? '';
  const [intakeTotal, setIntakeTotal] = useState('');
  const [intakeCount, setIntakeCount] = useState(1);
  const [intakeFirst, setIntakeFirst] = useState('2027-01-01');
  const [intakePreference, setIntakePreference] = useState('1');
  const [intakeCustomDay, setIntakeCustomDay] = useState(5);
  const [dateEdits, setDateEdits] = useState<Record<number, string>>({});
  const yearGroups = catalog.studyGroups.filter(group => group.year === year && (!group.promotion || group.promotion === intakePromotion));
  const seatCount = (group:StudyGroup) => countStudyGroup(records,group,intakePromotion);
  const capFor = (group: StudyGroup) => effectiveGroupCapacity(group, group.room ? catalog.roomCapacities[group.room] : undefined);
  const isFull = (group: StudyGroup) => {const cap=capFor(group);return cap!==null && seatCount(group)>=cap;};
  const intakeDay = intakePreference === 'custom' ? intakeCustomDay : Number(intakePreference);
  const intakeCents = inCents(Number(intakeTotal));
  const suggestedPlan = Number.isSafeInteger(intakeCents) && intakeCents > 0
    ? monthlyPlan(intakeCents, intakeCount, intakeFirst, intakeDay) : [];
  const intakePlan = suggestedPlan.map((line, i) => ({ ...line, date: dateEdits[i] ?? line.date }));
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState<Sort>(defaultSort);
  const [showAttendance, setShowAttendance] = useState(false);
  const [billingId, setBillingId] = useState<string | null>(null);
  const [planCount, setPlanCount] = useState(4);
  const [planStart, setPlanStart] = useState('2027-01-01');
  const [planDay, setPlanDay] = useState(1);
  const [planDraft, setPlanDraft] = useState<Installment[]>([]);
  const [planMessage, setPlanMessage] = useState('');
  const panel = useRef<HTMLHeadingElement>(null);
  const billingStudent = records.find(student => student.id === billingId);
  useEffect(() => { if (billingId) panel.current?.focus(); }, [billingId]);
  const titleId = useId();
  const searchId = useId();
  const hintId = useId();
  const rows = filterAndSort(records, query, filters, sort);
  const stats = rows.reduce((acc, student) => ({
    paid: acc.paid + student.paid,
    remaining: acc.remaining + balance(student),
    overdue: acc.overdue + arrears(student),
    late: acc.late + Number(arrears(student) > 0),
    settled: acc.settled + Number(balance(student) === 0),
  }), { paid: 0, remaining: 0, overdue: 0, late: 0, settled: 0 });
  const donut = (part: number, total: number) => total ? Math.round(part / total * 100) : 0;
  const lateOnly = filters.payment.length === 1 && filters.payment[0] === 'En retard';
  const hasFilters = Object.values(filters).some(values => values.length > 0) || Boolean(query.trim());

  function openBilling(student: Student) {
    setBillingId(student.id);
    setPlanCount(4);
    setPlanStart('2027-01-01');
    setPlanDay(1);
    setPlanDraft(student.plan?.map(line => ({ ...line })) ?? []);
    setPlanMessage('');
  }
  function generatePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!billingStudent) return;
    const plan = monthlyPlan(remainingToSchedule(billingStudent), planCount, planStart, planDay);
    if (!plan.length) {
      setPlanMessage('Vérifie la première date, le jour du mois et le montant à planifier.');
      return;
    }
    setPlanDraft(plan);
    setPlanMessage('Échéancier calculé. Tu peux modifier chaque date et montant avant de l’enregistrer.');
  }
  function savePlan() {
    if (!billingStudent) return;
    const expected = remainingToSchedule(billingStudent);
    if (!planIsValid(planDraft, expected)) {
      setPlanMessage('Utilise des dates futures dans l’ordre, des montants positifs et un total égal à ' + euro.format(expected / 100) + '.');
      return;
    }
    updateRegister(previous => previous.map(student => student.id === billingStudent.id
      ? { ...student, plan: planDraft.map(line => ({ ...line })), nextDue: planDraft[0].date }
      : student));
    setPlanMessage('Échéancier enregistré dans la démo. Le payé et les retards n’ont pas changé.');
  }
  function addStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const first = String(values.get('first') ?? '').trim();
    const last = String(values.get('last') ?? '').trim();
    const selectedCourses = catalog.courses.filter(course => values.getAll('course').includes(course.id));
    const promo = catalog.promos.find(choice => values.get('promo') === choice);
    const group = yearGroups.find(choice => choice.id === groupId);
    const enrolledAt = String(values.get('enrolledAt') ?? '');
    if (!first || !last || first.length > 60 || last.length > 60 || !promo || !group || !selectedCourses.length || !validDate(enrolledAt) || enrolledAt > demoDate) {
      setMessage('Renseigne l’identité, l’année, un groupe de cette année et au moins une matière.');
      return;
    }
    if (isFull(group)) {setMessage('Ce groupe est complet. Choisis un autre créneau.');return;}
    if (!intakeTotal.trim() || !Number.isSafeInteger(intakeCents) || intakeCents < 0 || (intakeCents > 0 && !planIsValid(intakePlan, intakeCents))) {
      setMessage('Vérifie le tarif et les dates : elles doivent être futures, distinctes et dans l’ordre.');
      return;
    }
    updateRegister(previous => [...previous, {
      id: 'DEMO-' + (previous.length + 1), first, last, promo, group: group.name, enrolledAt,
      total: intakeCents / 100, paid: 0, due: 0, nextDue: intakePlan[0]?.date ?? null,
      plan: intakePlan.length ? intakePlan : undefined,
      studyYear: group.year, studyGroupId: group.id, studySlot: studyGroupLabel(group),
      courses: selectedCourses.map(course => course.name), attendance: 'Non renseigné', lastSession: null,
    }]);
    setQuery('');
    setFilters(emptyFilters());
    setMessage(first + ' ' + last + ' est inscrit. Son dossier est dans « Élèves et paiements ».');
    form.reset();setYear('');setGroupId('');setIntakeTotal('');setIntakeCount(1);setIntakeFirst('2027-01-01');setIntakePreference('1');setIntakeCustomDay(5);setDateEdits({});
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

  if (mode === 'enrollment') return (
    <section className="aw-inst-students" aria-labelledby={titleId}>
      <style>{styles}</style>
      <header className="aw-inst-top">
        <p className="aw-inst-demo">DÉMONSTRATION</p>
        <h2 id={titleId}>Inscrire un élève</h2>
        <p>Crée son inscription ici, puis retrouve son dossier et son échéancier dans le registre.</p>
      </header>
      <details className="aw-inst-add" open>
        <summary>Nouvelle inscription</summary>
        <form onSubmit={addStudent}>
          <p>Utilise uniquement des noms fictifs. L’inscription est conservée dans cet onglet de démo.</p>
          <fieldset><legend>1. Identité</legend>
            <div className="aw-inst-form-grid">
              <label>Prénom <input name="first" autoComplete="off" maxLength={60} required /></label>
              <label>Nom <input name="last" autoComplete="off" maxLength={60} required /></label>
              <label>Date d’inscription <input type="date" name="enrolledAt" defaultValue={demoDate} max={demoDate} required /></label>
            </div>
          </fieldset>
          <fieldset><legend>2. Année, groupe et créneau</legend>
            <div className="aw-inst-form-grid">
              <label>Année <select value={year} required onChange={event => {
                const value=Number(event.target.value); setYear(value===1||value===2||value===3||value===4||value===5?value:'');setGroupId('');
              }}><option value="">Choisir une année</option><option value="1">Première année</option><option value="2">Deuxième année</option><option value="3">Troisième année</option><option value="4">Quatrième année</option><option value="5">Cinquième année</option></select></label>
              <label>Promotion <select name="promo" value={intakePromotion} required onChange={e=>{setIntakePromotion(e.target.value);setGroupId('');}}>
                {!catalog.promos.includes(intakePromotion)&&<option value={intakePromotion}>Choisir la promotion</option>}
                {catalog.promos.map(promo => <option key={promo}>{promo}</option>)}
              </select></label>
              <label>Groupe et créneau <select value={groupId} required disabled={!year || !yearGroups.length} onChange={event=>setGroupId(event.target.value)}>
                <option value="">{year?'Choisir le groupe':'Choisir d’abord une année'}</option>
                {yearGroups.map(group => {const cap=capFor(group);return <option key={group.id} value={group.id} disabled={isFull(group)}>{studyGroupLabel(group)}{group.room?' · '+group.room:''}{cap!==null?' · '+(isFull(group)?'Complet':(cap-seatCount(group))+' places libres'):''}</option>;})}
              </select></label>
            </div>
            {year && !yearGroups.length && <p>Aucun groupe pour cette année. Ajoute-en dans la configuration pédagogique.</p>}
          </fieldset>
          <fieldset><legend>3. Matières configurées <span>(au moins une)</span></legend>
            {catalog.courses.map(course => <label key={course.id}><input type="checkbox" name="course" value={course.id} /> {course.name}</label>)}
          </fieldset>
          <fieldset><legend>4. Profil de paiement</legend>
            <div className="aw-inst-form-grid">
              <label>Tarif annuel (€) <input type="number" min="0" max="1000000" step="0.01" value={intakeTotal} required onChange={e=>{setIntakeTotal(e.target.value);setDateEdits({});}} /></label>
              <label>Nombre d’échéances <select value={intakeCount} onChange={e=>{setIntakeCount(Number(e.target.value));setDateEdits({});}}>
                <option value="1">En 1 fois</option><option value="2">En 2 fois</option><option value="4">En 4 fois</option><option value="10">En 10 fois</option>
              </select></label>
              {intakeCents>0 && <label>Première échéance <input type="date" min="2026-12-22" value={intakeFirst} required onChange={e=>{setIntakeFirst(e.target.value);setDateEdits({});}} /></label>}
              {intakeCents>0 && intakeCount>1 && <>
                <label>Jour des suivantes <select value={intakePreference} onChange={e=>{const value=e.target.value;setIntakePreference(value);const picked=value==='custom'?intakeCustomDay:Number(value);setIntakeFirst(date=>{const next=withPreferredDay(date,picked);return next>demoDate?next:date;});setDateEdits({});}}><option value="1">Le 1er</option><option value="15">Le 15</option><option value="custom">Autre jour</option></select></label>
                {intakePreference==='custom' && <label>Jour du mois <input type="number" min="1" max="31" step="1" value={intakeCustomDay} required onChange={e=>{const picked=Number(e.target.value);setIntakeCustomDay(picked);setIntakeFirst(date=>{const next=withPreferredDay(date,picked);return next>demoDate?next:date;});setDateEdits({});}} /></label>}
              </>}
            </div>
            {intakePlan.length>0 && <ol className="aw-inst-plan-lines" aria-label="Dates et montants de l’échéancier">
              {intakePlan.map((line,i)=><li key={i}><span>{i+1}</span><label>Date <input aria-label={'Date de l’échéance '+(i+1)} type="date" min="2026-12-22" value={line.date} required onChange={e=>{const value=e.target.value;setDateEdits(p=>({...p,[i]:value}));}}/></label><strong>{euro.format(line.cents/100)}</strong></li>)}
            </ol>}
          </fieldset>
          <button type="submit">Inscrire l’élève</button>
          <p className="aw-inst-form-message" role="status">{message}</p>
        </form>
      </details>
      <p className="aw-inst-snapshot"><a href="/pro/apercu?organisme=institut&rubrique=eleves">Voir Élèves et paiements</a></p>
    </section>
  );

  return (
    <section className="aw-inst-students" aria-labelledby={titleId}>
      <style>{styles}</style>
      <header className="aw-inst-top">
        <p className="aw-inst-demo">DÉMONSTRATION</p>
        <h2 id={titleId}>Registre des élèves</h2>
        <p>Identités et statuts fictifs. Aucun compte, paiement ou suivi réel.</p>
      </header>
      <div className="aw-inst-metrics" aria-label="Chiffres clés des élèves affichés">
        <article className="aw-inst-metric">
          <div className="aw-inst-donut" aria-hidden="true" style={{ background: 'conic-gradient(#62448e ' + donut(stats.settled, rows.length) + '%, #e9dff3 0)' }} />
          <div><p>Élèves</p><strong>{rows.length}</strong><small>{stats.settled} ont tout réglé</small></div>
        </article>
        <article className="aw-inst-metric">
          <div className="aw-inst-donut" aria-hidden="true" style={{ background: 'conic-gradient(#62448e ' + donut(stats.paid, stats.paid + stats.remaining) + '%, #e9dff3 0)' }} />
          <div><p>Encaissé</p><strong>{euro.format(stats.paid)}</strong><small>sur {euro.format(stats.paid + stats.remaining)} prévus</small></div>
        </article>
        <article className="aw-inst-metric">
          <div className="aw-inst-donut" aria-hidden="true" style={{ background: 'conic-gradient(#a23b28 ' + donut(stats.overdue, stats.remaining) + '%, #f8eab9 0)' }} />
          <div><p>Reste à encaisser</p><strong>{euro.format(stats.remaining)}</strong><small>dont {euro.format(stats.overdue)} en retard</small></div>
        </article>
        <article className="aw-inst-metric aw-inst-metric-late">
          <div><p>Élèves en retard</p><strong>{stats.late}</strong><small>Échéances déjà dépassées</small></div>
          <button type="button" className="aw-inst-reset" aria-pressed={lateOnly} onClick={() => setFilters(p => ({ ...p, payment: lateOnly ? [] : ['En retard'] }))}>{lateOnly ? 'Voir tous les statuts' : 'Voir les retards'}</button>
        </article>
      </div>
      <p className="aw-inst-snapshot">Chiffres du tableau affiché, au {formatDate(demoDate)} (démonstration).</p>
      {billingStudent && <section className="aw-inst-billing" aria-label="Profil de facturation">
        <header><h3 ref={panel} tabIndex={-1}>Facturation : {billingStudent.first} {billingStudent.last}</h3>
          <button type="button" className="aw-inst-reset" onClick={() => setBillingId(null)}>Fermer</button></header>
        <p><strong>{euro.format(remainingToSchedule(billingStudent) / 100)}</strong> à répartir sur les échéances futures. {euro.format(billingStudent.paid)} déjà payés et {euro.format(arrears(billingStudent))} en retard restent inchangés.</p>
        {remainingToSchedule(billingStudent) > 0 ? <>
          <form onSubmit={generatePlan} className="aw-inst-form-grid">
            <label>Nombre d’échéances <select value={planCount} onChange={event => setPlanCount(Number(event.target.value))}>
              <option value="1">En 1 fois</option><option value="2">En 2 fois</option><option value="4">En 4 fois</option><option value="10">En 10 fois</option>
            </select></label>
            <label>Première échéance <input type="date" min="2026-12-22" value={planStart} required onChange={event => setPlanStart(event.target.value)} /></label>
            <label>Jour des suivantes <input type="number" min="1" max="31" step="1" required value={planDay} onChange={event => setPlanDay(Number(event.target.value))} /></label>
            <button type="submit" className="aw-inst-reset">Préparer l’échéancier</button>
          </form>
          <p>Pour payer chaque 1er du mois, choisis une première date un 1er et mets « 1 » pour les suivantes. Si le mois n’a pas le jour choisi, la date tombe à la fin du mois.</p>
          {planDraft.length > 0 && <div>
            <ol className="aw-inst-plan-lines">
              {planDraft.map((line, index) => <li key={index}><span>{index + 1}</span>
                <label>Date <input aria-label={'Date de l’échéance ' + (index + 1)} type="date" min="2026-12-22" value={line.date} onChange={event => {
                  const value = event.target.value;
                  setPlanDraft(previous => previous.map((entry, i) => i === index ? { ...entry, date: value } : entry));
                }} /></label>
                <label>Montant (€) <input aria-label={'Montant de l’échéance ' + (index + 1)} type="number" min="0.01" step="0.01" value={line.cents / 100} onChange={event => {
                  const value = inCents(Number(event.target.value));
                  setPlanDraft(previous => previous.map((entry, i) => i === index ? { ...entry, cents: value } : entry));
                }} /></label>
              </li>)}
            </ol>
            <p>Total : <strong>{euro.format(planTotal(planDraft) / 100)}</strong> sur {euro.format(remainingToSchedule(billingStudent) / 100)} à planifier.</p>
            <button type="button" className="aw-inst-reset" onClick={savePlan}>Enregistrer l’échéancier</button>
          </div>}
        </> : <p>Aucune échéance future à répartir.</p>}
        <p role="status">{planMessage}</p>
      </section>}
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
            <th scope="col" aria-sort={sort.direction}><button type="button" className="aw-inst-sort" onClick={() => sortBy('last')}>Élève <span aria-hidden="true">{sort.direction === 'ascending' ? '↑' : '↓'}</span></button></th>
            <th scope="col">Inscription</th>
            <th scope="col">Ancienneté</th>
            {requiredColumns.map(({ key, label }) => filterHeader(key, label, columnOptions[key]))}
            <th scope="col">Prochaine échéance</th>
            {filterHeader('payment', 'Paiements', payments)}
            {showAttendance && filterHeader('attendance', 'Présence', attendanceOptions)}
            {showAttendance && <th scope="col">Dernière séance</th>}
          </tr></thead>
          <tbody>
            {rows.map(student => <tr key={student.id}>
              <th scope="row">{student.first} {student.last}</th>
              <td><time dateTime={student.enrolledAt}>{formatDate(student.enrolledAt)}</time></td>
              <td>{seniority(student.enrolledAt)}</td>
              <td>{student.studyYear ? <><strong>{studyYears[student.studyYear]}</strong><br />{student.studySlot ?? student.group}</> : student.group}</td>
              <td><ul aria-label="Cours inscrits">{student.courses.map(course => <li key={course}>{course}</li>)}</ul></td>
              <td>{student.promo}</td>
              <td>{balance(student) === 0 ? 'Réglé' : student.nextDue ? <time dateTime={student.nextDue}>{formatDate(student.nextDue)}</time> : 'Non renseignée'}</td>
              <td className="aw-inst-payment-cell">
                <strong>{euro.format(student.paid)} / {euro.format(student.total)}</strong>
                <progress value={student.total === 0 ? 100 : donut(student.paid, student.total)} max={100} aria-label={'Part payée pour ' + student.first + ' ' + student.last} />
                <small>{euro.format(balance(student))} restants{arrears(student) > 0 && ' · ' + euro.format(arrears(student)) + ' en retard'}</small>
                <span className={'aw-inst-payment ' + (arrears(student) > 0 ? 'aw-inst-late' : '')}>{paymentStatus(student)}</span>
                <button type="button" className="aw-inst-reset aw-inst-open-billing" aria-label={'Facturation : ' + student.first + ' ' + student.last} aria-expanded={billingId === student.id} onClick={() => openBilling(student)}>Facturation</button>
              </td>
              {showAttendance && <td>{student.attendance}</td>}
              {showAttendance && <td>{student.lastSession ?? 'Non renseignée'}</td>}
            </tr>)}
            {rows.length === 0 && <tr><td className="aw-inst-empty" colSpan={showAttendance ? 10 : 8}>Aucun élève ne correspond. Essaie un autre nom ou efface un filtre.</td></tr>}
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
.aw-inst-add fieldset .aw-inst-form-grid label{display:grid;margin-right:0}.aw-inst-add fieldset label{display:inline-flex;align-items:center;gap:.35rem;min-height:44px;margin-right:.65rem;font-size:.88rem}
.aw-inst-add button{min-height:44px;background:var(--is-violet);color:white;border:0;border-radius:.42rem;padding:.4rem .68rem;font:inherit;font-weight:800;cursor:pointer}.aw-inst-add .aw-inst-form-message{margin:.45rem 0 0;font-weight:720}
.aw-inst-toolbar{display:flex;align-items:end;gap:.6rem 1rem;flex-wrap:wrap;padding:1rem clamp(.8rem,2.4vw,1.35rem) .5rem}
.aw-inst-search{min-width:min(100%,16rem);display:grid;gap:.3rem}.aw-inst-search label{font-weight:750}.aw-inst-search input{width:100%; min-height:44px;padding:.4rem .65rem;border:1px solid #816d99;border-radius:.45rem;background:#fff;color:var(--is-ink);font:inherit}
.aw-inst-reset,.aw-inst-clear,.aw-inst-sort{min-height:44px;border:0;border-radius:.35rem;font:inherit;color:inherit;cursor:pointer}.aw-inst-reset{background:var(--is-faint);color:var(--is-violet);font-weight:750;padding:.4rem .65rem}.aw-inst-reset:disabled,.aw-inst-clear:disabled{opacity:.55;cursor:default}
.aw-inst-attendance{display:flex;gap:.48rem;min-height:44px;align-items:center;font-size:.88rem}.aw-inst-students input[type=checkbox]{accent-color:var(--is-violet);width:1rem;height:1rem;flex:none}
.aw-inst-context{padding:.25rem clamp(.8rem,2.4vw,1.35rem) .65rem;display:flex;flex-wrap:wrap;gap:.25rem .75rem;align-items:baseline;color:#514663}.aw-inst-context p{margin:0;font-size:.86rem}.aw-inst-context p:first-child{font-weight:800;color:var(--is-ink)}
.aw-inst-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:.66rem;padding:1rem clamp(.8rem,2.4vw,1.35rem) .32rem}
.aw-inst-metric{display:flex;align-items:center;gap:.65rem;min-width:0;padding:.6rem .7rem;border:1px solid var(--is-line);border-radius:.6rem;background:#fcfaff}
.aw-inst-metric p,.aw-inst-metric strong,.aw-inst-metric small{display:block;margin:0}.aw-inst-metric p{font-size:.82rem;font-weight:750}.aw-inst-metric strong{font-size:clamp(1.15rem,2vw,1.6rem);font-variant-numeric:tabular-nums}.aw-inst-metric small{color:#514663;line-height:1.35}
.aw-inst-donut{display:grid;place-items:center;width:2.55rem;height:2.55rem;flex:none;border-radius:50%}.aw-inst-donut:after{content:'';width:1.62rem;height:1.62rem;border-radius:50%;background:#fcfaff}
.aw-inst-metric-late{flex-wrap:wrap;justify-content:space-between}.aw-inst-metric-late button[aria-pressed=true]{background:var(--is-violet);color:white}
.aw-inst-snapshot{margin:.16rem clamp(.8rem,2.4vw,1.35rem) .45rem;font-size:.81rem;color:#514663}
.aw-inst-payment-cell{min-width:10.1rem}.aw-inst-payment-cell strong,.aw-inst-payment-cell small{display:block;margin:0 0 .24rem}.aw-inst-payment-cell strong{font-variant-numeric:tabular-nums;white-space:nowrap}.aw-inst-payment-cell progress{display:block;width:100%;height:.55rem;margin:.25rem 0 .36rem;accent-color:var(--is-violet);border:0}.aw-inst-payment-cell progress::-webkit-progress-bar{background:#e8dff1;border-radius:3rem}.aw-inst-payment-cell progress::-webkit-progress-value{background:var(--is-violet);border-radius:3rem}
.aw-inst-billing{margin:1rem clamp(.8rem,2.4vw,1.35rem) .35rem;padding:.75rem;border:1px solid var(--is-line);background:#fcfaff;border-radius:.65rem}
.aw-inst-billing header{display:flex;align-items:center;justify-content:space-between;gap:.45rem;flex-wrap:wrap}.aw-inst-billing h3,.aw-inst-billing p{margin:.35rem 0}.aw-inst-billing .aw-inst-form-grid{align-items:end;margin-top:.7rem}.aw-inst-billing .aw-inst-form-grid button{align-self:end}
.aw-inst-plan-lines{display:grid;gap:.45rem;padding:0;list-style:none;margin:.7rem 0}.aw-inst-plan-lines li{display:grid;grid-template-columns:1.6rem minmax(0,1.35fr) minmax(0,1fr);gap:.45rem;align-items:end;max-width:29rem}.aw-inst-plan-lines li>span{padding:.63rem .15rem;font-weight:800}.aw-inst-plan-lines label{display:grid;gap:.22rem;font-size:.82rem;font-weight:700;min-width:0}.aw-inst-plan-lines input{box-sizing:border-box;width:100%;min-width:0;min-height:44px;background:white;color:var(--is-ink);padding:.35rem;border:1px solid #816d99;border-radius:.4rem;font:inherit}.aw-inst-open-billing{display:block;margin:.35rem 0 0;font-size:.8rem}
.aw-inst-scroll{overflow:auto;max-width:100%;border-radius:0 0 .75rem .75rem;scrollbar-color:#ad9cb9 #f8f2fb}
.aw-inst-students table{min-width:55rem;width:100%;border-collapse:separate;border-spacing:0;text-align:left;font-size:.88rem}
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
@media(max-width:600px){.aw-inst-search{width:100%}.aw-inst-toolbar{align-items:flex-start}.aw-inst-students table{min-width:55rem}.aw-inst-students th,.aw-inst-students td{padding:.48rem .53rem}}
`;
