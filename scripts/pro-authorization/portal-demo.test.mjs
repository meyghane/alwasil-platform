import test from 'node:test';
import { strict as assert } from 'node:assert';
import {createPortalDemo,renderDemo} from './portal-demo.mjs';

test('profil Démo : cours assigné uniquement dans son institut', async()=>{
 const p=createPortalDemo();
 assert.deepEqual((await p.view('demo-institut')).courses.map(c=>c.title),['Arabe débutant']);
 assert.deepEqual((await p.view('demo-mosquee')).courses.map(c=>c.title),['Tajwid']);
});
test('la présence du même identifiant de cours reste propre à chaque établissement', async()=>{
 const p=createPortalDemo();
 assert.equal(await p.mark({organizationId:'demo-institut',courseId:'groupe-a',state:'present'}),true);
 assert.equal((await p.view('demo-institut')).courses[0].attendance,'present');
 assert.equal((await p.view('demo-mosquee')).courses[0].attendance,null);
 assert.equal(await p.mark({organizationId:'demo-mosquee',courseId:'groupe-a',state:'absent'}),true);
 assert.equal((await p.view('demo-institut')).courses[0].attendance,'present');
 assert.equal((await p.view('demo-mosquee')).courses[0].attendance,'absent');
});
test('un cours non assigné ne peut être pointé', async()=>{
 const p=createPortalDemo();
 assert.equal(await p.mark({organizationId:'demo-institut',courseId:'groupe-b',state:'present'}),false);
});
test('accès retiré et non connecté ne révèlent aucun cours', async()=>{
 for(const p of [createPortalDemo({signedIn:false}),createPortalDemo({revokedOrganizations:['demo-institut']})]){
  assert.deepEqual(await p.view('demo-institut'),{label:null,courses:[]});
  assert.equal(await p.mark({organizationId:'demo-institut',courseId:'groupe-a',state:'present'}),false);
 }
});
test('chaque démo redémarre sans persistance', async()=>{
 const p=createPortalDemo();
 await p.mark({organizationId:'demo-institut',courseId:'groupe-a',state:'present'});
 assert.equal((await createPortalDemo().view('demo-institut')).courses[0].attendance,null);
});
test('le rendu fiche indique le mode fictif, sans action ni autre établissement', async()=>{
 const h=renderDemo(await createPortalDemo().view('demo-institut'));
 assert.match(h,/Démo locale · données fictives/);
 assert.match(h,/Arabe débutant/);
 assert.doesNotMatch(h,/Tajwid|Lecture du Coran|inscription-demo|<form|<script/);
});
test('le rendu échappe les libellés avant de les mettre dans le HTML',()=>{
 const h=renderDemo({label:'<Test>',courses:[{title:'A & B <exemple>',attendance:null}]});
 assert.match(h,/&lt;Test&gt;/);
 assert.match(h,/A &amp; B &lt;exemple&gt;/);
 assert.doesNotMatch(h,/<exemple>/);
});
