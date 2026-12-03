# Magrit – Analyse multivariée

Version dérivée du véritable Magrit 2.4.2 (CNRS / UAR RIATE), sous GPL v3 ou ultérieure. Le fichier README.md original, les crédits, le code original, les traductions, les données et les licences sont conservés. Référence exacte : UPSTREAM_STATS.json.

## Utiliser la version en ligne

[Ouvrir Magrit Stats](https://florentlombard.github.io/magrit-stats/) · [Manuel](https://florentlombard.github.io/magrit-stats/manual/) · [Rapport de validation](stats-docs/VALIDATION_DEPLOIEMENT.md)

L’application est servie par GitHub Pages. Les analyses s’exécutent dans le navigateur. L’accès ne nécessite ni installation, ni compte utilisateur, ni serveur de calcul.

## Essayer la version compilée en local

Décompresser l'archive `Magrit_Stats_Application_Web.zip` dans un dossier. Sous Windows, double-cliquer sur `Lancer_Magrit.bat` (Python 3 ou Node.js déjà installé). Sur Linux/macOS, lancer `sh lancer-magrit.sh`. Le navigateur s'ouvre sur http://127.0.0.1:8765/ . Pour charger directement le projet préparé, ouvrir http://127.0.0.1:8765/demonstration.html . Ne pas ouvrir index.html directement par file:// : Web Workers et WebAssembly nécessitent HTTP.

Sans Python ni Node.js, publier le dossier sur un serveur statique ; les visiteurs n'ont besoin que d'un navigateur et d'aucun compte. Le lancement Windows ne constitue pas un exécutable autonome et n'a pas été testé sur une machine Windows pendant cette livraison.

## Construire le code source

Node.js >=22, npm >=10 et Git. Depuis le dossier contenant package.json :

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
npm test
npm run build:app
```

La compilation produit `dist/app/`, utilisable comme racine d'un site statique, y compris dans un sous-dossier GitHub Pages. L'installation avec `--ignore-scripts` évite l'installation d'Electron ; elle convient à la version navigateur. Le mode Electron original et ses scripts restent disponibles ; les nouvelles fonctionnalités n'ont pas fait l'objet d'une validation Electron.

La compilation complète du gros module cartographique peut consommer plusieurs Go de RAM. Sous Linux/macOS : `NODE_OPTIONS=--max-old-space-size=6144 npm run build:app` ; sous PowerShell : `$env:NODE_OPTIONS='--max-old-space-size=6144'; npm run build:app`. Fermer les serveurs de développement et les traitements concurrents en cas d'épuisement mémoire.

Pour le manuel original local : `cd docs`, `npm ci --ignore-scripts`, `npm run build`, puis copier `docs/.vitepress/dist/` dans `dist/app/manual/`. Le chemin du manuel est configurable via MAGRIT_DOCS_BASE.

## Démarrage pédagogique

Ouvrir « Analyse statistique multivariée » dans le menu gauche, puis le bouton d'ouverture. Charger les données pédagogiques pour commencer un exercice vierge, ou importer `stats-demo.mjson` avec le bouton d'import de projet natif de Magrit pour retrouver les analyses préparées.

Le panneau conserve les analyses dans les couches du projet. Les sorties peuvent être ajoutées à la table attributaire et cartographiées avec des couches et légendes natives, éditables dans les outils habituels de Magrit. Les graphiques sont reconstruits à partir des résultats sauvegardés.

## État de validation

Consulter `stats-docs/VALIDATION_STATISTIQUE.md`, `stats-docs/TESTS_FONCTIONNELS.md` et `stats-docs/ETAT_FONCTIONNALITES.md`. La présence d'un outil ne signifie pas que tous les parcours ou tous les navigateurs ont été testés. Les limitations et les essais non conclus sont explicitement recensés.

Le workflow Pages se déclenche sur la branche `main` ou manuellement. La configuration et la recette sont documentées dans [Déploiement et maintenance](stats-docs/DEPLOIEMENT_MAINTENANCE.md).
