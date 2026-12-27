# Brumeval, les gardiens du phare

Tower defense original : 30 niveaux, 18 familles de gardiens à 3 formes (54), 9 Ternes et 5 seigneurs.
Univers, noms, dessins, cartes et sons créés pour ce jeu. Aucune image ni aucun son externe.

- **Jouer** : ouvrir `brumeval.html` dans un navigateur (hors ligne, ordinateur ou mobile).
- **Construire** : `node tools/build.js` assemble `src/` en `brumeval.html`.
- **Équilibrer** : `node tools/calibrate.js` recalcule la dureté des niveaux avec un robot joueur, `node tools/calibrate.js check` les rejoue. Relancer ensuite la construction.

`src/data.js` contient tout le réglable : gardiens, Ternes, niveaux, talents.
