import test from 'node:test';
import assert from 'node:assert/strict';
import {initialTracker,chooseManual} from '../src/app/pro/apercu/suivi-direct/VerseTracker';
import {resolveDisplay} from '../src/app/pro/apercu/suivi-direct/ResolvedDisplay';
import type {VerifiedVerse} from '../src/lib/quran-prelive-provider';
const fake:VerifiedVerse={key:'1:1',arabic:'اختبار تجريبي ليس آية',translation:'Phrase fictive, pas un verset',translationName:'Traducteur fictif - test',resourceId:99,provider:'Quran Foundation',environment:'prelive',rightsReference:'fixture-only',rightsReviewedUntilMs:99999,fetchedAtMs:1000,expiresAtMs:2000};
test('display requires exact resolved ID and named attribution',()=>{const s=chooseManual(initialTracker,'1:1',['1:1','1:2']);assert.equal(resolveDisplay(s,fake,1000)?.key,'1:1');assert.equal(resolveDisplay(s,{...fake,key:'1:2'},1000),null);assert.equal(resolveDisplay(s,{...fake,translationName:''},1000),null);assert.equal(resolveDisplay(initialTracker,fake,1000),null);});
test('silence, ambiguity, rights expiry, stale or future timestamps hide content',()=>{const s=chooseManual(initialTracker,'1:1',['1:1']);for(const status of ['silence','uncertain'] as const)assert.equal(resolveDisplay({...s,status},fake,1000),null);assert.equal(resolveDisplay(s,{...fake,rightsReviewedUntilMs:1200},1200),null);assert.equal(resolveDisplay(s,fake,16001),null);assert.equal(resolveDisplay(s,fake,999),null);});
