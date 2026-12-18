import {createCourseService} from './course-service.mjs';

// Démo isolée. Jamais d'entrée provenant d'un navigateur ou d'un compte réel.
const orgs=[
 {id:'demo-institut',kind:'institute',state:'active',label:'Institut Démo'},
 {id:'demo-mosquee',kind:'mosque',state:'active',label:'Mosquée Démo'}
];
const classes=[
 {organizationId:'demo-institut',id:'groupe-a',kind:'course',state:'active',title:'Arabe débutant'},
 {organizationId:'demo-institut',id:'groupe-b',kind:'course',state:'active',title:'Lecture du Coran'},
 {organizationId:'demo-mosquee',id:'groupe-a',kind:'course',state:'active',title:'Tajwid'}
];
const members=[
 {organizationId:'demo-institut',userId:'profil-demo',role:'teacher',state:'active'},
 {organizationId:'demo-mosquee',userId:'profil-demo',role:'manager',state:'active'}
];
const assignments=[{organizationId:'demo-institut',userId:'profil-demo',courseId:'groupe-a',state:'active'}];
const enrollments=classes.map(c=>({organizationId:c.organizationId,courseId:c.id,id:'inscription-demo',state:'active'}));
export function createPortalDemo({signedIn=true, revokedOrganizations=[]}={}) {
  const attendance=new Map();
  const recordKey=(row)=>JSON.stringify([row.organizationId,row.courseId,row.id??row.enrollmentId]);
  const tx={
    organization:id=>orgs.find(r=>r.id===id),
    memberships:(id,userId)=>members.filter(r=>r.organizationId===id&&r.userId===userId).map(r=>revokedOrganizations.includes(id)?{...r,state:'revoked'}:r),
    assignments:(id,userId)=>assignments.filter(r=>r.organizationId===id&&r.userId===userId),
    courses:id=>classes.filter(r=>r.organizationId===id),
    course:(id,key)=>classes.find(r=>r.organizationId===id&&r.id===key),
    enrollment:(id,key,entry)=>enrollments.find(r=>r.organizationId===id&&r.courseId===key&&r.id===entry),
    writeAttendance:row=>{attendance.set(recordKey(row),row.state);return true;}
  };
  const service=createCourseService({repository:{read:f=>f(tx),transaction:f=>f(tx)},readPrincipal:()=>signedIn?{authenticated:true,userId:'profil-demo'}:null});
  return Object.freeze({
    async view(organizationId) {
      const courses=await service.listCourses({organizationId});
      if(!courses.length) return {label:null,courses:[]};
      return {label:tx.organization(organizationId).label,courses:courses.map(c=>({
        ...c, attendance:attendance.get(recordKey({organizationId,courseId:c.id,enrollmentId:'inscription-demo'}))??null
      }))};
    },
    mark({organizationId,courseId,state}) {
      return service.setAttendance({organizationId,courseId,enrollmentId:'inscription-demo',state});
    }
  });
}
const escapes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const html=value=>String(value).replace(/[&<>"']/g,c=>escapes[c]);
export function renderDemo(view) {
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Al-Wasil Pro | Démo locale</title><style>
body{font:1rem/1.55 system-ui;background:#141414;color:#fff;margin:0}main{max-width:42rem;margin:auto;padding:1.5rem}header{padding:1rem 0 1.25rem}article{margin:1rem 0;padding:1rem 1.25rem;border:1px solid #c8adff;border-radius:1rem}article h3{color:#e4bfff;margin:0 0 .6rem}mark{background:#ebff58;color:#141414;padding:.15rem .4rem}h1,h2{margin:.75rem 0}
</style><main><header><mark>Démo locale · données fictives</mark><h1>Al-Wasil Pro</h1></header>${view.label?`<h2>${html(view.label)} : cours et présences</h2>${view.courses.map(c=>`<article><h3>${html(c.title)}</h3><p>Présence : ${c.attendance==='present'?'Présent':c.attendance==='absent'?'Absent':'Non renseignée'}</p></article>`).join('')}`:'<h2>Aucun cours accessible</h2>'}<p>Aucun compte réel ni enregistrement en ligne.</p></main></html>`;
}
