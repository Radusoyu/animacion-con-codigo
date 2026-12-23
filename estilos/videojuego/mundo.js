// EL DESIERTO DE LA VAJILLA: siete capas de fondo dibujadas una sola vez, a tamaño de juego (256 x 192).
// Cada capa se mueve un número ENTERO de píxeles, así nada tiembla.
import { azar, lim } from './utiles.js';
export const AN = 256, AL = 192, SUELO = 150;                   // SUELO: fila donde pisa el héroe

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);

class Capa {                                                    // lienzo que se repite de lado a lado
  constructor(an, al = AL) { this.an = an; this.al = al; this.im = new ImageData(an, al); }
  px(x, y, c) { x = ((Math.round(x) % this.an) + this.an) % this.an; y = Math.round(y); if (y < 0 || y >= this.al) return; const i = (y * this.an + x) * 4, v = typeof c === 'string' ? rgb(c) : c; this.im.data[i] = v[0]; this.im.data[i + 1] = v[1]; this.im.data[i + 2] = v[2]; this.im.data[i + 3] = 255; }
  fila(x0, x1, y, c) { for (let x = Math.round(x0); x <= Math.round(x1); x++) this.px(x, y, c); }
  // Pieza de torno: un perfil de radios por fila, con la luz entrando por la izquierda. rampa = [luz, base, sombra, borde]
  torno(cx, base, perfil, rampa, adorno) {
    perfil.forEach((r, n) => { const y = base - n; r = Math.round(r); for (let d = -r; d <= r; d++) {
      const k = (d + .5) / (r + .5); let c = rampa[k < -.42 ? 0 : k < .38 ? 1 : 2]; if (Math.abs(d) === r) c = rampa[k < 0 ? 1 : 3];
      const a = adorno && adorno(k, n / perfil.length, Math.round(Math.asin(lim(k, -1, 1)) * r)); if (a) c = a; this.px(cx + d, y, c);
    } });
  }
  bocas(cx, y, r, rampa) { for (let j = -2; j <= 2; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 2.6) ** 2)); this.fila(cx - w, cx + w, y + j, j < 0 ? rampa[3] : rampa[2]); if (j === 2) this.fila(cx - w, cx + w, y + j, rampa[0]); } }
  asa(cx, cy, r, g, rampa) { for (let y = -r; y <= r; y++) for (let x = 0; x <= r; x++) { const d = Math.hypot(x, y); if (d <= r && d > r - g) this.px(cx + x, cy + y, y < -r * .3 ? rampa[0] : y > r * .4 ? rampa[3] : rampa[1]); } }
  taza(cx, base, r, h, rampa, dir = 1, raya) {                  // taza con asa; dir = lado del asa
    const pr = []; for (let i = 0; i < h; i++) { const k = i / h; pr.push(i < 2 ? r * .55 : r * (.55 + .45 * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2))); }
    const ar = Math.round(h * .32); for (let y = -ar; y <= ar; y++) for (let x = 0; x <= ar; x++) { const d = Math.hypot(x, y); if (d <= ar && d > ar - 3) this.px(cx + dir * (r - 1 + x), base - h * .56 + y, y < 0 ? rampa[1] : rampa[3]); }
    this.torno(cx, base, pr, rampa, raya); this.bocas(cx, base - h, r, rampa);
  }
  cuchara(cx, base, h, rampa, inc = 0) {
    for (let i = 0; i < h; i++) { const x = cx + inc * i / h; this.px(x - 1, base - i, rampa[0]); this.px(x, base - i, rampa[1]); this.px(x + 1, base - i, rampa[3]); }
    const R = Math.round(h * .2), c = [cx + inc, base - h - R]; for (let y = -R * 1.4; y <= R * 1.4; y++) { const w = Math.round(R * .82 * Math.sqrt(Math.max(0, 1 - (y / (R * 1.42)) ** 2))); for (let x = -w; x <= w; x++) this.px(c[0] + x, c[1] + y, Math.abs(x) >= w ? rampa[x < 0 ? 0 : 3] : x + y * .5 < -w * .1 ? rampa[2] : rampa[1]); }
  }
  listo() { const c = new OffscreenCanvas(this.an, this.al); c.getContext('2d').putImageData(this.im, 0, 0); this.lienzo = c; return this; }
}

function cielo() {
  const c = new Capa(AN), T = ['#0f3850', '#165369', '#1f7480', '#38978f', '#68b99a', '#a6d4a4', '#dfe7ae', '#fbeab2'].map(rgb);
  for (let y = 0; y < AL; y++) for (let x = 0; x < AN; x++) {
    let v = lim(y / 132) ** 1.08 * (T.length - 1), i = Math.min(T.length - 2, Math.floor(v)); const f = lim((v - i - .32) / .36);   // franjas limpias con un borde tramado
    c.px(x, y, T[f > BAYER[(y % 4) * 4 + (x % 4)] ? i + 1 : i]);
  }
  for (const [R, col] of [[45, '#dfe7ae'], [38, '#fbeab2'], [31, '#fff8d8']]) for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y); if (d < R - 1.5 || (d < R + 1 && (x + y) % 2 === 0)) c.px(148 + x, 98 + y, col);
  }
  return c.listo();
}
function nubes() {
  const c = new Capa(320);
  [[30, 74, 40], [120, 52, 30], [205, 84, 52], [280, 40, 34], [170, 26, 24]].forEach(([x, y, w], n) => {
    const bolas = []; for (let i = 0; i < 7; i++) bolas.push([x - w / 2 + (i + .5) * w / 7, (3 + 6 * Math.sin((i + .5) / 7 * Math.PI)) * (.7 + .5 * azar(n * 9 + i))]);
    for (const [bx, r] of bolas) for (let j = -Math.ceil(r); j <= 0; j++) { const m = Math.sqrt(Math.max(0, r * r - j * j)); for (let i = -m; i <= m; i++) c.px(bx + i, y + j, i * -.6 - j > r * .55 ? '#fffbe2' : '#f6d9a8'); }
    c.fila(x - w / 2 - 6, x + w / 2 + 6, y, '#eab98e'); c.fila(x - w / 2 - 2, x + w / 2 + 10, y + 1, '#d99a80');
  });
  return c.listo();
}
const monte = (x, an, sem) => { let v = 0; for (let i = 1; i <= 4; i++) v += Math.sin(x / an * 6.2832 * (i + 1) + sem * i * 1.7) / i; return v; };
function lejos() {
  const c = new Capa(320), r = ['#a9d3a4', '#7dbd9e', '#62a996', '#569b91'];
  for (const [x, R, h, n] of [[40, 11, 13, 4], [66, 8, 10, 2], [150, 13, 14, 3], [232, 9, 11, 5], [256, 14, 15, 2], [300, 7, 9, 3]]) { let b = 128; for (let i = 0; i < n; i++) { c.taza(x + Math.round(Math.sin(i * 2.4 + x) * 2), b, R - i, h - i, r, i % 2 ? -1 : 1); b -= h - i - 1; } }
  for (let x = 0; x < 320; x++) { const h = 118 - monte(x, 320, 2) * 4; for (let y = Math.round(h); y < 160; y++) c.px(x, y, y < h + 2 ? r[0] : y < h + 7 ? r[1] : r[2]); }
  return c.listo();
}
function medio() {
  const c = new Capa(512), r = ['#7fd0bd', '#3b9d9c', '#22767f', '#164f64'], q = ['#fff2cc', '#e9c79a', '#b98577', '#7c5067'];
  const flor = (k, h, u) => (h > .38 && h < .72 && Math.abs(k) < .8 ? (Math.abs(((u + 60) % 10) - 5) + Math.abs(h - .55) * 24 < 3 ? '#fff2cc' : 0) : h > .84 && h < .9 ? '#fff2cc' : 0);
  const rayas = (k, h, u) => (((u + 90) % 9) < 3 && h > .2 && h < .86 ? '#d5605f' : 0);
  const torre = (x, piezas) => { let b = 142; for (const [R, h, t] of piezas) { c.taza(x + Math.round(Math.sin(b) * 2), b, R, h, t ? q : r, b % 2 ? 1 : -1, t ? rayas : flor); b -= h - 1; } return b; };
  torre(46, [[24, 30], [19, 24, 1], [15, 20], [10, 13, 1]]); torre(186, [[20, 26, 1], [17, 22]]); torre(300, [[27, 34], [21, 24], [17, 20, 1], [12, 16], [8, 10, 1]]); torre(438, [[22, 28], [18, 21, 1], [11, 14]]);
  c.cuchara(104, 146, 62, q, -7); c.cuchara(238, 146, 46, r, 6); c.cuchara(376, 146, 74, q, 8); c.cuchara(490, 146, 50, r, -5);
  for (let x = 0; x < 512; x++) { const h = 134 - monte(x, 512, 5) * 4; for (let y = Math.round(h); y < 170; y++) c.px(x, y, y < h + 2 ? '#8ed6bd' : y < h + 5 ? r[1] : y < h + 12 || (y + x) % 2 && y < h + 13 ? r[2] : r[3]); }
  return c.listo();
}
function cerca() {
  const c = new Capa(512), a = ['#ffd38c', '#e58f58', '#bd5c4c', '#7f3550'];
  for (let x = 0; x < 512; x++) { const h = 145 - Math.abs(monte(x, 512, 9)) * 6; for (let y = Math.round(h); y < AL; y++) c.px(x, y, y < h + 1 ? a[0] : y < h + 4 ? a[1] : a[2]); }
  const hoja = (x, b, l, ang, g, col) => { for (let i = 0; i < l; i++) { const k = i / l, w = g * Math.sin(Math.PI * Math.min(1, k * .9 + .22)) ; const X = x + Math.sin(ang) * i + Math.sin(ang) * k * k * 5, Y = b - Math.cos(ang) * i; for (let u = -w; u <= w; u++) c.px(X + u, Y, u < -w * .2 ? col[0] : u < w * .5 ? col[1] : col[2]); } };
  const pita = (x, e) => { const v = ['#5fc9a4', '#23887e', '#135563']; for (const [an, l] of [[-1.15, 15], [1.15, 15], [-.8, 20], [.82, 20], [-.42, 24], [.44, 23], [0, 27]]) hoja(x, 147, l * e, an, 2.4 * e, v); };
  pita(70, 1); pita(214, .8); pita(330, 1.15); pita(462, .75);
  c.torno(140, 146, [9, 9, 9, 9, 9, 8, 8], ['#fffbe6', '#e6eadb', '#a9c9c4', '#5b8f9c'], (k, h) => (h > .5 && h < .7 ? '#d5405a' : 0));   // un terrón y un trozo de plato
  for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) { const d = Math.hypot(i - 13, j * 1.1); if (d < 14 && !(i > 15 && j > 9)) c.px(392 + i, 147 - j, d > 12.6 ? '#5b8f9c' : d > 10.4 ? '#1f8c94' : d > 7 ? '#fffbe6' : '#c4dcd2'); }
  return c.listo();
}
function suelo() {
  const c = new Capa(512), a = ['#fff0b8', '#ffc873', '#ee9450', '#c7604a', '#8f3a50', '#5b2349', '#36143a'];
  for (let x = 0; x < 512; x++) {
    const o = Math.round(Math.sin(x * 6.2832 / 64) * 1.4 + Math.sin(x * 6.2832 / 512 * 5) * 2), f = 9 + ((x >> 3) * 7 % 5) - (x % 8 === 0 || x % 8 === 7 ? 2 : 0);
    for (let y = SUELO; y < AL; y++) { const p = y - SUELO; let v = p < 1 ? 0 : p < 4 ? 1 : p < f ? 2 : p < 19 + o ? 3 : p < 21 + o ? 5 : p < 31 - o ? 4 : p < 33 - o ? 6 : 5; if (p === Math.round(f)) v = 5; c.px(x, y, a[v]); }
  }
  for (let n = 0; n < 34; n++) {                                // guijarros y vetas en los estratos
    const x = Math.floor(azar(n) * 512), y = SUELO + 14 + Math.floor(azar(n + 50) * 26), w = 2 + Math.floor(azar(n + 90) * 5); const k = y - SUELO < 20 ? 3 : 4; c.fila(x, x + w, y, a[k - 1]); c.fila(x + 1, x + w + 1, y + 1, a[k + 1]);
  }
  for (const [x, y, R] of [[60, 178, 12], [205, 172, 9], [330, 180, 14], [455, 174, 10]]) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {   // platos enterrados
    const d = Math.hypot(i, j); if (d > R || i * .8 + j > R * .55) continue; c.px(x + i, y + j, d > R - 1 ? '#36143a' : d > R - 3 ? '#ecf1de' : d > R - 4.4 ? '#1f8c94' : i - j < -2 ? '#fffef0' : '#b5d2ca');
  }
  for (let n = 0; n < 15; n++) { const x = Math.floor(n * 34 + azar(n + 7) * 20); [[0, 5], [-2, 3], [2, 4], [-3, 1], [4, 2]].forEach(([d, h], i) => { for (let j = 0; j < h; j++) c.px(x + d + (d ? Math.sign(d) * (j >> 1) : 0), SUELO - 1 - j, i % 2 ? '#23887e' : '#5fc9a4'); }); }
  return c.listo();
}
function delante() {
  const c = new Capa(640), o = '#1d0c2a', b = '#43204f';
  const hoja = (x, l, an, g) => { for (let i = 0; i < l; i++) { const k = i / l, w = g * Math.sin(Math.PI * Math.min(1, k * .85 + .25)), X = x + Math.sin(an) * i * (1 + k * .3), Y = AL - Math.cos(an) * i; for (let u = -w; u <= w; u++) c.px(X + u, Y, u < -w + 1.2 ? b : o); } };
  for (const [x, e] of [[90, 1], [330, 1.15], [560, .85]]) for (const [an, l] of [[-1.05, 26], [1.05, 26], [-.62, 32], [.66, 31], [-.2, 36], [.28, 35]]) hoja(x, l * e, an, 4 * e);
  return c.listo();
}
export function creaMundo() {
  return [[cielo(), 0], [nubes(), .0625], [lejos(), .125], [medio(), .25], [cerca(), .5], [suelo(), 1]].map(([capa, v]) => ({ capa, v })).concat({ capa: delante(), v: 1.5, delante: true });
}
export function pintaCapa(g, { capa, v }, avance, dy = 0) {
  const x = -(((Math.floor(avance * v) % capa.an) + capa.an) % capa.an); for (let i = x; i < AN; i += capa.an) g.drawImage(capa.lienzo, i, dy);
}
