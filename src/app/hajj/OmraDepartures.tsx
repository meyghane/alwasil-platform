import OmraComparison, { type PublicDeparture } from './OmraComparison';

type Departure = PublicDeparture & { reviewBefore: string };

const january = {
  airport: 'Paris-CDG',
  perks: ['breakfast', 'visits', 'train', 'fiveStars'],
  priceBasis: 'en chambre quadruple',
  hotels: ['Médine : Valy Hotel, 5 étoiles annoncées', 'La Mecque : DoubleTree by Hilton, 5 étoiles annoncées'],
  flight: 'Vol aller-retour inclus au départ de Paris-CDG.',
  included: ['Visa', 'Petits déjeuners', 'Transferts locaux et train entre Médine et La Mecque', '5 litres d’eau de Zamzam par personne annoncés'],
  activities: 'Visites accompagnées des lieux saints, cours de tawhid et accompagnement pendant le séjour.',
  reviewBefore: '2026-12-19',
} as const;

// Catalogue éditorial public uniquement. Ne pas ajouter de nom d’agence, de
// référence d’agence, d’affiche originale, de lien externe ou de données de contact.
const departures: readonly Departure[] = [
  { ...january, start: '2027-01-04', end: '2027-01-11', price: 1580,
    toConfirm: ['Chambre triple : 1 680 € ; double : 1 850 €.', 'Conditions du paiement en plusieurs fois, repas hors petit déjeuner, bagages et horaires du vol.'] },
  { ...january, start: '2027-01-15', end: '2027-01-23', price: 1500,
    toConfirm: ['Chambre triple : 1 600 € ; double : 1 750 €.', 'Conditions du paiement en plusieurs fois, repas hors petit déjeuner, bagages et horaires du vol.'] },
  { start: '2027-01-28', end: '2027-02-06', airport: 'Paris', price: 1799, reviewBefore: '2026-12-19', fromFlyer: true, perks: ['breakfast', 'visits', 'fiveStars'],
    hotels: ['Médine : Sofitel Shahd, 5 étoiles, à environ 250 m de la mosquée du Prophète', 'La Mecque : Conrad Jabal Omar, 5 étoiles, à environ 400 m du Haram'],
    flight: 'Vol aller-retour Saudia inclus selon l’annonce.',
    included: ['Visa', 'Petits déjeuners', 'Transferts en bus climatisés'],
    activities: 'Visites guidées, accompagnement pour les rites de la Omra et cours religieux.',
    toConfirm: ['Supplément de 100 € annoncé pour les passeports étrangers : conditions à vérifier.', 'Paiement en plusieurs fois annoncé : nombre d’échéances et frais non précisés.', 'Type de chambre au tarif affiché, nombre de nuits par ville, horaires, aéroport exact, bagages, assurance et repas hors petit déjeuner.'] },
  { start: '2027-02-09', end: '2027-02-18', airport: 'Paris', price: 1650, reviewBefore: '2026-12-19', perks: [],
    hotels: ['Médine : Bosphorus, 4 nuits, à environ 300 m de la mosquée du Prophète', 'La Mecque : Durrat Al Sulaymaniyah, 5 nuits, à environ 800 m du Haram'],
    flight: 'Vol aller-retour Qatar Airways inclus.',
    included: ['Visa', 'Hébergement pour 9 nuits', 'Transferts'],
    activities: 'Visites et activités non détaillées pour ce tarif.',
    notIncluded: 'Les repas ne sont pas inclus dans cette formule.',
    toConfirm: ['Aéroport exact, escales, horaires et bagages.', 'Type de chambre au tarif affiché et conditions d’annulation.'] },
];
const parisDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });

export default function OmraDepartures() {
  const today = parisDate.format(new Date());
  const upcoming = departures.filter(offer => offer.start > today && today < offer.reviewBefore)
    .map(({ start, end, airport, price, priceBasis, hotels, flight, included, activities, notIncluded, toConfirm, fromFlyer, perks }): PublicDeparture => ({
      start, end, airport, price, priceBasis, hotels, flight, included, activities, notIncluded, toConfirm, fromFlyer, perks,
    }));
  return upcoming.length ? <OmraComparison departures={upcoming} /> : null;
}
