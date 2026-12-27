// Hautgarde : tout le réglable (tours, ennemis, niveaux).
// ap : ignore l'armure. ground : ne touche pas les volants. idle : n'attaque pas.
const FAMILIES = [
  { id:'arc', el:'#e8c15a', names:["Tour d'archers",'Archers aguerris','Archers royaux'], cost:[50,75,180], kind:'bolt', dmg:[9,18,38], rate:[1.25,1.3,1.4], range:[2.6,2.7,2.9], fx:[{},{},{crit:.12}], role:'Tir rapide, bon marché, touche les volants' },
  { id:'gar', el:'#d8dde6', names:['Garnison','Caserne','Ordre des chevaliers'], cost:[70,95,215], kind:'bolt', ground:true, dmg:[22,50,120], rate:[.85,.9,1], range:[1.6,1.7,1.9], fx:[{stunC:.22},{stunC:.28},{stunC:.38}], role:"Combat rapproché, arrête l'ennemi" },
  { id:'cat', el:'#b9a58c', names:['Catapulte','Mangonneau','Grand trébuchet'], cost:[110,140,300], kind:'splash', ground:true, dmg:[31,70,170], rate:[.5,.5,.55], range:[3.2,3.5,4], fx:[{splash:1},{splash:1.15},{splash:1.5}], role:'Rochers en zone, au sol seulement' },
  { id:'poix', el:'#7d6a9a', names:['Chaudron de poix','Fosse à poix','Lac de poix'], cost:[75,95,210], kind:'aura', ground:true, dmg:[5,12,29], rate:[1,1,1.1], range:[1.9,2.1,2.5], fx:[{slow:.62},{slow:.53},{slow:.4}], role:'Ralentit tout autour, au sol' },
  { id:'feu', el:'#f0702e', names:['Brasero','Tour ardente','Feu du dragonnier'], cost:[80,100,235], kind:'bolt', ap:true, dmg:[10,23,54], rate:[1,1,1.1], range:[2.3,2.5,2.8], fx:[{burn:6,splash:.5},{burn:13,splash:.65},{burn:30,splash:.95}], role:"Brûle et ignore l'armure" },
  { id:'mage', el:'#5fc3e8', names:['Tour du mage','Tour des arcanes','Haute mage'], cost:[95,120,265], kind:'chain', ap:true, dmg:[12,27,62], rate:[.9,.95,1.05], range:[2.5,2.7,3], fx:[{chain:3},{chain:4},{chain:7}], role:"Éclair qui rebondit, ignore l'armure" },
  { id:'mou', el:'#f2c230', names:['Moulin','Grand moulin','Grenier royal'], cost:[90,110,220], kind:'bolt', idle:true, dmg:[0,0,0], rate:[1,1,1], range:[.6,.6,.6], fx:[{gold:18},{gold:38},{gold:78}], role:"Rapporte de l'or à chaque vague" },
  { id:'guet', el:'#cf4a3a', names:['Tour de guet','Haute vigie','Œil du roi'], cost:[120,150,320], kind:'bolt', dmg:[48,112,280], rate:[.36,.38,.42], range:[5,5.6,6.5], fx:[{},{},{crit:.3}], role:'Arbalète de très longue portée' },
  { id:'bal', el:'#e9ddc0', names:['Baliste','Baliste lourde','Perce-muraille'], cost:[100,130,290], kind:'pierce', dmg:[30,68,165], rate:[.55,.58,.62], range:[3.4,3.7,4.2], fx:[{shred:.15},{shred:.2},{shred:.3}], role:"Trait qui traverse et fend l'armure" },
  { id:'clo', el:'#e0a83a', names:['Clocher','Beffroi','Cathédrale'], cost:[90,115,240], kind:'aura', idle:true, dmg:[0,0,0], rate:[1,1,1], range:[1.8,2,2.4], fx:[{haste:.18},{haste:.26},{haste:.36}], role:'Accélère les tours voisines' },
];
const FAM = Object.fromEntries(FAMILIES.map(f => [f.id, f]));
const STARTERS = ['arc', 'gar', 'cat'], UNLOCKS = { 1:'poix', 2:'feu', 3:'mage', 5:'mou', 7:'guet', 9:'bal', 11:'clo' };
const FOES = {
  gris:{ name:'Pillard', hp:1, sp:.95, w:1, leak:1, size:.66, from:1, note:'Le gros des troupes.' },
  filo:{ name:'Loup', hp:.6, sp:1.75, w:.9, leak:1, size:.62, from:2, note:'Rapide et fragile.' },
  nuee:{ name:'Rat', hp:.34, sp:1.2, w:.4, leak:1, size:.44, from:3, note:'Arrive en masse. Frappez en zone.' },
  corb:{ name:'Corbeau géant', hp:.8, sp:1.15, w:1.2, leak:1, size:.66, air:true, from:4, note:'Vole : catapulte, garnison, chaudron ne le touchent pas.' },
  carap:{ name:'Chevalier noir', hp:1.25, sp:.75, w:1.5, leak:1, size:.72, armor:.55, from:5, note:'Armure de 55 %. Le feu et la magie la traversent.' },
  lourd:{ name:'Ogre', hp:4, sp:.55, w:4, leak:3, size:.98, from:7, note:"Énorme. Coûte 3 vies s'il passe." },
  pale:{ name:'Moine déchu', hp:1.5, sp:.85, w:1.8, leak:1, size:.68, heal:.035, from:9, note:'Soigne ceux qui marchent près de lui.' },
  dedo:{ name:'Chariot de siège', hp:1.6, sp:.8, w:1.7, leak:1, size:.84, split:3, into:'gris', from:11, note:'Détruit, il libère trois pillards.' },
  voile:{ name:'Porte-pavois', hp:1.1, sp:.95, w:1.5, leak:1, size:.72, veil:4, from:14, note:'Son bouclier pare les 4 premiers coups.' },
  insai:{ name:'Spectre', hp:1.1, sp:1.15, w:1.5, leak:1, size:.66, free:true, from:17, note:'Rien ne le ralentit ni ne l\'arrête.' },
  b1:{ name:'Le baron Sanglier', hp:17, sp:.42, w:12, leak:10, size:1.3, boss:1, note:'Il réclame le château, et le dîner.' },
  b2:{ name:'La sorcière du Tarn-Noir', hp:16, sp:.4, w:12, leak:10, size:1.25, boss:2, dash:true, note:"S'élance toutes les six secondes." },
  b3:{ name:'Le Bélier de fer', hp:13, sp:.4, w:12, leak:10, size:1.45, boss:3, armor:.5, note:'Très blindé : feu, magie et baliste.' },
  b4:{ name:'La wyverne des cimes', hp:14, sp:.42, w:12, leak:10, size:1.5, boss:4, air:true, zap:true, note:'Vole, et son cri fige les tours proches.' },
  b5:{ name:'Le roi sans visage', hp:22, sp:.36, w:14, leak:20, size:1.5, boss:5, zap:true, summon:true, note:'Fige les tours et appelle ses rats.' },
};
const REGIONS = [
  { name:'Plaines du Bailli', sub:'Champs, meules et chaumières', ground:'#93b455', ground2:'#86a84a', path:'#dcc08a', edge:'#6d8538', deco:['chene','foin','maison'] },
  { name:'Forêt du Roi', sub:'Chasse gardée, mal gardée', ground:'#5f8f55', ground2:'#54834c', path:'#c4a878', edge:'#3b6238', deco:['chene','sapin','souche'] },
  { name:'Marais du Tarn-Noir', sub:'Le chemin y change de place', ground:'#8d9660', ground2:'#7f8a56', path:'#b9a27c', edge:'#5b6540', deco:['roseau','mort','rocher'] },
  { name:'Col des Cimes', sub:'Neige toute l\'année', ground:'#dfe8ee', ground2:'#cedbe4', path:'#a99c92', edge:'#8fa3b3', deco:['sapinneige','rocher','ruine'] },
  { name:'Terres Brûlées', sub:'Le royaume du roi sans visage', ground:'#7a4a42', ground2:'#6d403a', path:'#c79a72', edge:'#4a2a2a', deco:['mort','ruine','rocher'] },
];
const COLS = 16, ROWS = 9;
const NAMES = ['La ferme du guet','Les trois meules','Le gué aux oies','Le vieux moulin','La foire de Bray','Le siège du baron',"L'orée",'La clairière aux biches','Le sentier des braconniers','Les deux lisières','Les chênes creux','La nuit du sabbat','La chaussée noyée','Le puits du pendu','Les pilotis','La fourche aux fièvres','Le pont vermoulu','Le Bélier de fer','Premières neiges','Les lacets','La tenaille blanche','Le refuge',"La croix du col","L'aire de la wyverne",'Le village éteint','Les sillons de cendre','Le nœud coulant','Les deux armées','Le long rempart','La dernière garde'];
const ROUTES = ['-1,4 4,4 4,2 9,2 9,6 14,6','-1,1 12,1 12,4 3,4 3,7 14,7','-1,7 3,7 3,2 7,2 7,6 11,6 11,2 14,2','5,-1 5,3 1,3 1,7 9,7 9,2 13,2 13,6','-1,4 2,4 2,1 13,1 13,7 5,7 5,4 10,4','-1,1 4,1 4,7 8,7 8,1 12,1 12,7 14,7','-1,7 13,7 13,4 2,4 2,1 14,1','8,-1 8,2 3,2 3,6 12,6 12,3 14,3','-1,4 6,4 6,1 11,1 11,7 3,7','-1,1 5,1 5,4 14,4|-1,7 9,7 9,4 14,4','-1,2 2,2 2,6 5,6 5,2 8,2 8,6 11,6 11,2 14,2','-1,4 3,4 3,1 8,1 8,7 13,7 13,3 11,3','16,1 3,1 3,4 12,4 12,7 1,7','4,-1 4,6 8,6 8,2 12,2 12,7','-1,7 6,7 6,4 2,4 2,1 10,1 10,5 14,5','-1,4 4,4 4,1 11,1 11,4 14,4|-1,4 4,4 4,7 11,7 11,4 14,4','-1,3 11,3 11,6 6,6 6,1 14,1','16,4 12,4 12,1 7,1 7,7 2,7 2,3 4,3','-1,1 14,1 14,7 1,7 1,4 11,4','3,-1 3,7 6,7 6,1 9,1 9,7 12,7 12,2','-1,2 4,2 4,6 8,6 8,3|16,2 12,2 12,6 8,6 8,3','-1,4 3,4 3,7 13,7 13,1 6,1 6,4 10,4','8,-1 8,7 3,7 3,3 13,3 13,6','-1,7 2,7 2,1 6,1 6,5 10,5 10,1 14,1 14,7 9,7','-1,1 7,1 7,4 14,4|3,9 3,4 14,4','16,7 2,7 2,5 13,5 13,3 2,3 2,1 14,1','-1,6 10,6 10,2 6,2 6,8 14,8','-1,1 3,1 3,4 8,4 8,7 14,7|16,1 11,1 11,4 8,4 8,7 14,7','1,-1 1,7 4,7 4,1 7,1 7,7 10,7 10,1 13,1 13,7','-1,1 5,1 5,7 10,7 10,4 8,4|16,1 13,1 13,7 10,7 10,4 8,4'];
// Tracés de Brumeval retournés haut/bas, un sur deux aussi gauche/droite.
const LEVELS = ROUTES.map((r, i) => ({ n: i + 1, name: NAMES[i], region: Math.floor(i / 6), paths: r.split('|').map(p => p.split(' ').map(q => { const [x, y] = q.split(',').map(Number); return [i % 2 ? 15 - x : x, 8 - y]; })) }));
// Dureté de chaque niveau, produite par tools/calibrate.js
const HARD = [/*HARD*/1.91,3.22,3.35,2.47,3.28,2.43,3.17,2.91,2.5,2.12,3.11,3.08,3.82,4.09,4.85,2.57,7.17,3.37,6.58,6.61,3.72,8.05,6.97,6.63,3.57,9.49,8.94,6.5,8.5,3.32/*END*/];
if (typeof module !== 'undefined') module.exports = { FAMILIES, FAM, STARTERS, UNLOCKS, FOES, REGIONS, LEVELS, HARD, COLS, ROWS };
