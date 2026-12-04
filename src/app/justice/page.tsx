'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Search, ChevronDown, ChevronUp, Scale, FileText } from 'lucide-react';
import PageHeader from '@/components/PageHeader';

// ============================================================
// TYPES
// ============================================================
type FaqItem = {
 id: string;
 question: string;
 answer: string;
 category: FaqCategory;
 sources?: { label: string; url: string }[];
};

type FaqCategory = 'voile' | 'priere' | 'discrimination' | 'laicite' | 'recours' | 'famille';

type LienUtile = {
 id: string;
 name: string;
 description: string;
 url: string;
 type: 'signalement' | 'juridique' | 'association' | 'officiel';
 emoji: string;
};

// ============================================================
// DONNÉES - FAQ
// ============================================================
const FAQ: FaqItem[] = [
 // Voile
 {
 id: 'voile-travail-prive',
 question: 'Puis-je porter le voile dans le secteur privé ?',
 category: 'voile',
 answer: `Oui, dans le secteur privé, le port du voile est légal et protégé par défaut. Un employeur ne peut l'interdire que par une clause de "neutralité" dans le règlement intérieur, et uniquement si cette restriction est justifiée par la nature du poste (contact direct et régulier avec des clients) et proportionnée à l'objectif visé.

La Cour de Justice de l'Union Européenne (CJUE) et la Cour de Cassation française ont confirmé que l'interdiction du voile ne peut être générale et automatique : elle doit être justifiée au cas par cas.

Si vous avez signé une clause de neutralité, vérifiez qu'elle concerne bien votre poste et qu'elle est proportionnée. En cas de doute, consultez un avocat spécialisé en droit du travail.`,
 sources: [
 { label: 'CJUE - Arrêt Micropole (2017)', url: 'https://curia.europa.eu' },
 { label: 'Cour de Cassation - Soc. 22 nov. 2017', url: 'https://www.legifrance.gouv.fr' },
 ],
 },
 {
 id: 'voile-travail-public',
 question: 'Puis-je porter le voile dans la fonction publique ?',
 category: 'voile',
 answer: `Non. Les agents de la fonction publique (État, collectivités, hôpitaux publics) sont soumis au principe de neutralité religieuse et ne peuvent pas porter de signes religieux ostensibles dans l'exercice de leurs fonctions.

Cette règle s'applique à tous les agents en contact ou non avec le public. Elle découle de la loi du 13 juillet 1983 (article 25) et de la jurisprudence du Conseil d'État.

Exception : les entreprises publiques à caractère commercial (comme La Poste ou SNCF) sont soumises aux mêmes règles que le privé.`,
 sources: [
 { label: 'Loi n°83-634 du 13 juillet 1983', url: 'https://www.legifrance.gouv.fr' },
 { label: 'Circulaire DGT 2013-11', url: 'https://www.legifrance.gouv.fr' },
 ],
 },
 {
 id: 'voile-etudiant',
 question: 'Puis-je porter le voile à l\'université ?',
 category: 'voile',
 answer: `Oui, absolument. La loi du 15 mars 2004 qui interdit les signes religieux ostensibles ne s'applique qu'aux écoles, collèges et lycées publics - pas aux universités.

Les étudiantes à l'université et dans les grandes écoles publiques ont le droit de porter le voile. Un règlement intérieur ne peut pas l'interdire dans l'espace universitaire commun.

En revanche, lors des examens, certaines règles spécifiques peuvent s'appliquer pour la vérification d'identité.`,
 sources: [
 { label: 'Loi n°2004-228 du 15 mars 2004', url: 'https://www.legifrance.gouv.fr' },
 ],
 },
 {
 id: 'voile-client',
 question: 'Peut-on me refuser un service à cause de mon voile ?',
 category: 'voile',
 answer: `Non. Refuser un service (restaurant, commerce, administration) à une personne en raison de sa religion constitue une discrimination religieuse, punie par le Code pénal (art. 225-1 et suivants) jusqu'à 3 ans d'emprisonnement et 45 000€ d'amende.

Si cela vous arrive : notez la date, l'heure, le lieu, le nom de l'établissement et les témoins éventuels. Vous pouvez saisir le Défenseur des Droits ou porter plainte.`,
 sources: [
 { label: 'Code pénal - Art. 225-1 à 225-3', url: 'https://www.legifrance.gouv.fr' },
 { label: 'Défenseur des Droits', url: 'https://www.defenseurdesdroits.fr' },
 ],
 },
 // Prière
 {
 id: 'priere-travail',
 question: 'Ai-je droit à un espace de prière au travail ?',
 category: 'priere',
 answer: `La loi ne crée pas d'obligation pour l'employeur de prévoir un espace de prière. Cependant, rien ne l'interdit non plus.

Dans la pratique : certains employeurs accordent des pauses ou aménagements à titre de tolérance. Le refus catégorique d'une telle demande peut, selon les circonstances, être qualifié de discrimination religieuse.

La négociation directe et courtoise avec votre employeur est la première étape. Plusieurs entreprises (Microsoft, Renault, Orange, etc.) ont mis en place des salles de prière dans leurs locaux.`,
 sources: [
 { label: 'Code du travail - Art. L1132-1', url: 'https://www.legifrance.gouv.fr' },
 ],
 },
 {
 id: 'priere-heure-ramadan',
 question: 'Puis-je demander un aménagement d\'horaires pour la prière ou le Ramadan ?',
 category: 'priere',
 answer: `Vous pouvez en faire la demande, mais l'employeur n'est pas légalement tenu d'accepter si cela perturbe l'organisation du travail.

Cependant, refuser systématiquement toute demande d'aménagement religieux peut constituer une discrimination indirecte. L'employeur doit au moins examiner la demande et justifier son refus.

Pour le Ramadan : vous pouvez demander à décaler vos horaires, à poser des congés, ou à télétravailler si votre poste le permet. La plupart des employeurs de bonne foi accèdent à ces demandes.`,
 },
 // Discrimination
 {
 id: 'discrimination-embauche',
 question: 'Comment prouver une discrimination à l\'embauche ?',
 category: 'discrimination',
 answer: `La discrimination à l'embauche en raison de la religion est interdite par l'article L1132-1 du Code du travail. La preuve est difficile mais pas impossible.

Méthodes de preuve reconnues :
• Le testing (CV avec et sans patronyme/photo, envoyés pour le même poste) : accepté par les tribunaux
• Les témoignages directs ou indirects
• Les statistiques comparatives (si vous pouvez les obtenir)
• Les incohérences dans les justifications de refus

Le Défenseur des Droits peut vous accompagner gratuitement dans la constitution de votre dossier.`,
 sources: [
 { label: 'Code du travail - Art. L1132-1', url: 'https://www.legifrance.gouv.fr' },
 { label: 'Défenseur des Droits', url: 'https://www.defenseurdesdroits.fr' },
 ],
 },
 {
 id: 'islamophobie-media',
 question: 'Comment signaler des propos islamophobes dans les médias ?',
 category: 'discrimination',
 answer: `Choisissez la démarche adaptée au contenu :

1. **Télévision, radio ou replay** : alertez l’Arcom sur le programme concerné. Indiquez la chaîne ou la station, le titre, la date, l’heure et le passage précis. L’Arcom examine le signalement au regard de ses compétences ; il n’entraîne pas automatiquement une sanction.

2. **Article ou autre contenu journalistique** : pour une question de déontologie, le Conseil de déontologie journalistique et de médiation (CDJM) prévoit une saisine gratuite, selon ses critères, dans les trois mois suivant la première publication ou diffusion. Il rend des avis et ne prononce pas de sanction judiciaire.

3. **Contenu public en ligne potentiellement illicite** : utilisez le signalement de la plateforme et, si nécessaire, PHAROS, le portail officiel de la police et de la gendarmerie. Un signalement PHAROS n’est pas un dépôt de plainte.

4. **Discrimination vécue** : le Défenseur des droits peut vous orienter gratuitement au 39 28. En cas de danger immédiat, appelez le 17 ou le 112.

Conservez le lien ou la référence, la date et les passages pertinents, sans repartager le contenu.`,
 sources: [
 { label: 'Arcom : alerter sur un programme', url: 'https://www.arcom.fr/signaler-ou-alerter/programme-publicite' },
 { label: 'CDJM : saisir le conseil', url: 'https://cdjm.org/saisir-le-conseil/' },
 { label: 'PHAROS : signaler un contenu', url: 'https://internet-signalement.gouv.fr/etape/contenu' },
 { label: 'Défenseur des droits : 39 28', url: 'https://www.defenseurdesdroits.fr/antidiscriminationsfr-39-28-494' },
 ],
 },
 // Laïcité
 {
 id: 'laicite-definition',
 question: 'Qu\'est-ce que la laïcité ? À qui s\'applique-t-elle vraiment ?',
 category: 'laicite',
 answer: `La laïcité française est souvent mal comprise. Voici ce qu'elle dit vraiment :

**La laïcité s'applique à l'État, pas aux citoyens.**

Concrètement :
- L'État ne favorise ni ne pénalise aucune religion
- Les agents publics dans l'exercice de leurs fonctions doivent être neutres
- Les citoyens, eux, ont le droit absolu de pratiquer leur religion, de porter des signes religieux dans l'espace public (hors exceptions légales), de se réunir, de prier, etc.

La loi de 1905 (séparation Église-État) garantit la liberté de conscience et le libre exercice du culte. C'est une loi protectrice, pas une loi qui interdit le religieux dans l'espace public.

Les restrictions légales : lycées publics (loi 2004), fonction publique, certains services judiciaires.`,
 sources: [
 { label: 'Loi de séparation des Églises et de l\'État - 9 déc. 1905', url: 'https://www.legifrance.gouv.fr' },
 { label: 'Observatoire de la Laïcité - Guide pratique', url: 'https://www.gouvernement.fr/la-laicite-dans-la-fonction-publique' },
 ],
 },
 // Recours
 {
 id: 'recours-discrimination',
 question: 'Quelles sont mes voies de recours en cas de discrimination ?',
 category: 'recours',
 answer: `**1. Le Défenseur des Droits (gratuit)**
Saisine en ligne ou en courrier. Il instruit votre dossier, peut demander des explications à l'employeur/organisme concerné et émettre des recommandations. Très efficace pour les discriminations emploi et services.

**2. La plainte pénale**
Pour la discrimination (art. 225-1 Code pénal) ou les propos haineux (Loi Pleven). Dépôt de plainte au commissariat ou directement au Parquet. La charge de la preuve est allégée en matière de discrimination.

**3. Prud'hommes (emploi)**
En cas de discrimination au travail, licenciement abusif ou harcèlement discriminatoire. Délai de prescription : 5 ans à compter des faits.

**4. Tribunal administratif**
Pour les décisions prises par des administrations publiques (refus de permis de construire une mosquée, interdiction arbitraire, etc.).

**5. Associations de défense**
Des associations de défense des droits peuvent vous orienter selon votre situation. Pour identifier une permanence adaptée, les point-justice sont gratuits et ouverts à tous.`,
 sources: [
 { label: 'Défenseur des droits : orientation', url: 'https://www.defenseurdesdroits.fr/antidiscriminationsfr-39-28-494' },
 { label: 'Justice.fr : trouver un point-justice', url: 'https://www.justice.fr/actu/point-justice' },
 { label: 'Code pénal - Art. 225-1 à 225-4', url: 'https://www.legifrance.gouv.fr' },
 ],
 },
 // Famille
 {
 id: 'mariage-islam-france',
 question: 'Le mariage islamique est-il reconnu en France ?',
 category: 'famille',
 answer: `Non, le mariage religieux seul n'a aucune valeur juridique en France. Seul le mariage civil célébré en mairie crée des effets légaux (droits successoraux, autorité parentale, protection en cas de séparation).

Le mariage religieux peut être célébré en plus du mariage civil, mais jamais à la place.

Conséquences pratiques si vous n'êtes mariés que religieusement :
- En cas de décès du conjoint : aucun droit à l'héritage automatique
- En cas de séparation : aucune pension alimentaire entre conjoints, pas de partage du patrimoine commun
- Les enfants sont reconnus (si déclarés à la naissance) mais le couple n'a pas de droits l'un envers l'autre

Conseil : si vous avez un mariage religieux sans mariage civil, envisagez au minimum un PACS pour vous protéger mutuellement.`,
 },
];

// ============================================================
// DONNÉES - LIENS UTILES
// ============================================================
const LIENS_UTILES: LienUtile[] = [
 // Signalement
 {
 id: 'arcom',
 name: 'ARCOM - Signalement médias',
 description: 'Alerter sur un passage précis à la télévision, à la radio ou dans un programme en replay.',
 url: 'https://www.arcom.fr/signaler-ou-alerter/programme-publicite',
 type: 'signalement',
 emoji: '',
 },
 {
 id: 'pharos',
 name: 'PHAROS - Signalement Internet',
 description: 'Signaler un contenu public en ligne potentiellement illicite. Ce signalement ne remplace pas un dépôt de plainte.',
 url: 'https://internet-signalement.gouv.fr/etape/contenu',
 type: 'signalement',
 emoji: '',
 },
 {
 id: 'service-public-discrimination',
 name: 'Service-public.fr - Signalement discrimination',
 description: 'Guide officiel pour signaler une discrimination et connaître ses droits. Toutes situations couvertes.',
 url: 'https://www.service-public.fr/particuliers/vosdroits/F19448',
 type: 'signalement',
 emoji: '',
 },
 // Juridique
 {
 id: 'defenseur-droits',
 name: 'Défenseur des Droits',
 description: 'Information et orientation gratuites pour les personnes confrontées à une discrimination, notamment au 39 28.',
 url: 'https://www.defenseurdesdroits.fr/antidiscriminationsfr-39-28-494',
 type: 'juridique',
 emoji: '',
 },
 {
 id: 'aide-juridictionnelle',
 name: 'Aide juridictionnelle',
 description: 'Si vos revenus sont modestes, l\'État prend en charge les frais d\'avocat. Simulateur et demande en ligne.',
 url: 'https://www.service-public.fr/particuliers/vosdroits/F18074',
 type: 'juridique',
 emoji: '',
 },
 {
 id: 'legifrance',
 name: 'Légifrance - Textes de loi',
 description: 'La source officielle pour tous les textes de loi français. Codes du travail, pénal, civil. Gratuit.',
 url: 'https://www.legifrance.gouv.fr',
 type: 'officiel',
 emoji: '',
 },
 // Associations
 {
 id: 'cdjm',
 name: 'CDJM : déontologie des médias',
 description: 'Conditions et formulaire de saisine pour un contenu journalistique précis. Le conseil rend des avis.',
 url: 'https://cdjm.org/saisir-le-conseil/',
 type: 'signalement',
 emoji: '',
 },
 {
 id: 'point-justice',
 name: 'Point-justice : accès au droit',
 description: 'Trouver un point-justice ou appeler le 3039 pour une information et une orientation juridiques gratuites.',
 url: 'https://www.justice.fr/actu/point-justice',
 type: 'juridique',
 emoji: '',
 },
 {
 id: 'laligue-droits',
 name: 'LDH - Ligue des Droits de l\'Homme',
 description: 'Organisation historique de défense des libertés fondamentales. Sections locales dans toute la France.',
 url: 'https://www.ldh-france.org',
 type: 'association',
 emoji: '',
 },
 {
 id: 'gisti',
 name: 'GISTI - Droits des étrangers',
 description: 'Groupe d\'information et de soutien des immigré·es. Droits des étrangers, titre de séjour, naturalisation.',
 url: 'https://www.gisti.org',
 type: 'association',
 emoji: '',
 },
 {
 id: 'cfcm',
 name: 'CFCM - Conseil Français du Culte Musulman',
 description: 'Instance représentative de l\'islam en France. Interlocuteur officiel des pouvoirs publics. Avis, communiqués.',
 url: 'https://www.cfcm-officiel.fr',
 type: 'officiel',
 emoji: '',
 },
 // Officiel
 {
 id: 'service-public-religion',
 name: 'Service-public.fr - Religion et travail',
 description: 'Guide officiel complet sur les droits des salariés en matière de religion : voile, prière, fêtes religieuses.',
 url: 'https://www.service-public.fr/particuliers/vosdroits/F33472',
 type: 'officiel',
 emoji: '',
 },
 {
 id: 'arcom-observatoire',
 name: 'ARCOM - Observatoire diversité',
 description: 'Rapports annuels sur la représentation de la diversité dans les médias audiovisuels français.',
 url: 'https://www.arcom.fr/nos-ressources/etudes-et-donnees/notre-mediatheque/bilan-de-la-representation-de-la-diversite',
 type: 'officiel',
 emoji: '',
 },
];

// ============================================================
// CATÉGORIES FAQ
// ============================================================
const FAQ_CATS: { key: FaqCategory | 'all'; label: string }[] = [
 { key: 'all', label: ' Tout' },
 { key: 'voile', label: ' Voile & Tenue' },
 { key: 'priere', label: ' Prière & Ramadan' },
 { key: 'discrimination', label: ' Discrimination' },
 { key: 'laicite', label: ' Laïcité' },
 { key: 'recours', label: ' Recours' },
 { key: 'famille', label: '‍‍ Famille' },
];

const LIEN_TYPE_LABELS: Record<string, string> = {
 signalement: ' Signalement',
 juridique: ' Juridique',
 association: ' Association',
 officiel: ' Officiel',
};

const LIEN_TYPE_COLORS: Record<string, string> = {
 signalement: '#ef4444',
 juridique: '#7652CA',
 association: '#7652CA',
 officiel: '#3b82f6',
};

type MainTab = 'faq' | 'liens' | 'arcom' | 'ressources';
type LegalResource = { id: string; name?: string; title?: string; description?: string; city?: string; serviceArea?: string; accessConditions?: string; sourceUrl?: string; website?: string; type?: string; justiceSubtype?: string };

// Supported formatting is deliberately limited to paired strong text, paragraphs
// and plain numbered/bulleted lists. CMS text is never interpreted as HTML.
function inlineStrong(value: string) {
 return value.split(/(\*\*[^*\n]+\*\*)/g).map((part, index) =>
  index % 2 === 1 ? <strong key={index}>{part.slice(2, -2)}</strong> : part
 );
}

type AnswerBlock = { type: 'paragraph'; lines: string[] } |
 { type: 'ordered' | 'bullet'; items: { text: string; value?: number }[] };

function answerBlocks(answer: string) {
 const blocks: AnswerBlock[] = [];
 let separated = false;
 for (const raw of answer.split(/\r?\n/)) {
  const line = raw.trim();
  if (!line) { separated = true; continue; }
  const last = blocks.at(-1);
  const numbered = /^(\d+)\.\s+(.+)$/.exec(line);
  const bullet = /^[•-]\s+(.+)$/.exec(line);
  if (numbered || bullet) {
   const type = numbered ? 'ordered' : 'bullet';
   const item = numbered ? { text: numbered[2], value: Number(numbered[1]) } : { text: bullet![1] };
   if (last?.type === type) last.items.push(item);
   else blocks.push({ type, items: [item] });
  } else if (last?.type === 'paragraph' && !separated) {
   last.lines.push(line);
  } else {
   blocks.push({ type: 'paragraph', lines: [line] });
  }
  separated = false;
 }
 return blocks;
}

function FormattedAnswer({ answer }: { answer: string }) {
 const style = { fontSize: '.88rem', color: 'var(--text-secondary)', lineHeight: 1.65 };
 return (
  <div style={{ ...style, display: 'grid', gap: '.72rem' }}>
   {answerBlocks(answer).map((block, index) => {
    if (block.type === 'paragraph') return <p key={index} style={{ margin: 0, whiteSpace: 'pre-line' }}>{block.lines.map((line, i) => <span key={i}>{i > 0 ? '\n' : ''}{inlineStrong(line)}</span>)}</p>;
    const List = block.type === 'ordered' ? 'ol' : 'ul';
    return <List key={index} style={{ margin: 0, paddingInlineStart: '1.4rem', listStyleType: block.type === 'ordered' ? 'decimal' : 'disc' }}>
     {block.items.map((item, i) => <li key={i} value={item.value} style={{ marginBlockEnd: i < block.items.length - 1 ? '.4rem' : 0 }}>{inlineStrong(item.text)}</li>)}
    </List>;
   })}
  </div>
 );
}

export default function JusticePage() {
 const [mainTab, setMainTab] = useState<MainTab>('faq');
 const [faqCat, setFaqCat] = useState<FaqCategory | 'all'>('all');
 const [search, setSearch] = useState('');
 const [openFaq, setOpenFaq] = useState<string | null>(null);
 const [lienType, setLienType] = useState<string>('all');
 const [legalResources, setLegalResources] = useState<LegalResource[]>([]);
 useEffect(() => { fetch('/api/justice', { cache: 'no-store' }).then(response => response.ok ? response.json() : []).then(data => setLegalResources(Array.isArray(data) ? data : [])).catch(() => setLegalResources([])); }, []);

 const filteredFaq = FAQ.filter(f => {
 const q = search.toLowerCase();
 return (faqCat === 'all' || f.category === faqCat) &&
 (!q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q));
 });

 const filteredLiens = LIENS_UTILES.filter(l => {
 const q = search.toLowerCase();
 return (lienType === 'all' || l.type === lienType) &&
 (!q || l.name.toLowerCase().includes(q) || l.description.toLowerCase().includes(q));
 });

 return (
 <>
 <PageHeader title="Justice & Droits" titleAr="عَدْل" description="Connaître ses droits en France en tant que musulman·e. FAQ claire, liens de signalement et ressources juridiques." />
 <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1000px' }}>

 <section aria-label="Démarches rapides" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
 {[
  { id: 'signaler', title: 'Signaler un contenu dans les médias', description: 'Arcom, PHAROS ou CDJM : trouvez le bon interlocuteur selon le contenu.', image: '/images/justice/signaler-contenu-medias.webp', accent: '#6f43bf', wash: '#f5efff', button: 'Voir les démarches', tab: 'arcom' as const },
  { id: 'aide', title: 'Trouver une aide juridique', description: 'Repérez une permanence, un point-justice ou une structure près de chez vous.', image: '/images/justice/trouver-acces-droit.webp', accent: '#302250', wash: '#f2eef8', button: 'Voir les ressources', tab: 'ressources' as const },
 ].map(card => (
  <article key={card.id} style={{ border: '1px solid #e7def4', borderRadius: '1rem', overflow: 'hidden', backgroundColor: 'white', display: 'flex', flexDirection: 'column' }}>
   <div aria-hidden="true" style={{ backgroundColor: card.wash, backgroundImage: `url("${card.image}")`, backgroundSize: 'cover', backgroundPosition: 'center', aspectRatio: '5 / 2' }} />
   <div style={{ padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flex: 1 }}>
    <h2 style={{ color: '#231735', fontSize: '1.05rem', margin: 0 }}>{card.title}</h2>
    <p style={{ color: '#534865', fontSize: '.86rem', lineHeight: 1.5, margin: '.45rem 0 .85rem', flex: 1 }}>{card.description}</p>
    <button type="button" onClick={() => { setMainTab(card.tab); setSearch(''); }} style={{ background: card.accent, color: '#fff', border: 0, borderRadius: 999, padding: '.62rem .95rem', fontWeight: 700, cursor: 'pointer' }}>{card.button}</button>
   </div>
  </article>
 ))}
 </section>

 {/* Tabs principaux */}
 <div style={{ display: 'flex', gap: '0', marginBottom: '1.5rem', borderBottom: '2px solid var(--border-color)' }}>
 {([
 { key: 'faq' as MainTab, label: ` FAQ (${FAQ.length} questions)` },
 { key: 'liens' as MainTab, label: ` Liens utiles (${LIENS_UTILES.length})` },
 { key: 'ressources' as MainTab, label: ` Ressources (${legalResources.length})` },
 { key: 'arcom' as MainTab, label: ' Signalement ARCOM' },
 ]).map(t => (
 <button key={t.key} onClick={() => { setMainTab(t.key); setSearch(''); }}
 style={{
 padding: '0.75rem 1.25rem', border: 'none',
 borderBottom: mainTab === t.key ? '2px solid #7652CA' : '2px solid transparent',
 backgroundColor: 'transparent',
 color: mainTab === t.key ? '#7652CA' : 'var(--text-secondary)',
 fontWeight: mainTab === t.key ? 700 : 400,
 fontSize: '0.88rem', cursor: 'pointer', marginBottom: '-2px', whiteSpace: 'nowrap', transition: 'all 0.15s',
 }}>
 {t.label}
 </button>
 ))}
 </div>

 {/* Recherche */}
 {mainTab !== 'arcom' && (
 <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
 <Search size={18} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
 <input type="text" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)}
 style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }} />
 </div>
 )}

 {/* ─── FAQ ─── */}
 {mainTab === 'faq' && (
 <>
 {/* Filtres catégories */}
 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
 {FAQ_CATS.map(cat => {
 const isActive = faqCat === cat.key;
 return (
 <button key={cat.key} onClick={() => setFaqCat(cat.key)}
 style={{ padding: '0.4rem 0.9rem', borderRadius: '999px', border: isActive ? '2px solid #7652CA' : '1.5px solid var(--border-color)', backgroundColor: isActive ? '#7652CA' : 'white', color: isActive ? 'white' : 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: isActive ? 700 : 400, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s' }}>
 {cat.label}
 </button>
 );
 })}
 </div>

 <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
 {filteredFaq.map(f => {
 const isOpen = openFaq === f.id;
 return (
 <div key={f.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
 <button
 onClick={() => setOpenFaq(isOpen ? null : f.id)}
 style={{ width: '100%', padding: '1.25rem', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
 <div style={{ flex: 1 }}>
 <span style={{ display: 'inline-block', backgroundColor: '#f3f0ff', color: '#7652CA', padding: '0.1rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700, marginBottom: '0.4rem' }}>
 {FAQ_CATS.find(c => c.key === f.category)?.label ?? f.category}
 </span>
 <p style={{ fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4, margin: 0, color: 'var(--text-primary)' }}>{inlineStrong(f.question)}</p>
 </div>
 <div style={{ flexShrink: 0, color: '#7652CA', marginTop: '0.25rem' }}>
 {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
 </div>
 </button>

 {isOpen && (
 <div style={{ padding: '0 1.25rem 1.25rem', borderTop: '1px solid var(--border-color)' }}>
 <div style={{ paddingTop: '1rem' }}>
 <FormattedAnswer answer={f.answer} />
 </div>

 {f.sources && f.sources.length > 0 && (
 <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border-color)' }}>
 <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.4rem' }}> Sources :</p>
 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
 {f.sources.map(s => (
 <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer"
 style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: '#7652CA', backgroundColor: '#f3f0ff', padding: '0.2rem 0.6rem', borderRadius: '4px', textDecoration: 'none' }}>
 {s.label} <ExternalLink size={10} />
 </a>
 ))}
 </div>
 </div>
 )}
 </div>
 )}
 </div>
 );
 })}
 </div>

 {filteredFaq.length === 0 && (
 <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
 <Scale size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
 <p>Aucune question pour ces filtres.</p>
 </div>
 )}
 </>
 )}

 {/* ─── LIENS UTILES ─── */}
 {mainTab === 'liens' && (
 <>
 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
 {[
 { key: 'all', label: ' Tout' },
 { key: 'signalement', label: ' Signalement' },
 { key: 'juridique', label: ' Juridique' },
 { key: 'association', label: ' Associations' },
 { key: 'officiel', label: ' Officiel' },
 ].map(t => {
 const color = t.key !== 'all' ? LIEN_TYPE_COLORS[t.key] : '#7652CA';
 const isActive = lienType === t.key;
 return (
 <button key={t.key} onClick={() => setLienType(t.key)}
 style={{ padding: '0.4rem 0.9rem', borderRadius: '999px', border: isActive ? `2px solid ${color}` : '1.5px solid var(--border-color)', backgroundColor: isActive ? color : 'white', color: isActive ? 'white' : 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: isActive ? 700 : 400, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s' }}>
 {t.label}
 </button>
 );
 })}
 </div>

 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
 {filteredLiens.map(l => {
 const color = LIEN_TYPE_COLORS[l.type];
 return (
 <div key={l.id} className="card" style={{ padding: '1.25rem' }}>
 <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem', marginBottom: '0.75rem' }}>
 <div style={{ fontSize: '1.75rem', lineHeight: 1, flexShrink: 0 }}>{l.emoji}</div>
 <div>
 <span style={{ display: 'inline-block', backgroundColor: color + '18', color: color, padding: '0.1rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700, marginBottom: '0.3rem' }}>
 {LIEN_TYPE_LABELS[l.type]}
 </span>
 <h3 style={{ fontSize: '0.95rem', fontWeight: 700, lineHeight: 1.3, margin: 0 }}>{l.name}</h3>
 </div>
 </div>
 <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: '1rem' }}>{inlineStrong(l.description)}</p>
 <a href={l.url} target="_blank" rel="noopener noreferrer"
 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: color, fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none' }}>
 Accéder <ExternalLink size={12} />
 </a>
 </div>
 );
 })}
 </div>
 </>
 )}

 {/* ─── GUIDE SIGNALEMENT ARCOM ─── */}
 {mainTab === 'ressources' && (
 <section aria-label="Ressources juridiques référencées">
 <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1rem' }}>Répertoire de structures et permanences référencées à partir de leurs informations officielles. Ces fiches ne constituent pas un conseil juridique.</p>
 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
 {legalResources.filter(item => { const query = search.toLocaleLowerCase('fr-FR'); return !query || `${item.name || item.title || ''} ${item.description || ''} ${item.city || ''} ${item.serviceArea || ''}`.toLocaleLowerCase('fr-FR').includes(query); }).map(item => (
 <article key={item.id} className="card" data-item-id={item.id} style={{ padding: '1.25rem' }}>
 <h2 style={{ fontSize: '1rem', margin: '0 0 .5rem' }}>{item.name || item.title || 'Ressource juridique'}</h2>
 <p style={{ color: 'var(--text-secondary)', lineHeight: 1.55 }}>{item.description ? inlineStrong(item.description) : null}</p>
 <p style={{ fontSize: '.85rem' }}>{[item.city, item.serviceArea, item.accessConditions].filter(Boolean).join(' · ')}</p>
 {(item.sourceUrl || item.website) && <a href={String(item.sourceUrl || item.website)} target="_blank" rel="noopener noreferrer" style={{ color: '#7652CA', fontWeight: 600 }}>Consulter la source officielle <ExternalLink size={12} /></a>}
 </article>
 ))}
 </div>
 {legalResources.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>Aucune ressource vérifiée n’est encore publiée dans cette rubrique.</p>}
 </section>
 )}

 {/* ─── GUIDE SIGNALEMENT ARCOM ─── */}
 {mainTab === 'arcom' && (
 <div>
 <div style={{ marginBottom: '1.5rem', padding: '1.25rem', backgroundColor: 'rgba(139,92,246,0.06)', borderRadius: '0.75rem', border: '1px solid rgba(139,92,246,0.2)' }}>
 <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}> Pourquoi signaler à l'ARCOM ?</h2>
 <p style={{ fontSize: '0.87rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
 L’Arcom peut examiner un passage diffusé à la télévision, à la radio ou sur un service audiovisuel à la demande. Décrivez le passage, son contexte et le motif de votre alerte. Un signalement n’annonce ni ne garantit une sanction.
 <br /><br />
 Pour un article de presse, un contenu sur les réseaux sociaux ou une discrimination vécue, utilisez le canal indiqué plus bas.
 </p>
 </div>

 <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Comment signaler en 3 étapes</h2>

 <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
 {[
 {
 step: '1',
 title: 'Notez les informations précises',
 content: 'Chaîne ou radio, date et heure de diffusion, nom de l\'émission, et citations exactes des propos tenus. Une capture vidéo ou un enregistrement renforce votre dossier.',
 color: '#ef4444',
 },
 {
 step: '2',
 title: 'Remplissez le formulaire ARCOM',
 content: 'Ouvrez le formulaire officiel ci-dessous. Indiquez le passage concerné, l’heure de diffusion et le motif de votre alerte.',
 color: '#f59e0b',
 url: 'https://www.arcom.fr/signaler-ou-alerter/programme-publicite',
 },
 {
 step: '3',
 title: 'Conservez les références',
 content: 'Gardez le lien ou les références du programme et gardez une copie de votre signalement si vous en disposez.',
 color: '#c9b6ec',
 },
 ].map(s => (
 <div key={s.step} className="card" style={{ padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
 <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: s.color, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', flexShrink: 0 }}>
 {s.step}
 </div>
 <div style={{ flex: 1 }}>
 <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.4rem' }}>{s.title}</h3>
 <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{inlineStrong(s.content)}</p>
 {s.url && (
 <a href={s.url} target="_blank" rel="noopener noreferrer"
 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.75rem', backgroundColor: s.color, color: 'white', padding: '0.45rem 1rem', borderRadius: '0.5rem', fontSize: '0.82rem', fontWeight: 700, textDecoration: 'none' }}>
 Ouvrir le formulaire Arcom <ExternalLink size={12} />
 </a>
 )}
 </div>
 </div>
 ))}
 </div>

 <div style={{ padding: '1.25rem', backgroundColor: '#f9fafb', borderRadius: '0.75rem', marginBottom: '1.5rem' }}>
 <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem' }}> Autres types de signalement</h3>
 <p style={{ margin: '0 0 .75rem', fontSize: '.8rem', color: 'var(--text-secondary)' }}>En cas de danger immédiat, appelez le <a href="tel:17">17</a> ou le <a href="tel:112">112</a>.</p>
 <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
 {[
 { label: 'Propos haineux sur internet', url: 'https://internet-signalement.gouv.fr/etape/contenu', desc: 'Plateforme PHAROS (Police nationale)' },
 { label: 'Discrimination vécue', url: 'https://www.defenseurdesdroits.fr/antidiscriminationsfr-39-28-494', desc: 'Défenseur des droits : orientation gratuite au 39 28' },
 { label: 'Question de déontologie journalistique', url: 'https://cdjm.org/saisir-le-conseil/', desc: 'CDJM : conditions et formulaire de saisine' },
 { label: 'Plainte pénale', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1435', desc: 'Service-public.fr - Guide dépôt de plainte' },
 ].map(item => (
 <div key={item.url} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
 <div>
 <p style={{ fontWeight: 600, fontSize: '0.88rem', margin: 0 }}>{item.label}</p>
 <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.1rem 0 0' }}>{item.desc}</p>
 </div>
 <a href={item.url} target="_blank" rel="noopener noreferrer"
 style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#7652CA', fontSize: '0.8rem', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
 Accéder <ExternalLink size={11} />
 </a>
 </div>
 ))}
 </div>
 </div>

 <div style={{ padding: '1.25rem', backgroundColor: 'rgba(239,68,68,0.04)', borderRadius: '0.75rem', border: '1px solid rgba(239,68,68,0.15)', textAlign: 'center' }}>
 <FileText size={24} color="#ef4444" style={{ margin: '0 auto 0.75rem' }} />
 <h3 style={{ fontWeight: 700, marginBottom: '0.4rem', fontSize: '0.95rem' }}>Signalement ARCOM - Accès direct</h3>
 <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
 Gardez ce lien en favoris pour signaler rapidement la prochaine fois.
 </p>
 <a href="https://www.arcom.fr/signaler-ou-alerter/programme-publicite" target="_blank" rel="noopener noreferrer"
 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', backgroundColor: '#ef4444', color: 'white', padding: '0.65rem 1.5rem', borderRadius: '0.5rem', fontSize: '0.9rem', fontWeight: 700, textDecoration: 'none' }}>
 Signaler à l'ARCOM <ExternalLink size={14} />
 </a>
 </div>
 </div>
 )}

 {/* CTA bas */}
 <div style={{ marginTop: '3rem', padding: '2rem', borderRadius: '1rem', backgroundColor: 'rgba(139,92,246,0.05)', border: '1px solid rgba(139,92,246,0.2)', textAlign: 'center' }}>
 <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Vous avez une question juridique non couverte ?</h3>
 <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
 Proposez une question à ajouter dans la FAQ ou prenez contact avec un avocat de confiance.
 </p>
 <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
 <Link href="/contact?type=question-juridique" className="btn btn-primary" style={{ backgroundColor: '#7652CA', borderColor: '#7652CA', textDecoration: 'none' }}>
 Proposer une question
 </Link>
 <a href="https://www.defenseurdesdroits.fr" target="_blank" rel="noopener noreferrer" className="btn btn-outline"
 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}>
 Défenseur des droits <ExternalLink size={13} />
 </a>
 </div>
 </div>
 </div>
 </>
 );
}
