import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Al-Wasil Pro | Aperçu',
  description: 'Maquette de l’espace professionnel Al-Wasil.',
  robots: { index: false, follow: false },
};

const data = {
  mosquee: {
    role: 'Mosquée', org: 'Mosquée exemple', summary: 'Retrouve les horaires, les activités et ton équipe.',
    sections: [
      { id: 'horaires', title: 'Horaires de prière', intro: 'Exemple de planning, non utilisable comme horaire réel.', cols: ['Prière', 'Horaire fictif', 'État'], rows: [['Fajr', '06:20', 'Brouillon'], ['Dhohr', '12:45', 'Brouillon'], ['Asr', '15:55', 'Brouillon'], ['Maghrib', '18:30', 'Brouillon'], ['Isha', '20:05', 'Brouillon']] },
      { id: 'agenda', title: 'Agenda de la mosquée', intro: 'Les événements à organiser et les créneaux à vérifier.', cols: ['Événement', 'Créneau indicatif', 'État'], rows: [['Atelier découverte', 'Samedi, 14 h', 'Brouillon'], ['Accueil des familles', 'Dimanche, 10 h', 'À confirmer']] },
      { id: 'equipe', title: 'Équipe', intro: 'Les rôles que pourra utiliser la mosquée. Aucun accès n’est attribué dans cette démo.', cols: ['Membre fictif', 'Rôle', 'Périmètre'], rows: [['Équipe planning', 'Gestionnaire', 'Horaires et agenda'], ['Équipe accueil', 'Contributeur', 'Agenda']] },
    ],
  },
  institut: {
    role: 'Institut', org: 'Institut exemple', summary: 'Retrouve les cours, les élèves et les demandes d’inscription.',
    sections: [
      { id: 'cours', title: 'Cours et séances', intro: 'Les groupes et leurs prochaines séances de démonstration.', cols: ['Cours', 'Créneau indicatif', 'État'], rows: [['Initiation à l’arabe', 'Mardi, 18 h', 'Brouillon'], ['Lecture et tajwid', 'Samedi, 10 h', 'Brouillon']] },
      { id: 'eleves', title: 'Élèves et présences', intro: 'Exemple de suivi. Aucune identité ni présence réelle n’est enregistrée.', cols: ['Dossier fictif', 'Cours', 'Dernière séance'], rows: [['Élève démo 01', 'Initiation à l’arabe', 'Présence simulée'], ['Élève démo 02', 'Lecture et tajwid', 'À renseigner']] },
      { id: 'inscriptions', title: 'Inscriptions', intro: 'Exemples de demandes. Aucun paiement ne peut être demandé ici.', cols: ['Référence fictive', 'Cours', 'État'], rows: [['DEMO-01', 'Initiation à l’arabe', 'À examiner'], ['DEMO-02', 'Lecture et tajwid', 'Essai envisagé']] },
      { id: 'equipe', title: 'Équipe', intro: 'Présentation des rôles possibles pour l’institut.', cols: ['Membre fictif', 'Rôle', 'Périmètre'], rows: [['Équipe pédagogique', 'Enseignant', 'Cours et présences'], ['Équipe inscriptions', 'Gestionnaire', 'Demandes d’inscription']] },
    ],
  },
} as const;

type Role = keyof typeof data;
type Params = Promise<{ organisme?: string | string[]; rubrique?: string | string[] }>;
function path(role: Role, section?: string) {
  return '/pro/apercu?organisme=' + role + (section ? '&rubrique=' + section : '');
}

export default async function ProPreview({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const role: Role = params.organisme === 'institut' ? 'institut' : 'mosquee';
  const org = data[role];
  const section = org.sections.find(item => item.id === params.rubrique);
  return (
    <main className="aw-pro-preview">
      <style>{styles}</style>
      <aside className="aw-pro-side" aria-label="Navigation Al-Wasil Pro">
        <p className="aw-pro-brand">AL-WASIL <span>PRO</span></p>
        <p className="aw-pro-org">{org.org}<small>Organisation fictive</small></p>
        <nav className="aw-pro-nav" aria-label="Rubriques professionnelles">
          <Link href={path(role)} aria-current={!section ? 'page' : undefined}>Vue d’ensemble</Link>
          {org.sections.map(item => <Link key={item.id} href={path(role, item.id)} aria-current={section?.id === item.id ? 'page' : undefined}>{item.title}</Link>)}
        </nav>
      </aside>

      <div className="aw-pro-main">
        <nav className="aw-pro-switch" aria-label="Type d’organisme de démonstration">
          {(['mosquee', 'institut'] as const).map(item => <Link key={item} href={path(item)} aria-current={item === role ? 'page' : undefined}>{data[item].role}</Link>)}
        </nav>
        <header className="aw-pro-banner">
          <p>ESPACE PROFESSIONNEL · {org.role.toUpperCase()}</p>
          <h1>{section?.title ?? org.org}</h1>
          <p>{section?.intro ?? org.summary}</p>
        </header>
        <p className="aw-pro-disclaimer">Aperçu de démonstration. Pas de compte, de publication ni de données réelles.</p>

        {section ? (
          <section aria-label={section.title} className="aw-pro-card aw-pro-table-wrap">
            <table>
              <caption className="aw-pro-sr">{section.title} de démonstration</caption>
              <thead><tr>{section.cols.map(col => <th key={col} scope="col">{col}</th>)}</tr></thead>
              <tbody>{section.rows.map(row => <tr key={row[0]}>{row.map((cell, index) => index === 0 ? <th key={cell} scope="row">{cell}</th> : <td key={index}>{cell}</td>)}</tr>)}</tbody>
            </table>
          </section>
        ) : (
          <section className="aw-pro-grid" aria-label="Aperçu des outils">
            {org.sections.map(item => <article key={item.id} className="aw-pro-card">
              <h2>{item.title}</h2><p>{item.intro}</p>
              <Link href={path(role, item.id)} aria-label={'Ouvrir ' + item.title}>Ouvrir <span aria-hidden="true">↗</span></Link>
            </article>)}
          </section>
        )}
      </div>
    </main>
  );
}

const styles = `
.aw-pro-preview { --ink:#1c1925; --accent:#efff71; --purple:#6643a3; color:var(--ink); background:#f9f8fb; max-width:96rem; margin:0 auto; display:grid; grid-template-columns:16rem minmax(0,1fr); min-height:70vh }
.aw-pro-side { background:#fff; border-right:1px solid #e8e3ee; padding:1.55rem 1rem }
.aw-pro-brand { font-size:1.18rem; font-weight:900; letter-spacing:.075em; margin:0 0 1.4rem }
.aw-pro-brand span { background:var(--accent); color:#18151e; letter-spacing:.025em; border-radius:.25rem; padding:.12rem .34rem; font-size:.8rem }
.aw-pro-org { font-weight:800; margin:0 0 1.1rem }.aw-pro-org small { display:block; font-weight:500; color:#5f566b }
.aw-pro-nav { display:grid; gap:.3rem }
.aw-pro-nav a,.aw-pro-switch a { display:flex; align-items:center; min-height:44px; padding:.45rem .7rem; border-radius:.45rem; color:#41334e; text-decoration:none }
.aw-pro-nav a[aria-current=page],.aw-pro-switch a[aria-current=page] { background:#eee6fa; color:#39216b; font-weight:800 }
.aw-pro-preview a:focus-visible { outline:2px solid var(--purple); outline-offset:2px }
.aw-pro-main { min-width:0 }
.aw-pro-switch { display:flex; justify-content:flex-end; gap:.4rem; border-bottom:1px solid #e8e3ee; padding:.45rem clamp(1rem,3vw,2rem); background:#fff }
.aw-pro-banner { background:#18151e; color:white; padding:clamp(1.35rem,4vw,2.7rem) clamp(1rem,3vw,2rem); border-left:.3rem solid var(--accent) }
.aw-pro-banner p { margin:0 }.aw-pro-banner p:first-child { color:var(--accent); letter-spacing:.1em; font-weight:850; font-size:.76rem }
.aw-pro-banner h1 { font-size:clamp(1.8rem,4vw,3rem); color:#fff; line-height:1.1; margin:.42rem 0 .6rem }
.aw-pro-disclaimer { margin:.85rem clamp(1rem,3vw,2rem); color:#595065; font-size:.9rem }
.aw-pro-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr)); gap:.8rem; padding:.2rem clamp(1rem,3vw,2rem) 2rem }
.aw-pro-card { background:#fff; border:1px solid #e6deed; border-radius:.75rem; padding:1rem }
.aw-pro-card h2 { font-size:1.12rem; margin:0 0 .4rem }.aw-pro-card p { color:#584d64; margin:0 0 .7rem }.aw-pro-card a { color:#503184; font-weight:800; display:inline-flex; align-items:center; gap:.4rem; min-height:44px }
.aw-pro-table-wrap { margin:.2rem clamp(1rem,3vw,2rem) 2rem; overflow-x:auto }
.aw-pro-table-wrap table { width:100%; min-width:30rem; border-collapse:collapse; text-align:left }
.aw-pro-table-wrap th,.aw-pro-table-wrap td { padding:.68rem; border-bottom:1px solid #eadff1 }
.aw-pro-table-wrap thead { background:#f4eef9 }.aw-pro-sr { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap }
@media(max-width:720px){.aw-pro-preview { grid-template-columns:minmax(0,1fr) }.aw-pro-side { border-right:0; border-bottom:1px solid #e8e3ee; padding:.9rem 1rem }.aw-pro-brand,.aw-pro-org { margin-bottom:.55rem }.aw-pro-nav { display:flex; flex-wrap:wrap }.aw-pro-switch { justify-content:flex-start }}
`;
