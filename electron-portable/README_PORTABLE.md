# Magrit – Analyse multivariée : distribution Windows portable

Version dérivée de Magrit 2.4.2 (CNRS / RIATE), sous GPL v3 ou ultérieure.
La distribution utilisateur est un dossier autonome pour Windows 10/11 x64.
Extraire le ZIP entièrement puis ouvrir `Magrit_Stats.exe`. Aucune installation,
aucun Python, Node.js, R ou WebView2 externe, aucun droit administrateur requis.
Conserver les DLL et le dossier `resources` à côté de l'exécutable.

## Architecture

Le moteur officiel Electron 45.6.0 contient Chromium et Node. Les calculs de
Magrit restent dans son interface web et ses Web Workers ; Node n'est pas exposé
à l'interface. Le protocole local sécurisé `magrit://app` distribue les ressources
embarquées, sans serveur HTTP, port d'écoute ou inscription du protocole dans
Windows. Les paramètres du navigateur conservent le sandbox, l'isolation du
contexte et les contrôles d'origine. Le profil est stocké à côté de l'application
si le dossier est accessible, sinon dans le dossier AppData de l'utilisateur.

Deux adaptations de `src/AppPage.tsx` permettent de charger la démonstration par
le protocole local et de transmettre à GDAL des chemins absolus depuis la racine
plutôt que des URL dont le protocole n'est pas reconnu par son chargeur.
Les parcours web et l'ancien emballage Electron sont conservés.

## Recompiler la distribution (développement seulement)

Les outils suivants concernent le développeur et ne sont pas requis par les
étudiants : Node/npm pour compiler Magrit, Python 3.9+ pour assembler l'archive.

Depuis la racine du code source :

```sh
npm ci
npm run build:app
npm run docs:build
node --test tests/portable/routes.node.cjs
npm test
python scripts/build-portable-windows.py --runtime-cache ../electron-cache --output ../portable-release --version 45.6.0
```

La compilation du manuel utilise la configuration VitePress existante. Utiliser
un dossier de sortie neuf ; le script refuse d'écraser une distribution existante.
Le script télécharge le moteur officiel, vérifie son SHA-256, copie l'application
compilée et le manuel, conserve les licences, contrôle le format PE AMD64 et le
niveau d'exécution `asInvoker`, puis vérifie l'intégrité de l'archive.

## Diagnostic du moteur sur le système cible

L'exécutable accepte `--portable-renderer-test` et
`--portable-transport-test`. Définir `MAGRIT_PORTABLE_TEST_REPORT` avec le chemin
absolu d'un fichier JSON accessible en écriture. Le premier diagnostic réalise
les tests de transport puis exécute les quatre démarches statistiques dans les
Workers compilés, compile le WASM GDAL et importe un GeoJSON avec GDAL en Worker.
Ces tests n'utilisent ni serveur ni données distantes et ne remplacent pas une
recette manuelle des imports, sauvegardes et exports sur le poste cible.

Voir `RAPPORT_PORTABLE.md`, les preuves dans `validation/` et les limites
fonctionnelles héritées dans `stats-docs/ETAT_FONCTIONNALITES.md`.
