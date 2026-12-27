# Hautgarde

Tower defense de dark fantasy, original, en 3D temps réel : 30 niveaux, 5 régions, 10 tours à 3 niveaux, 10 ennemis, 5 boss.
Modèles, textures, sons, noms et récits sont produits par le code de ce dossier. Seule bibliothèque : three.js (MIT, `vendor/`).

- **Jouer** : ouvrir `hautgarde.html` (hors ligne, WebGL requis).
- **Construire** : `node tools/build.js`
- **Équilibrer** : `node tools/calibrate.js` (recalcule), `node tools/calibrate.js check` (rejoue), puis reconstruire.

`src/data.js` réglages, `src/engine.js` règles sans affichage, `src/models.js` modèles 3D, `src/world.js` rendu, `src/ui.js` interface.
Le moteur vient de `../brumeval` ; les tracés sont ceux de Brumeval, retournés.
