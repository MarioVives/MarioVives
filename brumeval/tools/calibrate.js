// Un robot joue chaque niveau pour trouver la dureté qu'il ne peut plus tenir,
// puis on règle le niveau sur une fraction de cette limite.
// node tools/calibrate.js         -> recalibre et écrit data.js
// node tools/calibrate.js check   -> joue les 30 niveaux tels quels
const fs = require('fs'), path = require('path');
Object.assign(globalThis, require('../src/data.js')); const { Game, buildWaves } = require('../src/engine.js');
const known = L => [...STARTERS, ...Object.entries(UNLOCKS).filter(([n]) => +n < L).map(e => e[1])];
function talents(L) { let s = (L - 1) * 2, t = {}, o = ['dmg','rate','gold','range','life','burst']; for (let r = 1; r <= 5; r++) for (const k of o) if (s >= r) { s -= r; t[k] = r; } return t; }
function team(lvl) {
  const n = {}; for (const w of buildWaves(lvl)) for (const g of w) n[g.el] = (n[g.el] || 0) + g.n * FOES[g.kind].hp;
  const tot = Object.values(n).reduce((a, b) => a + b);
  const sc = f => { let m = 0; for (const e in n) m += elMult(f.el, e) * n[e] / tot; const aoe = f.kind === 'bolt' ? 1 : 1.9;
    return m * f.dmg[0] * f.rate[0] * aoe * Math.sqrt(f.range[0]) / f.cost[0] + (f.fx[0].slow ? .12 : 0) + (f.fx[0].burn ? .1 : 0); };
  return known(lvl.n).map(i => FAM[i]).sort((a, b) => sc(b) - sc(a)).slice(0, 5).map(f => f.id);
}
function play(lvl, hard, opt = {}) {
  const g = new Game(lvl, opt.tal || talents(lvl.n), hard), tm = opt.team || team(lvl); let k = 0, think = 0;
  const cover = (x, y, R) => { let c = 0; for (const p of g.map.paths) for (let d = 0; d < p.len; d += .5) { const q = p.pos(d); if (Math.hypot(q[0] - x, q[1] - y) <= R) c++; } return c; };
  const act = () => { for (let guard = 0; guard < 9; guard++) {
    const want = 4 + g.wave * .7, up = g.towers.filter(t => t.stage < 2).sort((a, b) => b.done / b.spent - a.done / a.spent)[0];
    if (g.towers.length < want || !up) { const f = FAM[tm[k % tm.length]]; if (g.gold < f.cost[0]) return; let best, bs = -1;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.canPlace(x, y)) { const s = cover(x, y, f.range[0]) * (g.map.sources.get(x + ',' + y) === f.el ? 1.3 : 1); if (s > bs) { bs = s; best = [x, y]; } }
      if (!best) return; g.place(f.id, ...best); k++; }
    else if (!g.upgrade(up)) return; } };
  while (g.state === 'play' && g.time < 2500) { if (!g.active) { act(); g.callWave(); } g.step(1 / 60);
    if ((think += 1 / 60) > 1) { think = 0; act(); if (g.burstCd <= 0) { const f = g.foes.filter(f => f.d > f.path.len * .45).sort((a, b) => b.d - a.d)[0]; if (f) g.burst(f.x, f.y); } } g.ev.length = 0; }
  return g;
}
module.exports = { play, team, talents };
if (require.main !== module) return;
if (process.argv[2] === 'check') { for (const l of LEVELS) { const g = play(l), z = play(l, undefined, { team: STARTERS, tal: {} }), n = play(l, undefined, { tal: {} });
  console.log(String(l.n).padStart(2), HARD[l.n - 1], g.state, g.life + '/' + g.maxLife, g.stars() + '★', (g.time / 60).toFixed(1) + 'min', '| sans talents', n.state, n.life, '| 3 départ', z.state, 'v' + z.wave + '/' + z.waves.length, team(l).join(',')); } return; }
const out = LEVELS.map(l => { let lo = .3, hi = 25; for (let i = 0; i < 9; i++) { const m = Math.sqrt(lo * hi); play(l, m).state === 'won' ? lo = m : hi = m; }
  const ease = .38 + .37 * (l.n - 1) / 29; console.log(l.n, 'limite', lo.toFixed(2), '->', (lo * ease).toFixed(2)); return +(lo * ease).toFixed(2); });
const f = path.join(__dirname, '../src/data.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\/\*HARD\*\/.*?\/\*END\*\//, '/*HARD*/' + out.join() + '/*END*/'));
