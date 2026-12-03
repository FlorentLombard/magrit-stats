# Guide d'utilisation

## Parcours commun

Importer les géométries et, si nécessaire, effectuer les jointures avec les outils originaux de Magrit. Les champs numériques sont ensuite proposés dans le panneau multivarié. Choisir la couche et un identifiant affiché, nommer l'analyse et sélectionner les variables. Les identifiants affichés peuvent être dupliqués ; la correspondance avec les géométries repose sur le champ technique persistant `__mgt_stats_id`. Ne pas supprimer ni modifier ce champ.

Les analyses calculées ne s'écrasent pas entre elles. Elles apparaissent dans « Analyses conservées ». Le nom est modifiable. « Dupliquer » permet notamment de conserver une coupe de CAH avant de la modifier. Le changement interactif de k modifie l'analyse active et ses cartes liées : dupliquer préalablement pour comparer deux coupes distinctes. Retirer une analyse ne supprime pas automatiquement les colonnes ou cartes déjà produites.

## Valeurs manquantes

Trois politiques : exclusion complète, refus de calcul, ou imputation par la médiane de chaque variable. Les réponses Y manquantes sont toujours exclues. Pour la régression, les médianes sont estimées parmi les individus à réponse observée. Le nombre d'individus exclus et le nombre de cellules imputées sont affichés. L'export individuel conserve les lignes exclues avec des cellules vides ; leur association géométrique ne change pas.

## CAH directe

Aucune ACP préalable n'est nécessaire. Sélectionner les variables et choisir le centrage-réduction, activé par défaut. Choisir Euclidienne ou Manhattan, puis Ward.D2, liaison simple, complète ou moyenne. Ward.D2 est indisponible avec Manhattan. Fixer k. Les profils reviennent aux unités d'origine et aux moyennes standardisées par rapport à l'ensemble des individus effectivement analysés.

La CAH fournit dendrogramme, effectifs, profils, heatmap, barres, boxplots, silhouettes, hauteurs et sauts de fusion. Changer k avec le champ ou la glissière, ou cliquer dans le fond du dendrogramme pour positionner la coupure. Cliquer sur une branche sélectionne ses individus. La glissière de zoom et le défilement horizontal rendent les étiquettes accessibles. Une coupure par hauteur ne peut séparer des fusions exactement ex æquo ; le champ k reste utilisable.

Les noms et couleurs des classes se modifient dans le panneau et se répercutent sur ses cartes liées. Les modifications de couleurs faites directement dans les outils cartographiques natifs ne sont pas automatiquement répercutées vers les graphiques : préférer l'éditeur de classes du panneau pour maintenir cette cohérence.

## ACP indépendante

Sélectionner au moins deux variables. Le mode par défaut est centré-réduit ; désactiver la réduction pour une ACP seulement centrée. Choisir les axes X et Y pour les graphiques. Le cercle utilise les corrélations, même dans une ACP non réduite. Les résultats comprennent valeurs propres, coordonnées, contributions, cos² et matrice de corrélation.

Pour cartographier un axe, choisir CP1, CP2, etc. dans « Résultat à cartographier », puis « Créer la carte native ». Les contributions, cos² et qualité cumulée du plan 1-2 sont également proposés. Chaque action crée une nouvelle couche : les précédentes restent disponibles dans le gestionnaire de couches, même si elles deviennent invisibles afin de montrer la nouvelle carte.

« Ajouter les résultats à la table » écrit les colonnes avec le préfixe saisi. Un nom déjà présent provoque un message, sans remplacement silencieux. Le renommage ou la suppression des colonnes se fait ensuite dans les outils natifs de table.

## CAH sur ACP

Depuis les résultats de l'ACP, « Lancer une CAH sur cette ACP », ou choisir ce mode dans le formulaire. Sélectionner les composantes manuellement, toutes les composantes de variance non nulle, ou le seuil de variance cumulée. Le formulaire ne réduit pas à nouveau les scores par défaut. L'option avancée de réduction change les distances et doit être justifiée.

Les profils portent sur les variables initiales de l'ACP. La projection factorielle montre les classes et leurs centres ; les enveloppes convexes sont tracées lorsque trois points non colinéaires au minimum le permettent.

## Régression multiple

Choisir Y et plusieurs X. La constante est activée par défaut. Les coefficients sont fournis en unités brutes et standardisées ; la normalisation interne des X améliore la stabilité sans changer les prédictions. Les sorties comprennent tests de Student et Fisher, IC, R², R² ajusté, RMSE, MAE, VIF, résidus, leviers et Cook.

Les performances affichées portent sur les données d'ajustement, sans validation croisée. La carte des résidus utilise par défaut des bornes symétriques autour de zéro : résidu = observé − prédit, positif pour une sous-estimation, négatif pour une surestimation.

## Comparaisons et sélections

Choisir une deuxième CAH dans les résultats d'une classification. La contingence et l'ARI utilisent uniquement les identifiants communs. Les cartes de comparaison réutilisent les rendus natifs et la projection courante. Le rapprochement facultatif des couleurs est une correspondance gloutonne, pas un appariement optimal garanti.

Cliquer sur un point, une ligne de résultat, une entité cartographique ou une branche. Ctrl / Maj ajoute des individus. Le panneau doit rester ouvert pour la sélection cartographique liée. La table attributaire reconnaît les mêmes identifiants. Il n'y a pas de sélection au lasso ni de rectangle de brossage dans cette livraison.

## Exporter et sauvegarder

Chaque tableau propose CSV et copie. Chaque graphique propose SVG et PNG à trois fois sa résolution, avec titre et légendes associés. Les exports cartographiques restent ceux du logiciel original. Le rapport HTML conserve les tableaux, graphiques et données de l'analyse active ; les cartes se sauvegardent/exportent séparément avec Magrit. Enregistrer le projet complet au format `.mjson` pour conserver les analyses et les couches. L'ancien Magrit peut lire les couches, mais ne dispose pas des nouvelles interfaces : il ne faut pas présumer qu'il conservera les analyses après une nouvelle sauvegarde.
