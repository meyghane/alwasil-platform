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
  { start: '2026-12-17', end: '2026-12-26', airport: 'Paris-CDG', price: 1990, priceBasis: 'en chambre quadruple avec passeport UE',
    reviewBefore: '2026-12-17', perks: ['breakfast', 'visits'],
    hotels: ['Médine : View Al Madinah, 5 nuits', 'La Mecque : Address, 4 nuits'],
    flight: 'Vols Saudia inclus au départ de Paris-CDG selon l’annonce.',
    included: ['Visa et formalités', 'Hébergement et petits déjeuners', 'Transferts et visites accompagnées'],
    activities: 'Cours religieux, visite de la mosquée de Qouba et du site d’Ouhoud, puis accompagnement à La Mecque pour la Omra.',
    notIncluded: 'Le train Médine–La Mecque est en option (+95 €).',
    toConfirm: ['Chambre triple : 2 090 € ; double : 2 390 € ; individuelle : 3 590 €.', 'Supplément passeport hors UE annoncé : 150 €. Vérifier les conditions, les horaires des vols, les bagages et les repas hors petit déjeuner.'] },
  { start: '2026-12-21', end: '2026-12-30', airport: 'Paris-CDG', price: 1790, priceBasis: 'en chambre quadruple, formule Éco',
    reviewBefore: '2026-12-21', perks: ['visits'],
    hotels: ['Médine (Éco) : Maien Taiba, 5 nuits', 'La Mecque (Éco) : Al Ebaa, 4 nuits'],
    flight: 'Départ de Paris-CDG vers Médine. Compagnie et horaires à confirmer.',
    included: ['Hébergement pour 9 nuits', 'Programme de visites et de cours religieux'],
    activities: 'Visites de Qouba et d’Ouhoud, cours sur les rites et accompagnement pour la Omra.',
    toConfirm: ['Variante Confort dès 2 090 € : View Al Madinah (5 nuits) et DoubleTree by Hilton (4 nuits).', 'Variante Luxe dès 2 590 € : Pullman Zamzam (5 nuits) et Swissôtel Al Maqam (4 nuits).', 'Train en option (+95 € sur la formule Éco). Vérifier repas, bagages et conditions du visa pour la formule choisie.'] },
  { start: '2027-01-22', end: '2027-01-31', airport: 'Paris-CDG', price: 1590, priceBasis: 'en chambre quadruple',
    reviewBefore: '2027-01-22', perks: ['visits'],
    hotels: ['Médine : View, 4 nuits', 'La Mecque : DoubleTree by Hilton, 4 nuits'],
    flight: 'Départ de Paris-CDG vers Médine. Compagnie et horaires à confirmer.',
    included: ['Hébergement pour 8 nuits', 'Programme de visites et de cours religieux'],
    activities: 'Visites de Qouba et d’Ouhoud et accompagnement pour la Omra.',
    toConfirm: ['Chambre triple : 1 690 € ; double : 1 790 € ; individuelle : 2 490 €.', 'Train en option (+95 €). Vérifier les repas, les bagages et les conditions du visa.'] },
  { start: '2027-02-25', end: '2027-03-11', airport: 'Paris-CDG', price: 2690, priceBasis: 'en chambre quadruple, formule Éco+ Ramadan',
    reviewBefore: '2027-02-25', perks: ['visits'],
    hotels: ['Médine : Maien, 3 nuits', 'La Mecque : Poinciana, 11 nuits, à 10–12 min à pied selon l’annonce'],
    flight: 'Départ de Paris-CDG vers Médine. Compagnie et horaires à confirmer.',
    included: ['Hébergement pour 14 nuits', 'Programme de cours et de visites'],
    activities: 'Séjour pendant la deuxième quinzaine du Ramadan, avec visites à Médine et accompagnement pour la Omra.',
    toConfirm: ['Vérifier le tarif final, les repas, les bagages, les transferts et les conditions du visa.'] },
  { ...january, start: '2027-01-04', end: '2027-01-11', price: 1580,
    toConfirm: ['Chambre triple : 1 680 € ; double : 1 850 €.', 'Conditions du paiement en plusieurs fois, repas hors petit déjeuner, bagages et horaires du vol.'] },
  { start: '2027-01-28', end: '2027-02-06', airport: 'Paris', price: 1799, reviewBefore: '2026-12-19', fromFlyer: true, perks: ['breakfast', 'visits', 'fiveStars'],
    hotels: ['Médine : Sofitel Shahd, 5 étoiles, à environ 250 m de la mosquée du Prophète', 'La Mecque : Conrad Jabal Omar, 5 étoiles, à environ 400 m du Haram'],
    flight: 'Vol aller-retour Saudia inclus selon l’annonce.',
    included: ['Visa', 'Petits déjeuners', 'Transferts en bus climatisés'],
    activities: 'Visites guidées, accompagnement pour les rites de la Omra et cours religieux.',
    toConfirm: ['Supplément de 100 € annoncé pour les passeports étrangers : conditions à vérifier.', 'Paiement en plusieurs fois annoncé : nombre d’échéances et frais non précisés.', 'Type de chambre au tarif affiché, nombre de nuits par ville, horaires, aéroport exact, bagages, assurance et repas hors petit déjeuner.'] },
  { start: '2027-02-07', end: '2027-02-16', airport: 'France (aéroport à confirmer)', price: 2190, priceBasis: 'en chambre quadruple', reviewBefore: '2027-01-08', fromFlyer: true, perks: ['train'],
    hotels: ['Médine : Mysk Touch Al Balad, 3 étoiles annoncées, 3 nuits', 'La Mecque : Mathaba, 4 étoiles annoncées, 6 nuits, navette annoncée'],
    flight: 'Vol Turkish Airlines avec escale à Istanbul annoncé pour la formule accompagnée. Compagnie et itinéraire à reconfirmer.',
    included: ['Hébergement et train Médine–La Mecque', 'Visa annoncé inclus pour les passeports européens, selon les conditions de la formule'],
    activities: 'Assises et accompagnement religieux par Mehdi d’Islammag et Farid Mounir, selon l’annonce de ce départ.',
    toConfirm: ['Tarifs annoncés : 2 290 € en triple et 2 490 € en double. Places et prix final à confirmer.', 'Aéroport, horaires, repas, bagages et conditions de visa à vérifier pour cette formule.'] },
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
