import Link from 'next/link';

type Departure = {
  start: string;
  end: string;
  airport: string;
  price: number;
  priceBasis?: string;
  hotels: readonly [string, string];
  flight: string;
  included: readonly string[];
  activities: string;
  notIncluded?: string;
  toConfirm: readonly string[];
  reviewBefore: string;
  fromFlyer?: boolean;
};

const january = {
  airport: 'Paris-CDG',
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
  { start: '2027-01-28', end: '2027-02-06', airport: 'Paris', price: 1799, reviewBefore: '2026-12-19', fromFlyer: true,
    hotels: ['Médine : Sofitel Shahd, 5 étoiles, à environ 250 m de la mosquée du Prophète', 'La Mecque : Conrad Jabal Omar, 5 étoiles, à environ 400 m du Haram'],
    flight: 'Vol aller-retour Saudia inclus selon l’annonce.',
    included: ['Visa', 'Petits déjeuners', 'Transferts en bus climatisés'],
    activities: 'Visites guidées, accompagnement pour les rites de la Omra et cours religieux.',
    toConfirm: ['Supplément de 100 € annoncé pour les passeports étrangers : conditions à vérifier.', 'Paiement en plusieurs fois annoncé : nombre d’échéances et frais non précisés.', 'Type de chambre au tarif affiché, nombre de nuits par ville, horaires, aéroport exact, bagages, assurance et repas hors petit déjeuner.'] },
  { start: '2027-02-09', end: '2027-02-18', airport: 'Paris', price: 1650, reviewBefore: '2026-12-19',
    hotels: ['Médine : Bosphorus, 4 nuits, à environ 300 m de la mosquée du Prophète', 'La Mecque : Durrat Al Sulaymaniyah, 5 nuits, à environ 800 m du Haram'],
    flight: 'Vol aller-retour Qatar Airways inclus.',
    included: ['Visa', 'Hébergement pour 9 nuits', 'Transferts'],
    activities: 'Visites et activités non détaillées pour ce tarif.',
    notIncluded: 'Les repas ne sont pas inclus dans cette formule.',
    toConfirm: ['Aéroport exact, escales, horaires et bagages.', 'Type de chambre au tarif affiché et conditions d’annulation.'] },
];
const shortDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const fullDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const parisDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const euros = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0, style: 'currency', currency: 'EUR' });
const time = (day: string) => new Date(day + 'T12:00:00Z');

export default function OmraDepartures() {
  const today = parisDate.format(new Date());
  const upcoming = departures.filter(offer => offer.start > today && today < offer.reviewBefore);
  if (!upcoming.length) return null;
  return <section aria-labelledby="omra-departs" style={{ marginBottom: '2rem' }}>
    <h2 id="omra-departs" style={{ fontSize: 'clamp(1.3rem, 3vw, 1.85rem)', margin: '0 0 .4rem' }}>Prochains départs Omra</h2>
    <p style={{ maxWidth: '46rem', margin: '0 0 1rem', lineHeight: 1.55 }}>Comparez ce qui est compris dans chaque séjour. Les prix et places sont à confirmer avant toute réservation.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 430px), 1fr))', alignItems: 'start', gap: '1rem' }}>
      {upcoming.map(offer => <article key={offer.start} aria-labelledby={`depart-${offer.start}`} style={{ minWidth: 0, overflowWrap: 'anywhere', border: '1px solid #e2d7f5', borderRadius: '1rem', background: '#fff', color: '#171221' }}>
        <header style={{ background: '#f0ebfa', padding: 'clamp(.85rem, 3vw, 1.35rem)', borderRadius: '1rem 1rem 0 0' }}>
          <p style={{ margin: '0 0 .45rem', color: '#543398', fontWeight: 700 }}>Départ de {offer.airport}</p>
          <h3 id={`depart-${offer.start}`} style={{ margin: '0 0 .45rem', fontSize: 'clamp(1.15rem, 2.4vw, 1.5rem)' }}>Omra du <time dateTime={offer.start}>{shortDate.format(time(offer.start))}</time> au <time dateTime={offer.end}>{fullDate.format(time(offer.end))}</time></h3>
          <p style={{ margin: 0 }}>Dès <strong style={{ background: '#ecff58', color: '#171221', padding: '.08rem .3rem' }}>{euros.format(offer.price)}</strong> par personne{offer.priceBasis ? ', ' + offer.priceBasis : ''}</p>
          {offer.fromFlyer && <p style={{ margin: '.6rem 0 0', fontSize: '.9rem' }}>Départ annoncé sur une affiche. Disponibilité non confirmée.</p>}
        </header>
        <div style={{ padding: 'clamp(.85rem, 3vw, 1.35rem)', lineHeight: 1.5, display: 'grid', gap: '.85rem' }}>
          <div><h4 style={{ margin: 0 }}>Vol et hébergement</h4><p style={{ margin: '.25rem 0' }}>{offer.flight}</p><ul style={{ margin: 0, paddingLeft: '1.2rem' }}>{offer.hotels.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div><h4 style={{ margin: 0 }}>Ce qui est inclus</h4><ul style={{ margin: '.25rem 0 0', paddingLeft: '1.2rem' }}>{offer.included.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div><h4 style={{ margin: 0 }}>Visites et activités</h4><p style={{ margin: '.25rem 0 0' }}>{offer.activities}</p></div>
          <div><h4 style={{ margin: 0 }}>{offer.notIncluded ? 'Non inclus ou à confirmer' : 'Suppléments et points à confirmer'}</h4>
            {offer.notIncluded && <p style={{ margin: '.25rem 0 0' }}>{offer.notIncluded}</p>}
            <ul style={{ margin: '.25rem 0 0', paddingLeft: '1.2rem' }}>{offer.toConfirm.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
          <Link href="/hajj/projet-omra" style={{ justifySelf: 'start', minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '.45rem .9rem', borderRadius: 999, background: '#ecff58', color: '#171221', fontWeight: 700 }}>Parler de mon projet à Al-Wasil</Link>
        </div>
      </article>)}
    </div>
  </section>;
}
