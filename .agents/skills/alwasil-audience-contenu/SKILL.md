---
name: alwasil-audience-contenu
description: "Mesurer le parcours des visiteurs Al-Wasil et préparer des contenus organiques ou Reels utiles : entonnoir, consentement, veille, scripts, tests d’accroche et preuves."
---

# Audience et création de contenu Al-Wasil

1. Distinguer Search Console (visibilité Google), mesure d’audience (ce qui se passe sur le site) et résultat réel. Un clic externe vers HelloAsso ne confirme pas une inscription. Définir l’action selon la rubrique : ouverture de fiche, clic officiel d’inscription ou don, formulaire réellement envoyé. Séparer recherches sans résultat et abandons.
2. Vérifier d’abord le suivi existant : src/components/AlWasilAnalytics.tsx et src/lib/public-analytics.ts. Réutiliser les événements consentis page_view, listing_open, listing_action, filter_apply, results_empty et map_pin_select là où ils sont permis. Tester refus et acceptation avec données synthétiques ; ne pas collecter données privées, notes d’élèves, champs de formulaire ou paramètres d’URL bruts. PostHog est une option à évaluer, pas un prérequis. Pas de nouveau pixel, replay ou envoi tiers sans validation spécifique.
3. Veille créative : lire des contenus publics et noter lien, sujet, premier plan, accroche, délai jusqu’à la réponse et preuve. Ajouter hypothèse et résultat au registre. Distinguer observations et estimations ; pas de compte fictif, faux commentaires/avis ou achat d’engagement.
4. Faire des scripts courts : vrai problème, réponse visible tôt, preuve issue d’une fiche publique, un geste final. Garder Poppins Bold pour les titres et Medium pour les infos, et contrôler le rendu final. Ne pas promouvoir comme disponible un événement complet. Respecter droits et validations de publication.
5. Changer une variable à la fois, relever à durée comparable les données disponibles (rétention, partages, visites ou clics utiles) et annoncer seulement un résultat mesuré. Comparer deux variantes avant de généraliser ; conserver le lien et la limite de la mesure.
