export type SectionId = 'learning' | 'events' | 'solidarity' | 'outings';
type Card = { title: string; body: string };
export const terrain: ReadonlyArray<{id: SectionId; title: string; description: string; cards: readonly Card[]}> = [
  { id: 'learning', title: 'Mes cours', description: 'Un espace personnel, même si ton institut n’utilise pas Al-Wasil Pro.',
    cards: [
      { title: 'Mes inscriptions', body: 'Retrouve l’institut, la formule et les consignes de tes cours.' },
      { title: 'Mon carnet', body: 'Écris tes notes et retrouve ce que tu as à travailler.' },
      { title: 'Mon agenda', body: 'Ajoute tes séances. Les créneaux partagés sont identifiés séparément.' },
    ] },
  { id: 'events', title: 'Mes événements', description: 'Tes événements à venir et les informations pour y participer.',
    cards: [
      { title: 'Mes inscriptions et billets', body: 'Retrouve les réservations confirmées sur Al-Wasil quand la billetterie sera ouverte.' },
      { title: 'Mon agenda', body: 'Retrouve les dates et les lieux des événements qui t’intéressent.' },
    ] },
  { id: 'solidarity', title: 'Mon espace solidaire', description: 'Retrouve les actions et les causes que tu souhaites suivre.',
    cards: [
      { title: 'Maraudes et bénévolat', body: 'Retrouve les actions que tu as mises de côté.' },
      { title: 'Cagnottes et zakat', body: 'Garde tes ressources et liens utiles, sans paiement dans cet aperçu.' },
    ] },
  { id: 'outings', title: 'Mes sorties et voyages', description: 'Garde tes idées au même endroit, près de chez toi ou ailleurs.',
    cards: [
      { title: 'Activités et piscines', body: 'Retrouve les lieux et les créneaux qui t’intéressent.' },
      { title: 'Voyages humanitaires', body: 'Garde les pistes à vérifier et les informations des organisateurs.' },
    ] },
];
