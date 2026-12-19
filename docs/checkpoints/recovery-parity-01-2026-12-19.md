# REC-PARITY-01 : fallback sur incident quota, 19 décembre 2026

- Source testée : branche refactor/catalog-neon-independence à ac141e58515198415f36cff96f9e151d200a17d4. Modules réels de détail et de secours chargés dans Node 25, accès Neon simulé par son erreur quota HTTP 402, aucune lecture de base ni réseau.
- Reproduit avant le patch : 4/5 tests, une fiche de secours du 15 décembre à Strasbourg, expirée, propage l’erreur de quota au lieu de renvoyer une absence. Cas de comparaison : une fiche active conserve sa description, son adresse et son lien officiel.
- Après le patch : 5/5. La fiche active reste lisible, la fiche expirée reste absente du sitemap et du détail, le dernier jour en heure de Paris reste inclus, une référence inconnue ne devient pas automatiquement un 404 sur erreur de quota. Préciser : test de la couche réelle de données, pas de requête HTTP à l'application Next ni de build complet.
- Changement limité aux événements explicitement datés de la sélection de secours lors d'un quota dépassé. La copie de 773 fiches reste un inventaire étroit et ne contient ni descriptions, ni liens de détail, ni coordonnées : ne pas déployer cette copie comme catalogue complet.
- Reste à tester : publication paritaire sur listes, Agenda, carte et sitemap, contenu complet public, application Next sans Neon, rollback et comparaison des deltas récents. Aucun déploiement, accès Neon, changement de bannière ou dépense.

- Suite le 19 décembre : 7/7 tests sur le même incident simulé, y compris cartes et liens canoniques Agenda, Apprentissage et Solidarité. La carte géographique et l’application intégrale restent à vérifier.
