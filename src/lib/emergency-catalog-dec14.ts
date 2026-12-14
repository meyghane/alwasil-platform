// Temporary selection: previously public records revalidated on 2026-12-14.
import type { PublicListingDetail } from './public-listing-details';
import previousPaths from '../data/emergency-sitemap-dec14.json';

export type EmergencySection = 'event' | 'solidarity' | 'library' | 'institute' | 'mosque' | 'pool';
type Entry = { kind?: EmergencySection; id: string; slug: string; title: string; city: string; department: string; description: string; address: string; location: string; organizer: string; source: string; registration: string; date: string; end: string; price: string; timeStart?: string; timeEnd?: string };
const selection: Entry[] = [
  {
    "id": "e4ea99fb-babf-4e80-bed8-75bcd326fc3d",
    "slug": "alif-festival-du-court-metrage-de-la-grande-mosquee-de-paris",
    "title": "ALIF’Festival du court métrage",
    "city": "Paris",
    "department": "75",
    "description": "Première édition du festival de courts métrages de la Grande Mosquée de Paris, organisée à l’occasion de son centenaire. Le programme et la billetterie sont accessibles sur le site officiel.",
    "address": "1-3 avenue Gabriel, 75008 Paris",
    "location": "Théâtre de la Concorde",
    "organizer": "Grande Mosquée de Paris",
    "source": "https://alif-festival.com/",
    "registration": "https://alif-festival.com/programme",
    "date": "2026-12-17",
    "end": "2026-12-19",
    "price": "Gratuit sur réservation selon la séance"
  },
  {
    "id": "96b13366-9735-4f70-bd9d-b4e72a333dcb",
    "slug": "vive-la-langue-arabe-conference-et-initiation-a-tourcoing",
    "title": "Vive la langue arabe !",
    "city": "Tourcoing",
    "department": "59",
    "description": "L’Institut du monde arabe à Tourcoing propose une conférence et un cours d’initiation avec Tarek Abouelgamal, à l’occasion de la Journée mondiale de la langue arabe.",
    "address": "9 rue Gabriel Péri, 59200 Tourcoing",
    "location": "Institut du monde arabe-Tourcoing",
    "organizer": "Institut du monde arabe-Tourcoing",
    "source": "https://www.ima-tourcoing.fr/",
    "registration": "https://www.ima-tourcoing.fr/institut-monde-arabe-tourcoing/conference-cours-dinitiation-vive-la-langue-arabe/",
    "date": "2026-12-19",
    "end": "2026-12-19",
    "price": ""
  },
  {
    "id": "d4b75c79-0708-49e6-9294-6a1ef41f43f3",
    "slug": "soutenir-l-ecole-louqman-a-nanterre",
    "title": "Soutenir l’école Louqman à Nanterre",
    "city": "Nanterre",
    "department": "92",
    "description": "Le Collectif IDEAL recueille des dons pour acquérir les locaux de l’école Louqman, dont les frais d’acquisition. Le montant actualisé et les conditions sont disponibles sur le formulaire officiel.",
    "address": "",
    "location": "",
    "organizer": "Collectif IDEAL",
    "source": "https://www.helloasso.com/associations/ideal/collectes/achat-des-locaux",
    "registration": "https://www.helloasso.com/associations/ideal/collectes/achat-des-locaux",
    "date": "",
    "end": "2026-12-31",
    "price": ""
  },
  {
    "id": "8cafc39a-54b3-4f3a-ad7f-7dff12bd827d",
    "slug": "future-mosquee-de-pontault-combault-acquisition-du-terrain",
    "title": "Future mosquée de Pontault-Combault : acquisition du terrain",
    "city": "Pontault-Combault",
    "department": "77",
    "description": "L’Association culturelle musulmane de Pontault-Combault présente l’acquisition du terrain de sa future mosquée. Elle indique une échéance au 15 décembre pour le solde de cette phase. Le site de l’association explique le projet et les modalités de don.",
    "address": "",
    "location": "",
    "organizer": "Association culturelle musulmane de Pontault-Combault",
    "source": "https://www.acmpc.fr/projet/",
    "registration": "https://www.acmpc.fr/faire-un-don/",
    "date": "",
    "end": "2026-12-15",
    "price": ""
  },
  {
    "kind": "event",
    "id": "dc84b17c-45f9-456f-8f35-24c8d241bb63",
    "slug": "assise-entre-femmes-a-la-mosquee-de-massy",
    "title": "Assise entre femmes à la mosquée de Massy",
    "city": "Massy",
    "department": "91",
    "description": "Cette rencontre de la commission jeunesse s’adresse aux femmes de 15 à 30 ans. La mosquée est le point de contact pour les modalités d’accès.",
    "address": "123 avenue de Paris, 91300 Massy",
    "location": "Mosquée de Massy",
    "organizer": "Commission jeunesse de la mosquée de Massy",
    "source": "https://www.mosquee-massy.fr/contact",
    "registration": "https://www.mosquee-massy.fr/contact",
    "date": "2026-12-16",
    "end": "2026-12-16",
    "timeStart": "18:45",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "event",
    "id": "d9071386-1685-4d7c-a508-2a41230fa058",
    "slug": "les-epreuves-a-la-lumiere-du-coran-et-des-recits-prophetiques-a-bagnolet",
    "title": "Les épreuves à la lumière du Coran et des récits prophétiques",
    "city": "Bagnolet",
    "department": "93",
    "description": "Une conférence en français sur les enseignements des récits prophétiques face aux épreuves, réservée aux femmes dès 16 ans. Le numéro de rue n’est pas indiqué par l’organisateur.",
    "address": "Rue Charles Delescluze, 93170 Bagnolet",
    "location": "Le Kouttâb",
    "organizer": "Le Kouttâb / ECLAT",
    "source": "https://www.lekouttab.fr/evenement/19-12-les-epreuves-a-la-lumiere-du-quran-et-des-recits-prophetiques-t/",
    "registration": "https://www.lekouttab.fr/evenement/19-12-les-epreuves-a-la-lumiere-du-quran-et-des-recits-prophetiques-t/",
    "date": "2026-12-19",
    "end": "2026-12-19",
    "timeStart": "14:00",
    "timeEnd": "17:00",
    "price": "Dès 1 €"
  },
  {
    "kind": "event",
    "id": "2920e024-2e54-4b28-8f9d-4ba3c22c0e89",
    "slug": "la-question-palestinienne-au-regard-de-l-histoire-a-massy",
    "title": "La question palestinienne au regard de l’histoire",
    "city": "Massy",
    "department": "91",
    "description": "Projection du documentaire La Terre parle arabe, de Maryse Gargour, puis échanges avec Adam Mitelberg-Baak et Ahmed Ibrahim.",
    "address": "123 avenue de Paris, 91300 Massy",
    "location": "Mosquée de Massy",
    "organizer": "Mosquée de Massy, AJIC et SERIC",
    "source": "https://t.me/mosqueemassy/737",
    "registration": "https://t.me/mosqueemassy/737",
    "date": "2026-12-20",
    "end": "2026-12-20",
    "timeStart": "15:00",
    "timeEnd": "18:00",
    "price": ""
  },
  {
    "kind": "event",
    "id": "26b56fa3-d70e-4e66-bbfb-97eb7ba5078f",
    "slug": "maraude-benevole-avec-sahbi-mon-ami-a-lyon-le-19-decembre",
    "title": "Maraude bénévole avec Sahbi Mon Ami",
    "city": "Lyon",
    "department": "69",
    "description": "Mission pour bénévoles majeurs auprès de personnes sans abri. Après inscription, suis les consignes de l’association pour l’heure et le rendez-vous.",
    "address": "",
    "location": "",
    "organizer": "Association Sahbi Mon Ami",
    "source": "https://www.jeveuxaider.gouv.fr/missions-benevolat/122812/benevolat-sahbi-mon-ami",
    "registration": "https://www.jeveuxaider.gouv.fr/missions-benevolat/122812/benevolat-sahbi-mon-ami",
    "date": "2026-12-19",
    "end": "2026-12-19",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "event",
    "id": "01ad8e07-2233-4cfe-8061-2cc20328c554",
    "slug": "avicenne-dialectique-et-theologie-du-kalam-a-paris",
    "title": "Avicenne : dialectique et théologie du kalām",
    "city": "Paris",
    "department": "75",
    "description": "Dans le cycle Falsafa, Fouad Mlih présente le dialogue entre la dialectique d’Aristote et la théologie islamique chez Avicenne.",
    "address": "1 rue des Fossés Saint-Bernard, 75005 Paris",
    "location": "Institut du monde arabe",
    "organizer": "Institut du monde arabe",
    "source": "https://www.imarabe.org/fr/falsafa-les-rdv-philosophie-arabe",
    "registration": "https://billetterie.imarabe.org/selection/event/date?productId=10230107017828",
    "date": "2027-01-05",
    "end": "2027-01-05",
    "timeStart": "19:00",
    "timeEnd": "",
    "price": "Gratuit sur réservation"
  },
  {
    "kind": "event",
    "id": "a04c1adc-3e23-47a3-b278-6fb27cad7ad5",
    "slug": "avicenne-et-le-canon-de-la-medecine-conference-a-paris",
    "title": "Avicenne et le Canon de la médecine",
    "city": "Paris",
    "department": "75",
    "description": "Une rencontre du cycle Falsafa consacrée au Canon de la médecine d’Avicenne et à son rôle dans l’histoire de la médecine.",
    "address": "1 rue des Fossés Saint-Bernard, 75005 Paris",
    "location": "Institut du monde arabe",
    "organizer": "Institut du monde arabe",
    "source": "https://www.imarabe.org/fr/falsafa-les-rdv-philosophie-arabe",
    "registration": "https://billetterie.imarabe.org/selection/event/date?productId=10230107017828",
    "date": "2027-02-02",
    "end": "2027-02-02",
    "timeStart": "19:00",
    "timeEnd": "",
    "price": "Gratuit sur réservation"
  },
  {
    "kind": "solidarity",
    "id": "08ab82ad-d7c6-47f9-9061-4470bfe288be",
    "slug": "construction-de-la-mosquee-de-tours-nord",
    "title": "Construction de la mosquée de Tours Nord",
    "city": "Tours",
    "department": "37",
    "description": "L’Association Tolérance et Partage collecte pour construire la future mosquée de Tours Nord. Le formulaire officiel détaille le projet et les modalités de contribution.",
    "address": "",
    "location": "",
    "organizer": "Association Tolérance et Partage",
    "source": "https://www.helloasso.com/associations/association-tolerance-et-partage/collectes/appel-aux-dons-pour-la-construction-de-votre-mosquee-a-tours-nord",
    "registration": "https://www.helloasso.com/associations/association-tolerance-et-partage/collectes/appel-aux-dons-pour-la-construction-de-votre-mosquee-a-tours-nord",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "solidarity",
    "id": "5bfb5da5-ec89-4d13-ac8b-ac98444e3b1c",
    "slug": "fonds-pour-l-eau-puits-et-forages",
    "title": "Fonds pour l’eau : puits et forages",
    "city": "International",
    "department": "",
    "description": "Muslim Hands France finance des puits, des forages et d’autres aménagements pour l’accès à l’eau potable et à l’assainissement.",
    "address": "",
    "location": "",
    "organizer": "Muslim Hands France",
    "source": "https://muslimhands.fr/faire-un-don/eau-potable/fonds-pour-leau",
    "registration": "https://muslimhands.fr/faire-un-don/eau-potable/fonds-pour-leau",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "solidarity",
    "id": "5c029058-1c41-477e-8af9-e0b195f66c6e",
    "slug": "urgence-hiver-2026-2027-kits-et-aide-contre-le-froid",
    "title": "Urgence hiver : kits et aide contre le froid",
    "city": "International",
    "department": "",
    "description": "Human Appeal France collecte pour distribuer de l’aide hivernale aux familles vulnérables. Le site de l’association détaille les dons et leur utilisation.",
    "address": "",
    "location": "",
    "organizer": "Human Appeal France",
    "source": "https://humanappeal.fr/appels-aux-dons/hiver",
    "registration": "https://humanappeal.fr/appels-aux-dons/hiver",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "library",
    "id": "6ce241cb-688c-431f-8fb0-c07ad5e41864",
    "slug": "librairie-le-savoir-corbeil-essonnes",
    "title": "Librairie Le Savoir",
    "city": "Corbeil-Essonnes",
    "department": "91",
    "description": "La librairie propose notamment des Corans, des ouvrages de sciences islamiques et des livres pour enfants. Le retrait des commandes en boutique est indiqué sur le site.",
    "address": "1–5 avenue Paul Maintenant, 91100 Corbeil-Essonnes",
    "location": "",
    "organizer": "Librairie Le Savoir",
    "source": "https://www.librairie-le-savoir.com/faq",
    "registration": "https://www.librairie-le-savoir.com/",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "library",
    "id": "8a202181-c385-45af-8260-f25bbac458b4",
    "slug": "maktaba-rahma-choisy-le-roi",
    "title": "Maktaba Rahma",
    "city": "Choisy-le-Roi",
    "department": "94",
    "description": "Librairie à proximité du RER C, référencée dans le service public Acceslibre. Consulte la fiche d’accessibilité avant de te déplacer.",
    "address": "1 rue Jean Jaurès, 94600 Choisy-le-Roi",
    "location": "",
    "organizer": "Maktaba Rahma",
    "source": "https://acceslibre.beta.gouv.fr/app/94-choisy-le-roi/a/librairie/erp/maktaba-rahma/",
    "registration": "https://acceslibre.beta.gouv.fr/app/94-choisy-le-roi/a/librairie/erp/maktaba-rahma/",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "mosque",
    "id": "ecd5e689-e6ba-4757-a2ad-e9b34b498b09",
    "slug": "mosquee-de-massy",
    "title": "Mosquée de Massy",
    "city": "Massy",
    "department": "91",
    "description": "Lieu de prière au 123 avenue de Paris. L’association Convergence propose également des cours d’arabe pour adultes et enfants dès 6 ans.",
    "address": "123 avenue de Paris, 91300 Massy",
    "location": "",
    "organizer": "Mosquée de Massy",
    "source": "https://www.mosquee-massy.fr/contact",
    "registration": "https://www.mosquee-massy.fr/convergence",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "mosque",
    "id": "778b6502-d519-4634-9511-fca22b96a321",
    "slug": "mosquee-as-salam-de-toulouse",
    "title": "Mosquée As-Salam de Toulouse",
    "city": "Toulouse",
    "department": "31",
    "description": "La mosquée accueille les cinq prières quotidiennes et propose des cours, notamment d’arabe et de Coran. Les informations d’inscription figurent dans son programme.",
    "address": "1 impasse de Londres, 31100 Toulouse",
    "location": "",
    "organizer": "Association Musulmane de Toulouse",
    "source": "https://mosquee-as-salam-toulouse.fr/contact/",
    "registration": "https://mosquee-as-salam-toulouse.fr/cours-conferences/",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  },
  {
    "kind": "institute",
    "id": "4911c6af-48e6-4ca1-aedb-f0bfb29eec00",
    "slug": "institut-lumiere-sur-lumiere",
    "title": "Institut Lumière sur Lumière",
    "city": "Verviers, Belgique",
    "department": "",
    "description": "L’institut propose des cours en ligne pour enfants, adolescents et adultes, avec séances sur Zoom et replays. Il présente aussi des voyages éducatifs.",
    "address": "",
    "location": "",
    "organizer": "Lumière sur Lumière",
    "source": "https://lumieresurlumiere.be/",
    "registration": "https://lumieresurlumiere.be/",
    "date": "",
    "end": "2026-12-31",
    "timeStart": "",
    "timeEnd": "",
    "price": ""
  }
];
const parisDay = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export function isCatalogQuotaError(error: unknown): boolean {
  for (let cursor = error, depth = 0; cursor && depth < 5; depth++) {
    if (!(cursor instanceof Error)) return false;
    if (/HTTP status 402/i.test(cursor.message) && /exceeded the quota/i.test(cursor.message)) return true;
    cursor = cursor.cause;
  }
  return false;
}

const section = (row: Entry): EmergencySection => row.kind ?? (row.date ? 'event' : 'solidarity');
const rubric = {
  event: ['/events','Événements','Événement','Programme et inscription'],
  solidarity: ['/solidarity','Solidarité','Cagnotte','Voir la collecte officielle'],
  library: ['/librairies','Librairies','Librairie','Voir la source'],
  institute: ['/education','Apprentissage','Institut','Voir le programme'],
  mosque: ['/lieux-priere','Lieux de prière','Mosquée','Voir les cours'],
  pool: ['/piscines','Piscines','Piscine','Consulter le studio'],
} as const;
export function emergencyListings(category?: EmergencySection): PublicListingDetail[] {
  return selection.filter(row => row.end >= parisDay() && (!category || category === section(row) || (category === 'institute' && section(row) === 'mosque'))).map(({date,end,kind,...row}) => {
    const key = kind ?? (date ? 'event' : 'solidarity');
    const [categoryPath, categoryLabel, categorySingular, actionLabel] = rubric[key];
    return { ...row, path: `/fiches/${row.id}/${row.slug}`, hours: '', timeStart: row.timeStart ?? '', timeEnd: row.timeEnd ?? '',
      category: key === 'mosque' || key === 'pool' ? 'institute' : key,
      categoryPath, categoryLabel, categorySingular, actionLabel,
      eventFormat: date ? 'presentiel' : undefined,
      date: date || undefined, endDate: date ? end : undefined,
      updatedAt: null, lastVerifiedAt: null,
    };
  });
}
export function emergencyPools() {
  if (parisDay() >= '2027-01-01') return [];
  const description = 'Aquafitness, aquabiking et aquaboxing. Le gestionnaire accepte le burkini dans ses cours ; vérifier les créneaux et réserver auprès du studio.';
  return [
    { title: 'Aqua Be Villemomble', city: 'Villemomble', address: '30 avenue Albert Trottin, 93250 Villemomble', description, registration: 'https://aqua-be.com/nos-studios/studio-villemomble/' },
    { title: 'Aqua Be Herblay', city: 'Herblay-sur-Seine', address: '1 allée des Bois Courlains, 95220 Herblay-sur-Seine', description, registration: 'https://aqua-be.com/nos-studios/studio-herblay/' },
  ];
}
export function lastPublishedListingPaths() {
  // Preserve already-public discovery URLs during the incident; this never restores their contents.
  if (parisDay() >= '2027-01-03') return emergencyListings().map(row => row.path);
  const expired = new Set(selection.filter(row => row.end < parisDay()).map(row => row.id));
  return previousPaths.filter(path => !expired.has(path.split('/')[2]));
}
