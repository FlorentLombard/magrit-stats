# Documentation technique de l'extension

`engine.ts` prépare les données et expose regression, pca, hierarchy, cutTree, cluster, profiles et adjustedRand. Les indices d'origine, exclusions et imputations sont renvoyés avec les résultats. Les variables constantes et les modèles singuliers sont rejetés avec des messages français/anglais.

`worker.ts` reçoit méthode et arguments, calcule et restitue résultat ou erreur. `client.ts` gère le Worker et son annulation. Aucun téléversement des données n'est effectué.

`store.ts` définit AnalysisRecord, états de panneau et sélection, ajout d'identifiants persistants, conservation/suppression des analyses. Les métadonnées optionnelles sont attachées aux descriptions de couches originales et sont donc incluses par les exports de projets natifs.

`integration.ts` produit les colonnes, ajoute les champs sans écrasement silencieux, crée des couches/legendes natives et actualise les classes des cartes liées lors des modifications du panneau. L'ajout d'attributs et les nouvelles cartes se font par clé persistante et non par un collage des tableaux filtrés.

`Panel.tsx` contient formulaire, historique, aide, exports, comparaisons et actions de cartographie. `Results.tsx` utilise Observable Plot pour les diagnostics, l'ACP et les classifications ; dendrogramme SVG avec navigation et coupure. `ComparisonMaps.tsx` réutilise les rendus catégoriels natifs. `Chart.tsx`, `Table.tsx`, `exports.ts` gèrent les vues et exports.

Raccordements au logiciel original : menu LeftMenu.tsx, montage AppPage.tsx, types LayerDescription de global.d.ts, directive bind-data.ts et clic/mise en évidence des lignes de TableWindow.tsx. Le sélecteur d'import de projet est attaché au DOM pour une meilleure compatibilité des contrôles de fichier. Le lien du manuel devient relatif. Le moteur de rendu, les outils de représentation et les migrations historiques sont conservés.

Le projet contient les paramètres, résultats et données nécessaires à reconstruire les graphiques ; ceux-ci ne sont pas sérialisés comme objets DOM. La réduction de taille des projets, la validation de schéma de l'extension, les tests complets de réouverture et un bus de sélection plus extensible sont les principaux travaux de maintenance restants.
