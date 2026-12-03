# Recette finale de la version compilée

Version de production réellement ouverte dans Chrome depuis un serveur statique, sans serveur Vite de développement. Chargement du projet sauvegardé par le mécanisme natif `reload` : quatre analyses et cinq cartes retrouvées. Les graphiques de régression, ACP et classification ont été reconstruits à partir du projet.

Les sélections plan factoriel → géométrie et branche → individus du plan ont été observées. Les cartes comparées côte à côte ont affiché 44 chemins pour les deux jeux de 22 régions. Les enveloppes convexes et centres de classes sont visibles dans la capture CAH sur ACP. Le passage à l'interface française a été effectué.

## Exports réellement téléchargés puis inspectés

- SVG du cercle : largeur 600, hauteur 696, présence du graphique principal, titre et légende.
- PNG : 1800 × 2088 pixels ; fichier décodé et vérifié non uniforme.
- CSV des individus : 22 lignes de données et une ligne d'en-tête.
- Rapport HTML : 10 tableaux, graphiques SVG et objet d'analyse JSON intégrés.

Les fichiers inspectés sont dans `validation/export-examples/`. Les tests des figures vérifient également la sélection du SVG principal malgré une légende SVG et l'égalité des échelles du cercle des corrélations.

Les captures réelles sont livrées séparément. La réouverture par le sélecteur de fichiers automatisé reste non concluante. Un ancien projet officiel 2.0.18 a fait l'objet d'une tentative de chargement, mais le contrôle navigateur a expiré : cette compatibilité n'est pas déclarée validée. Les vérifications Firefox, Safari, Edge et Windows restent à réaliser.

42 tests automatisés réussis et 43 comparaisons numériques avec R/FactoMineR réussies. Les limites générales demeurent celles de ETAT_FONCTIONNALITES.md.
