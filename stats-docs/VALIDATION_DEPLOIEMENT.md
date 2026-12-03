# Validation du déploiement

## Vérifications locales du 3 décembre 2026

- Source utilisée : archive jointe Magrit_Stats_Portable_Code_Source(2).zip, dérivée de Magrit 2.4.2.
- Les 42 tests existants passent sur Node.js 24. Le workflow utilise Node.js 22.
- Les 43 comparaisons aux références enregistrées de R et FactoMineR passent après recalcul des résultats JavaScript. Le plus grand écart absolu constaté est indiqué dans `validation/comparison.json`. Les comparaisons portent sur le jeu de référence `validation/fixture.json`.
- Les compilations Vite et VitePress aboutissent. Les chemins Vite sont relatifs et le manuel est compilé avec la base `/magrit-stats/manual/`. Vite signale des avertissements de lint et de compatibilité de dépendances.
- L’examen des appels réseau du code applicatif identifie la lecture des exemples statiques et le chargement à la demande d’un projet par URL. Les analyses multivariées et le traitement des fichiers locaux n’appellent pas de serveur de calcul.
- L’examen des fichiers destinés au dépôt ne relève pas de clés privées, de jetons d’accès reconnaissables ou d’exécutables Windows. Le jeu pédagogique provient des données publiques Eurostat/GISCO fournies par Magrit. Les sources et conditions de réutilisation sont décrites dans `SOURCES_DEMO.md`.

## Recette sur GitHub Pages du 3 décembre 2026

L’application, le manuel, le jeu GeoJSON, le projet de démonstration et la licence répondent en HTTPS. Les ressources d’application ont été contrôlées avec les types MIME JavaScript et WebAssembly attendus.

| Navigateur | Environnement | Résultat |
| --- | --- | --- |
| Google Chrome | Ubuntu, mode automatisé | Réussi |
| Mozilla Firefox | Ubuntu, mode automatisé | Réussi |
| Microsoft Edge | Windows, mode automatisé | Réussi |

La recette a exécuté dans chaque navigateur la CAH directe, l’ACP, la CAH sur les composantes d’une ACP calculée pendant l’essai et la régression multiple. Elle a contrôlé l’affichage de graphiques et la création de couches cartographiques pour CP1 et les résidus. Elle a téléchargé des fichiers CSV, HTML, SVG, PNG et MJSON, réimporté le projet MJSON comme fichier local et rechargé le projet pédagogique hébergé. L’interface principale a été vérifiée en français, puis l’entrée de l’extension en anglais.

Aucune exception JavaScript non interceptée, réponse HTTP en erreur ni requête vers un serveur externe n’a été observée sur le parcours principal. Les données géographiques et statistiques utilisées sont les attributs du GeoJSON pédagogique. L’import de fichiers de données séparés, les jointures, la synchronisation complète des sélections et l’ensemble des outils historiques de Magrit restent hors de cette recette.

Les 42 tests et les 43 comparaisons aux références enregistrées de R et FactoMineR passent également dans le workflow GitHub Actions. L’écart absolu maximal de la comparaison locale est de 5,30 × 10⁻⁹. Le jeu pédagogique vérifie l’exécution dans le navigateur, tandis que le jeu de référence sert à vérifier la précision numérique des méthodes.

- [Déploiement GitHub Pages](https://github.com/FlorentLombard/magrit-stats/actions/runs/47099253310)
- [Recette en ligne et journaux par navigateur](https://github.com/FlorentLombard/magrit-stats/actions/runs/47100310799)
- [Périmètre et limites de l’extension](ETAT_FONCTIONNALITES.md)
