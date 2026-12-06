export type EditorialOmraDeparture = {
  id: string;
  start: string;
  end: string;
  reviewBy: string;
  airport: string;
  price: number;
  rooms?: { label: string; price: number }[];
  intro: string;
  hotels: { city: string; detail: string }[];
  included: string[];
  toConfirm: string[];
};
const reviewBy = '2026-12-19';
const january = {
  reviewBy,
  airport: 'Paris-CDG',
  intro: 'Un séjour de groupe à Médine et à La Mecque, avec visites accompagnées et transfert entre les deux villes en train.',
  hotels: [
    { city: 'Médine', detail: 'Valy Hotel, annoncé 5 étoiles' },
    { city: 'La Mecque', detail: 'DoubleTree by Hilton, annoncé 5 étoiles' },
  ],
  included: ['Vol aller-retour et visa', 'Transferts locaux et train Médine–La Mecque', 'Petit déjeuner chaque jour', 'Visites accompagnées et encadrement sur place', '5 litres d’eau de Zamzam par voyageur annoncés'],
  toConfirm: ['Horaires et bagages du vol', 'Répartition des nuits et distance à pied depuis les hôtels', 'Conditions d’annulation et disponibilités par chambre'],
};
const departures: EditorialOmraDeparture[] = [
  { ...january, id: 'omra-4-janvier-2027', start: '2027-01-04', end: '2027-01-11', price: 1580, rooms: [{ label: 'Quadruple', price: 1580 }, { label: 'Triple', price: 1680 }, { label: 'Double', price: 1850 }] },
  { ...january, id: 'omra-15-janvier-2027', start: '2027-01-15', end: '2027-01-23', price: 1500, rooms: [{ label: 'Quadruple', price: 1500 }, { label: 'Triple', price: 1600 }, { label: 'Double', price: 1750 }] },
  { id: 'omra-9-fevrier-2027', start: '2027-02-09', end: '2027-02-18', reviewBy, airport: 'Paris', price: 1650,
    intro: 'Une Omra de 9 nuits au début du Ramadan, avec 4 nuits à Médine et 5 nuits à La Mecque.',
    hotels: [
      { city: 'Médine', detail: 'Bosphorus, 4 nuits, à environ 300 m de la mosquée du Prophète' },
      { city: 'La Mecque', detail: 'Durrat Al Sulaymaniyah, 5 nuits, à environ 800 m du Haram' },
    ],
    included: ['Vol aller-retour avec Qatar Airways', 'Visa, hôtels et transferts', 'Hébergement sans repas dans la formule affichée'],
    toConfirm: ['Aéroport exact, horaires, escales et bagages', 'Type de chambre associé au prix de départ et disponibilités', 'Conditions d’annulation'],
  },
];
const parisDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const shortDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const fullDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const currency = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0, style: 'currency', currency: 'EUR' });
export function listEditorialOmraDepartures(now = new Date()) {
  const today = parisDay.format(now);
  return departures.filter(item => today < item.reviewBy && today < item.start);
}
export function findEditorialOmraDeparture(id: unknown, now = new Date()) {
  return typeof id === 'string' ? listEditorialOmraDepartures(now).find(item => item.id === id) : undefined;
}
export function omraDates(item: EditorialOmraDeparture) {
  return 'Du ' + shortDate.format(new Date(item.start + 'T12:00:00Z')) + ' au ' + fullDate.format(new Date(item.end + 'T12:00:00Z'));
}
export const omraEuros = (amount: number) => currency.format(amount);
