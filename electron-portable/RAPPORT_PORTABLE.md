# Validation de la distribution Windows portable

Établi le 3 décembre 2026. Version dérivée de Magrit 2.4.2, avec extension
multivariée et emballage Electron 45.6.0 x64.

## Résultat et périmètre

Un dossier Windows autonome est assemblé à partir du moteur officiel Electron
et de la vraie application Magrit enrichie recompilée. L'utilisateur extrait
l'archive puis ouvre `Magrit_Stats.exe`. Aucun installateur, serveur local,
interpréteur Python/Node/R ou composant WebView2 externe n'est nécessaire.
Les composants ne sont pas supprimés : ils sont inclus dans le dossier portable.
Aucun dépôt officiel ou compte GitHub utilisateur n'a été modifié ou publié.

## Vérifications réellement effectuées

| Vérification | Résultat et portée |
|---|---|
| Compilation de Magrit enrichi | Production Vite compilée ; avertissements ESLint existants conservés, aucune erreur bloquante |
| Tests web existants | 42 tests réussis, six fichiers de tests |
| Tests du protocole et du profil portable | 11 tests Node réussis : chemins, MIME WASM, Unicode, fichiers absents, traversée, liens symboliques, profil et repli utilisateur |
| Intégrité du moteur Windows | SHA-256 officiel vérifié : `db3d574a51ccedc5b113002b364a9f5d89def2764dc42f9c3bbcf4fb49759ce9` |
| Format de l'exécutable Windows | PE AMD64 ; manifeste `asInvoker` ; absence de demande `requireAdministrator` |
| Protocole interne dans Electron Linux 45.6.0 | HTML, projet pédagogique, données, Worker et WASM chargés en HTTP logique 200 ; fichier absent rejeté en 404 |
| Contexte Chromium | `isSecureContext=true`, `crossOriginIsolated=true` ; sandbox et contrôle des origines conservés |
| Régression dans le Worker compilé | 18 observations, R² = 0,9999788437125795 sur un jeu synthétique de contrôle |
| ACP dans le Worker compilé | Trois composantes calculées sur trois variables |
| CAH directe et sur ACP dans le Worker compilé | Trois classes ; partitions identiques pour Ward sur toutes les composantes, sans nouvelle standardisation |
| Chargement de l’application compilée | Chargement local du projet de démonstration ; aucune erreur console du moteur de rendu pendant huit secondes ; contrôle de démarrage, sans vérification visuelle exhaustive |
| GDAL/WASM et import géographique | Compilation WASM réussie ; initialisation GDAL en Worker réussie ; GeoJSON d'un point importé avec attribut conservé |
| Archive finale | Lecture de tous les membres ZIP et contrôle CRC par le script de conditionnement |

Le jeu synthétique du test d'intégration contrôle le fonctionnement du moteur ;
il ne remplace pas la validation scientifique par R. Les 43 comparaisons R et
FactoMineR de la livraison web antérieure restent documentées dans
`resources/app/web/extension-documentation/VALIDATION_STATISTIQUE.md` ; elles
n'ont pas été réexécutées pour cet emballage, qui conserve les calculs.
Les journaux réellement obtenus figurent dans `validation/`.

## Problème détecté et corrigé

GDAL interprète incorrectement une URL absolue avec le protocole `magrit:`.
Un premier essai a échoué et n'a pas été retenu comme validation. Les chemins
WASM/données transmis à GDAL sont désormais relatifs à la racine pour le seul
protocole portable. Le nouvel essai charge GDAL et importe effectivement un
GeoJSON. La démonstration est également autorisée sur ce protocole par le
chargeur de projets. Les parcours HTTP/HTTPS existants sont conservés.

## Ce qui reste à vérifier

| État | Éléments |
|---|---|
| Développé et contrôlé ici | Emballage autonome, protocole, ressources embarquées, profil utilisateur, quatre moteurs statistiques, import GDAL dans Chromium/Electron Linux |
| Développé, validation partielle | Application Windows assemblée et contrôlée statiquement ; menus, exports, sauvegardes et interface conservés mais pas qualifiés de bout en bout sous Windows |
| Non effectué | Exécution native Windows, recette sur les postes de l'université, signature Authenticode, publication en ligne |
| Limites connues | Windows x64 uniquement ; pas de qualification Windows ARM/32 bits ; restrictions institutionnelles possibles ; limites fonctionnelles et statistiques héritées de la livraison précédente |

Aucun Windows ni Wine n'étant disponible dans l'environnement de travail,
l'exécutable n'a pas été lancé sous Windows. Les essais Electron Linux portent
sur le même code d'emballage et les mêmes ressources web, mais ne prouvent pas
à eux seuls le fonctionnement de chaque dialogue ou export sous Windows.
La distribution doit donc être considérée comme prête pour recette Windows,
et non comme qualifiée pour tous les postes universitaires.

## Usage sur un ordinateur administré

Le manifeste ne demande aucune élévation. Les données de session sont stockées
dans `Donnees_utilisateur` à côté du programme si possible, sinon dans AppData
pour l'utilisateur courant. Aucun service, association de fichiers ou entrée
de désinstallation n'est ajouté par ce code. Les projets doivent être sauvés
explicitement au format `.mjson`.

Le programme n'est pas signé Authenticode. Les stratégies AppLocker/WDAC,
l'antivirus ou les règles de l'établissement peuvent refuser son exécution.
L'absence d'installation ne lève pas ces restrictions. Dans ce cas, demander
l'autorisation du service informatique ou utiliser la distribution web hébergée.
Ne pas désactiver les protections pour le lancer.

Les analyses et données importées sont traitées localement. Les fonctions de
Magrit qui sollicitent volontairement des ressources distantes, comme certains
fonds cartographiques ou URL de projets, conservent leur besoin de réseau.
Le moteur Chromium peut générer son trafic technique habituel ; cette livraison
n'affirme pas avoir réalisé un audit réseau exhaustif.
