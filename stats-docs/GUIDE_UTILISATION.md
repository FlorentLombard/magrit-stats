# Guide d'utilisation

## Parcours commun

Importez les géométries et effectuez les jointures si nécessaire. Dans **Gestion des couches**, ouvrez **Choix d’une fonctionnalité de représentation ou d’analyse**, puis **Exploration** pour la couche étudiée. Choisissez la régression, l’ACP ou la CAH. Les analyses de la couche et de la méthode apparaissent dans **Analyses conservées**. Le champ technique `__mgt_stats_id` maintient la correspondance avec les géométries.

## Valeurs manquantes

Trois politiques : exclusion complète, refus de calcul, ou imputation par la médiane de chaque variable. Les réponses Y manquantes sont toujours exclues. Pour la régression, les médianes sont estimées parmi les individus à réponse observée. Le nombre d'individus exclus et le nombre de cellules imputées sont affichés. L'export individuel conserve les lignes exclues avec des cellules vides ; leur association géométrique ne change pas.

## CAH directe

Sélectionnez **Variables de la couche**, les champs numériques et le nombre de classes. La CAH utilise Ward.D2 et la distance euclidienne, avec centrage-réduction des variables activé par défaut.

Le champ du nombre de classes, la glissière et le clic dans le dendrogramme modifient la coupure de la même hiérarchie. Les profils affichent l’effectif et la moyenne de chaque variable par classe. La case de normalisation alterne entre unités originales et écarts-types par rapport aux observations utilisées dans l’analyse. Le graphique compare les classes pour la variable choisie. Le bouton **Créer la carte des classes** cartographie la coupure sélectionnée. En cas de fusions ex æquo, le champ du nombre de classes permet de choisir une coupure que la hauteur seule ne distingue pas.

## ACP indépendante

Sélectionner au moins deux variables. Le mode par défaut est centré-réduit ; désactiver la réduction pour une ACP seulement centrée. Choisir les axes X et Y pour les graphiques. Le cercle utilise les corrélations, même dans une ACP non réduite. Les résultats comprennent valeurs propres, coordonnées, contributions, cos² et matrice de corrélation.

Pour cartographier un axe, choisir CP1, CP2, etc. dans « Résultat à cartographier », puis « Créer la carte ». Les contributions, cos² et qualité cumulée du plan 1-2 sont également proposés. Chaque action crée une nouvelle couche : les précédentes restent disponibles dans le gestionnaire de couches, même si elles deviennent invisibles afin de montrer la nouvelle carte.

« Ajouter les résultats à la table » écrit les colonnes avec le préfixe saisi. Un nom déjà présent provoque un message, sans remplacement silencieux. Le renommage ou la suppression des colonnes se fait ensuite dans les outils natifs de table.

## CAH sur ACP

Choisissez **Composantes d’une ACP de la couche** dans le formulaire de CAH, ou utilisez **Lancer une CAH sur cette ACP** depuis les résultats de l’ACP. Sélectionnez les composantes manuellement, par seuil de variance cumulée ou en retenant tous les axes de variance non nulle. Les scores conservent leur pondération par défaut. Les profils portent sur les variables initiales de l’ACP.

## Régression multiple

Choisissez Y et les prédicteurs X, la part de validation et la graine du tirage. Le modèle est ajusté uniquement sur l’entraînement. Les lignes réservées ayant des X et Y complets servent au nuage observé-prédit, aux scores R², MAE, RMSE et biais, et à la carte des résidus. La carte des résidus propose des aplats de couleurs ou des symboles proportionnels. Dans ce dernier cas, la taille code la valeur absolue et la couleur indique le signe. Un biais positif correspond à une sous-estimation moyenne. Un partage aléatoire peut placer des entités proches dans les deux échantillons, ce qui limite son interprétation en présence d’autocorrélation spatiale.

Les coefficients, tests et diagnostics d’entraînement restent accessibles dans un panneau repliable. Les régressions enregistrées avec l’ancienne interface restent lisibles. Recalculez-les pour obtenir une validation.

Pour prédire, importez une autre couche ou une table avec les mêmes prédicteurs numériques et les mêmes unités. Sélectionnez-la dans **Données à prédire**. La prédiction applique les coefficients ajustés, même si Y est absent des nouvelles données. Les lignes comportant un prédicteur manquant restent vides. Exportez les valeurs en CSV ou créez une carte pour une couche géographique.

## Sélections

Cliquer sur un point, une ligne de résultat, une entité cartographique ou une branche. Ctrl / Maj ajoute des individus. Le panneau doit rester ouvert pour la sélection cartographique liée. La table attributaire reconnaît les mêmes identifiants. Il n'y a pas de sélection au lasso ni de rectangle de brossage dans cette livraison.

## Exporter et sauvegarder

Chaque tableau propose CSV et copie. Chaque graphique propose SVG et PNG à trois fois sa résolution, avec titre et légendes associés. Les exports cartographiques restent ceux du logiciel original. Le rapport HTML conserve les tableaux, graphiques et données de l'analyse active ; les cartes se sauvegardent/exportent séparément avec Magrit. Enregistrer le projet complet au format `.mjson` pour conserver les analyses et les couches. L'ancien Magrit peut lire les couches, mais ne dispose pas des nouvelles interfaces : il ne faut pas présumer qu'il conservera les analyses après une nouvelle sauvegarde.
