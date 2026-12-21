'use client';
import { useSyncExternalStore } from 'react';
import type { StudyGroup } from './InstituteSettings';
export type Installment = { date: string; cents: number };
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
  attendance: 'Présent'|'Absent'|'Excusé'|'Non renseigné';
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
export function updateRegister(change: (previous: Student[]) => Student[]) {
  snapshotRecords = change(getRegister());
  try {
    const nextRaw = JSON.stringify(snapshotRecords);
    sessionStorage.setItem(registerKey, nextRaw);
    snapshotRaw = nextRaw;
  } catch { /* In-memory fallback. */ }
  listeners.forEach(listener => listener());
}

export function useRawInstituteRegister(){
 return useSyncExternalStore(subscribeRegister,getRegister,getServerRegister);
}
const demoGroupByStudent:Record<string,string>={'DEMO-01':'y2-a','DEMO-02':'y2-b','DEMO-04':'y2-a','DEMO-06':'y2-b','DEMO-08':'y3-d'};
export function linkedStudyGroup(student:Student, groups:readonly StudyGroup[]) {
 const id=student.studyGroupId??demoGroupByStudent[student.id];
 return id?groups.find(group=>group.id===id):undefined;
}
export function resolveStudentPromotion(student:Student, groups:readonly StudyGroup[], aliases:Readonly<Record<string,string>>) {
 return linkedStudyGroup(student,groups)?.promotion ??
  (Object.hasOwn(aliases,student.promo)?aliases[student.promo]:student.promo);
}
