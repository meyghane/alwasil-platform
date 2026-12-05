type ContactFields = Record<string, unknown>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_LIMITS: Record<string, number> = {
  nom: 120, email: 240, phone: 40, type: 80, budget: 80, depart: 80,
  ville_depart: 80, personnes: 20, nombre: 20, message: 2000, periode: 120,
};

const OMRA_FIELDS = new Set(['nom','email','periode','ville_depart','personnes','budget','consentFollowUp']);
export const OMRA_PROJECT_TYPE = 'omra-projet';

export function validateContactFields(type: string, fields: ContactFields): string | null {
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') return `Champ invalide : ${key}`;
    const max = FIELD_LIMITS[key];
    if (max && String(value ?? '').length > max) return `Champ trop long : ${key}`;
  }
  const email = String(fields.email ?? '').trim();
  if (email && !EMAIL.test(email)) return 'Adresse email invalide.';
  if (type === OMRA_PROJECT_TYPE) {
    if (Object.entries(fields).some(([key, value]) => !OMRA_FIELDS.has(key) || typeof value !== 'string')) return 'Données inattendues pour ce formulaire.';
    if (['nom', 'email', 'periode', 'ville_depart', 'personnes', 'budget'].some(key => !String(fields[key] ?? '').trim())) return 'Complétez tous les champs du projet.';
    if (!/^(?:[1-9]|[1-4][0-9]|50)$/.test(String(fields.personnes).trim())) return 'Indiquez un nombre de voyageurs compris entre 1 et 50.';
    if (fields.budget !== 'À définir' && !/^[1-9][0-9]{0,4}$/.test(String(fields.budget).trim())) return 'Indiquez un budget entier en euros par personne.';
    if (fields.consentFollowUp !== 'true') return 'Votre accord pour être recontacté est requis.';
  }
  if (type === 'hajj-devis') {
    for (const key of ['nom', 'email', 'type', 'budget']) if (!String(fields[key] ?? '').trim()) return `Champ obligatoire manquant : ${key}`;
    if (fields.consentFollowUp !== 'true') return 'Le consentement de suivi est requis.';
  }
  return null;
}
