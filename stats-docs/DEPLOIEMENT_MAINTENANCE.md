# Déploiement et maintenance

## GitHub Pages

Le dépôt de déploiement est `FlorentLombard/magrit-stats`. La source Pages doit être réglée sur **GitHub Actions**. Toute modification de `main` lance le workflow `pages-stats.yml`, qui peut également être relancé manuellement depuis Actions.

Le workflow installe les dépendances sans les scripts Electron, exécute les tests et les comparaisons aux références R et FactoMineR, compile l’application et place le manuel sous `/magrit-stats/manual/`. Il publie `dist/app` sur GitHub Pages. Seul le job de déploiement réussi confirme la publication. La recette en ligne vérifie ensuite l’import, les analyses, les cartes, les graphiques et les exports sur le site hébergé.

## Recette de la version en ligne

Après un déploiement, lancer **Validate Magrit Stats on GitHub Pages** depuis Actions. Le workflow exécute la recette Playwright sur Chrome, Firefox et Microsoft Edge. Le test charge les données des régions françaises, recalcule les quatre analyses, vérifie les cartes, effectue les exports et recharge un projet. Les utilisateurs de Magrit Stats accèdent directement à l’application par leur navigateur.

## Hébergement statique manuel

Décompresser l'archive application et transférer tout son contenu sur le serveur. Conserver les noms et chemins relatifs. Servir `.wasm` avec `application/wasm`, JavaScript comme JavaScript, sans redirection HTML des ressources absentes. Une racine ou un sous-dossier conviennent à l'application (base Vite `./`). Le manuel livré utilise la base `/manual/` ; pour un sous-dossier, le reconstruire avec MAGRIT_DOCS_BASE=/nom-du-dossier/manual/ ou utiliser le manuel officiel.

Le code source doit être fourni aux destinataires conformément à la GPL v3+. Pour une mise en ligne publique, publier le dépôt source correspondant ou proposer un lien vers l'archive source complète. Le serveur local n'écoute que sur 127.0.0.1. Ne pas utiliser ce serveur de développement comme hébergement public.

## Reprendre les mises à jour de Magrit

Dans un dépôt Git initialisé avec cette version :

```sh
git remote add upstream https://github.com/riatelab/magrit.git
git fetch upstream --tags
git switch -c integration/nouvelle-version
```

Examiner la version amont, puis effectuer le merge du tag retenu. Les principaux raccordements à surveiller sont LeftMenu.tsx, AppPage.tsx, bind-data.ts, TableWindow.tsx, global.d.ts et les types des rendus/légendes. Ne pas fusionner automatiquement sans contrôler les migrations de projets. Exécuter les tests, les comparaisons R et les scénarios fonctionnels, puis reconstruire. L'archive conserve des patchs de l'extension et UPSTREAM_STATS.json pour identifier la provenance.

## Dépendances et confidentialité

Les deux dépendances statistiques ajoutées sont ml-matrix 6.12.1 et jstat 1.9.6 (MIT). Les bibliothèques de tracé, de cartographie et de stockage sont celles de Magrit. Les analyses s'exécutent localement ; aucun service distant de calcul, compte utilisateur ou paiement n'est ajouté. Un serveur web reste nécessaire pour distribuer les fichiers de l'application. Les liens externes documentaires ne transmettent pas les données importées.
