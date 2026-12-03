# État de livraison

| Fonction | Développement | Validation |
|---|---|---|
| Véritable dérivé Magrit et outils natifs conservés | Réalisé | Compilation et essais ciblés ; non-régression exhaustive non réalisée |
| Régression multiple SVD, tests et diagnostics | Réalisé | Numérique comparée à R et parcours principal exécuté |
| ACP, scores, contributions et cos² | Réalisé | Comparée à prcomp et FactoMineR ; vues principales exécutées |
| CAH directe autonome | Réalisé | Comparée à hclust/dist/cutree/silhouette ; interface exécutée |
| CAH sur ACP | Réalisé | Comparée à R ; interface exécutée ; équivalence ACP complète testée |
| Graphiques et tableaux demandés | Réalisé | Affichage principal vérifié ; pas tous les réglages et exports |
| Cartes natives éditables | Réalisé | Classes, composantes, prédictions et résidus affichés |
| Plusieurs analyses et colonnes attributaires | Réalisé | Ajout des scores et conservation en session vérifiés |
| Comparaison ARI et contingence | Réalisé | Calculs et affichage principal vérifiés |
| Comparaison cartographique côte à côte | Réalisé | Affichage côte à côte vérifié dans la version compilée |
| Sélections synchronisées par clés stables | Réalisé | Validation complète aller-retour à terminer |
| Enregistrement des analyses dans les projets | Réalisé | Sauvegarde et réouverture par URL réussies ; sélecteur automatisé non concluant |
| Lecture des anciens projets | Structure de migration conservée | Essai navigateur de réouverture à terminer |
| CSV, SVG, PNG, HTML | Réalisé | Exemples SVG/PNG/CSV/HTML téléchargés et inspectés ; audit exhaustif de tous les exports à terminer |
| Français/anglais pour l'extension | Réalisé | Interfaces française et anglaise affichées ; autres langues natives préservées |
| Hébergement statique et workflow Pages | Préparé | Compilation locale ; workflow distant non exécuté |
| Jeu français réel et projet pédagogique | Réalisé | Données et modèles exécutés ; métadonnées fines des séries à compléter |
| Tests scientifiques de garde | Réalisé | 42 tests automatisés réussis, 43 comparaisons numériques réussies |
| Grand effectif CAH | Limite exacte de 1 500 | Mesures du moteur Node ; panel de matériels/navigateurs absent |
| URL publique sans compte | Non publiée | Publication sous votre identité non autorisée |
| Lasso et brossage rectangulaire | Non réalisés | Sélection par clic + Ctrl/Maj disponible |
| Nombre de composantes retenues dans une ACP autonome | Partiel | Tous les axes sont calculés et cartographiables ; seuil/choix d’axes pour la CAH sur ACP disponibles, mais pas de paramètre persistant de troncature de l’ACP autonome |
| Paramètre séparé de standardisation de la régression | Pas de transformation utilisateur supplémentaire | Normalisation numérique interne et coefficients bruts/standardisés toujours fournis |
| Validation croisée des régressions | Non réalisée | Performances d'ajustement explicitement distinguées |
| Autocorrélation et modèles spatiaux | Hors calculs de cette livraison | Limites pédagogiques explicites ; aucun test spatial ajouté |

Cette livraison est une version de développement fonctionnelle avec validation numérique ciblée et essais réels, assortie de limites techniques explicites. Elle ne constitue pas une qualification exhaustive pour un déploiement pédagogique à grande échelle sans recette complémentaire.
