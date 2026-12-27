const $ = s => document.querySelector(s), DPR = Math.min(2, window.devicePixelRatio || 1), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'brumeval1'; let save = { stars: {}, tal: {}, seen: ['gland0', 'tison0', 'peli0'], foes: [], team: [...STARTERS], snd: true };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const owned = () => [...STARTERS, ...Object.entries(UNLOCKS).filter(([n]) => save.stars[n]).map(e => e[1])];
const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0), spentStars = () => Object.values(save.tal).reduce((a, r) => a + r * (r + 1) / 2, 0);
const starTxt = n => `<span class="stars" aria-label="${n} étoiles sur 3"><b>${'★'.repeat(n)}</b>${'★'.repeat(3 - n)}</span>`;
const pic = (type, id, x, px = 128) => { const s = sprite(type, id, x, px * DPR), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; };
const slot = (el, sel, c) => el.querySelector(sel).prepend(c);
let G = null, lvl = null, view = null, sel = null, pick = null, aim = false, hover = null, speed = 1, paused = false, fx = [], uiKey = '', bg = null, shake = 0;

/* ---------- navigation ---------- */
function go(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); ({ map: drawMap, team: drawTeam, book: drawBook, tal: drawTal, title: drawTitle })[id]?.(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); Snd.init(); if (b) go(b.dataset.go); });
function modal(html, setup) { const m = $('#modal'); m.firstElementChild.innerHTML = html; m.classList.add('on'); setup?.(m); m.querySelector('button')?.focus(); }
const closeModal = () => $('#modal').classList.remove('on');

function drawTitle() {
  const c = $('#tcv'), w = innerWidth, h = innerHeight; c.width = w * DPR; c.height = h * DPR; const x = c.getContext('2d'); x.scale(DPR, DPR);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#241f3d'); g.addColorStop(.6, '#574a86'); g.addColorStop(1, '#2b2547'); x.fillStyle = g; x.fillRect(0, 0, w, h); const r = rng(4);
  x.fillStyle = '#ffeec0'; for (let i = 0; i < 90; i++) { x.globalAlpha = .2 + r() * .7; x.beginPath(); x.arc(r() * w, r() * h * .55, .6 + r() * 1.4, 0, TAU); x.fill(); } x.globalAlpha = 1;
  const px = w * (w > 700 ? .78 : .74), py = h * .4, k = Math.min(w, h) * .5; x.fillStyle = 'rgba(255,224,138,.2)'; x.beginPath(); x.moveTo(px, py - k * .24); x.lineTo(-40, h * .02); x.lineTo(-40, h * .34); x.fill();
  const hill = (y, a, col, s) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, y - Math.sin(i / s + a) * h * .035 - Math.exp(-(((i - px) / (w * .2)) ** 2)) * h * .07); x.lineTo(w, h); x.fill(); };
  hill(h * .56, 1, '#46407a', 130); x.drawImage(sprite('d', 'phare', '', 480), px - k * .5, py - k * .42, k, k); hill(h * .6, 2, '#3a3468', 170);
  ['volut', 'gland', 'tison', 'peli', 'medu'].forEach((id, i) => { const s = Math.min(w * .19, 130); x.drawImage(sprite('t', id, i % 2 ? 0 : 1, 256), w * (.04 + i * .19), h * .585 - s * .8 + Math.sin(i * 2) * 8, s, s); }); hill(h * .67, 4, '#2b2547', 210);
}
function thumb(l) { const c = document.createElement('canvas'); c.width = 320; c.height = 180; paintMap(c.getContext('2d'), buildMap(l), REGIONS[l.region], 20, (x, y) => [x, y], 16, 9); return c; }
function drawMap() {
  const box = $('#mapIn'); box.innerHTML = ''; $('#total').innerHTML = `<span class="stars"><b>★</b></span> ${totalStars()}/90`; let next = null;
  REGIONS.forEach((r, i) => { const s = document.createElement('section'); s.className = 'region'; s.innerHTML = `<header><h3>${r.name}</h3><span>${r.sub}</span></header><div class="lv"></div>`;
    LEVELS.filter(l => l.region === i).forEach(l => { const open = l.n === 1 || save.stars[l.n - 1], b = document.createElement('button'); b.className = 'lvl'; b.disabled = !open; b.innerHTML = `<div>${l.n}. ${l.name}<small>${save.stars[l.n] ? starTxt(save.stars[l.n]) : open ? 'À défendre' : 'Dans la brume'}${l.n % 6 ? '' : '<span>Boss</span>'}</small></div>`; b.prepend(thumb(l));
      if (open && !save.stars[l.n]) { b.classList.add('next'); next = b; } b.onclick = () => { lvl = l; go('team'); }; s.lastElementChild.append(b); }); box.append(s); });
  next?.scrollIntoView({ block: 'center' });
}
function drawTeam() {
  $('#teamT').textContent = `${lvl.n}. ${lvl.name}`; const box = $('#teamIn'), w = buildWaves(lvl), els = {}, kinds = new Set(); w.flat().forEach(g => { els[g.el] = (els[g.el] || 0) + g.n * FOES[g.kind].hp; kinds.add(g.kind); });
  const top = Object.entries(els).sort((a, b) => b[1] - a[1]).map(e => e[0]); save.team = save.team.filter(t => owned().includes(t));
  box.innerHTML = `<div class="info"><p>${w.length} vagues. Choisissez jusqu'à ${TEAM_MAX} gardiens. Chaque élément domine le suivant : ${RING.map(e => elIcon(e) + ' ' + ELEMENTS[e].name).join(' › ')} › ${ELEMENTS.maree.name}.</p><div class="threat">${top.map(e => { const c = RING[(RING.indexOf(e) + 5) % 6]; return `<i>Ternes ${elIcon(e)} ${ELEMENTS[e].name}, craignent ${elIcon(c)} ${ELEMENTS[c].name}</i>`; }).join('')}</div><div class="threat">${[...kinds].map(k => `<i title="${FOES[k].note}">${FOES[k].name}</i>`).join('')}</div></div><div class="grid"></div>`;
  const grid = box.querySelector('.grid'); owned().forEach(id => { const f = FAM[id], b = document.createElement('button'), i = save.team.indexOf(id); b.className = 'fam' + (i >= 0 ? ' sel' : ''); b.setAttribute('aria-pressed', i >= 0); b.innerHTML = `<strong>${elIcon(f.el)}${f.names[0]}</strong><span>${f.role}</span>${i >= 0 ? `<div class="num">${i + 1}</div>` : ''}`; b.prepend(pic('t', id, 0, 84));
    b.onclick = () => { if (i >= 0) save.team.splice(i, 1); else if (save.team.length < TEAM_MAX) save.team.push(id); else return Snd.play('no'); const y = box.scrollTop; store(); drawTeam(); box.scrollTop = y; }; grid.append(b); });
  $('#start').disabled = !save.team.length;
}
let tab = 0;
function drawBook() {
  $('#found').textContent = `${save.seen.length}/54`; const box = $('#bookIn'); box.innerHTML = `<div class="tabs"><button class="btn" aria-pressed="${!tab}">Gardiens</button><button class="btn" aria-pressed="${!!tab}">Ternes</button></div><div class="${tab ? 'foes' : ''}"></div>`;
  box.querySelectorAll('.tabs .btn').forEach((b, i) => b.onclick = () => { tab = i; drawBook(); }); const out = box.lastElementChild;
  if (tab) Object.entries(FOES).forEach(([k, f], i) => { const s = save.foes.includes(k), d = document.createElement('div'); d.className = 'foe'; d.innerHTML = s ? `<div><strong>${f.name}</strong><p>${f.note}</p></div>` : '<div><strong>Inconnu</strong><p>Pas encore croisé.</p></div>'; const c = pic('f', k, ELEMENTS[RING[i % 6]].col, 78); if (!s) c.style.cssText = 'filter:brightness(0);opacity:.2'; d.prepend(c); out.append(d); });
  else FAMILIES.forEach(f => { const own = owned().includes(f.id), d = document.createElement('div'), lv = Object.entries(UNLOCKS).find(e => e[1] === f.id)?.[0]; d.className = 'plate w'; d.innerHTML = `<div class="trio"></div><div><h3>${elIcon(f.el)}${own ? 'Famille ' + f.names[0] : 'Famille inconnue'}</h3>${own ? `<em>${f.lore}</em><p>${f.role}. Troisième forme : ${f.gift}</p>` : `<p>Se rallie après le phare ${lv}, ${LEVELS[lv - 1].name}.</p>`}</div>`;
    for (let s = 0; s < 3; s++) { const k = save.seen.includes(f.id + s), g = document.createElement('figure'); g.className = k ? '' : 'un'; g.append(pic('t', f.id, s, 130), k ? f.names[s] : '???'); d.firstChild.append(g); } out.append(d); });
}
function drawTal() { const free = totalStars() - spentStars(); $('#pts').innerHTML = `<span class="stars"><b>★</b></span> ${free}`; const box = $('#talIn'); box.innerHTML = '<div class="tal"></div>';
  TALENTS.forEach(t => { const r = save.tal[t.id] || 0, d = document.createElement('div'); d.innerHTML = `<h3>${t.name}</h3><button class="btn go" ${r > 4 || free < r + 1 ? 'disabled' : ''}>${r > 4 ? 'Complet' : r + 1 + ' ★'}</button><p>${t.per} par rang</p><div class="pips" aria-label="Rang ${r} sur 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < r ? 'f' : ''}"></i>`).join('')}</div>`; d.querySelector('button').onclick = () => { save.tal[t.id] = r + 1; Snd.play('up'); store(); drawTal(); }; box.firstChild.append(d); }); }
$('#reset').onclick = () => { save.tal = {}; store(); drawTal(); };

/* ---------- terrain ---------- */
function paintMap(c, m, reg, T, P2, cols, rows) {
  const r = rng(m.end[0] * 91 + m.road.size), W = cols * T, H = rows * T; c.fillStyle = reg.ground; c.fillRect(0, 0, W, H); c.fillStyle = reg.ground2;
  for (let i = 0; i < 46; i++) { c.beginPath(); c.ellipse(r() * W, r() * H, T * (.3 + r() * .9), T * (.15 + r() * .4), r() * 3, 0, TAU); c.fill(); }
  c.lineJoin = c.lineCap = 'round'; for (const [w, col] of [[.86, reg.edge], [.7, reg.path]]) for (const p of m.paths) { c.beginPath(); p.pts.forEach(q => { const [x, y] = P2(...q); c.lineTo((x + .5) * T, (y + .5) * T); }); c.lineWidth = w * T; c.strokeStyle = col; c.stroke(); }
  c.fillStyle = reg.edge; c.globalAlpha = .35; for (const p of m.paths) for (let d = 0; d < p.len; d += .37) { const [x, y] = P2(...p.pos(d)); c.beginPath(); c.arc((x + .5 + (r() - .5) * .46) * T, (y + .5 + (r() - .5) * .46) * T, T * .03, 0, TAU); c.fill(); } c.globalAlpha = 1;
  for (const [k, el] of m.sources) { const [x, y] = P2(...k.split(',').map(Number)), X = (x + .5) * T, Y = (y + .5) * T; c.globalAlpha = .35; E(c, X, Y, T * .46, T * .46, ELEMENTS[el].col, 0, false); c.globalAlpha = 1; c.lineWidth = T * .05; c.strokeStyle = ELEMENTS[el].col; E(c, X, Y, T * .4, T * .4, null); c.save(); c.translate(X - T * .22, Y - T * .22); c.scale(T * .44 / 24, T * .44 / 24); c.fillStyle = ELEMENTS[el].col; c.fill(new Path2D(EL_ICON[el].match(/ d="([^"]+)"/)[1])); c.restore(); }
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
const INTRO = { 1: 'Touchez un gardien en bas, puis une case libre près du chemin.', 2: 'Touchez un gardien posé pour l\'éveiller : il change de forme.', 3: 'Les cercles colorés sont des sources : +30 % pour un gardien du même élément.', 4: 'Une barre de vie porte la couleur de l\'élément du Terne. Choisissez votre équipe en conséquence.', 6: 'Un seigneur de la brume arrive à la dernière vague.' };
$('#start').onclick = () => begin();
function begin() { closeModal(); G = new Game(lvl, save.tal); sel = pick = null; aim = paused = false; fx = []; uiKey = ''; shake = 0; Snd.region = lvl.region; go('game'); layout(); if (INTRO[lvl.n]) tip(INTRO[lvl.n], 9000); store(); }
function see(k) { if (!save.seen.includes(k)) { save.seen.push(k); store(); } }
function next() { const g = G.callWave(); if (g) tip(`Vague avancée : +${g} lueurs`, 1800); }
$('#next').onclick = next; $('#speed').onclick = () => { speed = speed % 3 + 1; $('#speed').textContent = '×' + speed; };
const sndUi = () => { $('#wv').style.display = save.snd ? '' : 'none'; Snd.set(save.snd); }; $('#snd').onclick = () => { save.snd = !save.snd; sndUi(); store(); }; sndUi();
$('#menu').onclick = pause;
function pause() { if (!G || G.state !== 'play') return; paused = true; modal(`<h2>Pause</h2><p>${lvl.n}. ${lvl.name}</p><div class="row"><button class="btn go" id="m1">Reprendre</button><button class="btn" id="m2">Recommencer</button><button class="btn" id="m3">Quitter</button></div><p>Clavier : 1 à 6 gardiens, E éclat, espace vague, U éveiller, V vendre, Échap annuler</p>`, () => { $('#m1').onclick = () => { paused = false; closeModal(); }; $('#m2').onclick = begin; $('#m3').onclick = () => { closeModal(); G = null; go('map'); }; }); }
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !paused && $('#game').classList.contains('on')) pause(); });
function finish() {
  const won = G.state === 'won', st = G.stars(), first = won && !save.stars[lvl.n], gain = first && UNLOCKS[lvl.n], g = G;
  if (won) { save.stars[lvl.n] = Math.max(save.stars[lvl.n] || 0, st); if (gain) { see(gain + '0'); if (save.team.length < TEAM_MAX) save.team.push(gain); } store(); }
  setTimeout(() => { if (G !== g) return; const end = won && lvl.n === 30; modal(`<h2>${end ? 'L\'aube se lève' : won ? 'Le phare tient bon' : 'Le phare s\'est éteint'}</h2>${won ? `<div class="big">${starTxt(st)}</div>` : ''}<p>${end ? 'L\'Insomnie s\'endort enfin. Trente phares brillent, et la brume n\'est plus que de la brume.' : won ? (st < 3 ? 'Laissez passer 2 points de brume au plus pour trois étoiles.' : 'Presque rien n\'est passé.') : `Tombé à la vague ${G.wave} sur ${G.waves.length}. Essayez un élément qui domine les Ternes de ce niveau, ou placez vos talents.`}</p>${gain ? `<div id="gain"></div><p><b>${FAM[gain].names[0]}</b> vous rejoint. ${FAM[gain].role}.</p>` : ''}<div class="row">${won && lvl.n < 30 ? '<button class="btn go" id="r1">Phare suivant</button>' : ''}<button class="btn ${won ? '' : 'go'}" id="r2">Rejouer</button><button class="btn" id="r3">Carte</button></div>`, () => { if (gain) $('#gain').append(pic('t', gain, 0, 140)); const q = f => () => { closeModal(); f(); }; if ($('#r1')) $('#r1').onclick = q(() => { lvl = LEVELS[lvl.n]; go('team'); }); $('#r2').onclick = q(() => go('team')); $('#r3').onclick = q(() => go('map')); }); }, 1100);
}
const doUp = () => { if (sel && G.upgrade(sel)) see(sel.f.id + sel.stage); else Snd.play('no'); }, doSell = () => { if (sel) { G.sell(sel); sel = null; } };
const MODES = { first: 'le premier', last: 'le dernier', strong: 'le plus solide', near: 'le plus proche' };
function dock() {
  const gold = Math.floor(G.gold), c = sel && sel.stage < 2 ? sel.f.cost[sel.stage + 1] : 0;
  const key = [sel?.uid, sel?.stage, sel?.mode, sel && gold >= c, sel && sel.haste, pick, aim, save.team.map(i => gold >= FAM[i].cost[0]), G.uidLvl].join(); $('#life').textContent = G.life; $('#gold').textContent = gold; $('#wave').textContent = `${G.wave}/${G.waves.length}`;
  const n = $('#next'), can = G.canCall(); n.style.display = can ? '' : 'none'; if (can) { const el = [...new Set(G.waves[G.wave].map(g => g.el))].join(); if (n.dataset.k !== G.wave + el + G.active) { n.dataset.k = G.wave + el + G.active; n.innerHTML = (G.active ? 'Avancer la vague ' : 'Vague ') + (G.wave + 1) + ' ' + el.split(',').map(e => elIcon(e)).join(''); } }
  const cool = $('.cool'); if (cool) cool.style.transform = `scaleY(${G.burstCd / (G.burstMax || 1)})`; if (sel && $('#done')) $('#done').textContent = Math.round(sel.done); if (key === uiKey) return; uiKey = key; const d = $('#dock'); d.innerHTML = '';
  if (sel) { const t = sel, f = t.f, p = document.createElement('div'); p.id = 'panel'; const nx = t.stage < 2;
    p.innerHTML = `<div class="t"><b>${elIcon(f.el)}${f.names[t.stage]}</b>Dégâts ${Math.round(G.damage(t))}${nx ? ' → ' + Math.round(G.damage(t) * f.dmg[t.stage + 1] / f.dmg[t.stage]) : ''}, cadence ${G.rate(t).toFixed(1)}/s${t.src ? ', source +30 %' : ''}${t.haste ? `, élan +${Math.round(t.haste * 100)} %` : ''}<span class="x"><br>${nx ? f.role : f.gift}<br>Total infligé : <span id="done"></span></span></div><div class="a"><button class="btn go w" ${nx && gold >= c ? '' : 'disabled'}>${nx ? `Éveiller en ${f.names[t.stage + 1]}, ${c}` : 'Forme finale'}</button><button class="btn">Vise ${MODES[t.mode]}</button><button class="btn">Vendre, ${G.sellValue(t)}</button></div>`;
    p.prepend(pic('t', f.id, t.stage, 88)); const [u, m, s] = p.querySelectorAll('.btn'); u.onclick = doUp; m.onclick = () => { const k = Object.keys(MODES); t.mode = k[(k.indexOf(t.mode) + 1) % 4]; }; s.onclick = doSell; d.append(p); return; }
  save.team.forEach(id => { const f = FAM[id], b = document.createElement('button'); b.className = `tc${pick === id ? ' sel' : ''}${gold < f.cost[0] ? ' poor' : ''}`; b.innerHTML = `${elIcon(f.el)}<span>${f.names[0]}</span><div class="c">${f.cost[0]}</div>`; b.title = f.role; b.prepend(pic('t', id, 0, 58)); b.onclick = () => choose(id); d.append(b); });
  const b = document.createElement('button'); b.className = 'tc b' + (aim ? ' sel' : ''); b.innerHTML = '<svg viewBox="0 0 24 24" fill="#ffe08a" stroke="#2a2342" stroke-width="1.4"><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></svg><span>Éclat</span><div class="cool"></div>'; b.title = 'Lumière du phare : dégâts et étourdissement en zone'; b.onclick = armBurst; d.append(b);
}
function choose(id) { aim = false; pick = pick === id ? null : id; if (pick) tip(`${FAM[id].names[0]} : ${FAM[id].role.toLowerCase()}`, 2200); }
function armBurst() { if (G.burstCd > 0) return Snd.play('no'); pick = null; aim = !aim; if (aim) tip('Touchez le terrain pour y projeter la lumière du phare.', 2500); }
const cv = $('#cv'), at = e => { const b = cv.getBoundingClientRect(), [x, y] = view.P((e.clientX - b.left) / view.T - .5, (e.clientY - b.top) / view.T - .5); return [x, y]; };
cv.addEventListener('pointermove', e => { hover = at(e); }); cv.addEventListener('pointerleave', () => hover = null);
cv.addEventListener('pointerdown', e => { if (!G || G.state !== 'play') return; Snd.init(); const p = at(e), x = Math.round(p[0]), y = Math.round(p[1]); hover = p;
  if (aim) { if (G.burst(...p)) aim = false; return; } const t = G.at(x, y); if (t) { sel = sel === t ? null : t; pick = null; return; } if (sel) { sel = null; return; }
  if (pick) { if (G.gold < FAM[pick].cost[0]) { tip('Pas assez de lueurs.', 1500); Snd.play('no'); } else if (G.place(pick, x, y)) { see(pick + 0); if (G.gold < FAM[pick].cost[0] || e.pointerType === 'touch') pick = null; } else { tip('Case occupée.', 1200); Snd.play('no'); } } });
addEventListener('keydown', e => { if (!G || !$('#game').classList.contains('on') || $('#modal').classList.contains('on') || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase();
  if (k >= '1' && k <= '6' && save.team[k - 1]) { sel = null; choose(save.team[k - 1]); } else if (k === ' ') { e.preventDefault(); if (G.canCall()) next(); } else if (k === 'e') { sel = null; armBurst(); } else if (k === 'u') doUp(); else if (k === 'v') doSell(); else if (k === 'escape') { if (sel || pick || aim) { sel = pick = null; aim = false; } else pause(); } });

/* ---------- rendu ---------- */
function events() {
  for (const e of G.ev) { const col = e.el && ELEMENTS[e.el].col; if (e.t === 'fire') { if (e.kind !== 'chain' && e.kind !== 'pierce') Snd.play('fire', e.el); } else Snd.play({ ring: '', hit: '' }[e.t] ?? e.t, e.el); if (e.boss && e.t === 'wave') Snd.play('boss');
    const add = (o, l) => { if (fx.length < 260) fx.push({ ...e, col, life: l, max: l, ...o }); };
    if (e.t === 'ring' || e.t === 'boom') add({ k: 'ring' }, .35); else if (e.t === 'burst' || e.t === 'daze') { add({ k: 'ring', col: e.t === 'daze' ? '#54506e' : '#ffe08a', fat: 1 }, .6); shake = .25; }
    else if (e.t === 'zap') add({ k: 'zap' }, .18); else if (e.t === 'line') add({ k: 'line' }, .2);
    else if (e.t === 'hit' && e.m > 1) add({ k: 'spark' }, .25); else if (e.t === 'crit') add({ k: 'txt', s: '×3', col: '#fff' }, .6); else if (e.t === 'push') add({ k: 'txt', s: '?', col: '#e6d6ff' }, .6); else if (e.t === 'veil') add({ k: 'ring', r: .4, col: '#fff' }, .2);
    else if (e.t === 'die') { for (let i = 0; i < (e.boss ? 26 : 6); i++) add({ k: 'mote', a: Math.random() * TAU, v: .5 + Math.random() * (e.boss ? 3 : 1.2) }, .5 + Math.random() * .4); if (e.gold >= 1) add({ k: 'txt', s: '+' + Math.round(e.gold), col: '#ffe08a' }, .8); if (e.boss) shake = .5; }
    else if (e.t === 'up' || e.t === 'place') { add({ k: 'ring', r: .9, fat: 1 }, .5); for (let i = 0; i < 9; i++) add({ k: 'mote', a: i * TAU / 9, v: 1.5 }, .6); if (e.stage === 2) { shake = .15; add({ k: 'txt', s: 'Éveil !', col: '#ffe08a' }, 1.1); } }
    else if (e.t === 'leak') { const [x, y] = [e.x, e.y]; add({ k: 'txt', s: '−' + e.n, col: '#ff8f7a', x, y }, 1); shake = .3; } else if (e.t === 'clear') { tip(`Vague repoussée : +${e.gold} lueurs`, 1800); } else if (e.t === 'won' || e.t === 'lost') finish(); }
  G.ev.length = 0; for (const f of G.foes) if (!save.foes.includes(f.kind)) { save.foes.push(f.kind); if (lvl.n > 1) tip(`<b>${f.k.name}</b> : ${f.k.note}`, 5000); store(); }
}
function render(now) {
  const { T, P: Q } = view, c = cv.getContext('2d'), X = (x, y) => { const q = Q(x, y); return [(q[0] + .5) * T, (q[1] + .5) * T]; }; c.setTransform(DPR, 0, 0, DPR, 0, 0); const sh = CALM ? 0 : shake * T * .16; c.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh); c.drawImage(bg, 0, 0, bg.width / DPR, bg.height / DPR); c.lineCap = c.lineJoin = 'round';
  const circ = (x, y, r, col) => { const p = X(x, y); c.beginPath(); c.arc(...p, r * T, 0, TAU); c.globalAlpha = .16; c.fillStyle = col; c.fill(); c.globalAlpha = .85; c.lineWidth = 2; c.strokeStyle = col; c.stroke(); c.globalAlpha = 1; };
  if (pick) { c.fillStyle = 'rgba(255,250,235,.26)'; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (G.canPlace(x, y)) { const p = X(x, y); c.beginPath(); c.roundRect(p[0] - T * .44, p[1] - T * .44, T * .88, T * .88, T * .16); c.fill(); } }
  if (sel) circ(sel.x, sel.y, G.range(sel), '#fffaf0');
  if (hover && pick) { const x = Math.round(hover[0]), y = Math.round(hover[1]), ok = G.canPlace(x, y); circ(x, y, FAM[pick].range[0] * (1 + (save.tal.range || 0) * .02), ok ? '#fffaf0' : '#d9503f'); if (ok) { const p = X(x, y); c.globalAlpha = .6; c.drawImage(sprite('t', pick, 0, T * 1.4 * DPR), p[0] - T * .7, p[1] - T * .85, T * 1.4, T * 1.4); c.globalAlpha = 1; } } if (hover && aim) circ(...hover, 1.7, '#ffe08a');
  const list = [...G.towers.map(t => ({ t, p: X(t.x, t.y) })), ...G.foes.map(f => ({ f, p: X(f.x, f.y) }))].sort((a, b) => a.p[1] - b.p[1]);
  for (const { t, f, p } of list) { const id = (t || f).uid || f?.id, ph = CALM ? 0 : now / 1000 * 3 + id;
    if (t) { if (t.ax !== undefined) { const v = Q(t.ax, t.ay)[0]; if (Math.abs(v) > .1) t.face = Math.sign(v); } const z = T * 1.42, q = 1 + Math.sin(ph) * .025, lu = t.lunge * .12; c.fillStyle = 'rgba(30,20,50,.2)'; c.beginPath(); c.ellipse(p[0], p[1] + T * .32, T * .34, T * .12, 0, 0, TAU); c.fill();
      c.save(); c.translate(p[0] + t.face * lu * T, p[1] + T * .34); c.scale(t.face * (1 / q + lu), q - lu); if (t.stun > 0) c.globalAlpha = .55; c.drawImage(sprite('t', t.f.id, t.stage, z * DPR), -z / 2, -z * .845, z, z); c.restore(); if (t.stun > 0) { c.fillStyle = '#fff'; c.font = `700 ${T * .28}px sans-serif`; c.fillText('z z', p[0], p[1] - T * .5); }
      for (let i = 0; i <= t.stage; i++) { c.fillStyle = ELEMENTS[t.f.el].col; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.arc(p[0] + (i - t.stage / 2) * T * .15, p[1] + T * .43, T * .055, 0, TAU); c.fill(); c.stroke(); } }
    else { const z = T * 1.5 * f.size, hop = Math.abs(Math.sin(ph * 1.7)) * T * .07 * (f.stun > 0 ? 0 : 1), dir = Q(f.dx, f.dy)[0] < 0 ? -1 : 1; c.fillStyle = 'rgba(30,20,50,.2)'; c.beginPath(); c.ellipse(p[0], p[1] + z * .27, z * .27, z * .08, 0, 0, TAU); c.fill(); const s = sprite('f', f.kind, ELEMENTS[f.el].col, z * DPR);
      c.save(); c.translate(p[0], p[1] - hop); c.scale(dir, 1); c.drawImage(s, -z / 2, -z * .56, z, z); if (f.hitT > 0) { c.globalAlpha = .5; c.globalCompositeOperation = 'lighter'; c.drawImage(s, -z / 2, -z * .56, z, z); } c.restore();
      if (f.slow < 1) { c.globalAlpha = .8; c.strokeStyle = '#9adbe8'; c.lineWidth = 3; c.beginPath(); c.ellipse(p[0], p[1] + z * .27, z * .3, z * .1, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } if (f.stun > 0) for (let i = 0; i < 3; i++) star(c, p[0] + Math.cos(ph * 2 + i * 2.1) * z * .28, p[1] - z * .4 + Math.sin(ph * 2 + i * 2.1) * z * .07, T * .08, '#ffe08a');
      if (f.burnT > 0) { c.save(); c.translate(p[0] + z * .2, p[1] - z * .1); c.scale(T / 60, T / 60); c.strokeStyle = INK; c.lineWidth = 1.5; if (f.burnBy.f.el === 'seve') { E(c, 0, 0, 5, 5, '#b8d86a'); E(c, 7, -7, 3, 3, '#b8d86a'); } else flame(c, 0, 4, 14 + Math.sin(ph * 4) * 2); c.restore(); }
      const w = T * (f.k.boss ? 1.5 : .62), h = T * (f.k.boss ? .13 : .09), y = p[1] - z * .44 - h; c.fillStyle = INK; c.fillRect(p[0] - w / 2 - 1.5, y - 1.5, w + 3, h + 3); c.fillStyle = ELEMENTS[f.el].col; c.fillRect(p[0] - w / 2, y, w * f.hp / f.max, h); } }
  for (const s of G.shots) { const p = X(s.x, s.y), arc = s.kind === 'splash' ? Math.sin(Math.min(1, Math.hypot(s.x - s.sx, s.y - s.sy) / (Math.hypot(s.tx - s.sx, s.ty - s.sy) || 1)) * Math.PI) * T * .8 : 0, k = T / 60; c.save(); c.translate(p[0], p[1] - arc); c.scale(k, k); c.strokeStyle = INK; c.lineWidth = 2; const col = ELEMENTS[s.el].col, a = now / 90;
    if (s.fam === 'gland') { c.rotate(a); E(c, 0, 1, 5, 6, '#e8c06a'); E(c, 0, -4, 6, 3, '#7c5a2e'); } else if (s.el === 'braise') s.fam === 'escar' ? E(c, 0, 0, 9, 9, '#ff7a35') : flame(c, 0, 6, s.fam === 'lampi' ? 9 : 15); else if (s.el === 'maree') { E(c, 0, 0, 10, 10, 'rgba(160,225,240,.85)'); E(c, 3, -3, 2.5, 2.5, '#fff', 0, false); } else if (s.el === 'songe') { c.rotate(a / 2); star(c, 0, 0, 10, '#e9dcff', 4, true); } else if (s.el === 'orage') boltShape(c, 0, 0, .9, '#ffd23e'); else if (s.el === 'seve') { c.rotate(a); leaf(c, -9, 0, 20, 0, '#9cc25a'); } else if (s.fam === 'taup') gem(c, 0, 0, .8, '#58b7d8', '#e6fbff'); else { c.rotate(a); P(c, [-6, -4, 3, -7, 7, 2, 0, 7, -7, 4], '#c9a57a'); } c.restore(); }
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
