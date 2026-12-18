'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle, Send, ArrowRight } from 'lucide-react';

type FormType =
 | 'initiative' | 'evenement'
 | 'cagnotte' | 'librairie' | 'revendiquer-librairie' | 'piscine'
 | 'correction' | 'question-juridique' | 'hajj-devis' | 'avis'
 | 'mosquee' | 'suggestion' | 'annonceur' | 'general' | 'profil-sante';

// ── Catégories du menu déroulant ──────────────────────────────
const SUJET_OPTIONS: { value: string; label: string; redirectTo?: string }[] = [
 // Contenus à soumettre
 { value: 'evenement', label: ' Proposer un événement', redirectTo: 'evenement' },
 { value: 'cagnotte', label: ' Proposer une cagnotte', redirectTo: 'cagnotte' },
 { value: 'initiative', label: ' Proposer une maraude / initiative', redirectTo: 'initiative' },
 { value: 'librairie', label: 'Ajouter une librairie islamique', redirectTo: 'librairie' },
 { value: 'revendiquer-librairie', label: ' Je gère une librairie référencée', redirectTo: 'revendiquer-librairie' },
 { value: 'piscine', label: 'Ajouter un créneau burkini', redirectTo: 'piscine' },
 { value: 'hajj-devis', label: ' Mise en relation Hajj / Omra', redirectTo: 'hajj-devis' },
 { value: 'profil-sante', label: 'Proposer mon profil Santé ou Bien-être', redirectTo: 'profil-sante' },
 // Corrections & questions
 { value: 'correction', label: ' Corriger une information erronée', redirectTo: 'correction' },
 { value: 'question-juridique', label: ' Proposer une question juridique', redirectTo: 'question-juridique' },
 // Avis & communauté
 { value: 'avis', label: '⭐ Laisser un avis sur une ressource' },
 { value: 'mosquee', label: ' Référencer / corriger une mosquée' },
 // Partenariats
 { value: 'annonceur', label: ' Annonce publicitaire / partenariat', redirectTo: 'annonceur' },
 // Divers
 { value: 'suggestion', label: ' Suggestion d\'amélioration du site' },
 { value: 'autre', label: ' Autre (préciser)' },
];

// ── Formulaires spécialisés ───────────────────────────────────
const FORM_CONFIG: Record<FormType, {
 title: string; emoji: string; color: string; description: string;
 fields: { name: string; label: string; type: string; placeholder?: string; required?: boolean; options?: string[] }[];
}> = {
 'profil-sante': {
 title: 'Proposer mon profil Santé ou Bien-être', emoji: '', color: '#7652CA',
 description: 'Les demandes sont vérifiées avant publication. Ne transmettez aucun dossier patient ni aucune donnée de santé. Votre email de suivi reste privé.',
 fields: [
 { name: 'nom', label: 'Nom et prénom', type: 'text', required: true },
 { name: 'email', label: 'Email de suivi (non publié)', type: 'email', required: true },
 { name: 'profil', label: 'Type d’activité', type: 'select', required: true, options: ['Profession de santé ou titre réglementé', 'Pratique de bien-être ou accompagnement'] },
 { name: 'titre', label: 'Intitulé exact de votre profession ou pratique', type: 'text', required: true },
 { name: 'rpps', label: 'Numéro RPPS ou lien vers le registre professionnel applicable (non publié)', type: 'text', required: true },
 { name: 'formation', label: 'Intitulés des formations et organismes qui les ont délivrées', type: 'textarea', required: true },
 { name: 'preuve_activite', label: 'SIRET ou lien professionnel permettant de vérifier votre activité (non publié)', type: 'text', required: true },
 { name: 'ville', label: 'Commune et code postal (ou En ligne uniquement)', type: 'text', required: true },
 { name: 'visio', label: 'Format des rendez-vous', type: 'select', required: true, options: ['Présentiel', 'À distance', 'Les deux'] },
 { name: 'adresse_publique', label: 'Adresse du cabinet si vous souhaitez la publier', type: 'text' },
 { name: 'description', label: 'Prestations et publics accompagnés (sans données patient)', type: 'textarea', required: true },
 { name: 'contact_public', label: 'Contact professionnel à publier pour prendre rendez-vous (lien ou coordonnées)', type: 'text', required: true },
 { name: 'accord_public', label: 'J’autorise Al-Wasil à afficher les informations et coordonnées indiquées comme publiques si ma demande est retenue.', type: 'checkbox', required: true },
 ],
 },
 initiative: {
 title: 'Proposer une initiative solidaire', emoji: '', color: '#ef4444',
 description: 'Maraude, visite de malades, repas solidaire… Décrivez votre initiative et nous la publions gratuitement.',
 fields: [
 { name: 'nom', label: 'Votre nom', type: 'text', required: true },
 { name: 'email', label: 'Email', type: 'email', required: true },
 { name: 'titre', label: 'Nom de l\'initiative', type: 'text', placeholder: 'Ex: Maraude Gare du Nord', required: true },
 { name: 'type', label: 'Type', type: 'select', options: ['Maraude', 'Visite de malades', 'Repas solidaire', 'Voyage humanitaire', 'Collecte vêtements', 'Autre'], required: true },
 { name: 'ville', label: 'Ville', type: 'text', required: true },
 { name: 'description', label: 'Description', type: 'textarea', required: true },
 { name: 'contact', label: 'Lien de contact (WhatsApp, site, etc.)', type: 'text' },
 ],
 },
 evenement: {
 title: 'Proposer un événement', emoji: '', color: '#d97706',
 description: 'Proposez votre événement pour utiliser la billetterie Al-Wasil : 5 % de commission par billet payant, hors frais de paiement. La mise en vente nécessite une validation. Ne transmettez ni coordonnées bancaires ni pièce d’identité ici.',
 fields: [
 { name: 'nom', label: 'Votre nom / Organisation', type: 'text', required: true },
 { name: 'email', label: 'Email', type: 'email', required: true },
 { name: 'titre', label: 'Titre de l\'événement', type: 'text', required: true },
 { name: 'date', label: 'Date et heure', type: 'text', placeholder: 'Ex: Samedi 15 avril à 14h', required: true },
 { name: 'lieu', label: 'Lieu', type: 'text', placeholder: 'Ex: Grande Mosquée de Paris / En ligne', required: true },
 { name: 'tarif', label: 'Prix envisagé par billet (en euros)', type: 'text', required: true },
 { name: 'jauge', label: 'Nombre de places prévues', type: 'text', required: true },
 { name: 'accord_billetterie', label: 'Je souhaite utiliser la billetterie Al-Wasil et j’ai pris connaissance de la commission de 5 % par billet payant, hors frais de paiement.', type: 'checkbox', required: true },
 { name: 'description', label: 'Description', type: 'textarea', required: true },
 ],
 },
 cagnotte: {
 title: 'Proposer une cagnotte', emoji: '', color: '#ef4444',
 description: 'Référencez votre collecte de fonds pour la faire connaître à la communauté.',
 fields: [
 { name: 'nom', label: 'Votre nom / Organisation', type: 'text', required: true },
 { name: 'email', label: 'Email', type: 'email', required: true },
 { name: 'titre', label: 'Titre de la cagnotte', type: 'text', required: true },
 { name: 'plateforme', label: 'Plateforme', type: 'select', options: ['LaunchGood', 'HelloAsso', 'Leetchi', 'GoFundMe', 'Autre'] },
 { name: 'lien', label: 'Lien direct vers la cagnotte', type: 'text', required: true },
 { name: 'categorie', label: 'Catégorie', type: 'select', options: ['Palestine / Gaza', 'Urgence humanitaire', 'Eau & Puits', 'Orphelins', 'Mosquée', 'Éducation', 'Famille', 'Afrique', 'Autre'] },
 { name: 'description', label: 'Description courte', type: 'textarea', required: true },
 ],
 },
 librairie: {
 title: 'Ajouter une librairie islamique', emoji: '', color: '#7652CA',
 description: 'Vous connaissez une librairie islamique non référencée ? Signalez-la en quelques clics.',
 fields: [
 { name: 'email', label: 'Votre email', type: 'email', required: true },
 { name: 'nom', label: 'Nom de la librairie', type: 'text', required: true },
 { name: 'adresse', label: 'Adresse complète', type: 'text', required: true },
 { name: 'ville', label: 'Ville', type: 'text', required: true },
 { name: 'phone', label: 'Téléphone', type: 'text' },
 { name: 'website', label: 'Site web', type: 'text' },
 { name: 'horaires', label: 'Horaires d\'ouverture', type: 'text' },
 { name: 'specialites', label: 'Spécialités (livres, vêtements, arabe…)', type: 'text' },
 ],
 },
 'revendiquer-librairie': {
 title: 'Je gère cette librairie', emoji: '', color: '#7652CA',
 description: 'Revendiquez votre fiche pour la mettre à jour, ajouter vos horaires et votre photo.',
 fields: [
 { name: 'nom', label: 'Votre nom', type: 'text', required: true },
 { name: 'email', label: 'Email professionnel de la librairie', type: 'email', required: true },
 { name: 'librairie', label: 'Nom de la librairie', type: 'text', required: true },
 { name: 'role', label: 'Votre rôle', type: 'select', options: ['Gérant / Propriétaire', 'Employé', 'Communication'] },
 { name: 'message', label: 'Ce que vous souhaitez modifier ou ajouter', type: 'textarea' },
 ],
 },
 piscine: {
 title: 'Ajouter un créneau burkini', emoji: '', color: '#6540b5',
 description: 'Vous connaissez une piscine ou un créneau burkini non référencé ? Aidez la communauté.',
 fields: [
 { name: 'email', label: 'Votre email', type: 'email', required: true },
 { name: 'nom', label: 'Nom de la piscine', type: 'text', required: true },
 { name: 'adresse', label: 'Adresse', type: 'text', required: true },
 { name: 'ville', label: 'Ville', type: 'text', required: true },
 { name: 'creneaux', label: 'Jours et horaires des créneaux', type: 'text', placeholder: 'Ex: Samedi 10h–12h, Mardi 19h–21h' },
 { name: 'tarif', label: 'Tarif indicatif', type: 'text' },
 { name: 'note', label: 'Informations complémentaires', type: 'textarea' },
 ],
 },
 correction: {
 title: 'Corriger une information', emoji: '', color: '#f59e0b',
 description: 'Une information est incorrecte ou obsolète ? Signalez-la pour que nous la corrigions.',
 fields: [
 { name: 'email', label: 'Votre email', type: 'email', required: true },
 { name: 'page', label: 'Quelle page / section ?', type: 'select', options: ['Piscines burkini', 'Librairies', 'Éducation', 'Événements', 'Santé', 'Hajj & Omra', 'Solidarité', 'Justice', 'Autre'] },
 { name: 'element', label: 'Quel élément doit être corrigé ?', type: 'text', placeholder: 'Ex: Horaires de la Piscine des Roches', required: true },
 { name: 'correction', label: 'Quelle est la correction ?', type: 'textarea', required: true },
 { name: 'source', label: 'Source / preuve (lien, téléphone…)', type: 'text' },
 ],
 },
 'question-juridique': {
 title: 'Proposer une question juridique', emoji: '', color: '#7652CA',
 description: 'Une question sur vos droits en France qui n\'est pas encore dans notre FAQ ? Proposez-la.',
 fields: [
 { name: 'email', label: 'Votre email (optionnel)', type: 'email' },
 { name: 'question', label: 'Votre question', type: 'textarea', required: true, placeholder: 'Ex: Mon employeur peut-il m\'interdire de prier pendant la pause déjeuner ?' },
 { name: 'contexte', label: 'Contexte (optionnel)', type: 'textarea', placeholder: 'Précisez le contexte si utile…' },
 ],
 },
 'hajj-devis': {
 title: 'Demander une mise en relation Hajj / Omra', emoji: '', color: '#7652CA',
 description: 'Décrivez l’offre qui vous intéresse. Al-Wasil reçoit votre demande et vous accompagne pour organiser la mise en relation avec l’agence. Les coordonnées directes des agences ne sont pas affichées sur le site.',
 fields: [
 { name: 'nom', label: 'Nom complet', type: 'text', required: true },
 { name: 'email', label: 'Email', type: 'email', required: true },
 { name: 'phone', label: 'Téléphone', type: 'text' },
 { name: 'type', label: 'Type de voyage', type: 'select', options: ['Hajj 2027', 'Omra Ramadan', 'Omra hors saison', 'Omra Express'], required: true },
 { name: 'personnes', label: 'Nombre de personnes', type: 'select', options: ['1', '2', '3–4', '5+'] },
 { name: 'budget', label: 'Budget indicatif / personne', type: 'select', options: ['< 1 500€', '1 500–3 000€', '3 000–6 000€', '6 000€+'], required: true },
 { name: 'depart', label: 'Ville de départ souhaitée', type: 'select', options: ['Paris', 'Lyon', 'Marseille', 'Bordeaux', 'Autre'] },
 { name: 'message', label: 'Demandes particulières', type: 'textarea' },
 { name: 'consentFollowUp', label: 'J’accepte qu’Al‑Wasil me recontacte et transmette à l’agence sélectionnée les informations nécessaires pour organiser cette mise en relation.', type: 'checkbox', required: true },
 ],
 },
 avis: {
 title: 'Laisser un avis', emoji: '⭐', color: '#f59e0b',
 description: 'Vous avez testé un praticien, une librairie ou une agence Hajj ? Partagez votre expérience.',
 fields: [
 { name: 'nom', label: 'Votre prénom', type: 'text', required: true },
 { name: 'email', label: 'Email', type: 'email', required: true },
 { name: 'ressource', label: 'Nom de la ressource', type: 'text', placeholder: 'Ex: Dr. Amina Ben Salem, Librairie Tawhid', required: true },
 { name: 'categorie', label: 'Catégorie', type: 'select', options: ['Psychologue / Psy', 'Hijama', 'Roqya', 'Librairie', 'Agence Hajj / Omra', 'Piscine burkini', 'Institut / Cours', 'Autre'] },
 { name: 'note', label: 'Note', type: 'select', options: ['⭐⭐⭐⭐⭐ Excellent', '⭐⭐⭐⭐ Très bien', '⭐⭐⭐ Bien', '⭐⭐ Moyen', '⭐ Déçu(e)'], required: true },
 { name: 'message', label: 'Votre avis', type: 'textarea', required: true, placeholder: 'Décrivez votre expérience…' },
 ],
 },
 mosquee: {
 title: 'Référencer / corriger une mosquée', emoji: '', color: '#7652CA',
 description: 'Une mosquée dynamique non référencée, ou des infos incorrectes ? Aidez-nous à compléter.',
 fields: [
 { name: 'email', label: 'Votre email', type: 'email', required: true },
 { name: 'nom', label: 'Nom de la mosquée', type: 'text', required: true },
 { name: 'ville', label: 'Ville et département', type: 'text', required: true },
 { name: 'adresse', label: 'Adresse complète', type: 'text' },
 { name: 'instagram', label: 'Compte Instagram (@…)', type: 'text', placeholder: '@mosqueedegennevilliers' },
 { name: 'tiktok', label: 'Compte TikTok (@…)', type: 'text' },
 { name: 'website', label: 'Site web', type: 'text' },
 { name: 'note', label: 'Informations complémentaires ou correction', type: 'textarea' },
 ],
 },
 suggestion: {
 title: 'Suggérer une amélioration', emoji: '', color: '#7652CA',
 description: 'Une idée pour améliorer Al-Wasil ? Une fonctionnalité manquante ? On est à l\'écoute.',
 fields: [
 { name: 'nom', label: 'Votre prénom (optionnel)', type: 'text' },
 { name: 'email', label: 'Email (optionnel)', type: 'email' },
 { name: 'section', label: 'Quelle section est concernée ?', type: 'select', options: ['Site en général', 'Éducation', 'Événements', 'Solidarité', 'Santé', 'Librairies', 'Piscines', 'Hajj & Omra', 'Justice', 'Design / UX', 'Nouvelle page à créer', 'Autre'] },
 { name: 'suggestion', label: 'Votre suggestion', type: 'textarea', required: true, placeholder: 'Décrivez votre idée…' },
 ],
 },
 annonceur: {
 title: 'Partenariat & publicité', emoji: '', color: '#7652CA',
 description: 'Vous souhaitez proposer un partenariat à Al-Wasil ? Décrivez votre projet via ce formulaire.',
 fields: [
 { name: 'nom', label: 'Votre nom / Organisation', type: 'text', required: true },
 { name: 'email', label: 'Email professionnel', type: 'email', required: true },
 { name: 'type', label: 'Type de demande', type: 'select', options: ['Publicité banner', 'Article sponsorisé', 'Partenariat contenu', 'Autre'] },
 { name: 'message', label: 'Votre demande', type: 'textarea', required: true },
 ],
 },
 general: {
 title: 'Nous contacter', emoji: '', color: '#7652CA',
 description: 'Une question, une suggestion ou une demande ? Écrivez-nous.',
 fields: [
 { name: 'nom', label: 'Nom', type: 'text', required: true },
 { name: 'email', label: 'Email', type: 'email', required: true },
 { name: 'sujet', label: 'Sujet', type: 'sujet-select', required: true },
 { name: 'message', label: 'Message', type: 'textarea', required: true },
 ],
 },
};

// ── Composant principal ───────────────────────────────────────
function ContactForm() {
 const params = useSearchParams();
 const router = useRouter();
 const rawType = params.get('type') ?? 'general';
 const offerId = params.get('offer_id') ?? '';
 const partnerId = params.get('partner_id') ?? '';
 const prefilledElement = params.get('element') ?? '';
 const prefilledPage = params.get('page') ?? '';
 const type = (FORM_CONFIG[rawType as FormType] ? rawType : 'general') as FormType;
 const config = FORM_CONFIG[type];

 const [values, setValues] = useState<Record<string, string>>({});
 const [sent, setSent] = useState(false);
 const [sending, setSending] = useState(false);
 const [error, setError] = useState('');
 const [sujetAutre, setSujetAutre] = useState('');

 const provenance = () => {
  const query = new URLSearchParams(window.location.search);
  return { page: window.location.pathname, referrer: document.referrer, campaign: query.get('utm_campaign') || undefined, utm: Object.fromEntries(query.entries()) };
 };

 useEffect(() => {
  setValues({
   ...(prefilledElement ? { element: prefilledElement } : {}),
   ...(prefilledPage ? { page: prefilledPage } : {}),
  });
  setSent(false);
  setSujetAutre('');
 }, [type, prefilledElement, prefilledPage]);

 // Quand le dropdown sujet change → redirection si catégorie spécialisée
 function handleSujetChange(val: string) {
 setValues(p => ({ ...p, sujet: val }));
 const opt = SUJET_OPTIONS.find(o => o.value === val);
 if (opt?.redirectTo) {
 router.push(`/contact?type=${opt.redirectTo}`);
 }
 }

 async function handleSubmit(e: React.FormEvent) {
 e.preventDefault();
 setSending(true);
 setError('');
 try {
 const res = await fetch('/api/contact', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ type, offerId: offerId || undefined, partnerId: partnerId || undefined, fields: { ...values, ...(type === 'profil-sante' && { rpps: values.profil === 'Profession de santé ou titre réglementé' ? values.rpps : undefined, formation: values.profil === 'Pratique de bien-être ou accompagnement' ? values.formation : undefined, preuve_activite: values.profil === 'Pratique de bien-être ou accompagnement' ? values.preuve_activite : undefined }), sujet_precision: sujetAutre || undefined }, honeypot: values.website_confirm, provenance: provenance() }),
 });
 if (!res.ok) {
  const payload = await res.json().catch(() => null) as { error?: string } | null;
  throw new Error(payload?.error || 'Erreur serveur');
 }
 setSent(true);
 } catch (submissionError) {
 setError(submissionError instanceof Error ? submissionError.message : 'Une erreur est survenue. Réessaie ou écris-nous directement.');
 } finally {
 setSending(false);
 }
 }

 const ACCENT = config.color;
 const consentMissing = type === 'hajj-devis' && values.consentFollowUp !== 'true';
 const needsAutreField = values['sujet'] === 'autre' || values['sujet'] === 'suggestion' || values['sujet'] === 'avis' || values['sujet'] === 'mosquee';

 return (
 <div className="container" style={{ padding: '2rem 1rem', maxWidth: '640px' }}>

 {/* Header */}
 <div style={{ marginBottom: '2rem' }}>
 <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>{config.emoji}</div>
 <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem', lineHeight: 1.2 }}>{config.title}</h1>
 <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{config.description}</p>
 </div>

 {sent ? (
 <div style={{ padding: '2.5rem', borderRadius: '1rem', backgroundColor: '#f0fff8', border: '1px solid #a0f0c8', textAlign: 'center' }}>
 <CheckCircle size={40} color="#c9b6ec" style={{ marginBottom: '1rem' }} />
 <h2 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Message envoyé !</h2>
 <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
 Nous avons bien reçu votre demande. Barak Allahou fikoum !<br />
 Réponse sous 24–48h ouvrées.
 </p>
 <button onClick={() => setSent(false)} className="btn btn-outline" style={{ marginRight: '0.75rem' }}>
 Envoyer une autre demande
 </button>
 <a href="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
 Retour à l&apos;accueil
 </a>
 </div>
 ) : (
 <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
 <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
 <label>Site web<input tabIndex={-1} autoComplete="off" value={values.website_confirm ?? ''} onChange={e => setValues(p => ({ ...p, website_confirm: e.target.value }))} /></label>
 </div>
 {config.fields.filter(field => {
   if (type !== 'profil-sante') return true;
   if (field.name === 'rpps') return values.profil === 'Profession de santé ou titre réglementé';
   if (['formation', 'preuve_activite'].includes(field.name)) return values.profil === 'Pratique de bien-être ou accompagnement';
   return true;
 }).map(field => (
 <div key={field.name}>
 <label style={{ fontSize: '0.83rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
 {field.label}{field.required && <span style={{ color: ACCENT }}> *</span>}
 </label>

 {/* ── Cas spécial : dropdown sujet intelligent ── */}
 {field.type === 'sujet-select' ? (
 <>
 <select
 required={field.required}
 value={values[field.name] ?? ''}
 onChange={e => handleSujetChange(e.target.value)}
 style={{ width: '100%', padding: '0.7rem', borderRadius: '0.5rem', border: '1.5px solid var(--border-color)', fontSize: '0.9rem', outline: 'none', backgroundColor: 'white', boxSizing: 'border-box' }}
 >
 <option value="">-- Choisir un sujet --</option>
 <optgroup label=" Soumettre un contenu">
 {SUJET_OPTIONS.slice(0, 9).map(o => (
 <option key={o.value} value={o.value}>
 {o.label}{o.redirectTo ? ' →' : ''}
 </option>
 ))}
 </optgroup>
 <optgroup label=" Corrections & Questions">
 {SUJET_OPTIONS.slice(9, 11).map(o => (
 <option key={o.value} value={o.value}>{o.label}{o.redirectTo ? ' →' : ''}</option>
 ))}
 </optgroup>
 <optgroup label=" Avis & Communauté">
 {SUJET_OPTIONS.slice(11, 13).map(o => (
 <option key={o.value} value={o.value}>{o.label}</option>
 ))}
 </optgroup>
 <optgroup label=" Partenariats">
 {SUJET_OPTIONS.slice(13, 14).map(o => (
 <option key={o.value} value={o.value}>{o.label}</option>
 ))}
 </optgroup>
 <optgroup label=" Divers">
 {SUJET_OPTIONS.slice(14).map(o => (
 <option key={o.value} value={o.value}>{o.label}</option>
 ))}
 </optgroup>
 </select>

 {/* Redirect hint */}
 {values['sujet'] && SUJET_OPTIONS.find(o => o.value === values['sujet'])?.redirectTo && (
 <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: ACCENT }}>
 <ArrowRight size={13} /> Redirection vers le formulaire dédié…
 </div>
 )}

 {/* Champ libre si "avis", "mosquee", "suggestion" ou "autre" */}
 {needsAutreField && (
 <div style={{ marginTop: '0.75rem' }}>
 <label style={{ fontSize: '0.83rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
 Préciser le sujet <span style={{ color: ACCENT }}>*</span>
 </label>
 <input
 type="text"
 required
 placeholder="Décrivez en quelques mots…"
 value={sujetAutre}
 onChange={e => setSujetAutre(e.target.value)}
 style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', border: '1.5px solid var(--border-color)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
 />
 </div>
 )}
 </>
 ) : field.type === 'checkbox' ? (
 <label style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start', fontSize: '0.78rem', color: 'var(--text-secondary)' }}><input type="checkbox" required={field.required} checked={values[field.name] === 'true'} onChange={e => setValues(p => ({ ...p, [field.name]: String(e.target.checked) }))} /> <span>{field.label}</span></label>
 ) : field.type === 'textarea' ? (
 <textarea
 required={field.required}
 rows={4}
 placeholder={field.placeholder}
 value={values[field.name] ?? ''}
 onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
 style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', border: '1.5px solid var(--border-color)', fontSize: '0.9rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
 />
 ) : field.type === 'select' ? (
 <select
 required={field.required}
 value={values[field.name] ?? ''}
 onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
 style={{ width: '100%', padding: '0.7rem', borderRadius: '0.5rem', border: '1.5px solid var(--border-color)', fontSize: '0.9rem', outline: 'none', backgroundColor: 'white', boxSizing: 'border-box' }}
 >
 <option value="">-- Choisir --</option>
 {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
 </select>
 ) : (
 <input
 type={field.type}
 required={field.required}
 placeholder={field.placeholder}
 value={values[field.name] ?? ''}
 onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
 style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', border: '1.5px solid var(--border-color)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
 />
 )}
 </div>
 ))}

 <button type="submit" disabled={sending || consentMissing} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backgroundColor: sending || consentMissing ? '#c9bba4' : ACCENT, color: 'white', border: 'none', padding: '0.875rem', borderRadius: '0.75rem', fontSize: '0.95rem', fontWeight: 700, cursor: sending || consentMissing ? 'not-allowed' : 'pointer', marginTop: '0.5rem' }}>
 <Send size={16} /> {sending ? 'Envoi en cours…' : 'Envoyer ma demande'}
 </button>
 {error && (
 <p style={{ fontSize: '0.82rem', color: '#ef4444', textAlign: 'center' }}>{error}</p>
 )}
 <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
 Vos données sont utilisées uniquement pour traiter votre demande. Aucune revente.
 </p>
 </form>
 )}
 </div>
 );
}

export default function ContactPage() {
 return (
 <Suspense fallback={<div className="container" style={{ padding: '4rem 1rem' }}>Chargement…</div>}>
 <ContactForm />
 </Suspense>
 );
}
