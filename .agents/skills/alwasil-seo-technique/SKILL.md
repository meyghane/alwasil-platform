---
name: alwasil-seo-technique
description: "Contrôler et corriger le SEO technique d’Al-Wasil : indexation Search Console, 5xx, canonical, sitemap, maillage interne, titres, données structurées et Core Web Vitals."
---

# SEO technique Al-Wasil

1. Partir d’URL précises. Relever en production le statut, le titre rendu, la canonical, robots, les liens HTML de la rubrique au détail, le sitemap et le cas en Search Console quand accessible. Séparer exploration, indexation et classement. Un sitemap aide la découverte sans garantir l’indexation. Une réponse 403 d’un outil ne prouve pas une panne chez les visiteurs ; ne pas la contourner.
2. Corriger la cause avec le plus petit lot. Garder les URL existantes et leurs identifiants ; ne pas raccourcir les slugs pour la seule esthétique. Distinguer une fiche réellement retirée d’une panne de lecture. En maintenance, tester sur fixtures la parité détail, rubrique, carte et sitemap, sans requête Neon à grande échelle. Ne pas inscrire les démos privées ou données de test au sitemap.
3. Maillage : utiliser des liens accessibles et des liens contextuels descriptifs, sans imposer que tout texte soit cliquable. Vérifier qu’un lien mène à l’URL canonique et non à un filtre indexable ou à une redirection inutile. Hiérarchiser les H1/H2/H3 pour la lecture. Le JSON-LD est différent des titres et URLs : pour les événements, appliquer docs/event-rich-results-preflight.md ; ne baliser que le contenu visible et vérifié.
4. Performance : séparer laboratoire (PageSpeed/Lighthouse) et données terrain (Search Console/CrUX). Repères terrain au 75e percentile : LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Comparer mobile et ordinateur, avant/après, sur le même template. Pas d’objectif arbitraire de score 100. Contrôler dimensions intrinsèques, compression WebP/AVIF et priorité de l’image principale ; mesurer avant de changer.
5. Contrôler l’aperçu puis la page publique et l’URL canonique après déploiement. Dans le reçu : état précédent, test exécuté, preuve, prochaine action et statut Google séparé. Ne jamais présenter une build réussie comme une page réindexée.

Sources : [guide SEO Google](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview), [Core Web Vitals](https://web.dev/articles/vitals).
