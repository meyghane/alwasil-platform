// Temporary selection: previously public records revalidated on 2026-12-14.
import type { PublicListingDetail } from './public-listing-details';
import previousPaths from '../data/emergency-sitemap-dec14.json';

const selection = [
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

export function emergencyListings(category?: 'event' | 'solidarity'): PublicListingDetail[] {
  return selection.filter(row => row.end >= parisDay() && (!category || category === (row.date ? 'event' : 'solidarity'))).map(({date,end,...row}) => ({
    ...row, path: `/fiches/${row.id}/${row.slug}`, hours: '', timeStart: '', timeEnd: '',
    category: date ? 'event' : 'solidarity',
    categoryPath: date ? '/events' : '/solidarity',
    categoryLabel: date ? 'Événements' : 'Solidarité',
    categorySingular: date ? 'Événement' : 'Cagnotte',
    actionLabel: date ? 'Programme et réservation' : 'Voir la collecte officielle',
    eventFormat: date ? 'presentiel' : undefined,
    date: date || undefined, endDate: date ? end : undefined,
    updatedAt: null, lastVerifiedAt: null,
  }));
}
export function lastPublishedListingPaths() {
  // Preserve already-public discovery URLs during the incident; this never restores their contents.
  if (parisDay() >= '2027-01-03') return emergencyListings().map(row => row.path);
  const expired = new Set(selection.filter(row => row.end < parisDay()).map(row => row.id));
  return previousPaths.filter(path => !expired.has(path.split('/')[2]));
}
