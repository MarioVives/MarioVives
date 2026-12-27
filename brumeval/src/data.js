// Données du jeu : éléments, gardiens, ternes, niveaux, talents.
// Anneau : chaque élément domine le suivant et cède devant le précédent.
const RING = ['maree', 'braise', 'seve', 'roc', 'orage', 'songe'];
const ELEMENTS = {
  maree:  { name: 'Marée',  col: '#3f9fc4', why: 'La marée éteint la braise' },
  braise: { name: 'Braise', col: '#e8683a', why: 'La braise consume la sève' },
  seve:   { name: 'Sève',   col: '#6fa83f', why: 'Les racines fendent le roc' },
  roc:    { name: 'Roc',    col: '#b58a5a', why: 'Le roc avale la foudre' },
  orage:  { name: 'Orage',  col: '#e3b51f', why: "L'orage réveille le songe" },
  songe:  { name: 'Songe',  col: '#9b74cf', why: 'Le songe, comme la lune, gouverne la marée' },
};
const STRONG = 1.6, WEAK = 0.6;
function elMult(att, def) {
  const a = RING.indexOf(att), d = RING.indexOf(def);
  if ((a + 1) % 6 === d) return STRONG;
  if ((d + 1) % 6 === a) return WEAK;
  return 1;
}

// kind : bolt (projectile), splash (zone), chain (éclair), pierce (ligne), aura (autour de soi)
const FAMILIES = [
  { id:'gland', el:'seve', names:['Glandin','Noisetteur','Chênapan'], cost:[50,75,180], kind:'bolt',
    dmg:[10,23,54], rate:[1.3,1.4,1.6], range:[2.5,2.7,3], fx:[{},{},{crit:.25}],
    role:'Tir rapide, bon marché', gift:'Un tir sur quatre fait triple dégâts.',
    lore:"Range ses glands par ordre d'affection. Lance d'abord ceux qu'il aime le moins." },
  { id:'tison', el:'braise', names:['Tisonin','Bélignite','Cornefeu'], cost:[70,90,220], kind:'bolt',
    dmg:[11,25,58], rate:[1,1,1.1], range:[2.4,2.6,2.9], fx:[{burn:5},{burn:11},{burn:26,splash:.8}],
    role:'Brûlure prolongée', gift:'Ses tirs enflamment aussi les voisins de la cible.',
    lore:"On tond sa laine une fois par an, avec des pincettes et un seau d'eau." },
  { id:'peli', el:'maree', names:['Pélibul','Pélicume','Pélicyclone'], cost:[80,100,230], kind:'splash',
    dmg:[10,22,52], rate:[.8,.85,.95], range:[2.6,2.8,3.1], fx:[{splash:.9,slow:.72},{splash:1,slow:.64},{splash:1.3,slow:.52}],
    role:'Bulles qui ralentissent en zone', gift:'Bulles géantes, ralentissement renforcé.',
    lore:"Garde dans son bec une petite mer privée, avec ses propres marées." },
  { id:'cairn', el:'roc', names:['Cairnou','Menhiron','Dolménorme'], cost:[80,105,240], kind:'aura',
    dmg:[24,54,130], rate:[.55,.55,.6], range:[1.6,1.7,2], fx:[{},{},{stun:.45}],
    role:'Secousse de proximité', gift:'Chaque secousse étourdit brièvement.',
    lore:"Les randonneurs lui ajoutent une pierre. Il trouve ça très impoli." },
  { id:'hiron', el:'orage', names:['Voltelle','Orageline','Tempêtrelle'], cost:[90,115,260], kind:'chain',
    dmg:[12,27,62], rate:[.9,.95,1.05], range:[2.5,2.7,3], fx:[{chain:3},{chain:4},{chain:7}],
    role:'Éclair qui rebondit', gift:"L'éclair rebondit sur sept cibles.",
    lore:"Annonce la pluie avec dix minutes d'avance, et avec beaucoup de fierté." },
  { id:'hulo', el:'songe', names:['Hulotin','Noctambulle','Astrulotte'], cost:[120,150,320], kind:'bolt',
    dmg:[48,112,280], rate:[.36,.38,.42], range:[5,5.6,6.5], fx:[{},{},{crit:.3}],
    role:'Tir de très longue portée', gift:'Trois tirs sur dix font triple dégâts.',
    lore:"Compte les étoiles chaque nuit. Il en manque toujours une, et elle sait qui l'a." },
  { id:'taup', el:'roc', names:['Taupépite','Gemmoule','Taupazur'], cost:[90,110,220], kind:'bolt',
    dmg:[9,20,48], rate:[.8,.85,.9], range:[2.1,2.3,2.5], fx:[{gold:14},{gold:30},{gold:62}],
    role:'Rapporte des lueurs à chaque vague', gift:'Trouve 62 lueurs à chaque vague.',
    lore:"Creuse tout droit depuis trois générations. Personne n'ose lui dire." },
  { id:'medu', el:'maree', names:['Ombrellule','Pluviombre','Abyssombrelle'], cost:[75,95,210], kind:'aura',
    dmg:[5,12,29], rate:[1,1,1.1], range:[1.9,2.1,2.5], fx:[{slow:.62},{slow:.53},{slow:.4}],
    role:'Ralentit tout autour de lui', gift:'Tout ce qui passe avance à 40 % de sa vitesse.',
    lore:"S'ouvre quand il pleut, et aussi quand il a envie qu'il pleuve." },
  { id:'blair', el:'roc', names:['Blairoc','Blairempart','Blairoyal'], cost:[75,100,225], kind:'bolt',
    dmg:[20,46,112], rate:[.85,.9,1], range:[1.9,2,2.3], fx:[{shred:.2},{shred:.3},{shred:.45}],
    role:'Brise les armures', gift:'Retire 45 points de carapace à sa cible.',
    lore:"Grogne contre les cailloux mal rangés, puis les range lui-même." },
  { id:'lampi', el:'braise', names:['Lampiole','Fanalou','Phosphène'], cost:[60,85,205], kind:'bolt',
    dmg:[5,11,21], rate:[3,3.4,4.2], range:[2.2,2.4,2.7], fx:[{},{},{multi:2}],
    role:'Cadence très élevée', gift:'Vise deux cibles à la fois.',
    lore:"Clignote en code. Le message est toujours : « Quelqu'un a vu mes clés ? »" },
  { id:'moril', el:'seve', names:['Morillon','Sporéole','Amanitaure'], cost:[85,110,240], kind:'aura',
    dmg:[3,7,16], rate:[.7,.75,.8], range:[1.8,2,2.3], fx:[{burn:9},{burn:20},{burn:47}],
    role:'Spores toxiques en nuage', gift:'Nuage dense, idéal contre les nuées.',
    lore:"Très doux, très poli. Demande pardon avant chaque éternuement." },
  { id:'papi', el:'songe', names:['Papillune','Vespéline','Somnambelle'], cost:[95,120,260], kind:'bolt',
    dmg:[13,29,70], rate:[.8,.85,.95], range:[2.5,2.7,3], fx:[{push:.14},{push:.18},{push:.24}],
    role:'Renvoie les Ternes en arrière', gift:'Un tir sur quatre fait reculer la cible.',
    lore:"Sa poussière d'ailes fait oublier où l'on allait, et parfois pourquoi." },
  { id:'escar', el:'braise', names:['Escarbrin','Lavacoque','Caldéragot'], cost:[110,140,300], kind:'splash',
    dmg:[30,68,165], rate:[.5,.5,.55], range:[3.2,3.5,4], fx:[{splash:1},{splash:1.15},{splash:1.5}],
    role:'Mortier à grande zone', gift:'Éruptions une fois et demie plus larges.',
    lore:"Met une journée à traverser le jardin. Le jardin met un an à s'en remettre." },
  { id:'nim', el:'orage', names:['Nimbelin','Cumulin','Nimboréal'], cost:[90,115,240], kind:'bolt',
    dmg:[8,18,42], rate:[.8,.85,.9], range:[1.8,2,2.4], fx:[{haste:.15},{haste:.22},{haste:.32}],
    role:'Accélère les gardiens voisins', gift:'Voisins 32 % plus rapides.',
    lore:"Un nuage qui voulait être un chat. Le résultat lui convient parfaitement." },
  { id:'narval', el:'maree', names:['Narvalin','Narvalance','Narvaloi'], cost:[100,130,290], kind:'pierce',
    dmg:[30,68,165], rate:[.55,.58,.62], range:[3.4,3.7,4.2], fx:[{},{},{slow:.7}],
    role:"Trait d'eau qui traverse", gift:'Le trait ralentit tout ce qu\'il traverse.',
    lore:"Nage dans l'air humide. S'excuse auprès des portes." },
  { id:'cerf', el:'seve', names:['Ronçon','Broussard','Ramurâge'], cost:[95,125,270], kind:'splash',
    dmg:[17,39,94], rate:[.45,.48,.52], range:[2.6,2.8,3.1], fx:[{splash:.8,stun:.5},{splash:.95,stun:.65},{splash:1.2,stun:.9}],
    role:'Racines qui immobilisent', gift:'Racines larges, presque une seconde de blocage.',
    lore:"Chaque printemps, un oiseau différent loue ses bois. Bail verbal." },
  { id:'cric', el:'orage', names:['Grésillon','Crissélec','Bobinarque'], cost:[85,110,250], kind:'bolt',
    dmg:[19,43,104], rate:[.95,1,1.1], range:[2.3,2.5,2.8], fx:[{stunC:.2},{stunC:.26},{stunC:.36}],
    role:'Décharge qui paralyse', gift:'Plus d\'un tir sur trois paralyse.',
    lore:"Son chant recharge les lampes. Son silence inquiète tout le monde." },
  { id:'volut', el:'songe', names:['Volutin','Chimérard','Rêvenard'], cost:[130,165,350], kind:'bolt',
    dmg:[17,38,90], rate:[.7,.75,.85], range:[2.7,2.9,3.2], fx:[{pct:.025},{pct:.035},{pct:.055}],
    role:'Arrache une part de la vie totale', gift:'Retire 5,5 % de la vie totale par tir.',
    lore:"On ne le voit bien qu'en regardant à côté. Il en profite." },
];
const FAM = Object.fromEntries(FAMILIES.map(f => [f.id, f]));
const STARTERS = ['gland', 'tison', 'peli'];
// niveau terminé -> gardien rallié
const UNLOCKS = { 1:'cairn', 2:'hiron', 4:'hulo', 5:'taup', 6:'medu', 8:'blair', 9:'lampi', 10:'moril',
  12:'papi', 13:'escar', 15:'nim', 16:'narval', 18:'cerf', 20:'cric', 22:'volut' };

const FOES = {
  gris: { name:'Grisaille', hp:1, sp:.95, w:1, leak:1, size:.62, from:1, note:'Le Terne ordinaire. Mou, lent, nombreux.' },
  filo: { name:'Filoche', hp:.6, sp:1.75, w:.9, leak:1, size:.56, from:2, note:'File droit et vite.' },
  nuee: { name:'Moucheron gris', hp:.34, sp:1.2, w:.4, leak:1, size:.4, from:3, note:'Vient en nuée. Les attaques de zone le balaient.' },
  carap:{ name:'Poussiérail', hp:1.25, sp:.75, w:1.5, leak:1, size:.66, armor:.4, from:5, note:'Carapace : 40 % de dégâts en moins. Blairoc la brise.' },
  lourd:{ name:'Lourdaud', hp:4, sp:.55, w:4, leak:3, size:.9, from:7, note:'Énorme et lent. Coûte 3 flammes s\'il passe.' },
  pale: { name:'Pâleur', hp:1.5, sp:.85, w:1.8, leak:1, size:.66, heal:.035, from:9, note:'Soigne les Ternes autour d\'elle.' },
  dedo: { name:'Dédoublon', hp:1.2, sp:.9, w:1.6, leak:1, size:.7, split:2, from:11, note:'Se sépare en deux à sa disparition.' },
  voile:{ name:'Voilé', hp:1.1, sp:1, w:1.5, leak:1, size:.64, veil:4, from:14, note:'Son voile absorbe les 4 premiers coups. Tirez vite.' },
  insai:{ name:'Insaisi', hp:1.1, sp:1.15, w:1.5, leak:1, size:.62, free:true, from:17, note:'Ni ralenti, ni étourdi, ni repoussé.' },
  b1: { name:'Le Grand Morne', hp:17, sp:.42, w:12, leak:10, size:1.35, boss:1, note:'Premier-né de la brume. Il soupire, et l\'herbe pâlit.' },
  b2: { name:'La Marécume', hp:16, sp:.4, w:12, leak:10, size:1.35, boss:2, dash:true, note:'Avance par vagues : elle s\'élance toutes les six secondes.' },
  b3: { name:'Le Carriérond', hp:13, sp:.4, w:12, leak:10, size:1.4, boss:3, armor:.4, note:'Une carrière entière qui marche. Très épais.' },
  b4: { name:'Creux-d\'Orage', hp:17, sp:.42, w:12, leak:10, size:1.4, boss:4, zap:true, note:'Endort les gardiens proches par à-coups.' },
  b5: { name:'L\'Insomnie', hp:22, sp:.36, w:14, leak:20, size:1.55, boss:5, zap:true, summon:true, note:'La source de la brume. Elle ne dort jamais, elle appelle.' },
};

const REGIONS = [
  { name:'Val-Mousse', sub:'Prairies du premier phare', ground:'#a9c477', ground2:'#9ab868', path:'#ead9a8', edge:'#7b9850', deco:['arbre','buisson','souche'], els:['roc','seve','braise'] },
  { name:'Côte aux Embruns', sub:'Dunes, criques et vent salé', ground:'#ecd9a6', ground2:'#e2cb91', path:'#8fc9cf', edge:'#c3a46a', deco:['palmier','coquille','galet'], els:['braise','maree','roc'] },
  { name:'Carrières d\'Ocre', sub:'Un canyon creusé par personne', ground:'#dc9f6b', ground2:'#d0905b', path:'#f3d7a6', edge:'#a9663c', deco:['aiguille','cactus','galet'], els:['orage','roc','seve'] },
  { name:'Plateau des Orages', sub:'Là où la foudre prend racine', ground:'#7f9a9c', ground2:'#728d91', path:'#d3d6c4', edge:'#53696f', deco:['pin','menhir','galet'], els:['songe','orage','maree'] },
  { name:'La Nuit Blanche', sub:'Le pays où naît la brume', ground:'#57508a', ground2:'#4e477f', path:'#b9aee0', edge:'#37315f', deco:['cristal','arbrenuit','lune'], els:['maree','songe','braise','roc','orage','seve'] },
];

const LEVELS = [
  ['Le pré de Lisière', ['-1,4 4,4 4,2 9,2 9,6 14,6']],
  ['Trois haies', ['-1,1 12,1 12,4 3,4 3,7 14,7']],
  ['Le ruisseau perdu', ['-1,7 3,7 3,2 7,2 7,6 11,6 11,2 14,2']],
  ['Moulin sans vent', ['5,-1 5,3 1,3 1,7 9,7 9,2 13,2 13,6']],
  ['L\'escargotière', ['-1,4 2,4 2,1 13,1 13,7 5,7 5,4 10,4']],
  ['Le soupir du Morne', ['-1,1 4,1 4,7 8,7 8,1 12,1 12,7 14,7']],
  ['Sable tiède', ['-1,7 13,7 13,4 2,4 2,1 14,1']],
  ['La crique aux bouteilles', ['8,-1 8,2 3,2 3,6 12,6 12,3 14,3']],
  ['Marée basse', ['-1,4 6,4 6,1 11,1 11,7 3,7']],
  ['Deux courants', ['-1,1 5,1 5,4 14,4', '-1,7 9,7 9,4 14,4']],
  ['Les brise-lames', ['-1,2 2,2 2,6 5,6 5,2 8,2 8,6 11,6 11,2 14,2']],
  ['Le ressac', ['-1,4 3,4 3,1 8,1 8,7 13,7 13,3 11,3']],
  ['Poussière rouge', ['16,1 3,1 3,4 12,4 12,7 1,7']],
  ['Le puits aux échos', ['4,-1 4,6 8,6 8,2 12,2 12,7']],
  ['Corniche haute', ['-1,7 6,7 6,4 2,4 2,1 10,1 10,5 14,5']],
  ['La fourche', ['-1,4 4,4 4,1 11,1 11,4 14,4', '-1,4 4,4 4,7 11,7 11,4 14,4']],
  ['Le pont de personne', ['-1,3 11,3 11,6 6,6 6,1 14,1']],
  ['Ce qui marche dessous', ['16,4 12,4 12,1 7,1 7,7 2,7 2,3 4,3']],
  ['Premier tonnerre', ['-1,1 14,1 14,7 1,7 1,4 11,4']],
  ['Les peignes du vent', ['3,-1 3,7 6,7 6,1 9,1 9,7 12,7 12,2']],
  ['La tenaille', ['-1,2 4,2 4,6 8,6 8,3', '16,2 12,2 12,6 8,6 8,3']],
  ['Paratonnerre', ['-1,4 3,4 3,7 13,7 13,1 6,1 6,4 10,4']],
  ['La croix des guetteurs', ['8,-1 8,7 3,7 3,3 13,3 13,6']],
  ['L\'œil creux', ['-1,7 2,7 2,1 6,1 6,5 10,5 10,1 14,1 14,7 9,7']],
  ['Endormissement', ['-1,1 7,1 7,4 14,4', '3,9 3,4 14,4']],
  ['Les draps froissés', ['16,7 2,7 2,5 13,5 13,3 2,3 2,1 14,1']],
  ['Nœud de sommeil', ['-1,6 10,6 10,2 6,2 6,8 14,8']],
  ['Deux heures du matin', ['-1,1 3,1 3,4 8,4 8,7 14,7', '16,1 11,1 11,4 8,4 8,7 14,7']],
  ['Le couloir sans fin', ['1,-1 1,7 4,7 4,1 7,1 7,7 10,7 10,1 13,1 13,7']],
  ['L\'aube ou rien', ['-1,1 5,1 5,7 10,7 10,4 8,4', '16,1 13,1 13,7 10,7 10,4 8,4']],
].map(([name, paths], i) => ({ n: i + 1, name, region: Math.floor(i / 6),
  paths: paths.map(p => p.split(' ').map(q => q.split(',').map(Number))) }));

// Dureté de chaque niveau, produite par tools/calibrate.js
const HARD = [/*HARD*/1.86,4.67,2.8,4.33,5.22,3.77,5.34,5.98,3.89,3.27,8.98,3.65,5.2,6.78,10.78,4.05,13.39,7.54,10.16,8.65,5.54,9.99,11.1,14.79,5.98,16.88,16.89,11.46,17.2,7.84/*END*/];

const TALENTS = [
  { id:'dmg',  name:'Vigueur', per:'+4 % de dégâts' },
  { id:'rate', name:'Entrain', per:'+3 % de cadence' },
  { id:'range',name:'Vigie',   per:'+2 % de portée' },
  { id:'gold', name:'Bourse',  per:'+15 lueurs au départ' },
  { id:'life', name:'Flamme',  per:'+2 flammes au phare' },
  { id:'burst',name:'Éclat',   per:'Éclat 6 % plus fréquent, 15 % plus fort' },
];
const COLS = 16, ROWS = 9, TEAM_MAX = 6;
if (typeof module !== 'undefined') module.exports = { RING, ELEMENTS, elMult, FAMILIES, FAM, STARTERS, UNLOCKS, FOES, REGIONS, LEVELS, HARD, TALENTS, COLS, ROWS, TEAM_MAX };
