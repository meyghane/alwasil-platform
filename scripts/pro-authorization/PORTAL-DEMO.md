# Maquette locale SEC-03

Deux établissements et un profil fictifs, sans identifiant réel ni données persistées. Les vues sont rendues à partir du service de cours SEC-02, avec un dépôt en mémoire réservé au scénario. La maquette ne valide ni les sessions réelles ni les autorisations du stockage de production.

Tests : `node --test scripts/pro-authorization/portal-demo.test.mjs`. Pour générer une page de démo locale, exécuter depuis la racine du dépôt :

```sh
node --input-type=module -e 'import { createPortalDemo, renderDemo } from "./scripts/pro-authorization/portal-demo.mjs"; const p = createPortalDemo(); process.stdout.write(renderDemo(await p.view("demo-institut")));' > /tmp/alwasil-pro-demo.html
```

Remplacer `demo-institut` par `demo-mosquee` pour voir la seconde vue. Le pointage se teste via le scénario automatisé ; aucune soumission ou connexion depuis le HTML. Prochain contrôle : valider le contrat de stockage transactionnel sur un banc d’essai dédié et synthétique avant tout raccordement.
