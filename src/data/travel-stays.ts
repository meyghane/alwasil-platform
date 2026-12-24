// Séjours annoncés publiquement, distincts des offres Hajj & Omra et des événements en France.
export type TravelStay = { slug:string; title:string; type:string; destination:string; organizer:string; dates:string; startDate:string|null; endDate:string|null; price:string; status:string; public:string; intro:string; program:string[]; included:string; conditions:string; source:string; sourceLabel:string; details:string; detailsLabel:string; notes:string; verified:string };
export const travelStays: TravelStay[] = [
  {
    "slug": "sejour-bien-etre-femmes-djanet-janvier-2027",
    "title": "Séjour bien-être 100 % femmes à Djanet",
    "type": "Séjour bien-être",
    "destination": "Djanet, Algérie",
    "organizer": "Dar Imajarèn, avec Sandra Body Trainer et Kat La Nomade",
    "dates": "Du 12 au 17 janvier 2027 · 6 jours",
    "startDate": "2027-01-12",
    "endDate": "2027-01-17",
    "price": "850 € hors billets d’avion",
    "status": "Places limitées selon l’annonce",
    "public": "Femmes",
    "intro": "Circuit dans le Sahara algérien réservé aux femmes. L’organisateur annonce des activités de plein air, des séances de yoga et de Pilates, des temps de repos et un hébergement à Djanet.",
    "program": [
      "Yoga, Pilates, renforcement musculaire et proprioception.",
      "Sophrologie et méditation guidée.",
      "Marches matinales, dunes, bivouacs, soirées de musique touarègue et repas."
    ],
    "included": "Transferts, hébergement en maison d’hôtes avant et après le circuit, repas et activités annoncés. Les vols sont exclus.",
    "conditions": "Réservation par message privé auprès de Dar Imajarèn. Confirmer l’itinéraire, les places, les prestations, l’identité de l’organisateur du circuit et les conditions d’annulation avant tout paiement.",
    "source": "https://www.instagram.com/dar_imajaren/",
    "sourceLabel": "Compte officiel Dar Imajarèn",
    "details": "https://www.diplomatie.gouv.fr/fr/information-par-pays/algerie/conseils-aux-voyageurs-securite",
    "detailsLabel": "Conseils aux voyageurs : Algérie",
    "notes": "Informations issues de l’annonce Dar Imajarèn transmise le 22 décembre 2026 ; disponibilité et conditions non confirmées en temps réel.",
    "verified": "2026-12-22"
  },
  {
    "slug": "madinah-arabic-program-ete-2027",
    "title": "Madinah Arabic Program : séjour d’études été 2027",
    "type": "Séjour d’études",
    "destination": "Médine, Arabie saoudite",
    "organizer": "Madinah Arabic Program (MAP)",
    "dates": "Été 2027 · dates à annoncer",
    "startDate": null,
    "endDate": null,
    "price": "Tarif été 2027 à annoncer",
    "status": "Annonce de la prochaine session",
    "public": "Hommes et femmes",
    "intro": "Séjour linguistique intensif destiné aux non-arabophones. MAP annonce un enseignement sur le campus de l’Université islamique de Médine, dans le cadre d’un programme de langue distinct d’une inscription universitaire à temps plein.",
    "program": [
      "Plus de 80 heures de cours intensifs annoncées pour l’été.",
      "Expression orale, compréhension, lecture, écriture et grammaire.",
      "Professeurs spécialisés et certificat attesté annoncé sous réserve de réussite."
    ],
    "included": "Hébergement, transport quotidien, matériel de cours, Omra incluse et accompagnement par un étudiant en sciences religieuses, selon l’annonce. Vols et visa exclus.",
    "conditions": "Les dates, le prix et les modalités d’inscription de l’été ne sont pas encore publiés. Le formulaire actuellement accessible sur le site MAP concerne une autre session (21 janvier au 20 février 2027). Ne pas l’utiliser comme réservation de l’été.",
    "source": "https://www.instagram.com/madinah_arabic_program/",
    "sourceLabel": "Suivre les annonces MAP",
    "details": "https://map-arabic.com/faq/",
    "detailsLabel": "Site MAP : programme et FAQ",
    "notes": "Informations été 2027 d’après l’annonce MAP du 21 décembre 2026. Le programme général est décrit sur le site officiel.",
    "verified": "2026-12-22"
  },
  {
    "slug": "voyage-indonesie-bakka-tours-avril-2027",
    "title": "Voyage en Indonésie avec Pr Mohamed El Mokadem",
    "type": "Voyage culturel",
    "destination": "Indonésie",
    "organizer": "Bakka Tours",
    "dates": "Du 24 avril au 7 mai 2027 · 14 jours / 13 nuits",
    "startDate": "2027-04-24",
    "endDate": "2027-05-07",
    "price": "2 490 € par personne en chambre double",
    "status": "Séjour annoncé, places à confirmer",
    "public": "Conditions de participation à vérifier auprès de l’agence",
    "intro": "Bakka Tours annonce un voyage en Indonésie accompagné par le Pr Mohamed El Mokadem. Le programme prévoit des visites et un départ de Paris-Charles-de-Gaulle.",
    "program": [
      "Circuit de découverte et visites selon le programme annoncé.",
      "Voyage accompagné par le Pr Mohamed El Mokadem.",
      "Visite d’un orphelinat, sous réserve de la confirmation de cette étape par l’agence."
    ],
    "included": "Vols au départ de Paris-CDG, petits déjeuners et visites annoncées. Vérifier la liste complète des prestations et exclusions.",
    "conditions": "Tarif annoncé de 2 490 € par personne en chambre double, ou 3 140 € en chambre individuelle. Demander à l’agence les disponibilités, les conditions d’inscription et d’annulation ainsi que les formalités avant tout paiement.",
    "source": "https://www.bakkatours.fr/voyages/indonesie-2027",
    "sourceLabel": "Voir l’annonce officielle Bakka Tours",
    "details": "https://www.diplomatie.gouv.fr/fr/information-par-pays/indonesie/conseils-aux-voyageurs-securite",
    "detailsLabel": "Conseils aux voyageurs : Indonésie",
    "notes": "Informations de l’annonce consultées le 24 décembre 2026. Aucune disponibilité de place n’est garantie. Ce voyage n’est pas présenté comme une mission humanitaire.",
    "verified": "2026-12-24"
  }
];
export const travelPath = (slug: string) => '/voyages/' + slug;
export function isTravelUpcoming(stay: TravelStay, now = new Date()) { const day = new Intl.DateTimeFormat('sv-SE', { timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit' }).format(now); return !stay.endDate || stay.endDate >= day; }
