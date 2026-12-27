// Dessins vectoriels originaux. Boîte d'environ 100 unités, centrée, pieds vers y=40, regard à droite.
const INK = '#2a2342', CREAM = '#fff4dc', TAU = Math.PI * 2;
function fs(c, fill, st = true) { if (fill) { c.fillStyle = fill; c.fill(); } if (st) c.stroke(); }
function E(c, x, y, rx, ry, fill, rot = 0, st = true) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); fs(c, fill, st); }
function P(c, a, fill, st = true) { c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.closePath(); fs(c, fill, st); }
function S(c, a, fill, st = true) { // contour souple fermé
  const n = a.length / 2, g = i => [a[(i % n) * 2], a[(i % n) * 2 + 1]], m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  c.beginPath(); c.moveTo(...m(g(n - 1), g(0))); for (let i = 0; i < n; i++) c.quadraticCurveTo(...g(i), ...m(g(i), g(i + 1))); c.closePath(); fs(c, fill, st); }
function L(c, a, col, w) { c.save(); c.beginPath(); c.moveTo(a[0], a[1]);
  if (a.length === 6) c.quadraticCurveTo(a[2], a[3], a[4], a[5]); else for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
  c.strokeStyle = col || INK; if (w) c.lineWidth = w; c.stroke(); c.restore(); }
function limb(c, a, col, w) { L(c, a, INK, w + 6); L(c, a, col, w); }
function eye(c, x, y, r = 4.5, mood = 0, col = INK) {
  if (mood === 2) { c.beginPath(); c.arc(x, y - 1, r, .15 * Math.PI, .85 * Math.PI); c.stroke(); return; }
  E(c, x, y, r, r * 1.15, col, 0, false); E(c, x + r * .3, y - r * .4, r * .38, r * .38, '#fff', 0, false);
  if (mood === 1) L(c, [x - r * 1.3, y - r * 1.7, x + r * 1.2, y - r * .9], INK, 3); }
function blush(c, x, y, col = '#f08c86') { c.globalAlpha = .6; E(c, x, y, 4.5, 2.8, col, 0, false); c.globalAlpha = 1; }
function flame(c, x, y, h, a = '#f2873a', b = '#ffd35c') { S(c, [x - h * .4, y, x - h * .42, y - h * .5, x - h * .05, y - h * 1.15, x + h * .1, y - h * .6, x + h * .42, y - h * .55, x + h * .38, y], a); S(c, [x - h * .18, y - 1, x - h * .16, y - h * .35, x + h * .04, y - h * .62, x + h * .2, y - h * .25, x + h * .16, y - 1], b, false); }
function star(c, x, y, r, fill, n = 5, st = false) { const a = []; for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * .42 : r, t = -Math.PI / 2 + i * Math.PI / n; a.push(x + Math.cos(t) * q, y + Math.sin(t) * q); } P(c, a, fill, st); }
function leaf(c, x, y, l, rot, fill) { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5, -l * .45, l, 0); c.quadraticCurveTo(l * .5, l * .45, 0, 0); fs(c, fill); c.restore(); }
function boltShape(c, x, y, k, fill) { P(c, [x, y - 10 * k, x + 7 * k, y - 10 * k, x + 3 * k, y - 2 * k, x + 8 * k, y - 2 * k, x - 3 * k, y + 11 * k, x, y + 2 * k, x - 5 * k, y + 2 * k], fill); }
function gem(c, x, y, k, col, li) { P(c, [x - 8 * k, y - 3 * k, x - 4 * k, y - 9 * k, x + 4 * k, y - 9 * k, x + 8 * k, y - 3 * k, x, y + 9 * k], col); P(c, [x - 3 * k, y - 3 * k, x, y - 8 * k, x + 3 * k, y - 3 * k, x, y + 5 * k], li, false); }

