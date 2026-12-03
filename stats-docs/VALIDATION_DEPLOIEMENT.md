# Validation du déploiement

## Vérifications locales du 3 décembre 2026

- Source utilisée : archive jointe Magrit_Stats_Portable_Code_Source(2).zip, dérivée de Magrit 2.4.2.
- Les 42 tests existants passent sur Node.js 24. Le workflow utilise Node.js 22.
- Les 43 comparaisons aux références enregistrées de R et FactoMineR passent après recalcul des résultats JavaScript. Le plus grand écart absolu constaté est indiqué dans `validation/comparison.json`. Les comparaisons portent sur le jeu de référence `validation/fixture.json`.
- Les compilations Vite et VitePress aboutissent. Les chemins Vite sont relatifs et le manuel est compilé avec la base `/magrit-stats/manual/`. Vite signale des avertissements de lint et de compatibilité de dépendances.
- L’examen des appels réseau du code applicatif identifie la lecture des exemples statiques et le chargement à la demande d’un projet par URL. Les analyses multivariées et le traitement des fichiers locaux n’appellent pas de serveur de calcul.
- L’examen des fichiers destinés au dépôt ne relève pas de clés privées, de jetons d’accès reconnaissables ou d’exécutables Windows. Le jeu pédagogique provient des données publiques Eurostat/GISCO fournies par Magrit. Les sources et conditions de réutilisation sont décrites dans `SOURCES_DEMO.md`.

## Recette sur GitHub Pages

En attente de publication. Les résultats locaux ne valident pas encore les parcours d’import et d’export, les cartes, les graphiques, les requêtes réseau ni la compatibilité Chrome, Firefox et Edge sur l’instance publique.
