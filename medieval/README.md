# Hautgarde

Tower defense de dark fantasy, original, en 3D temps réel : 30 niveaux, 5 régions, 10 tours à 3 niveaux, 11 ennemis, 5 boss.
Deux rendus au choix : dessin animé à contours encrés (par défaut) ou 3D sombre.
Modèles, textures, sons, noms et récits sont produits par le code de ce dossier. Seule bibliothèque : three.js (MIT, `vendor/`).

- **Jouer** : ouvrir `hautgarde.html` (hors ligne, WebGL requis).
- **Construire** : `node tools/build.js`
- **Équilibrer** : `node tools/calibrate.js` (recalcule), `node tools/calibrate.js check` (rejoue), puis reconstruire.
- **Règle d'équilibre visée** : aucune tour seule ne tient au-delà des premiers niveaux, une défense variée gagne les 30.

`src/data.js` réglages, `src/engine.js` règles sans affichage, `src/models.js` modèles 3D, `src/world.js` rendu, `src/ui.js` interface.
Le moteur vient de `../brumeval` ; les tracés sont ceux de Brumeval, retournés.
