# ARCHITECTURE — ForEval Cubage

## Objectif du logiciel

ForEval Cubage est une application terrain de cubage forestier. Elle doit rester rapide, robuste et utilisable sur téléphone, tablette et iPad en conditions de terrain.

## Principe directeur

Le moteur de cubage doit rester séparé de l’interface. Les nouvelles fonctionnalités doivent être ajoutées sans modifier les calculs existants, sauf correction explicite ou ajout validé de tables.

## Architecture logique

```text
UI → STATE → ENGINE → EXPORT
```

## 1. UI

L’interface est organisée par onglets :

- Mode d’emploi
- Sessions
- Paramétrages
- Tarifs
- Saisie
- Liste
- Carte
- Synthèse

L’onglet Saisie est prioritaire pour l’usage terrain. Les évolutions ergonomiques doivent être testées avec prudence, notamment sur iPad.

## 2. STATE

La session active contient notamment :

- nom du chantier ;
- parcelles ;
- arbres ;
- qualités ;
- essences visibles ;
- choix de tarifs feuillus ;
- paramètres résineux ;
- coordonnées GPS ;
- historique d’export.

Chaque arbre doit rester une ligne individuelle dans `state.trees`, même lorsqu’il est créé par ajout par lot.

## 3. ENGINE

Le moteur calcule les volumes à partir des données de l’arbre et du tarif choisi.

### Feuillus

- Tables Adrian / Chaudé dans `tarifs.js`.
- Adrian II par défaut.
- Chêne supérieur traité séparément via Adrian I partiel.

### Résineux

- Schaeffer rapide possible.
- Adrian / Chaudé possible avec hauteur bois d’œuvre.

## 4. EXPORT

Les exports doivent lire directement les données de session, sans modifier les arbres.

### Exports actuels

- Excel feuillus.
- Excel résineux Schaeffer.
- CSV listing.
- GeoJSON.
- KML.
- GPX.
- CSV XY.

L’export PDF cartographique est neutralisé dans la 1.6.5, car le rendu n’est pas satisfaisant.

## 5. GPS et carte

Le GPS est optionnel. La saisie doit continuer même si le GPS est absent ou imprécis.

Chaque point GPS est relié au numéro de l’arbre.

## Règles de développement

1. Une version = un objectif.
2. Ne pas modifier le moteur si l’évolution est ergonomique.
3. Ne pas modifier les modèles Excel si l’évolution ne concerne pas l’export.
4. Toute modification du header, du layout global ou de la navigation doit être considérée comme risquée.
5. Les versions expérimentales ne doivent pas remplacer la version stable.


## 6. Trace GPS de parcours

La trace GPS est gérée par `trace.js`. Elle est indépendante des arbres et du moteur de cubage.

La session peut contenir :

```text
traceGps
  ├── points[]
  ├── minDistance
  ├── startedAt
  └── stoppedAt
```

La trace ne modifie jamais `state.trees`. Elle peut être affichée sur la carte et exportée en GPX ou GeoJSON.
