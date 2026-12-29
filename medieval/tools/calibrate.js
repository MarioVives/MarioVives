// Un robot joue chaque niveau pour trouver la dureté qu'il ne peut plus tenir,
// puis on règle le niveau sur une fraction de cette limite.
// node tools/calibrate.js         -> recalibre et écrit data.js
// node tools/calibrate.js check   -> joue les 30 niveaux tels quels
const fs = require('fs'), path = require('path');
Object.assign(globalThis, require('../src/data.js')); const { Game, buildWaves } = require('../src/engine.js');
const known = L => [...STARTERS, ...Object.entries(UNLOCKS).filter(([n]) => +n < L).map(e => e[1])];
const talents = () => ({}), PREF = ['arc','cat','feu','arc','mage','bal','poix','gar'];
const team = l => PREF.filter(k => known(l.n).includes(k));
// efficacité approximative par or dépensé contre : volants, blindés, résistants à la magie, le reste
const EFF = { arc: [2.4, .4, 1, 1], guet: [1.4, .5, 1, .8], gar: [0, .4, .7, .7], cat: [0, .7, 1.3, 1.4], poix: [0, .5, .5, .6], feu: [0, 1.3, .6, 1.3], mage: [0, 1.3, .6, 1.3], bal: [0, 1, 1.2, 1.1] };
const cls = k => FOES[k].air ? 0 : FOES[k].armor ? 1 : FOES[k].res ? 2 : 3;
function wish(g, tm) { // la tour qui comble le mieux le manque des trois prochaines vagues
  const need = [0, 0, 0, 0], have = [60, 60, 60, 60]; for (const w of g.waves.slice(g.wave, g.wave + 3)) for (const q of w) need[cls(q.kind)] += q.n * FOES[q.kind].hp;
  for (const t of g.towers) if (EFF[t.f.id]) for (let c = 0; c < 4; c++) have[c] += t.spent * EFF[t.f.id][c];
  const gain = id => need.reduce((a, n, c) => a + n * EFF[id][c] / have[c], 0); return { gain, best: [...tm].sort((a, b) => gain(b) - gain(a))[0] }; }
function play(lvl, hard, opt = {}) {
  const g = new Game(lvl, opt.tal || talents(lvl.n), hard), tm = opt.team || team(lvl); let k = 0, think = 0;
  const cover = (x, y, R) => { let c = 0; for (const p of g.map.paths) for (let d = 0; d < p.len; d += .5) { const q = p.pos(d); if (Math.hypot(q[0] - x, q[1] - y) <= R) c++; } return c; };
  const act = () => { for (let guard = 0; guard < 9; guard++) {
    const want = 4 + g.wave * .7; let up = g.towers.filter(t => t.stage < 2).sort((a, b) => b.done / b.spent - a.done / a.spent)[0]; const smart = !opt.team && wish(g, tm); if (smart) { const t = g.towers.filter(t => t.stage < 2).sort((a, b) => smart.gain(b.f.id) - smart.gain(a.f.id))[0]; if (t) up = t; }
    if (g.towers.length < want || !up) { const f = FAM[smart ? smart.best : tm[k % tm.length]]; if (g.gold < f.cost[0]) return; let best, bs = -1;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.canPlace(x, y)) { const s = cover(x, y, f.range[0]) * (g.map.sources.has(x + ',' + y) ? 1.25 : 1); if (s > bs) { bs = s; best = [x, y]; } }
      if (!best) return; g.place(f.id, ...best); k++; }
    else if (!g.upgrade(up)) return; } };
  while (g.state === 'play' && g.time < 2500) { if (!g.active) { act(); g.callWave(); } g.step(1 / 60);
    if ((think += 1 / 60) > 1) { think = 0; act(); if (g.burstCd <= 0) { const f = g.foes.filter(f => f.d > f.path.len * .45).sort((a, b) => b.d - a.d)[0]; if (f) g.burst(f.x, f.y); } } g.ev.length = 0; }
  return g;
}
module.exports = { play, team, talents };
if (require.main !== module) return;
if (process.argv[2] === 'check') { for (const l of LEVELS) { const g = play(l), z = play(l, undefined, { team: ['arc'] }); console.log(String(l.n).padStart(2), HARD[l.n - 1], g.state, g.life + '/20', g.stars() + '★', (g.time / 60).toFixed(1) + 'min | archers seuls', z.state, 'v' + z.wave + '/' + z.waves.length); } return; }
const out = LEVELS.map(l => { let lo = .3, hi = 25; for (let i = 0; i < 9; i++) { const m = Math.sqrt(lo * hi); play(l, m).state === 'won' ? lo = m : hi = m; }
  const ease = .55 + .33 * (l.n - 1) / 29; console.log(l.n, 'limite', lo.toFixed(2), '->', (lo * ease).toFixed(2)); return +(lo * ease).toFixed(2); });
const f = path.join(__dirname, '../src/data.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\/\*HARD\*\/.*?\/\*END\*\//, '/*HARD*/' + out.join() + '/*END*/'));
