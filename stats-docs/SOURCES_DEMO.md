# Sources du jeu pédagogique

Le jeu ne contient pas de valeurs statistiques simulées. Il est extrait du fichier officiel fourni dans le dépôt Magrit `src/public/dataset/nuts2_data.geojson`, au commit de référence indiqué dans UPSTREAM_STATS.json. La sélection conserve les NUTS_ID commençant par FR, hors FRY (outre-mer) : 22 régions de France métropolitaine. La géométrie correspond à la nomenclature NUTS 2016, comme l'indique le catalogue natif de Magrit ; il ne s'agit pas des 13 régions administratives actuelles.

Métadonnées sources reprises du catalogue original `src/assets/datasets.json` et des libellés français/anglais originaux :

| Champ | Sens / unité | Millésime |
|---|---|---|
| NUTS_ID | Code géographique | NUTS 2016 |
| NAME_LATN | Nom de région | NUTS 2016 |
| POP_TOT_2023 | Population totale, personnes | 2023 |
| POP_65P_RT_2023 | Population de 65 ans et plus, % | 2023 |
| LIFE_EXP_2022 | Espérance de vie à la naissance, années | 2022 |
| HIGH_EDU_2023 | Population active avec haut niveau d'éducation, % (libellé du catalogue) | 2023 |
| UNEMP_25P_2023 | Taux de chômage de la population de 25 ans et plus, % | 2023 |
| GDP_CAP_PPS_2022 | PIB en parité de pouvoir d'achat par habitant | 2022 |
| INC_PPS_2021 | Revenu des ménages en parité de pouvoir d'achat (libellé du catalogue) | 2021 |

Le catalogue signale une extraction le 6 juin 2024. Géométries : GISCO/Eurostat ; statistiques : Eurostat. Liens sources : https://ec.europa.eu/eurostat/web/gisco/geodata/statistical-units/territorial-units-statistics et https://ec.europa.eu/eurostat/web/main/data/database .

Crédit : © Union européenne / Eurostat / GISCO ; extraction et préparation initiale dans Magrit par RIATE. La réutilisation relève des conditions Eurostat/GISCO, qui ne sont pas identiques à la GPL du logiciel. Le catalogue original ne donne pas de licence SPDX ni les identifiants précis des séries Eurostat pour chaque champ. Cette absence est conservée explicitement : le contrôle détaillé des dénominateurs et tables source reste à compléter avant une utilisation scientifique substantielle. Voir https://ec.europa.eu/eurostat/about-us/policies/copyright et https://ec.europa.eu/eurostat/web/gisco/geodata .

Aucune mesure n'a été créée pour compléter les données ; les quatre variables de l'exercice par défaut n'ont pas de valeurs manquantes dans cette sélection. Les millésimes mélangés imposent une lecture exploratoire. Les modèles du projet ne sont pas des conclusions causales validées.

Le projet préparé contient les analyses effectivement calculées dans le navigateur : une CAH directe de Ward en 4 classes, une ACP réduite à quatre variables, une CAH sur les quatre composantes sans nouvelle réduction, et une régression de l'espérance de vie sur ces quatre variables. Il contient des cartes de classes, CP1, CP2, prédictions et résidus. Les graphiques sont reconstruits à partir des résultats enregistrés. La comparaison directe/ACP complète retrouve la même partition pour ces données.
