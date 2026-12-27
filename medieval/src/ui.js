const $ = s => document.querySelector(s), DPR = Math.min(2, window.devicePixelRatio || 1), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'hautgarde1'; let save = { stars: {}, foes: [], snd: true };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const owned = () => [...STARTERS, ...Object.entries(UNLOCKS).filter(([n]) => save.stars[n]).map(e => e[1])];
const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
const starTxt = n => `<span class="stars" aria-label="${n} étoiles sur 3"><b>${'★'.repeat(n)}</b>${'★'.repeat(3 - n)}</span>`;
const pic = (type, id, x, px = 128) => { const s = sprite(type, id, x, px * DPR), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; };
let G = null, lvl = null, view = null, sel = null, pick = null, aim = false, hover = null, speed = 1, paused = false, fx = [], uiKey = '', bg = null, shake = 0;

/* ---------- navigation ---------- */
function go(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); ({ map: drawMap, title: drawTitle })[id]?.(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); Snd.init(); if (b) go(b.dataset.go); });
function modal(html, setup) { const m = $('#modal'); m.firstElementChild.innerHTML = html; m.classList.add('on'); setup?.(m); m.querySelector('button')?.focus(); }
const closeModal = () => $('#modal').classList.remove('on');

function drawTitle() { // enluminure : ciel losangé, soleil d'or, château et assaillants
  const c = $('#tcv'), w = innerWidth, h = innerHeight; c.width = w * DPR; c.height = h * DPR; const x = c.getContext('2d'); x.scale(DPR, DPR); x.fillStyle = '#1c2f78'; x.fillRect(0, 0, w, h);
  const g = 46; x.strokeStyle = 'rgba(240,188,60,.3)'; x.lineWidth = 1.5; x.beginPath(); for (let i = -h; i < w + h; i += g) { x.moveTo(i, 0); x.lineTo(i + h, h); x.moveTo(i, 0); x.lineTo(i - h, h); } x.stroke(); x.fillStyle = 'rgba(240,188,60,.55)'; for (let i = 0; i * g / 2 < h; i++) for (let j = 0; j * g < w + g; j++) { x.beginPath(); x.arc(j * g + (i % 2) * g / 2, i * g / 2, 2.6, 0, TAU); x.fill(); }
  const wide = w > 760, k = wide ? Math.min(h * .72, w * .46) : Math.min(w * .82, h * .46), px = w * (wide ? .74 : .5), gy = h * (wide ? .84 : .83); x.fillStyle = '#f0bc3c'; x.beginPath(); x.arc(px, gy - k * .52, k * .5, 0, TAU); x.fill(); x.fillStyle = '#e2503d'; x.beginPath(); x.arc(px, gy - k * .52, k * .42, 0, TAU); x.fill();
  const hill = (y, a, col, q) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w + 8; i += 8) x.lineTo(i, y - Math.sin(i / q + a) * h * .022); x.lineTo(w, h); x.fill(); }; hill(gy - h * .03, 1, '#3f7440', 150); x.drawImage(sprite('d', 'phare', '', 700), px - k * .62, gy - k * .93, k * 1.24, k * 1.24); hill(gy + h * .015, 3, '#5f9a4a', 210);
  const z = Math.min(w * .2, h * .17, 150); ['arc', 'cat', 'mage'].forEach((id, i) => { const q = z * 1.15; x.drawImage(sprite('t', id, 1, 320), px + (i - 1) * k * .42 - q / 2, gy - q * .72 + (i % 2) * 10, q, q); }); hill(gy + h * .07, 5, '#93b455', 260);
  (wide ? ['filo', 'gris', 'carap', 'lourd', 'voile', 'gris', 'dedo'] : ['filo', 'gris', 'lourd', 'carap']).forEach((id, i, a) => { const q = z * (id === 'lourd' ? 1.2 : .9); x.drawImage(sprite('f', id, '', 320), w * (i + .5) / a.length - q / 2, h - q * .95, q, q); }); }
function thumb(l) { const c = document.createElement('canvas'); c.width = 320; c.height = 180; paintMap(c.getContext('2d'), buildMap(l), REGIONS[l.region], 20, (x, y) => [x, y], 16, 9); return c; }
function drawMap() {
  const box = $('#mapIn'); box.innerHTML = ''; $('#total').innerHTML = `<span class="stars"><b>★</b></span> ${totalStars()}/90`; let next = null;
  REGIONS.forEach((r, i) => { const s = document.createElement('section'); s.className = 'region'; s.innerHTML = `<h3>${r.name}</h3><p>${r.sub}</p><div class="lv"></div>`;
    LEVELS.filter(l => l.region === i).forEach(l => { const open = l.n === 1 || save.stars[l.n - 1], b = document.createElement('button'); b.className = 'lvl'; b.disabled = !open; b.innerHTML = `<div>${l.n}. ${l.name}<small>${save.stars[l.n] ? starTxt(save.stars[l.n]) : open ? 'À défendre' : 'Fermé'}${l.n % 6 ? '' : '<span>Boss</span>'}</small></div>`; b.prepend(thumb(l));
      if (open && !save.stars[l.n]) { b.classList.add('next'); next = b; } b.onclick = () => { lvl = l; begin(); }; s.lastElementChild.append(b); }); box.append(s); });
  next?.scrollIntoView({ block: 'center' });
}
/* ---------- terrain ---------- */
function paintMap(c, m, reg, T, P2, cols, rows) {
  const r = rng(m.end[0] * 91 + m.road.size), W = cols * T, H = rows * T; c.fillStyle = reg.ground; c.fillRect(0, 0, W, H); c.fillStyle = reg.ground2;
  for (let i = 0; i < 46; i++) { c.beginPath(); c.ellipse(r() * W, r() * H, T * (.3 + r() * .9), T * (.15 + r() * .4), r() * 3, 0, TAU); c.fill(); }
  c.lineJoin = c.lineCap = 'round'; for (const [w, col] of [[.86, reg.edge], [.7, reg.path]]) for (const p of m.paths) { c.beginPath(); p.pts.forEach(q => { const [x, y] = P2(...q); c.lineTo((x + .5) * T, (y + .5) * T); }); c.lineWidth = w * T; c.strokeStyle = col; c.stroke(); }
  c.fillStyle = reg.edge; c.globalAlpha = .35; for (const p of m.paths) for (let d = 0; d < p.len; d += .37) { const [x, y] = P2(...p.pos(d)); c.beginPath(); c.arc((x + .5 + (r() - .5) * .46) * T, (y + .5 + (r() - .5) * .46) * T, T * .03, 0, TAU); c.fill(); } c.globalAlpha = 1;
  for (const k of m.sources.keys()) { const [x, y] = P2(...k.split(',').map(Number)), X = (x + .5) * T, Y = (y + .5) * T; c.lineWidth = T * .04; c.strokeStyle = reg.edge; E(c, X, Y + T * .16, T * .47, T * .27, reg.edge); E(c, X, Y + T * .04, T * .42, T * .25, reg.path); star(c, X, Y + T * .04, T * .15, GO, 5, true); }
  const items = [...m.blocks].filter(b => b[1] !== 'phare').map(([k, d]) => [...P2(...k.split(',').map(Number)), d]).sort((a, b) => a[1] - b[1]);
  for (const [x, y, d] of items) { c.fillStyle = 'rgba(30,20,50,.16)'; c.beginPath(); c.ellipse((x + .5) * T, (y + .84) * T, T * .3, T * .1, 0, 0, TAU); c.fill(); c.drawImage(sprite('d', d, '', T * 1.15), (x - .06) * T, (y - .12) * T, T * 1.12, T * 1.12); }
  const [ex, ey] = P2(...m.end); c.drawImage(sprite('d', 'phare', '', T * 2.6), (ex + .5 - 1.3) * T, (ey + .5 - 1.72) * T, T * 2.6, T * 2.6);
}
function layout() {
  if (!G) return; const b = $('#stage').getBoundingClientRect(), tr = b.height > b.width, cols = tr ? ROWS : COLS, rows = tr ? COLS : ROWS, T = Math.floor(Math.min((b.width - 8) / cols, (b.height - 8) / rows)), cv = $('#cv');
  view = { T, tr, cols, rows, P: tr ? (x, y) => [y, x] : (x, y) => [x, y] }; cv.width = cols * T * DPR; cv.height = rows * T * DPR; cv.style.width = cols * T + 'px'; cv.style.height = rows * T + 'px';
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d'); c.scale(DPR, DPR); paintMap(c, G.map, REGIONS[lvl.region], T, view.P, cols, rows);
}
addEventListener('resize', () => { if ($('#game').classList.contains('on')) layout(); if ($('#title').classList.contains('on')) drawTitle(); });

/* ---------- partie ---------- */
let tipT; const tip = (t, ms = 4200) => { const e = $('#tip'); e.innerHTML = t; e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), ms); };
const INTRO = { 1: 'Touchez une tour en bas, puis une case libre près du chemin.', 2: 'Touchez une tour bâtie pour la renforcer.', 3: 'Les buttes étoilées donnent +25 % de dégâts à la tour bâtie dessus.', 6: 'Un boss mène la dernière vague.' };
function begin() { closeModal(); G = new Game(lvl); sel = pick = null; aim = paused = false; acc = 0; fx = []; uiKey = ''; shake = 0; Snd.region = lvl.region; go('game'); dock(); layout(); if (INTRO[lvl.n]) tip(INTRO[lvl.n], 9000); store(); }
function next() { const g = G.callWave(); if (g) tip(`Vague avancée : +${g} or`, 1800); }
$('#next').onclick = next; $('#speed').onclick = () => { speed = speed % 3 + 1; $('#speed').textContent = '×' + speed; };
const sndUi = () => { $('#wv').style.display = save.snd ? '' : 'none'; Snd.set(save.snd); }; $('#snd').onclick = () => { save.snd = !save.snd; sndUi(); store(); }; sndUi();
$('#menu').onclick = pause;
function pause() { if (!G || G.state !== 'play') return; paused = true; modal(`<h2>Pause</h2><p>${lvl.n}. ${lvl.name}</p><div class="row"><button class="btn go" id="m1">Reprendre</button><button class="btn" id="m2">Recommencer</button><button class="btn" id="m3">Quitter</button></div><p>Clavier : 1 à 9 et 0 pour les tours, E volée royale, espace vague, U renforcer, V vendre, Échap annuler</p>`, () => { $('#m1').onclick = () => { paused = false; closeModal(); }; $('#m2').onclick = begin; $('#m3').onclick = () => { closeModal(); G = null; go('map'); }; }); }
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !paused && $('#game').classList.contains('on')) pause(); });
function finish() {
  const won = G.state === 'won', st = G.stars(), first = won && !save.stars[lvl.n], gain = first && UNLOCKS[lvl.n], g = G;
  if (won) { save.stars[lvl.n] = Math.max(save.stars[lvl.n] || 0, st); store(); }
  setTimeout(() => { if (G !== g) return; const end = won && lvl.n === 30; modal(`<h2>${end ? 'Le royaume est sauvé' : won ? 'Le château tient' : 'Le château est tombé'}</h2>${won ? `<div class="big">${starTxt(st)}</div>` : ''}<p>${end ? 'Le roi sans visage est tombé. Trente châteaux debout, et un banquet à préparer.' : won ? (st < 3 ? 'Perdez 2 vies au plus pour trois étoiles.' : 'Presque rien n\'est passé.') : `Tombé à la vague ${G.wave} sur ${G.waves.length}. Variez les tours : feu et magie contre les armures, archers contre les volants.`}</p>${gain ? `<div id="gain"></div><p><b>${FAM[gain].names[0]}</b> disponible. ${FAM[gain].role}.</p>` : ''}<div class="row">${won && lvl.n < 30 ? '<button class="btn go" id="r1">Niveau suivant</button>' : ''}<button class="btn ${won ? '' : 'go'}" id="r2">Rejouer</button><button class="btn" id="r3">Carte</button></div>`, () => { if (gain) $('#gain').append(pic('t', gain, 0, 140)); const q = f => () => { closeModal(); f(); }; if ($('#r1')) $('#r1').onclick = q(() => { lvl = LEVELS[lvl.n]; begin(); }); $('#r2').onclick = q(begin); $('#r3').onclick = q(() => go('map')); }); }, 1100);
}
const doUp = () => { if (!sel || !G.upgrade(sel)) Snd.play('no'); }, doSell = () => { if (sel) { G.sell(sel); sel = null; } };
const MODES = { first: 'le premier', last: 'le dernier', strong: 'le plus solide', near: 'le plus proche' };
function dock() {
  const gold = Math.floor(G.gold), c = sel && sel.stage < 2 ? sel.f.cost[sel.stage + 1] : 0;
  const key = [sel?.uid, sel?.stage, sel?.mode, sel && gold >= c, sel && sel.haste, pick, aim, owned().map(i => gold >= FAM[i].cost[0]), G.uidLvl].join(); $('#life').textContent = G.life; $('#gold').textContent = gold; $('#wave').textContent = `${G.wave}/${G.waves.length}`;
  const n = $('#next'), can = G.canCall(); n.style.display = can ? '' : 'none'; if (can) { const kinds = [...new Set(G.waves[G.wave].map(g => g.kind))], k = G.wave + '/' + G.active; if (n.dataset.k !== k) { n.dataset.k = k; n.textContent = (G.active ? 'Avancer la vague ' : 'Vague ') + (G.wave + 1); n.title = kinds.map(i => FOES[i].name).join(', '); kinds.forEach(i => n.append(pic('f', i, '', 32))); } }
  const cool = $('.cool'); if (cool) cool.style.transform = `scaleY(${G.burstCd / (G.burstMax || 1)})`; if (sel && $('#done')) $('#done').textContent = Math.round(sel.done); if (key === uiKey) return; uiKey = key; const d = $('#dock'); d.innerHTML = ''; d.className = (sel ? 'p ' : '') + (owned().length < 6 ? 'one' : '');
  if (sel) { const t = sel, f = t.f, p = document.createElement('div'); p.id = 'panel'; const nx = t.stage < 2;
    p.innerHTML = `<div class="t"><b>${f.names[t.stage]}</b>${f.idle ? (f.id === 'mou' ? `Or par vague ${f.fx[t.stage].gold}${nx ? ' → ' + f.fx[t.stage + 1].gold : ''}` : `Cadence des voisines +${Math.round(f.fx[t.stage].haste * 100)} %${nx ? ' → ' + Math.round(f.fx[t.stage + 1].haste * 100) + ' %' : ''}`) : `Dégâts ${Math.round(G.damage(t))}${nx ? ' → ' + Math.round(G.damage(t) * f.dmg[t.stage + 1] / f.dmg[t.stage]) : ''}, cadence ${G.rate(t).toFixed(1)}/s${t.src ? ', butte +25 %' : ''}${t.haste ? `, clocher +${Math.round(t.haste * 100)} %` : ''}`}<span class="x"><br>${f.role}<br>Total infligé : <span id="done"></span></span></div><div class="a"><button class="btn go w" ${nx && gold >= c ? '' : 'disabled'}>${nx ? `Renforcer : ${f.names[t.stage + 1]}, ${c}` : 'Niveau maximal'}</button><button class="btn">Vise ${MODES[t.mode]}</button><button class="btn">Vendre, ${G.sellValue(t)}</button></div>`;
    p.prepend(pic('t', f.id, t.stage, 88)); const [u, m, s] = p.querySelectorAll('.btn'); u.onclick = doUp; m.onclick = () => { const k = Object.keys(MODES); t.mode = k[(k.indexOf(t.mode) + 1) % 4]; }; s.onclick = doSell; d.append(p); return; }
  owned().forEach(id => { const f = FAM[id], b = document.createElement('button'); b.className = `tc${pick === id ? ' sel' : ''}${gold < f.cost[0] ? ' poor' : ''}`; b.innerHTML = `<span>${SHORT[id]}</span><i>${f.cost[0]}</i>`; b.title = f.role; b.prepend(pic('t', id, 0, 58)); b.onclick = () => choose(id); d.append(b); });
  const b = document.createElement('button'); b.className = 'tc b' + (aim ? ' sel' : ''); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#221c3a" stroke-width="2" stroke-linecap="round"><path d="M5 2v14M12 5v14M19 2v14M2.500 13L5 17l2.500-4M9.500 16l2.500 4 2.500-4M16.500 13l2.500 4 2.500-4"/></svg><span>Volée</span><div class="cool"></div>'; b.title = 'Volée royale : dégâts et étourdissement en zone'; b.onclick = armBurst; d.append(b);
}
const SHORT = { arc: 'Archers', gar: 'Garnison', cat: 'Catapulte', poix: 'Poix', feu: 'Brasero', mage: 'Mage', mou: 'Moulin', guet: 'Guet', bal: 'Baliste', clo: 'Clocher' };
function choose(id) { aim = false; pick = pick === id ? null : id; if (pick) tip(`${FAM[id].names[0]} : ${FAM[id].role}`, 2200); }
function armBurst() { if (G.burstCd > 0) return Snd.play('no'); pick = null; aim = !aim; if (aim) tip('Touchez le terrain pour y lancer la volée royale.', 2500); }
const cv = $('#cv'), at = e => { const b = cv.getBoundingClientRect(), [x, y] = view.P((e.clientX - b.left) / view.T - .5, (e.clientY - b.top) / view.T - .5); return [x, y]; };
cv.addEventListener('pointermove', e => { hover = at(e); }); cv.addEventListener('pointerleave', () => hover = null);
cv.addEventListener('pointerdown', e => { if (!G || G.state !== 'play') return; Snd.init(); const p = at(e), x = Math.round(p[0]), y = Math.round(p[1]); hover = p;
  if (aim) { if (G.burst(...p)) aim = false; return; } const t = G.at(x, y); if (t) { sel = sel === t ? null : t; pick = null; return; } if (sel) { sel = null; return; }
  if (pick) { if (G.gold < FAM[pick].cost[0]) { tip("Pas assez d'or.", 1500); Snd.play('no'); } else if (G.place(pick, x, y)) { if (G.gold < FAM[pick].cost[0] || e.pointerType === 'touch') pick = null; } else { tip('Case occupée.', 1200); Snd.play('no'); } } });
addEventListener('keydown', e => { if (!G || !$('#game').classList.contains('on') || $('#modal').classList.contains('on') || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase();
  const o = owned()[k === '0' ? 9 : k - 1]; if (/^\d$/.test(k) && o) { sel = null; choose(o); } else if (k === ' ') { e.preventDefault(); if (G.canCall()) next(); } else if (k === 'e') { sel = null; armBurst(); } else if (k === 'u') doUp(); else if (k === 'v') doSell(); else if (k === 'escape') { if (sel || pick || aim) { sel = pick = null; aim = false; } else pause(); } });

/* ---------- rendu ---------- */
function events() {
  for (const e of G.ev) { const col = e.el || '#e8c15a'; if (e.t === 'fire') { if (e.kind !== 'chain' && e.kind !== 'pierce') Snd.play('fire', e.el); } else Snd.play({ ring: '', hit: '' }[e.t] ?? e.t, e.el); if (e.boss && e.t === 'wave') Snd.play('boss');
    const add = (o, l) => { if (fx.length < 260) fx.push({ ...e, col, life: l, max: l, ...o }); };
    if (e.t === 'ring' || e.t === 'boom') add({ k: 'ring' }, .35); else if (e.t === 'burst' || e.t === 'daze') { add({ k: 'ring', col: e.t === 'daze' ? '#54506e' : '#ffe08a', fat: 1 }, .6); shake = .25; }
    else if (e.t === 'zap') add({ k: 'zap' }, .18); else if (e.t === 'line') add({ k: 'line' }, .2);
    else if (e.t === 'hit') { if (Math.random() < .5) add({ k: 'spark' }, .16); } else if (e.t === 'crit') add({ k: 'txt', s: '×3', col: '#fff' }, .6); else if (e.t === 'push') add({ k: 'txt', s: '?', col: '#e6d6ff' }, .6); else if (e.t === 'veil') add({ k: 'ring', r: .4, col: '#fff' }, .2);
    else if (e.t === 'die') { for (let i = 0; i < (e.boss ? 26 : 6); i++) add({ k: 'mote', a: Math.random() * TAU, v: .5 + Math.random() * (e.boss ? 3 : 1.2) }, .5 + Math.random() * .4); if (e.gold >= 1) add({ k: 'txt', s: '+' + Math.round(e.gold), col: '#ffe08a' }, .8); if (e.boss) shake = .5; }
    else if (e.t === 'up' || e.t === 'place') { add({ k: 'ring', r: .9, fat: 1 }, .5); for (let i = 0; i < 9; i++) add({ k: 'mote', a: i * TAU / 9, v: 1.5 }, .6); if (e.stage === 2) { shake = .15; add({ k: 'txt', s: 'Niveau 3 !', col: '#ffe08a' }, 1.1); } }
    else if (e.t === 'leak') { const [x, y] = [e.x, e.y]; add({ k: 'txt', s: '−' + e.n, col: '#ff8f7a', x, y }, 1); shake = .3; } else if (e.t === 'clear') { tip(`Vague repoussée : +${e.gold} or`, 1800); } else if (e.t === 'won' || e.t === 'lost') finish(); }
  G.ev.length = 0; for (const f of G.foes) if (!save.foes.includes(f.kind)) { save.foes.push(f.kind); if (lvl.n > 1) tip(`<b>${f.k.name}</b> : ${f.k.note}`, 5000); store(); }
}
function render(now) {
  const { T, P: Q } = view, c = cv.getContext('2d'), X = (x, y) => { const q = Q(x, y); return [(q[0] + .5) * T, (q[1] + .5) * T]; }; c.setTransform(DPR, 0, 0, DPR, 0, 0); const sh = CALM ? 0 : shake * T * .16; c.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh); c.drawImage(bg, 0, 0, bg.width / DPR, bg.height / DPR); c.lineCap = c.lineJoin = 'round';
  const circ = (x, y, r, col) => { const p = X(x, y); c.beginPath(); c.arc(...p, r * T, 0, TAU); c.globalAlpha = .16; c.fillStyle = col; c.fill(); c.globalAlpha = .85; c.lineWidth = 2; c.strokeStyle = col; c.stroke(); c.globalAlpha = 1; };
  if (pick) { c.fillStyle = 'rgba(255,250,235,.26)'; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (G.canPlace(x, y)) { const p = X(x, y); c.beginPath(); c.roundRect(p[0] - T * .44, p[1] - T * .44, T * .88, T * .88, T * .16); c.fill(); } }
  if (sel) circ(sel.x, sel.y, G.range(sel), '#fffaf0');
  if (hover && pick) { const x = Math.round(hover[0]), y = Math.round(hover[1]), ok = G.canPlace(x, y); circ(x, y, FAM[pick].range[0], ok ? '#fffaf0' : '#d9503f'); if (ok) { const p = X(x, y); c.globalAlpha = .6; c.drawImage(sprite('t', pick, 0, T * 1.4 * DPR), p[0] - T * .7, p[1] - T * .85, T * 1.4, T * 1.4); c.globalAlpha = 1; } } if (hover && aim) circ(...hover, 1.7, '#ffe08a');
  const list = [...G.towers.map(t => ({ t, p: X(t.x, t.y) })), ...G.foes.map(f => ({ f, p: X(f.x, f.y) }))].sort((a, b) => a.p[1] - b.p[1]);
  for (const { t, f, p } of list) { const id = (t || f).uid || f?.id, ph = CALM ? 0 : now / 1000 * 3 + id;
    if (t) { if (t.ax !== undefined) { const v = Q(t.ax, t.ay)[0]; if (Math.abs(v) > .1) t.face = Math.sign(v); } const z = T * 1.5, q = 1, lu = t.lunge * .05; c.fillStyle = 'rgba(30,20,50,.2)'; c.beginPath(); c.ellipse(p[0], p[1] + T * .32, T * .34, T * .12, 0, 0, TAU); c.fill();
      c.save(); c.translate(p[0], p[1] + T * .34); c.scale((t.f.id === 'clo' || t.f.id === 'mou' ? 1 : t.face) * (1 + lu), 1 - lu); if (t.stun > 0) c.globalAlpha = .55; c.drawImage(sprite('t', t.f.id, t.stage, z * DPR), -z / 2, -z * .827, z, z); c.restore(); if (t.stun > 0) { c.fillStyle = '#fff'; c.font = `700 ${T * .28}px sans-serif`; c.fillText('z z', p[0], p[1] - T * .5); }
      for (let i = 0; i <= t.stage; i++) { c.fillStyle = GO; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.arc(p[0] + (i - t.stage / 2) * T * .15, p[1] + T * .43, T * .055, 0, TAU); c.fill(); c.stroke(); } }
    else { const z = T * 1.6 * f.size, hop = (f.k.air ? T * .34 + Math.sin(ph) * T * .05 : Math.abs(Math.sin(ph * 2)) * T * .07) * (f.stun > 0 ? 0 : 1), dir = Q(f.dx, f.dy)[0] < 0 ? -1 : 1; c.fillStyle = 'rgba(30,20,50,.2)'; c.beginPath(); c.ellipse(p[0], p[1] + z * .27, z * .27, z * .08, 0, 0, TAU); c.fill(); const s = sprite('f', f.kind, '', z * DPR);
      c.save(); c.translate(p[0], p[1] - hop); c.scale(dir, 1); c.drawImage(s, -z / 2, -z * .56, z, z); if (f.hitT > 0) { c.globalAlpha = .5; c.globalCompositeOperation = 'lighter'; c.drawImage(s, -z / 2, -z * .56, z, z); } c.restore();
      if (f.slow < 1) { c.globalAlpha = .8; c.strokeStyle = '#3a2c4a'; c.lineWidth = 4; c.beginPath(); c.ellipse(p[0], p[1] + z * .27, z * .3, z * .1, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } if (f.stun > 0) for (let i = 0; i < 3; i++) star(c, p[0] + Math.cos(ph * 2 + i * 2.1) * z * .28, p[1] - z * .4 + Math.sin(ph * 2 + i * 2.1) * z * .07, T * .08, '#ffe08a');
      if (f.burnT > 0) { c.save(); c.translate(p[0] + z * .2, p[1] - z * .1); c.scale(T / 60, T / 60); c.strokeStyle = INK; c.lineWidth = 1.5; flame(c, 0, 4, 14 + Math.sin(ph * 4) * 2); c.restore(); }
      const w = T * (f.k.boss ? 1.5 : .62), h = T * (f.k.boss ? .13 : .09), y = p[1] - z * .44 - h - (f.k.air ? T * .34 : 0); c.fillStyle = INK; c.fillRect(p[0] - w / 2 - 1.5, y - 1.5, w + 3, h + 3); c.fillStyle = f.hp / f.max > .5 ? '#6cc04a' : f.hp / f.max > .25 ? '#f0bc3c' : '#e2503d'; c.fillRect(p[0] - w / 2, y, w * f.hp / f.max, h); } }
  for (const s of G.shots) { const p = X(s.x, s.y), arc = s.kind === 'splash' ? Math.sin(Math.min(1, Math.hypot(s.x - s.sx, s.y - s.sy) / (Math.hypot(s.tx - s.sx, s.ty - s.sy) || 1)) * Math.PI) * T * .8 : 0, k = T / 60; c.save(); c.translate(p[0], p[1] - arc); c.scale(k, k); c.strokeStyle = INK; c.lineWidth = 2; const a = now / 90, dir = Math.atan2(...((q, o) => [q[1] - o[1], q[0] - o[0]])(X(s.tx, s.ty), X(s.x, s.y))); if (s.fam === 'cat') { c.rotate(a); P(c, [-9, -5, 3, -10, 10, 1, 3, 9, -8, 7], '#a7a4a8'); } else if (s.fam === 'feu') flame(c, 0, 7, 17); else if (s.fam === 'gar') { c.rotate(dir); limb(c, [-10, 0, 10, 0], '#e8ecf2', 3); } else { c.rotate(dir); const l = s.fam === 'guet' ? 17 : 11; L(c, [-l, 0, l, 0], WD2, 3); P(c, [l, -4, l + 8, 0, l, 4], '#e8ecf2'); P(c, [-l, 0, -l - 6, -4, -l - 2, 0, -l - 6, 4], RED); } c.restore(); }
  for (const f of fx) { const q = f.life / f.max, p = f.x !== undefined ? X(f.x, f.y) : 0; c.globalAlpha = Math.min(1, q * 1.6); c.strokeStyle = f.col;
    if (f.k === 'ring') { c.lineWidth = T * (f.fat ? .14 : .07) * q + 1; c.beginPath(); c.arc(...p, f.r * T * (1 - q * q), 0, TAU); c.stroke(); c.globalAlpha *= .2; c.fillStyle = f.col; c.fill(); }
    else if (f.k === 'zap') { for (const [w, col] of [[T * .14, f.col], [T * .05, '#fffbe0']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); f.pts.forEach((a, i) => { const b = X(...a); if (i) { const o = X(...f.pts[i - 1]); c.lineTo((o[0] + b[0]) / 2 + Math.sin(f.max * 99 + i * 5) * T * .2, (o[1] + b[1]) / 2 + Math.cos(i * 7) * T * .2); c.lineTo(...b); } else c.moveTo(...b); }); c.stroke(); } }
    else if (f.k === 'line') { const e2 = X(f.x2, f.y2); for (const [w, col] of [[.3, f.col], [.12, '#e6f8ff']]) { c.strokeStyle = col; c.lineWidth = T * w * q; c.beginPath(); c.moveTo(...p); c.lineTo(...e2); c.stroke(); } }
    else if (f.k === 'spark') star(c, p[0], p[1] - T * .1, T * .34 * (1.2 - q), f.col, 6); else if (f.k === 'mote') { const d = f.v * (1 - q * q) * T * .7; c.fillStyle = f.col || '#ffe08a'; c.beginPath(); c.arc(p[0] + Math.cos(f.a) * d, p[1] + Math.sin(f.a) * d - (1 - q) * T * .2, T * .07 * q, 0, TAU); c.fill(); }
    else if (f.k === 'txt') { c.font = `800 ${T * .3}px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; const y = p[1] - T * (.45 + (1 - q) * .5); c.strokeText(f.s, p[0], y); c.fillStyle = f.col; c.fillText(f.s, p[0], y); } c.globalAlpha = 1; }
}
let prev = 0, acc = 0;
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; if (!G || !$('#game').classList.contains('on')) return;
  if (!paused) { acc += dt * speed; while (acc >= 1 / 60) { G.step(1 / 60); acc -= 1 / 60; } events(); shake = Math.max(0, shake - dt); for (const f of fx) f.life -= dt; fx = fx.filter(f => f.life > 0); } dock(); render(now); }
requestAnimationFrame(loop); go('title');
