# Audit technique préalable et choix d'intégration

## Référence réellement récupérée

Dépôt officiel : https://github.com/riatelab/magrit . Clone complet réalisé, branche dérivée locale `feature/multivariate`, sans modification du dépôt officiel. Version stable sélectionnée : v2.4.2, publiée le 17 août 2026 ; commit 91c760584db9264cf7f2b08f08e90b3b9c11a047. La provenance est également enregistrée dans UPSTREAM_STATS.json. Les futurs tags ne sont pas incorporés automatiquement.

## Architecture observée

Application SolidJS et TypeScript, construite avec Vite. Rendus cartographiques SVG/D3, statistiques descriptives avec simple-statistics et statsbreaks, graphiques avec Observable Plot, import géographique avec geoimport/GDAL WebAssembly, opérations GEOS et autres modules WASM, tables AG Grid, stockage IndexedDB via Dexie. Plusieurs langues sont présentes dans typesafe-i18n.

Les couches, tables, champs, rendus et légendes sont dans LayersDescriptionStore ; la projection et la mise en page dans MapStore ; les états globaux dans GlobalStore. La table attributaire possède ses outils d'édition et d'export. Le projet JSON enregistre les descriptions de couches, leurs FeatureCollections, les champs, les légendes, les tables, les paramètres de carte et les réglages. Le chargeur applique les migrations historiques de `helpers/project.ts`.

Les sélections originales sont conçues pour l'information et les traitements cartographiques, sans bus unique pour tous les graphiques multivariés. L'extension ajoute un petit état de sélection partagé, raccordé à la directive bind-data et à la table attributaire, avec des clés persistantes. Elle conserve les autres usages des données SVG liées.

Magrit comprend déjà corrélations et régression linéaire simple avec certains diagnostics et rendus de résidus. Cette fonctionnalité reste en place. ACP, régression à plusieurs X et CAH exacte sont ajoutées dans un module distinct.

## Intégration retenue

- Moteur statistique indépendant dans `src/multivariate/engine.ts`, sans dépendance au DOM.
- SVD avec ml-matrix et distributions de Student/Fisher avec jStat ; deux dépendances MIT ajoutées.
- Exécution des calculs via un Web Worker annulable.
- Panneau d'analyses ajouté à la barre latérale native ; style général et fonctions originales conservés.
- Analyses stockées dans un champ optionnel `multivariate` des couches. Un ancien projet sans ce champ reste valide. La conservation des analyses par une réexportation depuis une ancienne application non enrichie n'est pas garantie.
- Résultats reliés aux géométries avec `__mgt_stats_id` plutôt que par une simple position après filtrage.
- Cartes produites comme couches natives choroplèthes numériques ou qualitatives, avec légendes natives ; paramètres modifiables dans Magrit.
- L'extension fournit français et anglais. Les autres langues originales restent disponibles, avec recours au français pour les nouveaux contenus si la langue n'est pas l'anglais.

## Compilation et hébergement

La première compilation non modifiée a épuisé le tas Node, puis une tentative avec allocation plus élevée a été arrêtée par le système. La compilation de référence a réussi après ciblage ES2022 et suppression de la transformation inutile du top-level await. Le code fonctionnel original a été exécuté dans Chrome et un jeu de données natif chargé. L'extension conserve ES2022 : les anciens navigateurs ne prenant pas en charge ces primitives ne sont pas ciblés.

L'application compilée est statique, base Vite `./`, sans serveur de calcul. Le manuel original est compilé séparément et placé dans `manual/`. Le lien du manuel, précédemment absolu à la racine du domaine, a été rendu relatif pour le déploiement en sous-dossier. Le déclenchement de publication GitHub Pages reste manuel.

## Limites critiques

L'exactitude de la CAH coûte O(n³) en temps dans l'implémentation livrée et O(n²) en mémoire. La matrice des distances conservée pour les silhouettes alourdit sensiblement la taille des projets. Une limite explicite de 1 500 individus est imposée. Le moteur pourrait être remplacé ultérieurement par une implémentation exacte plus performante, avec les mêmes références de validation.

La conservation des résultats complets simplifie la réouverture mais augmente les fichiers. Les duplications de couches dans les cartes natives dupliquent également les données lors de la sérialisation JSON. Les grands dendrogrammes et certaines coupes sont encore traités côté interface après le calcul de la hiérarchie. Les sélections par clic et Ctrl/Maj sont développées ; lasso et brossage rectangulaire restent absents.

Les grands tests de compatibilité inter-navigateurs et la totalité des parcours originaux n'ont pas été couverts. Le sélecteur de fichiers de l'environnement automatisé a échoué et entraîné des interruptions ; la réouverture par ce sélecteur n'est pas présentée comme validée. Un correctif attache le champ de fichier au DOM, mais il reste à revalider dans un navigateur utilisateur ordinaire.

## Licence et crédits

Le projet déclare GPL-3.0-or-later. LICENSE, README original, CITATION.cff et les crédits d'origine sont conservés. Une redistribution de cette version doit permettre l'accès à son code source correspondant, conserver les mentions et identifier la version dérivée. Aucune affiliation ou approbation par les auteurs originaux n'est revendiquée.
