// Moteur pur : aucune dépendance au DOM, donc simulable en ligne de commande.
if (typeof require !== 'undefined' && typeof FAMILIES === 'undefined') Object.assign(globalThis, require('./data.js'));

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makePath(pts) {
  const segs = []; let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    segs.push({ x0, y0, dx: Math.sign(x1 - x0), dy: Math.sign(y1 - y0), l, at: len }); len += l;
  }
  return { pts, segs, len, pos(d) {
    let s = segs[0]; for (const q of segs) if (d >= q.at) s = q;
    const k = Math.min(d - s.at, s.l); return [s.x0 + s.dx * k, s.y0 + s.dy * k, s.dx, s.dy]; } };
}

function buildMap(level) {
  const paths = level.paths.map(makePath), road = new Set(), r = rng(level.n * 7919 + 5);
  for (const p of paths) for (let d = 0; d <= p.len; d++) road.add(p.pos(d).slice(0, 2).join());
  const blocks = new Map(), sources = new Map(), near = [];
  const deco = REGIONS[level.region].deco, end = level.paths[0][level.paths[0].length - 1];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (road.has(x + ',' + y)) continue;
    let adj = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (road.has((x + i) + ',' + (y + j))) adj++;
    if (Math.abs(x - end[0]) <= 1 && y === end[1] - 1) { blocks.set(x + ',' + y, 'phare'); continue; }
    if (r() < (adj ? .1 : .34)) blocks.set(x + ',' + y, deco[Math.floor(r() * deco.length)]);
    else if (adj >= 3) near.push(x + ',' + y);
  }
  const nS = 2 + Math.floor(level.n / 10), start = Math.floor(r() * 6);
  for (let i = 0; i < nS && near.length; i++) sources.set(near.splice(Math.floor(r() * near.length), 1)[0], 'butte');
  return { paths, road, blocks, sources, end };
}

function buildWaves(level) {
  const L = level.n, r = rng(L * 104729 + 11), reg = REGIONS[level.region], count = 7 + Math.floor(L / 4);
  const pool = Object.keys(FOES).filter(k => !FOES[k].boss && FOES[k].from <= L);
  const fresh = pool.filter(k => FOES[k].from === L), waves = [];
  const pick = a => a[Math.floor(r() * a.length)], N = level.paths.length;
  const size = { gris: 8, filo: 8, nuee: 20, chau: 12, carap: 6, lourd: 2.2, pale: 4, corb: 6, dedo: 4, voile: 6, insai: 6 };
  for (let w = 0; w < count; w++) {
    const groups = [], last = w === count - 1, boss = last && L % 6 === 0;
    const nG = boss ? 2 : w < 1 ? 1 : 1 + (r() < .35 + w * .06 ? 1 : 0) + (L > 12 && r() < .4 ? 1 : 0);
    for (let g = 0; g < nG; g++) {
      let kind = w === 0 && L < 5 ? 'gris' : pick(pool.filter(k => !FOES[k].air));
      if (g === 0 && fresh.length && (w === 2 || w === count - 2)) kind = fresh[0];
      // un vol toutes les trois vagues : sans flèches, on ne tient pas
      else if (g === nG - 1 && L > 2 && w % 3 === 1) kind = pick(pool.filter(k => FOES[k].air));
      // et du blindé entre deux : les flèches seules ne suffisent pas non plus
      else if (g === 0 && L > 4 && w > 1 && w % 3 === 2) kind = pick(pool.filter(k => FOES[k].armor));
      const n = Math.max(1, Math.round(size[kind] * (1 + w * .07) / (nG > 1 ? nG * .68 : 1)));
      groups.push({ kind, n,
        gap: { nuee: .3, filo: .6, lourd: 2.6 }[kind] || .85, at: g * 3.5, path: N > 1 ? (g % 2 ? 1 : 0) : 0, alt: N > 1 });
    }
    if (boss) groups.push({ kind: 'b' + (level.region + 1), n: 1, gap: 1, at: 4, path: 0 });
    waves.push(groups);
  }
  return waves;
}

const effStat = (fam, stage, key) => fam[key][stage];

class Game {
  constructor(level, talents = {}, hard) {
    this.level = level; this.map = buildMap(level); this.waves = buildWaves(level); this.hard = hard ?? HARD[level.n - 1];
    this.tal = Object.assign({ dmg: 0, rate: 0, range: 0, gold: 0, life: 0, burst: 0 }, talents);
    this.gold = 150 + level.n * 7 + this.tal.gold * 15; this.maxLife = this.life = 20 + this.tal.life * 2;
    this.wave = 0; this.queue = []; this.foes = []; this.towers = []; this.shots = []; this.ev = [];
    this.time = 0; this.state = 'play'; this.active = false; this.burstCd = 0; this.uid = 1; this.kills = 0;
    this.r = rng(level.n * 31 + 7); this.leaked = 0;
  }
  canPlace(x, y) { const k = x + ',' + y; return x >= 0 && y >= 0 && x < COLS && y < ROWS && !this.map.road.has(k) && !this.map.blocks.has(k) && !this.at(x, y); }
  at(x, y) { return this.towers.find(t => t.x === x && t.y === y); }
  place(id, x, y) {
    const f = FAM[id]; if (this.gold < f.cost[0] || !this.canPlace(x, y)) return null;
    this.gold -= f.cost[0];
    const t = { uid: this.uid++, f, stage: 0, x, y, cd: .2, mode: 'first', spent: f.cost[0], done: 0, haste: 0, stun: 0, face: 1, lunge: 0, src: this.map.sources.has(x + ',' + y) };
    this.towers.push(t); this.rebuff(); this.ev.push({ t: 'place', x, y, el: f.el }); return t;
  }
  upgrade(t) { const c = t.f.cost[t.stage + 1]; if (t.stage > 1 || this.gold < c) return false;
    this.gold -= c; t.spent += c; t.stage++; this.rebuff(); this.ev.push({ t: 'up', x: t.x, y: t.y, el: t.f.el, stage: t.stage }); return true; }
  sellValue(t) { return Math.floor(t.spent * .7); }
  sell(t) { this.gold += this.sellValue(t); this.towers.splice(this.towers.indexOf(t), 1); this.rebuff(); this.ev.push({ t: 'sell', x: t.x, y: t.y }); }
  range(t) { return t.f.range[t.stage] * (1 + this.tal.range * .02); }
  damage(t) { return t.f.dmg[t.stage] * (1 + this.tal.dmg * .04) * (t.src ? 1.25 : 1); }
  rate(t) { return t.f.rate[t.stage] * (1 + this.tal.rate * .03) * (1 + t.haste); }
  rebuff() { for (const t of this.towers) { t.haste = 0; for (const n of this.towers) { const h = n.f.fx[n.stage].haste;
    if (h && n !== t && Math.hypot(n.x - t.x, n.y - t.y) <= this.range(n)) t.haste = Math.max(t.haste, h); } } }
  canCall() { return this.state === 'play' && this.wave < this.waves.length && !this.queue.length; }
  waveHp(w) { return 21 * this.hard * (1 + .2 * w + .022 * w * w); }
  callWave() {
    if (!this.canCall()) return 0;
    const early = this.active ? 12 + this.level.n : 0; this.gold += early;
    const w = this.wave, groups = this.waves[w]; let weight = 0;
    for (const g of groups) weight += g.n * FOES[g.kind].w;
    const purse = 62 + 11 * w + 2.2 * this.level.n;
    for (const g of groups) for (let i = 0; i < g.n; i++)
      this.queue.push({ at: this.time + g.at + i * g.gap, kind: g.kind, el: g.el, gold: purse * FOES[g.kind].w / weight, w, path: g.alt ? (g.path + i) % 2 : g.path });
    this.queue.sort((a, b) => a.at - b.at); this.wave++; this.active = true; this.ev.push({ t: 'wave', n: this.wave, boss: groups.some(g => FOES[g.kind].boss) });
    return early;
  }
  spawn(q, d = 0, scale = 1) {
    const k = FOES[q.kind], hp = k.hp * this.waveHp(q.w) * scale;
    const f = { id: this.uid++, kind: q.kind, k, el: q.el, hp, max: hp, d, path: this.map.paths[q.path], pi: q.path, gold: q.gold, w: q.w,
      slow: 1, slowT: 0, stun: 0, burn: 0, burnT: 0, burnBy: null, shred: 0, shredT: 0, veil: k.veil || 0, size: k.size * (scale < 1 ? .72 : 1), tick: 3, dashT: 6, child: scale < 1, hitT: 0 };
    [f.x, f.y, f.dx, f.dy] = f.path.pos(d); this.foes.push(f); return f;
  }
  hurt(f, dmg, el, by, dot) {
    if (f.dead) return;
    if (f.veil > 0 && !dot) { f.veil--; this.ev.push({ t: 'veil', x: f.x, y: f.y }); return; }
    const m = 1, ar = !by ? 0 : by.f.ap ? f.k.res || 0 : Math.max(0, (f.k.armor || 0) - f.shred), v = Math.min(f.hp, dmg * m * (1 - ar));
    f.hp -= v; f.hitT = .12; if (by) by.done += v;
    if (!dot) this.ev.push({ t: 'hit', x: f.x, y: f.y, el, m });
    if (f.hp <= .001) this.kill(f);
  }
  kill(f) {
    f.dead = true; this.gold += f.gold; this.kills++; this.ev.push({ t: 'die', x: f.x, y: f.y, el: f.el, gold: f.gold, boss: f.k.boss });
    if (f.k.split && !f.child) for (let i = 0; i < f.k.split; i++) this.spawn({ kind: f.k.into || f.kind, gold: 0, w: f.w, path: f.pi }, Math.max(0, f.d - .4 + i * .4), .5);
  }
  effects(f, t, fx) {
    if (f.dead) return; const free = f.k.free, boss = f.k.boss;
    if (fx.slow && !free) { const s = boss ? 1 - (1 - fx.slow) * .5 : fx.slow; if (s <= f.slow || f.slowT <= 0) f.slow = s; f.slowT = 1.6; }
    if (fx.burn) { const b = fx.burn * this.damage(t) / t.f.dmg[t.stage]; if (b >= f.burn || f.burnT <= 0) { f.burn = b; f.burnBy = t; } f.burnT = 3; }
    if (fx.stun && !free) f.stun = Math.max(f.stun, fx.stun * (boss ? .25 : 1));
    if (fx.stunC && !free && this.r() < fx.stunC) f.stun = Math.max(f.stun, boss ? .2 : .7);
    if (fx.shred) { f.shred = Math.max(f.shred, fx.shred); f.shredT = 4; }
    if (fx.push && !free && this.r() < fx.push) { f.d = Math.max(0, f.d - (boss ? .2 : 1)); this.ev.push({ t: 'push', x: f.x, y: f.y }); }
  }
  strike(t, f, mult = 1) {
    const fx = t.f.fx[t.stage]; let d = this.damage(t) * mult;
    if (fx.crit && this.r() < fx.crit) { d *= 3; this.ev.push({ t: 'crit', x: f.x, y: f.y }); }
    if (f.k.air && fx.air) d *= fx.air;
    if (fx.pct) d += f.max * fx.pct * (f.k.boss ? .3 : 1);
    this.effects(f, t, { shred: fx.shred }); const v = f.veil; this.hurt(f, d, t.f.el, t); if (!v) this.effects(f, t, fx);
  }
  targets(t, n) {
    const R = this.range(t) + .15, near = t.f.fx[t.stage].near, a = this.foes.filter(f => !f.dead && !(t.f.ground && f.k.air) && Math.hypot(f.x - t.x, f.y - t.y) <= R && !(near && Math.hypot(f.x - t.x, f.y - t.y) < near));
    const left = f => f.path.len - f.d;
    const by = { first: (a, b) => left(a) - left(b), last: (a, b) => left(b) - left(a), strong: (a, b) => b.hp - a.hp,
      near: (a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y) }[t.mode];
    a.sort(by); return n ? a.slice(0, n) : a;
  }
  fire(t) {
    if (t.f.idle) return false;
    const fx = t.f.fx[t.stage], kind = t.f.kind, tg = this.targets(t, kind === 'aura' ? 0 : fx.multi || 1);
    if (!tg.length) return false; const m = tg[0], el = t.f.el;
    t.lunge = 1; t.ax = m.x - t.x; t.ay = m.y - t.y; this.ev.push({ t: 'fire', kind, el, fam: t.f.id });
    if (kind === 'aura') { this.ev.push({ t: 'ring', x: t.x, y: t.y, r: this.range(t), el }); for (const f of tg) this.strike(t, f); }
    else if (kind === 'chain') {
      const seen = new Set([m]), pts = [[t.x, t.y], [m.x, m.y]]; let cur = m;
      for (let i = 1; i < fx.chain; i++) { let best = null, bd = 1.7;
        for (const f of this.foes) if (!f.dead && !seen.has(f)) { const d = Math.hypot(f.x - cur.x, f.y - cur.y); if (d < bd) { bd = d; best = f; } }
        if (!best) break; seen.add(best); pts.push([best.x, best.y]); cur = best; }
      this.ev.push({ t: 'zap', pts, el }); let k = 1; for (const f of seen) { this.strike(t, f, k); k *= .82; }
    } else if (kind === 'pierce') {
      const l = Math.hypot(t.ax, t.ay) || 1, ux = t.ax / l, uy = t.ay / l, R = this.range(t) + .6;
      this.ev.push({ t: 'line', x: t.x, y: t.y, x2: t.x + ux * R, y2: t.y + uy * R, el });
      let k = 1; for (const f of this.foes.filter(f => !f.k.air).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))) { const px = f.x - t.x, py = f.y - t.y, a = px * ux + py * uy; if (!f.dead && a > 0 && a < R && Math.abs(px * uy - py * ux) < .5) { this.strike(t, f, k); k *= .85; } }
    } else for (const f of tg) this.shots.push({ x: t.x, y: t.y - .15, sx: t.x, sy: t.y, t, f, tx: f.x, ty: f.y, v: t.f.id === 'guet' ? 15 : t.f.id === 'gar' ? 12 : kind === 'splash' ? 6 : 9, el, fx, kind, fam: t.f.id, age: 0 });
    return true;
  }
  land(s) {
    const fx = s.fx;
    if (fx.splash) { this.ev.push({ t: 'boom', x: s.tx, y: s.ty, r: fx.splash, el: s.el });
      for (const f of [...this.foes]) if (!f.dead && !(s.t.f.ground && f.k.air) && Math.hypot(f.x - s.tx, f.y - s.ty) <= fx.splash) this.strike(s.t, f, s.kind === 'bolt' ? f !== s.f ? .5 : 1 : 1 - .6 * Math.hypot(f.x - s.tx, f.y - s.ty) / fx.splash); }
    else if (!s.f.dead) this.strike(s.t, s.f);
  }
  burst(x, y) {
    if (this.burstCd > 0 || this.state !== 'play') return false;
    this.burstCd = this.burstMax = 45 * (1 - this.tal.burst * .06);
    const d = this.waveHp(Math.max(0, this.wave - 1)) * .9 * (1 + this.tal.burst * .15); this.ev.push({ t: 'burst', x, y, r: 1.7 });
    for (const f of [...this.foes]) if (!f.dead && Math.hypot(f.x - x, f.y - y) <= 1.7) { f.veil = 0; this.hurt(f, d, null, null); if (!f.dead && !f.k.free) f.stun = Math.max(f.stun, f.k.boss ? .5 : 1.6); }
    return true;
  }
  step(dt) {
    if (this.state !== 'play') return; this.time += dt; this.burstCd = Math.max(0, this.burstCd - dt);
    while (this.queue.length && this.queue[0].at <= this.time) this.spawn(this.queue.shift());
    for (const f of [...this.foes]) {
      if (f.dead) continue; f.hitT -= dt;
      if (f.burnT > 0) { f.burnT -= dt; this.hurt(f, f.burn * dt, f.burnBy.f.el, f.burnBy, true); if (f.dead) continue; }
      if (f.slowT > 0) f.slowT -= dt; else f.slow = 1;
      if (f.shredT > 0) f.shredT -= dt; else f.shred = 0;
      if (f.k.heal) for (const o of this.foes) if (o !== f && !o.dead && !o.k.boss && Math.hypot(o.x - f.x, o.y - f.y) < 1.6) o.hp = Math.min(o.max, o.hp + o.max * f.k.heal * dt);
      let boost = 1;
      if (f.k.dash) { f.dashT -= dt; if (f.dashT < 0) f.dashT = 6; if (f.dashT < 1.1) boost = 3; }
      if (f.k.zap || f.k.summon) { f.tick -= dt; if (f.tick < 0) { f.tick = 6; f.odd = !f.odd;
        if (f.k.zap && (!f.k.summon || f.odd)) { this.ev.push({ t: 'daze', x: f.x, y: f.y, r: 2.3 }); for (const t of this.towers) if (Math.hypot(t.x - f.x, t.y - f.y) < 2.3) t.stun = 1.8; }
        else for (let i = 0; i < 4; i++) this.spawn({ kind: 'nuee', gold: 1, w: f.w, path: f.pi }, f.d + .3 * i + .2); } }
      if (f.stun > 0) f.stun -= dt; else f.d += f.k.sp * f.slow * boost * dt;
      [f.x, f.y, f.dx, f.dy] = f.path.pos(f.d);
      if (f.d >= f.path.len) { f.dead = true; this.life = Math.max(0, this.life - f.k.leak); this.leaked += f.k.leak; this.ev.push({ t: 'leak', x: f.x, y: f.y, n: f.k.leak });
        if (this.life <= 0) { this.state = 'lost'; this.ev.push({ t: 'lost' }); return; } }
    }
    for (const t of this.towers) { if (t.lunge > 0) t.lunge = Math.max(0, t.lunge - dt * 4);
      if (t.stun > 0) { t.stun -= dt; continue; } t.cd -= dt; if (t.cd <= 0) t.cd = this.fire(t) ? 1 / this.rate(t) : .06; }
    for (const s of this.shots) { if (!s.f.dead && s.kind !== 'splash') { s.tx = s.f.x; s.ty = s.f.y; } s.age += dt;
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), m = s.v * dt; if (d <= m) { s.x = s.tx; s.y = s.ty; s.end = true; this.land(s); } else { s.x += dx / d * m; s.y += dy / d * m; } }
    this.shots = this.shots.filter(s => !s.end); this.foes = this.foes.filter(f => !f.dead);
    if (this.active && !this.queue.length && !this.foes.length) {
      this.active = false; let g = 18 + 3 * this.wave; for (const t of this.towers) g += t.f.fx[t.stage].gold || 0; this.gold += g; this.ev.push({ t: 'clear', gold: g });
      if (this.wave >= this.waves.length) { this.state = 'won'; this.ev.push({ t: 'won' }); }
    }
  }
  stars() { const lost = this.leaked; return this.state !== 'won' ? 0 : lost <= 2 ? 3 : lost <= 9 ? 2 : 1; }
}
if (typeof module !== 'undefined') module.exports = { Game, buildMap, buildWaves, rng };
