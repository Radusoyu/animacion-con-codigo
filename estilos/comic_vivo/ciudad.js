// La ciudad y las viñetas. Se dibuja en dos lienzos a la vez: color (planchas CMY) y tinta (negro).
import { azar, ruido, mezcla, lim } from './util.js';

export const cmy = (c, m, y) => `rgb(${(1 - c) * 255},${(1 - m) * 255},${(1 - y) * 255})`;
const lienzo = () => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; return c.getContext('2d', { willReadFrequently: false }); };

export class Pluma {
  constructor() { this.col = lienzo(); this.tin = lienzo(); }
  limpia() { for (const g of [this.col, this.tin]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); } }
  coloca(m) { for (const g of [this.col, this.tin]) g.setTransform(...m); }
  dentro(p, fn) { for (const g of [this.col, this.tin]) { g.save(); g.clip(p); } fn(); for (const g of [this.col, this.tin]) g.restore(); }
  mancha(p, color) { this.col.fillStyle = color; this.col.fill(p); this.tin.globalCompositeOperation = 'destination-out'; this.tin.fillStyle = '#000'; this.tin.fill(p); this.tin.globalCompositeOperation = 'source-over'; }
  negro(p) { this.tin.fillStyle = '#000'; this.tin.fill(p); }
  // trazo de plumilla: el grosor cambia a lo largo (a al empezar, b en medio, c al acabar)
  linea(pts, a, b = a, c = a) { this.negro(trazo(pts, a, b, c)); }
}
export function trazo(pts, a, b, c) {
  const n = pts.length, iz = [], de = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, k = i / (n - 1), w = (k < .5 ? mezcla(a, b, k * 2) : mezcla(b, c, k * 2 - 1)) / 2;
    iz.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); de.unshift([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
  }
  return poli([...iz, ...de]);
}
export function poli(pts) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }
const caja = (x, y, w, h) => poli([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
export const disco = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };

// ---- Edificios ----
const TONOS = { lejos: [cmy(.62, .16, 0), 3], medio: [cmy(1, .45, 0), 4.5], cerca: [cmy(1, .8, .1), 6] };
function edificio(d, x, base, w, h, plano, s) {
  const [tono, g] = TONOS[plano], y = base - h, tipo = Math.floor(azar(s) * 5), cuerpo = caja(x, y, w, h + 60);
  d.mancha(cuerpo, tono);
  if (tipo === 0) { const t = poli([[x - 12, y], [x + w * .5, y - w * .55], [x + w + 12, y]]); d.mancha(t, tono); d.negro(poli([[x + w * .5, y - w * .55], [x + w + 12, y], [x + w * .62, y]])); d.linea([[x - 12, y], [x + w * .5, y - w * .55], [x + w + 12, y]], g, g * 1.6, g); }
  if (tipo === 1) { const p = new Path2D(); p.ellipse(x + w / 2, y, w * .42, w * .5, 0, Math.PI, 0); d.mancha(p, tono); const q = new Path2D(); q.ellipse(x + w / 2, y, w * .42, w * .5, 0, -1.25, 0); q.lineTo(x + w * .62, y); d.negro(q); d.linea(Array.from({ length: 15 }, (_, i) => { const a = Math.PI + Math.PI * i / 14; return [x + w / 2 + Math.cos(a) * w * .42, y + Math.sin(a) * w * .5]; }), g, g, g * 2); d.linea([[x + w / 2, y - w * .5], [x + w / 2, y - w * .85]], g * 2, g, 1); }
  if (tipo === 2) { const X = x + w * .28, a = w * .42; d.mancha(caja(X, y - a * .95, a, a * .75), tono); d.negro(caja(X + a * .6, y - a * .95, a * .4, a * .75)); d.negro(poli([[X - 8, y - a * .95], [X + a / 2, y - a * 1.4], [X + a + 8, y - a * .95]])); for (const k of [.08, .5, .9]) d.linea([[X + a * k, y - a * .2], [X + a * k, y]], g, g, g); }
  if (tipo >= 3) { const X = x + w * (.15 + .4 * azar(s + 3)); d.mancha(caja(X, y - w * .3, w * .17, w * .32), tono); d.negro(caja(X + w * .1, y - w * .3, w * .07, w * .32)); d.negro(caja(X - 5, y - w * .33, w * .17 + 10, w * .05)); if (tipo === 4) { const A = x + w * .75; d.linea([[A, y], [A, y - w * .7]], g, g * .7, g * .5); for (const k of [.45, .55, .65]) d.linea([[A - w * .12, y - w * k], [A + w * .12, y - w * k]], g * .6); } }
  // lado en sombra, con el borde peinado a plumilla
  const sx = x + w * .72, pts = [[x + w, y], [sx, y]]; for (let i = 0; i * 13 < h + 60; i++) pts.push([sx - (i % 2 ? 0 : 10 + 26 * azar(s + i)), y + i * 13]); pts.push([x + w, y + h + 60]); d.negro(poli(pts));
  d.linea([[x, y - 2], [x, y + h + 60]], g, g * 1.2, g); d.linea([[x - 7, y], [x + w + 7, y]], g * 1.8, g * 2.4, g * 1.8);
  // ventanas
  const vw = Math.max(13, w * .11), vh = vw * 1.75, col = Math.max(2, Math.floor(w * .66 / (vw * 1.9)));
  for (let r = 0; r * vh * 1.75 < h; r++) for (let c = 0; c < col; c++) {
    const X = x + w * .07 + c * vw * 1.9, Y = y + vh * .7 + r * vh * 1.75, e = azar(s * 7 + r * 13 + c * 5), p = new Path2D(); p.moveTo(X, Y + vh); p.lineTo(X, Y + vw / 2); p.arc(X + vw / 2, Y + vw / 2, vw / 2, Math.PI, 0); p.lineTo(X + vw, Y + vh); p.closePath();
    if (e > .52) { d.negro(p); d.mancha(caja(X + 2.5, Y + vw * .5, vw - 5, vh - vw * .5 - 2), cmy(0, e > .85 ? .35 : .03, 1)); d.linea([[X + vw / 2, Y], [X + vw / 2, Y + vh]], 2.5); } else if (e > .2) d.negro(p);
  }
}
export function calle(d, plano, x0, x1, base, ancho, alto, corre, s0) {
  for (let i = Math.floor((x0 + corre) / ancho) - 1; i * ancho - corre < x1; i++) { const a = azar(i * 3.7 + s0); edificio(d, i * ancho - corre, base, ancho * (.86 + .1 * a), alto * (.5 + .75 * azar(i * 9.1 + s0)), plano, i * 17.3 + s0); }
}
// ---- Tejado sobre el que se corre: cumbrera de tejas y faldón ----
export function tejado(d, x0, x1, y, corre, abajo, color = cmy(.95, .62, .05), luz = cmy(.42, .08, 0)) {
  const T = 74, filas = Math.ceil((abajo - y) / 62);
  d.mancha(caja(x0, y - 4, x1 - x0, abajo - y + 40), color);
  for (let f = filas; f >= 0; f--) for (let i = Math.floor((x0 + corre) / T) - 1; i * T - corre < x1; i++) {
    const X = i * T - corre + (f % 2) * T / 2, Y = y + 26 + f * 62, p = new Path2D(); p.moveTo(X, Y - 40); p.lineTo(X, Y + 34); p.quadraticCurveTo(X + T / 2, Y + 78, X + T, Y + 34); p.lineTo(X + T, Y - 40); p.closePath();
    const e = azar(i * 5.1 + f * 31); d.mancha(p, e > .8 ? cmy(.75, .75, .1) : color);
    const q = new Path2D(); q.moveTo(X + T * .58, Y - 40); q.quadraticCurveTo(X + T * (.45 + .2 * e), Y + 20, X + T * .42, Y + 60); q.quadraticCurveTo(X + T * .85, Y + 56, X + T, Y + 34); q.lineTo(X + T, Y - 40); d.negro(q);
    d.linea([[X, Y - 30], [X + 1, Y + 34], [X + T * .25, Y + 53], [X + T / 2, Y + 58], [X + T, Y + 34]], 3, 7, 4);
  }
  for (let i = Math.floor((x0 + corre) / 104) - 1; i * 104 - corre < x1; i++) {      // cumbrera
    const X = i * 104 - corre, p = new Path2D(); p.moveTo(X - 6, y + 40); p.quadraticCurveTo(X - 2, y - 2, X + 24, y - 4); p.lineTo(X + 104, y + 2); p.lineTo(X + 104, y + 40); p.closePath();
    d.mancha(p, luz); const q = poli([[X + 8, y + 22], [X + 40, y + 27], [X + 60, y + 20], [X + 104, y + 24], [X + 104, y + 42], [X - 6, y + 42]]); d.negro(q);
    d.linea([[X - 6, y + 40], [X - 1, y + 10], [X + 24, y - 4], [X + 104, y + 2]], 4, 6, 4);
  }
}
export function luna(d, x, y, r, claro = .3) {
  const g = d.col.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); g.addColorStop(0, cmy(0, 0, claro)); g.addColorStop(.7, cmy(0, .04, claro + .3)); g.addColorStop(1, cmy(0, .28, 1)); d.mancha(disco(x, y, r), g);
  for (const [a, b, c] of [[-.45, .1, .17], [.12, -.52, .11], [.5, .2, .14], [-.12, .5, .12], [.52, -.32, .07], [-.62, -.3, .08], [.1, .1, .08]]) { d.mancha(disco(x + a * r, y + b * r, c * r), cmy(0, .3, .95)); d.linea(Array.from({ length: 14 }, (_, i) => { const t = 2.6 + i / 13 * 2.9; return [x + a * r + Math.cos(t) * c * r, y + b * r + Math.sin(t) * c * r]; }), 1, r * .016, 1); }
}
export function nube(d, x, y, l, h, color) { const p = new Path2D(); p.moveTo(x - l, y); for (let i = 0; i < 6; i++) { const a = x - l + (i + .5) * l / 3; p.quadraticCurveTo(a - l / 6, y - h * (1.2 + azar(i + x)), a + l / 6, y - h * .4 * azar(i)); } p.lineTo(x + l, y); p.quadraticCurveTo(x, y + h * .5, x - l, y); d.mancha(p, color); d.linea([[x - l, y], [x, y + h * .24], [x + l, y]], 1, 8, 1); }
export function estrellas(d, x0, y0, w, h, n, s) { for (let i = 0; i < n; i++) { const r = 2 + 5 * azar(i + s) ** 3, x = x0 + azar(i * 2.3 + s) * w, y = y0 + azar(i * 4.1 + s) * h; d.mancha(poli([[x, y - r * 2], [x + r * .5, y - r * .5], [x + r * 2, y], [x + r * .5, y + r * .5], [x, y + r * 2], [x - r * .5, y + r * .5], [x - r * 2, y], [x - r * .5, y - r * .5]]), cmy(0, 0, .15)); } }

// ---- Viñetas: el borde se puede reventar en un punto ----
// roto = { lado: 0-3, en: 0-1, k: 0-1 cuánto se ha abierto, s: semilla }
export function contorno(v) {
  const pts = [], n = v.length;
  v.forEach((a, i) => { const b = v[(i + 1) % n], r = (v.roto || []).find((q) => q.lado === i && q.k > 0); pts.push(a); if (!r) return;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, R = r.radio * r.k;
    for (let j = 0; j <= 14; j++) { const q = (j / 14) * 2 - 1, al = Math.sqrt(1 - q * q) * r.fuera * r.k * (j % 2 ? 1.25 : .5) * (.7 + .6 * azar(j + r.s)), m = r.en * l + q * R; pts.push([a[0] + ux * m + uy * al, a[1] + uy * m - ux * al]); } });
  return pts;
}
export function marco(d, v, g = 11) {
  v.forEach((a, i) => { const b = v[(i + 1) % v.length], r = (v.roto || []).find((q) => q.lado === i && q.k > 0), at = (k) => [mezcla(a[0], b[0], k), mezcla(a[1], b[1], k)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tramo = (k0, k1) => { const n = 12, m = []; for (let j = 0; j <= n; j++) { const p = at(mezcla(k0, k1, j / n)); m.push([p[0] + ruido(j + i * 9) * 1.4, p[1] + ruido(j * 1.7 + i * 5) * 1.4]); } d.linea(m, g, g * .86, g); };
    if (!r) return tramo(-.004, 1.004); const R = r.radio * r.k / l; tramo(-.004, r.en - R); tramo(r.en + R, 1.004); });
  const c = contorno(v), r = (v.roto || []).filter((q) => q.k > 0); if (!r.length) return;
  for (let i = 0; i < c.length - 1; i++) { const enBorde = v.some((q) => q === c[i] || q === c[i + 1]); if (!enBorde) d.linea([c[i], c[i + 1]], 3, 8, 3); }
}
// Trozos del borde (papel y tinta) que salen despedidos
export function esquirlas(d, x, y, dt, n, s, dir = [0, 1], fuerza = 1) {
  if (dt <= 0 || dt > 1.1) return;
  for (let i = 0; i < n; i++) {
    const a = (azar(i + s) - .5) * 2.7 + Math.atan2(dir[1], dir[0]), v = (500 + 1100 * azar(i * 3 + s)) * fuerza, fr = (1 - Math.exp(-3.2 * dt)) / 3.2, X = x + (azar(i * 7 + s) - .5) * 300 * Math.abs(dir[1]) + Math.cos(a) * v * fr, Y = y + Math.sin(a) * v * fr + 1500 * dt * dt, g = (azar(i * 5 + s) - .5) * 16 * dt + azar(i) * 6, t = (18 + 60 * azar(i * 11 + s)) * lim((1.1 - dt) * 3);
    const m = 3 + Math.floor(azar(i * 2 + s) * 2), al = Math.cos(dt * (5 + 9 * azar(i + 4))), p = Array.from({ length: m }, (_, j) => { const b = g + j / m * 6.283 + azar(i * m + j) * .8, q = t * (.6 + .6 * azar(i + j * 9)), ex = Math.cos(b) * q, ey = Math.sin(b) * q * (.35 + .65 * Math.abs(al)); return [X + ex, Y + ey]; });
    d.mancha(poli(p), i % 5 === 0 ? cmy(1, .5, 0) : cmy(0, 0, .03)); d.linea([...p, p[0]], 5, 8, 5); if (i % 3 === 0) d.linea([p[0], p[1]], 14, 14, 12);
  }
}
// Líneas de velocidad afiladas. claro = true las vacía en papel; si no, van en tinta.
export function velocidad(d, x0, x1, y0, y1, n, t, s, claro, dir = 1) {
  for (let i = 0; i < n; i++) { const v = 2.6 + 2 * azar(i + s), L = 220 + 520 * azar(i * 3 + s), an = x1 - x0 + L * 2, q = (azar(i * 7 + s) + t * v) % 1, x = dir > 0 ? x1 + L - q * an : x0 - L + q * an, y = mezcla(y0, y1, azar(i * 5 + s)), g = 3 + 9 * azar(i * 9 + s), p = trazo([[x - L / 2, y], [x, y + 1], [x + L / 2, y]], .5, g, .5); claro ? d.mancha(p, cmy(claro === 2 ? .3 : 0, 0, 0)) : d.negro(p); }
}
// Nubes de polvo de dibujo: bolas de papel con sombra negra que crecen y se deshacen
export function polvo(d, x, y, dt, n, s, tam = 1) {
  if (dt <= 0 || dt > .75) return; const k = dt / .75;
  for (let i = 0; i < n; i++) { const l = i % 2 ? 1 : -1, v = 160 + 430 * azar(i + s), X = x + l * (60 + v * (1 - (1 - k) ** 2.5)) * tam, Y = y - (20 + 110 * azar(i * 3 + s)) * k ** .7 * tam, r = (22 + 44 * azar(i * 5 + s)) * Math.sin(Math.PI * Math.min(1, k * .8 + .2)) ** .6 * tam * (1 - k * .55); if (r < 2) continue;
    d.negro(disco(X, Y, r + 5)); d.mancha(disco(X, Y, r), cmy(.12, 0, 0)); const q = new Path2D(); q.arc(X, Y, r, .1, 2.4); q.quadraticCurveTo(X + r * .1, Y + r * .35, X + r * Math.cos(.1), Y + r * Math.sin(.1)); d.negro(q); }
}
