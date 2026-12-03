# Tests fonctionnels — périmètre réellement exécuté

Les essais ci-dessous ont eu lieu dans Chrome de l'environnement de travail. Une nouvelle série de captures réelles de la version compilée est livrée dans l’archive de captures. Aucune capture générée ou maquette n'est utilisée.

| Essai | Résultat observé |
|---|---|
| Exécution du Magrit officiel compilé | Interface native affichée et catalogue d'exemples utilisé |
| Chargement du jeu original NUTS 2 | Géométries et attributs chargés |
| Nouveau menu multivarié | Affiché dans la barre latérale native |
| CAH directe sans ACP | Calcul sur 22 régions ; dendrogramme, profils et carte affichés |
| ACP autonome | Calcul, cercle, projection, variance, tableaux et CP1/CP2 affichés |
| CAH sur ACP depuis ses résultats | Calcul sans nouvelle réduction ; profils initiaux et projection classée affichés |
| Comparaison des classifications | Contingence et profils affichés sur les individus communs |
| Régression à quatre X | Coefficients, diagnostics et indicateurs affichés |
| Cartes natives classes, CP1, CP2, prédites, résidus | Produites dans l'interface et visibles dans le rendu Magrit |
| Ajout des colonnes ACP à la table | Effectué ; nouvelles colonnes proposées dans une analyse suivante |
| Sauvegarde du projet enrichi | Fichier JSON réellement téléchargé et récupéré |
| Sauvegarde native d'un projet de référence | Effectuée dans le Magrit original |
| Réouverture via le sélecteur de fichier automatisé | Non conclue : erreur de contrôle du champ fichier puis perte de session |
| Réouverture du projet enrichi par le chargement URL natif | Réussie sur la version compilée : quatre analyses et cinq cartes retrouvées |
| Ancien projet dans le nouveau chargeur | Non confirmé en navigateur pendant cette livraison |
| Clics liés carte/graphique/table/dendrogramme | Plan factoriel vers géométrie et branche vers plan factoriel observés ; validation complète aller-retour non terminée |
| Édition de k et couleurs avec mise à jour des cartes | Développée ; tous les parcours ne sont pas vérifiés |
| Cartes comparées côte à côte et enveloppes convexes | Affichées dans la version compilée ; captures réelles fournies |
| SVG, PNG, CSV et rapport HTML | Exemples réellement téléchargés dans la version compilée et inspectés ; tests des figures réussis ; voir RECETTE_FINALE.md |
| Import de formats utilisateurs et jointures | Fonctions natives conservées ; parcours complets non rejoués |
| Mise en page et export des cartes | Composants natifs conservés ; audit exhaustif de régression non réalisé |
| Interface française et anglaise | Affichées dans la version compilée |
| Firefox, Safari, Edge, Windows, Electron | Non testés dans cette session |

L'application n'est donc pas présentée comme validée intégralement sur tous les navigateurs ni sur toutes les fonctionnalités originales. Les résultats statistiques ont un niveau de validation distinct, documenté avec leurs écarts numériques.
