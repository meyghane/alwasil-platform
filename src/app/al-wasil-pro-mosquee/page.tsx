import type { Metadata } from 'next';
import Link from 'next/link';
import NewsletterPreview from '@/components/NewsletterPreview';
import MosqueWorkspace from './MosqueWorkspace';

export const metadata: Metadata = {
 title:'Al-Wasil Pro Mosquée | Démonstration',
 description:'Démonstration de l’espace Mosquée avec des horaires et événements fictifs.',
 robots:{index:false,follow:false},
};
const route='/al-wasil-pro-mosquee';
const groups=[
 {title:'Écran et prière',items:[['ecran','Mon écran mosquée'],['horaires','Horaires de prière']]},
 {title:'Vie de la mosquée',items:[['agenda','Agenda de la mosquée'],['equipe','Équipe'],['newsletter','Newsletter']]},
] as const;
type Params=Promise<{rubrique?:string|string[]}>;
function Menu({active}:{active:string}){
 return <>{groups.map(group=><section key={group.title} className="aw-pro-nav-group" aria-label={group.title}>
  <h2>{group.title}</h2>{group.items.map(([id,label])=><Link key={id} href={route+'?rubrique='+id} aria-current={active===id?'page':undefined}>{label}</Link>)}
 </section>)}</>;
}
export default async function MosqueDemo({searchParams}:{searchParams:Params}){
 const params=await searchParams;
 const links=groups.flatMap(group=>[...group.items] as ReadonlyArray<readonly [string,string]>);
 const [active,title]=links.find(([id])=>id===params.rubrique)??links[0];
 return <div className="aw-pro-preview" role="region" aria-label="Espace Al-Wasil Pro Mosquée">
  <style>{styles}</style>
  <header className="aw-pro-banner"><div><p>ESPACE PROFESSIONNEL · MOSQUÉE</p><h1>{title}</h1></div>
        <nav className="aw-pro-switch" aria-label="Choisir la démo Al-Wasil Pro">
          <Link href="/al-wasil-pro-mosquee" aria-current="page">Mosquée</Link>
          <Link href="/al-wasil-pro-institut">Institut</Link>
        </nav>
  </header>
  <aside className="aw-pro-side" aria-label="Navigation Al-Wasil Pro"><div className="aw-pro-side-inner">
   <Link href={route} className="aw-pro-brand" aria-label="Al-Wasil Pro, accueil"><span className="aw-pro-mark" aria-hidden="true">AW</span><strong>AL-WASIL</strong><span className="aw-pro-tag">PRO</span></Link>
   <p className="aw-pro-org">Mosquée exemple<small>Organisation fictive</small></p>
   <nav className="aw-pro-nav aw-pro-desktop" aria-label="Rubriques professionnelles"><Menu active={active}/></nav>
   <details className="aw-pro-mobile"><summary>Menu mosquée</summary><nav className="aw-pro-nav" aria-label="Rubriques professionnelles sur mobile"><Menu active={active}/></nav></details>
  </div></aside>
  <div className="aw-pro-main"><p className="aw-pro-disclaimer">Démonstration publique. Horaires, agenda et données fictifs ; rien n’est envoyé ni publié.</p>
   <div className="aw-pro-content">{active==='newsletter'?<NewsletterPreview audience="pro" organizationLabel="mosquée" />:active==='equipe'
    ?<section className="aw-pro-section"><h2>Rôles de la mosquée</h2><p>Responsable des horaires, gestion de l’agenda et équipe accueil. Les accès réels ne sont pas activés.</p></section>
    :<MosqueWorkspace view={active==='horaires'?'prayers':active==='agenda'?'calendar':'screen'}/>}</div>
  </div>
 </div>;
}
const styles=`
body:has(.aw-pro-preview)>header:has(nav[aria-label="Navigation principale"]),body:has(.aw-pro-preview)>footer,body:has(.aw-pro-preview)>main>[data-aw-maintenance="catalogue"]{display:none}
.aw-pro-preview{--ink:#1c1925;--accent:#efff71;--purple:#6643a3;color:var(--ink);background:#f9f8fb;width:100%;margin:0;display:grid;grid-template-columns:16rem minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:'menu title' 'menu content';min-height:100vh;min-height:100dvh}
.aw-pro-side{grid-area:menu;background:#111014;color:#fff;border-right:1px solid #2a2730;min-width:0}
.aw-pro-side-inner{position:sticky;top:0;max-height:100vh;max-height:100dvh;overflow-y:auto;scrollbar-color:#55505d #111014;padding:1.25rem 1rem 1.5rem}
.aw-pro-brand{display:flex;align-items:center;gap:.55rem;width:fit-content;color:#fff;text-decoration:none;font-size:.97rem;font-weight:900;letter-spacing:.065em;margin:0 0 1.45rem;min-height:44px}
.aw-pro-mark{display:grid;place-items:center;flex:none;width:2.05rem;height:2.05rem;border-radius:.48rem;background:var(--accent);color:#17141c;font-size:.69rem;letter-spacing:-.06em;font-weight:950}
.aw-pro-tag{background:#2c2933;color:var(--accent);letter-spacing:.04em;border-radius:.24rem;padding:.12rem .33rem;font-size:.65rem}
.aw-pro-org{font-weight:800;margin:0 0 1.1rem;padding:0 0 .85rem;border-bottom:1px solid #34313b}.aw-pro-org small{display:block;font-weight:500;color:#c0bbc8}
.aw-pro-nav{display:grid;gap:.8rem}.aw-pro-nav-group h2{color:#c4becc;font-size:.71rem;font-weight:850;letter-spacing:.065em;text-transform:uppercase;margin:.3rem .6rem}
.aw-pro-nav a,.aw-pro-switch a{display:flex;align-items:center;min-height:44px;padding:.45rem .7rem;border-radius:.45rem;color:#41334e;text-decoration:none}
.aw-pro-nav a{color:#eeeaf1}.aw-pro-nav a:hover{background:#29262e}.aw-pro-nav a[aria-current=page]{background:var(--accent);color:#17141c;font-weight:850}
.aw-pro-side :is(a,summary):focus-visible{outline:2px solid var(--accent);outline-offset:2px}

.aw-pro-preview :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--purple);outline-offset:2px}
.aw-pro-main{grid-area:content;min-width:0}.aw-pro-content{min-width:0;padding:0 clamp(1rem,3vw,2rem) 2rem}
.aw-pro-switch{display:flex;align-items:center;gap:.35rem;flex-wrap:wrap}
.aw-pro-switch a{color:#fff;font-weight:740;border:1px solid #736d7c;border-bottom:3px solid #736d7c;border-radius:.38rem;padding:.3rem .66rem;min-height:44px}
.aw-pro-switch a:hover{background:#332e3b;border-bottom-color:var(--accent)}
.aw-pro-switch a[aria-current=page]{color:#fff;border-color:#736d7c;border-bottom-color:var(--accent);background:#2b2633;font-weight:850}
.aw-pro-switch a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.aw-pro-banner{grid-area:title;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.7rem 1rem;background:#18151e;color:white;padding:clamp(.65rem,2vw,1.3rem) clamp(1rem,3vw,2rem);border-left:.3rem solid var(--accent)}
.aw-pro-banner p{margin:0;color:var(--accent);letter-spacing:.1em;font-weight:850;font-size:.76rem}
.aw-pro-banner .aw-pro-demo-tag{border-bottom:3px solid var(--accent);padding:.35rem .65rem;color:#fff;letter-spacing:normal;font-size:.86rem}
.aw-pro-banner h1{font-size:clamp(1.8rem,4vw,3rem);color:#fff;line-height:1.1;margin:.42rem 0 0}
.aw-pro-disclaimer{margin:.85rem clamp(1rem,3vw,2rem);color:#595065;font-size:.9rem}
.aw-pro-sections{display:grid;gap:.85rem}.aw-pro-section{background:#fff;border:1px solid #e8e1ee;border-left:4px solid #7652ca;border-radius:.5rem;padding:clamp(.85rem,2vw,1.3rem)}
.aw-pro-section h2{font-size:1.16rem;margin:0 0 .4rem}.aw-pro-section p{color:#584d64;margin:0 0 .45rem}.aw-pro-section a{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;color:#503184;font-weight:800}
/* Keep inputs and data cards legible; remove only wrappers around controls. */
.aw-pro-preview .aw-pro-config-tabs{background:none;border:0;border-radius:0;box-shadow:none;padding:.2rem 0 .45rem}
.aw-pro-preview .aw-pro-section:has(form),.aw-pro-preview .aw-pro-section:has(>.aw-room-add),.aw-pro-preview .aw-inst-event:has(.aw-event-submit-form),.aw-pro-preview .aw-inst-students,.aw-pro-preview .aw-pro-planner{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding-inline:0}
.aw-pro-preview .aw-room-add form,.aw-pro-preview .aw-room-inline,.aw-pro-preview .aw-inst-billing,.aw-pro-preview .aw-inst-add form,.aw-pro-preview .aw-inst-event-form,.aw-pro-preview .mq-form,.aw-pro-preview .aw-pro-planner>details{background:transparent!important;box-shadow:none!important;border:0!important;padding-inline:0}
.aw-pro-preview .aw-inst-billing{border-block:1px solid #e6deee!important}
.aw-pro-preview .aw-inst-event-form,.aw-pro-preview .aw-room-form{justify-content:start}
.aw-pro-preview .aw-pro-config-tabs button[aria-pressed=false]{background:transparent!important}
.aw-pro-preview .aw-inst-top{border-radius:.5rem}
.aw-pro-preview .aw-pro-section:has(form)+.aw-pro-section:has(form){border-top:1px solid #e6deee!important}
.aw-pro-quick{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center;margin:.45rem 0 0}.aw-pro-quick a{display:inline-flex;align-items:center;gap:.36rem;min-height:44px;padding:.25rem .55rem;border:1px solid #e1d7ec;border-radius:.35rem;color:#432a73;background:#fff;text-decoration:none;font-size:.81rem;font-weight:760}.aw-pro-quick a:hover{background:#f1e8fa}.aw-pro-quick a span{font-size:.77rem}
.aw-pro-mobile{display:none}
@media(max-width:720px){.aw-pro-preview{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);grid-template-areas:'title' 'menu' 'content'}.aw-pro-side{border-right:0;border-bottom:1px solid #2a2730}.aw-pro-side-inner{position:static;max-height:none;overflow:visible;padding:.65rem 1rem}.aw-pro-brand,.aw-pro-org{margin-bottom:.55rem}.aw-pro-desktop{display:none}.aw-pro-mobile{display:block}.aw-pro-mobile summary{cursor:pointer;min-height:44px;padding:.65rem 0;color:var(--accent);font-weight:800}.aw-pro-switch{justify-content:flex-start}}
`;