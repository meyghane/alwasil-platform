# Marquage Al-Wasil
## Actif côté site
Le choix de mesure est enregistré localement, dure 180 jours et peut être modifié dans le pied de page. Avant un accord ou après refus, la mesure d’audience est inactive. Le stockage nécessaire au fonctionnement du site n’est pas assimilé à la mesure d’audience.
Le collecteur du site conserve uniquement des compteurs journaliers. Il ne reçoit ni URL brute, ni texte de recherche, ni utilisateur, ni position, ni adresse IP dans sa charge utile. Les routes privées, les parcours de santé et les demandes de devis sont exclus de ce collecteur. Le tableau interne totalise à part les formulaires et devis déjà enregistrés dans le service.
Les statistiques de la série agrégée démarrent lors du déploiement. L’ancienne série n’est pas fusionnée avec les nouveaux compteurs.
## Préparer puis contrôler Google
Garder NEXT_PUBLIC_ALWASIL_GTM_ENABLED désactivé tant que le conteneur et le flux GA4 du domaine n’ont pas été vérifiés. Ne pas lancer deux systèmes externes ou configurer une balise sans accord. Phase initiale externe limitée à l’accueil sans paramètres, le reste demeure dans les compteurs internes.
Dans un espace de travail GTM distinct, exporter la version publiée pour retour arrière. Vérifier tout tag hérité avant de l’approuver. Créer une balise Google avec le flux GA4 confirmé, sans vue automatique. Désactiver dans le flux le suivi automatique des changements d’historique, du scroll et des formulaires. Ne pas ajouter de publicités, User-ID, Google Signals, balises HTML libres, audiences ou relecture.
| Événement entrant | Nom GA4 | Paramètres permis |
|---|---|---|
| aw_page_view | page_view | titre générique et accueil canonique uniquement |
| aw_section_view | section_view | section (valeurs fermées du site) |
| aw_scroll_depth | scroll_depth | depth_pct numérique : 50 ou 90 |
Exiger analytics_storage accordé sur chaque balise. Une seule balise par événement. Ne pas publier si le conteneur inclut des partenaires non vérifiés.
En aperçu sur navigateur dédié : profil vierge, refus, accord, retrait, fermeture/reprise et passage de l’accueil à une route exclue. Dans l’onglet réseau, aucune requête Google avant choix, après refus/retrait ni sur les routes exclues, même après navigation interne. Vérifier 1 page_view, section et scroll dans Tag Assistant et GA4 DebugView. Contrôler le trafic réel dans GA4 Realtime après publication. Rétablir l’ancienne version sûre et désactiver le flag au moindre écart.
