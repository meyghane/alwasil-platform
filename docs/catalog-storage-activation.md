# Mise en service du stockage autonome (aucune activation effectuée)

## Choix recommandé à court terme

Le dépôt de code est public. Le stockage de récupération doit être un NOUVEAU dépôt GitHub privé dédié, sans collaborateur et sans Git LFS. GitHub Free autorise les dépôts privés et les runners standard des dépôts publics sans frais. Le workflow reste dans le dépôt de code public, les données restent dans le dépôt privé. La sauvegarde tout statut est chiffrée avant transfert et la clé est distincte du jeton de lecture.

Ne jamais sélectionner un dépôt existant sans rapport, ne jamais créer un PAT classique ou sélectionner « All repositories ». Ne jamais transmettre de jeton ou de clé dans un chat, dans le code ou dans un fichier de travail public.

- Documentation : https://docs.github.com/en/get-started/learning-about-github/githubs-plans
- Actions : https://docs.github.com/en/billing/concepts/product-billing/github-actions
- PAT : https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- Limites : https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github

Le dépôt n'est pas un stockage binaire illimité : surveiller la taille, car les versions PDF/SQLite chiffrées se compressent mal dans l'historique Git. Alerte préventive à 500 MiB et rotation contrôlée avant 1 GiB, avec nouvel emplacement vérifié avant suppression d'anciens historiques. Le payload public courant est d'environ 2 MiB. Le lecteur ne télécharge que le head courant à chaque rendu; les payloads identiques sont immuables et mis en cache. Vérifier également les limites de requêtes GitHub et la disponibilité lors de tests de charge. Ne pas traiter les impressions Search Console comme des appels API.

## Procédure à réaliser avant toute bascule (ordre)

1. Créer sur https://github.com/new un dépôt nommé `alwasil-catalog-recovery` sous le compte propriétaire, visibilité **Private**, avec README initial pour disposer d'une branche main. Aucun contenu privé à ce stade. Vérifier qu'aucun collaborateur ni Pages public n'est activé.
2. Sur https://github.com/settings/personal-access-tokens/new créer trois identifiants fine-grained séparés, « Only select repositories », expiration raisonnable (par exemple 90 jours), aucune permission d'organisation ou compte :
   - Lecture: uniquement `alwasil-catalog-recovery`, Contents **Read-only**; Metadata read automatique.
   - Ecriture: uniquement `alwasil-catalog-recovery`, Contents **Read and write**; Metadata read automatique.
   - Déclenchement: uniquement `alwasil-platform`, Actions **Read and write**; Metadata read automatique. Aucun Contents write nécessaire pour workflow_dispatch.
3. Vérifier les règles des Actions du dépôt source; aucune exécution sur PR non fiables disposant de secrets; protéger le code principal et limiter les identifiants de déploiement. Au moment du déploiement, vérifier les versions des actions checkout/setup-node et épingler leurs versions immuables. Configurer un rôle PostgreSQL de synchronisation dédié lecture seule, sans accès Neon Auth ni aux données privées hors catalogue. Lui autoriser uniquement la lecture des tables items, catalog_source_revision, catalog_item_changes et des colonnes partenaires requises. Ne pas utiliser le compte propriétaire Neon dans le workflow.
4. Entrer directement dans https://github.com/meyghane/alwasil-platform/settings/secrets/actions les secrets `CATALOG_SYNC_DATABASE_URL` (rôle scindé), `CATALOG_GITHUB_WRITE_TOKEN`, `CATALOG_RECOVERY_KEY_HEX` (32 octets aléatoires, clé conservée séparément dans un gestionnaire de mots de passe et sauvegardée hors GitHub). Variables non secrètes : `CATALOG_GITHUB_REPOSITORY`, `CATALOG_MIN_PUBLIC_ITEMS` (seuil de sécurité vérifié avant bootstrap). N'enregistrer aucune archive non chiffrée comme artefact Actions.
5. Le serveur applicatif (pas le navigateur des visiteurs) reçoit le token de lecture privé et le token Actions uniquement dans ses secrets : `CATALOG_GITHUB_READ_TOKEN`, `PUBLIC_CATALOG_READ_TOKEN`, `CATALOG_WORKFLOW_DISPATCH_TOKEN`; URL lecture `https://api.github.com/repos/<owner>/alwasil-catalog-recovery/contents/`, nom du dépôt source et recovery. Dans Vercel, aucune variable NEXT_PUBLIC.
6. Valider le SQL de journal dans une branche de test séparée avant de l'appliquer à la source. Vérifier la première révision sur l'environnement de test. Lancer le workflow et vérifier un commit unique qui contient à la fois head public, snapshot validé, head recovery et SQLite chiffré, jamais de fichier privé en clair. Vérifier au moins une récupération chiffrée complète et une nouvelle publication/retrait; tester redémarrage, limites et absence de fuite.
7. Activer les lecteurs indépendants du catalogue seulement après validation des deux copies et des pages. Conserver Neon au forfait actuel jusqu'à vérification des accès publics, restauration, publication et évolution des compteurs. Le passage Free est une action distincte, jamais automatique.

## Alternative

Cloudflare D1 et Workers Free pourraient servir de stockage/endpoint de snapshots avec une table de morceaux immuables et un head atomique (500 MiB par base, 5 GiB total free, quotas journaliers, sans frais de transfert). Aucun D1, KV ni Worker actuellement provisionné; l'intégration serait différente et doit être testée. Cloudflare R2 n'est pas activé et demande une souscription/checkout; ne pas l'activer sans décision explicite. Vercel Blob Hobby présente des quotas de stockage/transfert et le projet vise une exploitation commerciale : ne pas l'utiliser comme plan de stockage gratuit sans vérification de l'éligibilité. 
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/r2/get-started/
- https://vercel.com/docs/vercel-blob/usage-and-pricing

## Restauration et vérification locale

Le script `scripts/verify-postgres-backup.ts` restaure un dump PostgreSQL au format custom dans une base PGlite neuve, purement en mémoire. Il reconstitue pré-données, chaque COPY et post-données; il n'utilise jamais DATABASE_URL ni de réseau. Le SHA attendu est fourni séparément et seul le résultat agrégé (tables/lignes/statuts/contraintes) est imprimé. Il faut un binaire pg_restore local; `PG_RESTORE_BIN` peut préciser son chemin. Les propriétaires/ACL originaux ne sont pas recréés dans ce test isolé, volontairement.

```bash
PG_RESTORE_BIN=/path/to/pg_restore npx tsx scripts/verify-postgres-backup.ts "/private/backup.dump" "<expected-sha256>"
```

Ne pas placer le dump réel, son chemin utilisateur, ni des extraits de données dans ce dépôt.

