# Validation statistique — résultats réellement obtenus

Les calculs JavaScript ont été exécutés, puis comparés à R 4.5.0, cluster 2.1.8.1 et FactoMineR 2.11 installés dans l’environnement de validation. Les fichiers de référence numériques sont dans `validation/` ; les scripts reproductibles sont dans `scripts/`.

## Méthodes

Régression : résolution SVD sur une matrice normalisée, puis restitution des coefficients et de leur covariance dans les unités brutes. Vérifications avec lm(), summary(), predict(), confint(), rstandard(), hatvalues() et cooks.distance(). VIF calculé comme 1/(1 − R²) de la régression auxiliaire centrée, avec constante, de chaque X sur les autres X. RMSE = √(SSE/n) ; erreur résiduelle σ = √(SSE/(n−p)). Le R² est centré avec constante et non centré sans constante, comme dans R.

ACP : SVD de la matrice centrée ou centrée-réduite ; variance et écarts-types avec n−1, comme prcomp(). Alignement des signes avant comparaison des vecteurs et scores. FactoMineR réduit avec le diviseur n : dans une ACP réduite, les valeurs propres et corrélations restent identiques, les scores FactoMineR sont les scores prcomp multipliés par √(n/(n−1)). Contributions individuelles : 100 × score² / ((n−1)λ) ; cos² : score² / distance² à l’origine du nuage centré. Contributions des variables : 100 × vecteur propre². Les coordonnées des variables sont les vecteurs propres multipliés par √λ ; le cercle utilise leurs corrélations avec les axes.

CAH : mise à jour de Lance–Williams exacte ; Ward sur les distances euclidiennes mises au carré, avec restitution des hauteurs par racine carrée, conformément à Ward.D2. Les sept combinaisons admises sont testées : Euclidienne × quatre agrégations et Manhattan × simple/complète/moyenne. Les étiquettes sont renumérotées selon le premier individu source de chaque classe. Ex æquo : une autre résolution déterministe des fusions est possible et ne constitue pas nécessairement une erreur.

Silhouettes : distance de l’analyse ; singleton = 0 ; silhouette non définie pour une seule classe ou une classe par individu (valeur manquante). Les inerties sont euclidiennes dans l’espace de classification ; hors Ward euclidien elles restent descriptives.

## Écarts sur le jeu de référence

Le jeu de référence déterministe comporte 24 observations et quatre variables quantitatives. Il ne couvre pas à lui seul tous les cas de données possibles. Les tests de garde supplémentaires couvrent valeurs manquantes, variables constantes, singularité, doublons, petit effectif, incompatibilité Ward/Manhattan, limites de taille et invariance des distances après ACP complète.

| Comparaison | Écart absolu maximal | Tolérance | Résultat |
|---|---:|---:|---|
| regression coefficients | 5.29442e-09 | 1e-08 | Réussi |
| regression diagnostics | 1.0969e-13 | 1e-08 | Réussi |
| regression metrics | 9.09495e-12 | 1e-08 | Réussi |
| noIntercept coefficients | 2.07462e-09 | 1e-08 | Réussi |
| noIntercept diagnostics | 4.9738e-14 | 1e-08 | Réussi |
| noIntercept metrics | 2.09184e-11 | 1e-08 | Réussi |
| VIF | 3.9968e-15 | 1e-08 | Réussi |
| pca eigenvalues | 2.22045e-15 | 1e-08 | Réussi |
| pca rotation | 8.32667e-16 | 1e-08 | Réussi |
| pca scores | 5.32907e-15 | 1e-08 | Réussi |
| pca correlations | 1.39628e-14 | 1e-08 | Réussi |
| pcaCentered eigenvalues | 4.26326e-14 | 1e-08 | Réussi |
| pcaCentered rotation | 1.44329e-15 | 1e-08 | Réussi |
| pcaCentered scores | 4.44089e-14 | 1e-08 | Réussi |
| pcaCentered correlations | 2.21871e-15 | 1e-08 | Réussi |
| euclidean_single heights | 4.44089e-15 | 1e-08 | Réussi |
| euclidean_single labels | 0 | 0 | Réussi |
| euclidean_single silhouette | 4.996e-16 | 1e-08 | Réussi |
| euclidean_complete heights | 4.21885e-15 | 1e-08 | Réussi |
| euclidean_complete labels | 0 | 0 | Réussi |
| euclidean_complete silhouette | 4.996e-16 | 1e-08 | Réussi |
| euclidean_average heights | 4.66294e-15 | 1e-08 | Réussi |
| euclidean_average labels | 0 | 0 | Réussi |
| euclidean_average silhouette | 4.996e-16 | 1e-08 | Réussi |
| euclidean_ward heights | 3.90799e-14 | 1e-08 | Réussi |
| euclidean_ward labels | 0 | 0 | Réussi |
| euclidean_ward silhouette | 4.996e-16 | 1e-08 | Réussi |
| manhattan_single heights | 4.66294e-15 | 1e-08 | Réussi |
| manhattan_single labels | 0 | 0 | Réussi |
| manhattan_single silhouette | 5.82867e-16 | 1e-08 | Réussi |
| manhattan_complete heights | 5.32907e-15 | 1e-08 | Réussi |
| manhattan_complete labels | 0 | 0 | Réussi |
| manhattan_complete silhouette | 5.55112e-16 | 1e-08 | Réussi |
| manhattan_average heights | 4.88498e-15 | 1e-08 | Réussi |
| manhattan_average labels | 0 | 0 | Réussi |
| manhattan_average silhouette | 6.66134e-16 | 1e-08 | Réussi |
| PCA Ward heights | 4.08562e-14 | 1e-08 | Réussi |
| PCA Ward labels | 0 | 0 | Réussi |
| Ward all PCA components ARI | 0 | 0 | Réussi |
| FactoMineR eigenvalues (scaled PCA) | 2.22045e-15 | 1e-08 | Réussi |
| FactoMineR variable coordinates | 1.11022e-15 | 1e-08 | Réussi |
| FactoMineR individual contributions | 3.48166e-13 | 1e-08 | Réussi |
| FactoMineR individual cos2 | 2.55351e-15 | 1e-08 | Réussi |

Les plus grands écarts, de l’ordre de 10⁻⁹, concernent les sorties des distributions et intervalles de confiance ; les écarts algébriques courants sont proches de la précision machine. La classification de Ward sur toutes les composantes non nulles sans nouvelle réduction donne ARI = 1 sur le jeu testé.

## Tests automatisés

42 tests réussis dans six fichiers, dont 10 tests du moteur, trois tests des figures et 29 tests originaux de Magrit. Les résultats proviennent de `npm test` réellement exécuté. Le type-check global du dépôt original présente déjà de nombreuses erreurs ; la réussite de Vite/Vitest ne signifie pas que l’ensemble du code satisfait `tsc --noEmit`. Les fichiers de l’extension ont fait l’objet d’un contrôle ciblé et d’une compilation de production.

## Performances mesurées

Mesures du moteur exact dans Node.js v24.22.3, sur quatre variables déterministes ; ce ne sont ni des chronométrages complets du navigateur ni des garanties sur le matériel des étudiants. Les octets des buffers sont calculés à partir des allocations réelles ; la mémoire JS observée est la valeur du tas après calcul, pas un pic de consommation totale.

| n | Temps moteur (ms) | Buffers typés (Mo décimaux) | Hiérarchie sérialisée (Mo) | Tas JS observé (Mo) |
|---:|---:|---:|---:|---:|
| 100 | 2.1 | 0.16 | 0.19 | 15.49 |
| 250 | 21.9 | 1.00 | 1.18 | 20.15 |
| 500 | 93.9 | 4.00 | 4.71 | 29.95 |
| 1000 | 547.7 | 16.00 | 18.78 | 65.21 |
| 1500 | 1572.3 | 36.01 | 42.22 | 129.10 |

Le moteur exact impose 1 500 individus maximum. Il conserve une matrice complète de distances pour les silhouettes et résultats, ce qui alourdit les projets. Calcul dans un Web Worker annulable ; aucune substitution approximative. Les tracés de grands dendrogrammes et l’édition des coupes peuvent encore ralentir le thread d’interface. Les grands cas ont été chronométrés dans Node ; la limite n’a pas été validée sur un panel de navigateurs et de machines.

## Reproduire

`node --experimental-strip-types scripts/reference-run.ts` (Node >=22 avec prise en charge du retrait de types), puis `Rscript scripts/reference.R`, puis `python3 scripts/compare-reference.py`. Installer R, cluster et FactoMineR pour cette validation uniquement ; ils ne sont pas requis par les utilisateurs de l’application. Les références CSV sont aussi livrées pour consultation sans ces outils.

Références : https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html ; https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prcomp.html ; https://stat.ethz.ch/R-manual/R-devel/library/stats/html/hclust.html ; https://stat.ethz.ch/R-manual/R-devel/library/cluster/html/silhouette.html ; https://cran.r-project.org/package=FactoMineR .
