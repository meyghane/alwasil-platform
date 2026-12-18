import type { Metadata } from 'next';
import Link from 'next/link';
import MosqueWorkspace from './MosqueWorkspace';
import InstitutePlanner from './InstitutePlanner';
import InstituteStudents from './InstituteStudents';
import InstituteSettings from './InstituteSettings';
import InstituteTreasury from './InstituteTreasury';

export const metadata: Metadata = {
  title:'Al-Wasil Pro | Aperçu',
  description:'Aperçu indépendant des espaces Mosquée et Institut.',
  robots:{index:false,follow:false},
};
const groups = {
  mosquee: [
    { title:'Écran et prière', links:[['ecran','Mon écran mosquée'],['horaires','Horaires de prière']] },
    { title:'Vie de la mosquée', links:[['agenda','Agenda de la mosquée'],['equipe','Équipe']] },
  ],
  institut: [
    { title:'Pilotage', links:[['vue','Vue d’ensemble'],['planning','Planning des cours']] },
    { title:'Pédagogie', links:[['configuration','Configuration pédagogique']] },
    { title:'Dossiers élèves', links:[['eleves','Élèves et paiements'],['presences','Feuille de présence'],['inscriptions','Inscriptions']] },
    { title:'Administration', links:[['tresorerie','Trésorerie'],['equipe','Équipe']] },
  ],
} as const;
type Role=keyof typeof groups;
type Params=Promise<{organisme?:string|string[];rubrique?:string|string[];cours?:string|string[]}>;
const defaults={mosquee:'ecran',institut:'vue'} as const;
function path(role:Role,tab?:string){return '/pro/apercu?organisme='+role+(tab?'&rubrique='+tab:'');}
function LinkList({role,active}:{role:Role;active:string}){
  return <>{groups[role].map(group=><section key={group.title} className="aw-pro-nav-group" aria-label={group.title}>
    <h2>{group.title}</h2>
    {group.links.map(([key,label])=><Link key={key} href={path(role,key)} aria-current={key===active?'page':undefined}>{label}</Link>)}
  </section>)}</>;
}
const nextSections=[
  {id:'planning',title:'Planning des cours',body:'Retrouve les créneaux, les enseignants et les cours à venir dans un vrai calendrier.',action:'Ouvrir le planning'},
  {id:'eleves',title:'Élèves et paiements',body:'Retrouve une inscription et filtre les dossiers par cours, promo, classe ou statut de paiement.',action:'Ouvrir le registre'},
  {id:'cours',title:'Cours et groupes',body:'Retrouve les cours auxquels rattacher les groupes et les séances.',action:'Configurer les cours'},
  {id:'professeurs',title:'Professeurs et disponibilités',body:'Repère qui intervient sur chaque cours et les créneaux indisponibles.',action:'Voir les professeurs'},
] as const;
export default async function ProPreview({searchParams}:{searchParams:Params}){
  const params=await searchParams;
  const role:Role=params.organisme==='institut'?'institut':'mosquee';
  const raw=typeof params.rubrique==='string'?params.rubrique:defaults[role];
  const item=groups[role].flatMap(group=>[...group.links] as ReadonlyArray<readonly [string,string]>).find(([key])=>key===raw);
  const legacy=role==='institut'&&(['cours','professeurs','promotions'] as const).find(id=>id===raw);
  const tab=item?.[0]??(legacy?'configuration':defaults[role]);
  const title=item?.[1]??(legacy?'Configuration pédagogique':role==='mosquee'?'Mon écran mosquée':'Vue d’ensemble');
  const scope=role==='mosquee'?'Mosquée':'Institut';
  return <main className="aw-pro-preview">
    <style>{styles}</style>
    <aside className="aw-pro-side" aria-label="Navigation Al-Wasil Pro">
      <p className="aw-pro-brand">AL-WASIL <span>PRO</span></p>
      <p className="aw-pro-org">{scope} exemple<small>Organisation fictive</small></p>
      <nav className="aw-pro-nav aw-pro-desktop" aria-label="Rubriques professionnelles"><LinkList role={role} active={tab}/></nav>
      <details className="aw-pro-mobile"><summary>Menu {scope.toLowerCase()}</summary><nav className="aw-pro-nav" aria-label="Rubriques professionnelles sur mobile"><LinkList role={role} active={tab}/></nav></details>
    </aside>
    <div className="aw-pro-main">
      <nav className="aw-pro-switch" aria-label="Type d’organisme de démonstration">
        <Link href={path('mosquee')} aria-current={role==='mosquee'?'page':undefined}>Mosquée</Link>
        <Link href={path('institut')} aria-current={role==='institut'?'page':undefined}>Institut</Link>
      </nav>
      {tab!=='ecran'&&<header className="aw-pro-banner"><p>ESPACE PROFESSIONNEL · {scope.toUpperCase()}</p><h1>{title}</h1></header>}
      <p className="aw-pro-disclaimer">Aperçu de démonstration. Pas de compte, de publication ni de données réelles.</p>
      <div className="aw-pro-content">
        {role==='mosquee'&&(['ecran','horaires','agenda'].includes(tab)
          ? <MosqueWorkspace view={tab==='ecran'?'screen':tab==='horaires'?'prayers':'calendar'} />
          : <section className="aw-pro-section"><h2>Rôles de la mosquée</h2><p>Responsable des horaires, gestion de l’agenda et équipe accueil. Les accès réels ne sont pas activés.</p></section>)}
        {role==='institut'&&tab==='vue'&&<div className="aw-pro-sections">{nextSections.map(section=><section className="aw-pro-section" key={section.id}>
          <h2>{section.title}</h2><p>{section.body}</p><Link href={path(role,section.id)}>{section.action} <span aria-hidden="true">↗</span></Link>
        </section>)}</div>}
        {role==='institut'&&tab==='planning'&&<InstitutePlanner initialCourse={typeof params.cours==='string'?params.cours:undefined}/>}
        {role==='institut'&&tab==='eleves'&&<InstituteStudents/>}
        {role==='institut'&&tab==='tresorerie'&&<InstituteTreasury/>}
        {role==='institut'&&tab==='configuration'&&<InstituteSettings view={legacy||'cours'}/>}
        {role==='institut'&&tab==='presences'&&<section className="aw-pro-section"><h2>Appel par séance</h2><p>Optionnel. Dans l’aperçu, aucun appel n’est enregistré. Le registre élèves n’exige pas de statut de présence.</p><Link href={path(role,'planning')}>Retour au planning</Link></section>}
        {role==='institut'&&tab==='inscriptions'&&<section className="aw-pro-section"><h2>Demandes reçues</h2><p>Les inscriptions et essais confirmés seront affichés ici une fois reliés au parcours Al-Wasil. Rien n’est connecté pour l’instant.</p></section>}
        {role==='institut'&&tab==='equipe'&&<section className="aw-pro-section"><h2>Rôles de l’institut</h2><p>Administrateur, enseignants et gestion des inscriptions. Les droits réels ne sont pas activés.</p></section>}
      </div>
    </div>
  </main>;
}
const styles=`
.aw-pro-preview{--ink:#1c1925;--accent:#efff71;--purple:#6643a3;color:var(--ink);background:#f9f8fb;max-width:96rem;margin:0 auto;display:grid;grid-template-columns:16rem minmax(0,1fr);min-height:70vh}
.aw-pro-side{background:#fff;border-right:1px solid #e8e3ee;padding:1.55rem 1rem}
.aw-pro-brand{font-size:1.18rem;font-weight:900;letter-spacing:.075em;margin:0 0 1.4rem}
.aw-pro-brand span{background:var(--accent);color:#18151e;letter-spacing:.025em;border-radius:.25rem;padding:.12rem .34rem;font-size:.8rem}
.aw-pro-org{font-weight:800;margin:0 0 1.1rem}.aw-pro-org small{display:block;font-weight:500;color:#5f566b}
.aw-pro-nav{display:grid;gap:.8rem}.aw-pro-nav-group h2{color:#5d506f;font-size:.73rem;font-weight:850;letter-spacing:.06em;text-transform:uppercase;margin:.3rem .6rem}
.aw-pro-nav a,.aw-pro-switch a{display:flex;align-items:center;min-height:44px;padding:.45rem .7rem;border-radius:.45rem;color:#41334e;text-decoration:none}
.aw-pro-nav a[aria-current=page],.aw-pro-switch a[aria-current=page]{background:#eee6fa;color:#39216b;font-weight:800}
.aw-pro-preview :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--purple);outline-offset:2px}
.aw-pro-main{min-width:0}.aw-pro-content{min-width:0;padding:0 clamp(1rem,3vw,2rem) 2rem}
.aw-pro-switch{display:flex;justify-content:flex-end;gap:.4rem;border-bottom:1px solid #e8e3ee;padding:.45rem clamp(1rem,3vw,2rem);background:#fff}
.aw-pro-banner{background:#18151e;color:white;padding:clamp(1.15rem,4vw,2rem) clamp(1rem,3vw,2rem);border-left:.3rem solid var(--accent)}
.aw-pro-banner p{margin:0;color:var(--accent);letter-spacing:.1em;font-weight:850;font-size:.76rem}
.aw-pro-banner h1{font-size:clamp(1.8rem,4vw,3rem);color:#fff;line-height:1.1;margin:.42rem 0 0}
.aw-pro-disclaimer{margin:.85rem clamp(1rem,3vw,2rem);color:#595065;font-size:.9rem}
.aw-pro-sections{display:grid;gap:.85rem}.aw-pro-section{background:#fff;border:1px solid #e8e1ee;border-left:4px solid #7652ca;border-radius:.5rem;padding:clamp(.85rem,2vw,1.3rem)}
.aw-pro-section h2{font-size:1.16rem;margin:0 0 .4rem}.aw-pro-section p{color:#584d64;margin:0 0 .45rem}.aw-pro-section a{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;color:#503184;font-weight:800}
.aw-pro-mobile{display:none}
@media(max-width:720px){.aw-pro-preview{grid-template-columns:minmax(0,1fr)}.aw-pro-side{border-right:0;border-bottom:1px solid #e8e3ee;padding:.75rem 1rem}.aw-pro-brand,.aw-pro-org{margin-bottom:.55rem}.aw-pro-desktop{display:none}.aw-pro-mobile{display:block}.aw-pro-mobile summary{cursor:pointer;min-height:44px;padding:.65rem 0;color:#503184;font-weight:800}.aw-pro-switch{justify-content:flex-start}}
`;