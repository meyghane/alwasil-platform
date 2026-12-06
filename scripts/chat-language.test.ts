
import test from 'node:test';
import assert from 'node:assert/strict';
import {retrievePublicChat} from '../src/lib/chat-search.ts';
const now = new Date('2026-12-10T12:00Z');
const mk = (title: string, extra = {}) => ({id:title, title, status:'approved', category:'institute', city:'Orly', department:'94', dateStart:null, isSpam:false, metadata:{}, ...extra});
const rows = [
  mk('ISCO', {metadata:{raw:{courses:['coran','tajwid'], audience:['adultes','enfants']}}}),
  mk('ISIO', {metadata:{raw:{courses:['aqida','sirah'], audience:['adultes','adolescents']}}}),
  mk('Coran Lyon', {city:'Lyon',department:'69',metadata:{raw:{courses:['coran'],audience:['enfants']}}}),
];
test('demande libre: cours de Coran pour ma fille à Orly', () => {
  const r = retrievePublicChat("Je cherche où ma fille pourrait suivre des cours de Coran à Orly",rows,now);
  assert.deepEqual(r.matches.map(x=>x.record.title), ['ISCO']);
});
test('une relance affine le public sans perdre la ville ou la matière', () => {
  const r = retrievePublicChat('Et pour ma fille ?', rows, now, ['Des cours de Coran dans le 94 ?']);
  assert.deepEqual(r.matches.map(x=>x.record.title), ['ISCO']);
  assert.match(r.text,/Val-de-Marne/);
});
test('la ville reste reconnue si le qualificatif vient ensuite', () => {
  const r = retrievePublicChat('Cours à Orly pour ma fille', rows, now);
  assert.deepEqual(r.matches.map(x=>x.record.title), ['ISCO']);
});
test('on ne suppose ni le public ni la matière', () => {
  const unknown = mk('Sans public', {metadata:{raw:{courses:['coran']}}});
  const r = retrievePublicChat('Cours de Coran pour ma fille à Orly', [unknown], now);
  assert.equal(r.matches.length, 0);
  assert.match(r.text,/confirme ces critères/);
});
const event = (title: string, date: string, free: boolean | undefined, city='Orly') =>
  mk(title,{city, category:'event', dateStart:new Date(date),metadata:{raw:{isFree:free}}});
const events = [
  event('Weekend gratuit','2026-12-12T12:00:00Z',true),
  event('Weekend prix inconnu','2026-12-13T12:00:00Z',undefined),
  event('Lundi gratuit','2026-12-14T12:00:00Z',true),
  event('Lyon gratuit','2026-12-12T12:00:00Z',true,'Lyon')
];
test('ce week-end et gratuit: ni autre ville, ni date différente, ni tarif inconnu', () => {
  const r = retrievePublicChat('Quelles sorties gratuites ce week-end à Orly ?',events,now);
  assert.deepEqual(r.matches.map(x=>x.record.title), ['Weekend gratuit']);
});
test('demain utilise le fuseau de Paris, y compris après minuit local', () => {
  const r = retrievePublicChat('Événements demain à Orly',events,new Date('2026-12-12T23:10:00Z'));
  assert.deepEqual(r.matches.map(x=>x.record.title), ['Lundi gratuit']);
});
test('l’option pas forcément gratuite n’exclut pas les prix inconnus', () => {
  const r = retrievePublicChat('Pas forcément gratuit',events,now,['Sorties gratuites à Orly ce week-end']);
  assert.deepEqual(r.matches.map(x=>x.record.title), ['Weekend gratuit','Weekend prix inconnu']);
});
test('la disponibilité d’un cours ce week-end reste à vérifier', () => {
  const r = retrievePublicChat('Cours de Coran à Orly ce week-end',rows,now);
  assert.deepEqual(r.matches.map(x=>x.record.title), ['ISCO']);
  assert.match(r.text,/ne sont pas confirmées/);
});
