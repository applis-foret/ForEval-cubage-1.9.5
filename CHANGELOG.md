# 1.9.5 — Trace de parcours GPS

- Ajout d’un module `trace.js` indépendant.
- Ajout de la trace de parcours dans l’onglet Carte.
- Boutons : démarrer, arrêter, effacer.
- Distance entre deux points : 3, 5 ou 10 m.
- Export de la trace en GeoJSON et GPX.
- Aucun changement du moteur de cubage, des exports Excel, des tarifs ou des modèles Excel.

# 1.9.2 — Correction lien de réinitialisation expiré

- Gestion explicite des liens Supabase expirés ou invalides (`otp_expired`).
- Affichage d’un message clair au lieu d’une page blanche.
- Nettoyage automatique du fragment d’URL après erreur.
- Cache PWA renommé pour forcer le rechargement des fichiers.

# Changelog

## 1.9.1 — Mots de passe

- Ajout du lien “Mot de passe oublié ?” sur l’écran de connexion.
- Envoi d’un email Supabase de réinitialisation du mot de passe.
- Ajout d’un formulaire de nouveau mot de passe après ouverture du lien de réinitialisation.
- Ajout d’un bouton “Mot de passe” pour modifier son mot de passe lorsque l’utilisateur est connecté.
- Aucun changement du moteur de cubage, des exports, des tarifs ou des modèles Excel.

## 1.9.0 — Authentification et licences

- Ajout de la connexion obligatoire Supabase.
- Vérification de licence active.
- Limitation à trois appareils par utilisateur.
- Autorisation hors ligne pendant 30 jours après vérification.
- Aucun changement du moteur de cubage, des exports, des tarifs ou des modèles Excel.

## 1.8.1 — Fonds cartographiques et surcouches

- Ajout du choix de fond dans l’onglet Carte : OpenStreetMap, orthophoto/satellite, OpenTopoMap, Carto clair, IGN Plan.
- Ajout des surcouches : arbres, numéros, position GPS, cadastre.
- Mémorisation du dernier fond choisi.
- Aucun changement du moteur de cubage, des exports, des tarifs ou des modèles Excel.

# 1.7.0 — Ergonomie terrain

- Ajout d’une option de saisie rapide : conserver diamètre et hauteur après ajout.
- Champ commentaire arbre rendu plus compact.
- Moteur de cubage, exports et carte inchangés.

# CHANGELOG — ForEval Cubage

## 1.6.5 — Audit et stabilisation

- Audit de la version 1.6.4.
- Mise à jour du numéro de version applicatif.
- Cache PWA renommé en `foreval-cubage-v1-6-5`.
- Documentation réécrite et clarifiée.
- Ajout de `ARCHITECTURE.md`.
- Ajout de `TODO.md`.
- Ajout de `version.json`.
- Neutralisation du bouton PDF expérimental dans l’interface.
- Aucun changement du moteur de cubage.
- Aucun changement des exports Excel, CSV ou SIG.
- Aucun changement des tables Adrian / Chaudé / Schaeffer.

## 1.6.4 — Commentaire repositionné

- Déplacement du commentaire arbre en fin de parcours de saisie.
- Si essence = Chêne : commentaire sous Chêne supérieur.
- Sinon : commentaire sous Hauteur bois d’œuvre.
- Bandeau conservé comme dans la version 1.6.1.

## 1.6.1 — Identité ForEval finalisée

- Texte blanc sur les deux boutons demandés.
- Nettoyage de l’identité visuelle.
- Cache PWA ForEval.

## 1.5.1e — Essences terrain

- Essences visibles au démarrage limitées à Chêne, Frêne, Châtaignier.
- Ajout des autres essences via le bouton +.
- Liste complète d’essences forestières stabilisée.

## 1.5.0 — Cartographie interactive

- Ajout de l’onglet Carte.
- Affichage des arbres GPS.
- Couleur automatique par essence.
- Numéro visible sur chaque point.
