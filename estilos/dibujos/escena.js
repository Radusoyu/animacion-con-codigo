// DIBUJOS: una presentadora entra de un salto, habla con las manos, chasquea los dedos y cambia el mundo entero.
import { TINTA } from './trazo.js';
import { GESTO, entreGestos } from './mano.js';
import { pintaPersonaje } from './personaje.js';
import { mezcla, limita, tramo, suave, azar, claves, muelle } from './utiles.js';
import { estudio, isla, iconos } from './mundos.js';

// ---------- Lo fácil de cambiar ----------
const CHASQUIDO = 3.6;                                        // segundo en que cambia el mundo
const BASE = { blanco: '#fffaf2', blancoS: '#e3cdc9', boca: '#6d1a2c', lengua: '#ea6a6c', pielLin: '#a8503f', peca: '#c9704f', iris: '#8a4a1f', irisL: '#e0943a' };
const DIA = { ...BASE, piel: '#f3b48c', pielS: '#d98569', pielL: '#ffdcb8', rubor: 'rgba(233,92,80,.42)', pelo: '#a8321f', peloAtras: '#8c2519', peloS: '#6b1518', peloL: '#e8683a', peloLin: '#5d1016', ceja: '#6b1a18',
  ropa: '#12918a', ropaS: '#0a625f', ropaL: '#5fd3bf', puno: '#fbe7c6', punoS: '#d9a877', punoL: '#ffffff', camiseta: '#fff3dc', camisetaS: '#e2bf9a', acento: '#f0563a', acentoS: '#b83226', oro: '#ffc23d', pant: '#2f3f63', pantS: '#1d2744', pantL: '#5a74a6', cinto: '#7a3420', cintoS: '#4e1d14' };
const NOCHE = { ...BASE, piel: '#e79a80', pielS: '#a8505a', pielL: '#ffd27a', rubor: 'rgba(226,60,70,.45)', pelo: '#8d1f2a', peloAtras: '#701526', peloS: '#430c22', peloL: '#ff8a3c', peloLin: '#3a081c', ceja: '#4a0f1c',
  ropa: '#ffb52e', ropaS: '#d9682a', ropaL: '#fff0a6', puno: '#0f5f66', punoS: '#083d47', punoL: '#3fd0b8', camiseta: '#ffe9cf', camisetaS: '#d99a86', acento: '#ef3f4a', acentoS: '#a81f3a', oro: '#7ff0d0', pant: '#173c52', pantS: '#0c2438', pantL: '#2f8a92', cinto: '#4a1430', cintoS: '#2c0a20' };

// ---------- Actuación ----------
const VISEMA = {             // ancho, abierta, sonrisa, dientes, lengua, morritos
  M: [47, 0, .35, 0, 0, 0], A: [52, 62, .35, .7, .55, 0], E: [61, 36, .6, .8, .4, 0], I: [66, 22, .8, .9, .2, 0], O: [35, 52, 0, .1, .3, 1], U: [23, 25, -.1, 0, 0, 1], F: [46, 12, .2, 1, 0, 0], L: [50, 38, .4, .7, 1, 0], S: [58, 17, .5, 1, .1, 0],
  R: [72, 0, 1, 0, 0, 0], J: [76, 56, 1, .95, .5, 0], X: [40, 0, .5, 0, 0, 1],
};
const HABLA = [[0, 'J'], [.40, 'J'], [.52, 'O'], [.64, 'L'], [.74, 'A'], [.92, 'M'], [1.00, 'I'], [1.09, 'A'], [1.20, 'S'], [1.28, 'O'], [1.40, 'E'], [1.52, 'O'], [1.66, 'M'], [1.76, 'U'], [1.86, 'E'], [1.95, 'O'], [2.06, 'S'], [2.15, 'E'], [2.28, 'A'], [2.42, 'F'], [2.50, 'O'], [2.62, 'I'], [2.72, 'A'], [2.86, 'M'], [2.98, 'I'], [3.08, 'A'], [3.20, 'O'], [3.34, 'X'], [3.56, 'X'], [3.64, 'J'], [4.0, 'J'], [4.22, 'R'], [4.4, 'R'], [4.56, 'J'], [5, 'J']];
const boca = (t) => { let i = 0; while (i < HABLA.length - 2 && t >= HABLA[i + 1][0]) i++; const [a, x] = HABLA[i], [b, y] = HABLA[i + 1], k = suave(t, Math.max(a, b - .09), b); return VISEMA[x].map((v, j) => mezcla(v, VISEMA[y][j], k)); };
const PARPADEOS = [.70, 1.62, 2.66, 3.40, 4.06];
const parpado = (t) => PARPADEOS.reduce((a, s) => Math.min(a, 1 - Math.max(0, 1 - Math.abs(t - s - .06) / .075) ** .7), 1);
const K = {
  y: [[0, 1330], [.10, 990], [.32, 690], [.52, 806], [.70, 770], [1.2, 790], [1.62, 772], [2.1, 792], [2.55, 772], [2.95, 800], [3.3, 806], [3.52, 836], [3.68, 742], [3.92, 788], [4.4, 780], [5, 772]],
  x: [[0, 480], [.4, 535], [.9, 552], [1.4, 520], [2.0, 535], [2.4, 566], [2.9, 534], [3.4, 566], [3.7, 530], [4.3, 534], [5, 540]],
  estira: [[0, 1.13], [.22, 1.09], [.36, .99], [.50, .93], [.64, 1.025], [.80, 1], [3.2, 1], [3.52, .955], [3.66, 1.055], [3.82, .985], [4, 1]],
  inclina: [[0, -.10], [.4, .02], [.9, .035], [1.4, -.035], [2.0, -.01], [2.4, .05], [2.9, -.01], [3.45, .055], [3.7, -.045], [4.3, -.02], [5, -.03]],
  yaw: [[0, .38], [.36, .10], [.6, -.02], [.95, -.10], [1.22, -.52], [1.55, -.46], [1.80, .02], [2.02, .10], [2.24, .54], [2.55, .46], [2.80, .02], [3.05, -.05], [3.36, .36], [3.56, .30], [3.72, -.10], [4.1, -.16], [4.5, -.22], [5, -.20]],
  pitch: [[0, -.26], [.3, -.10], [.5, .20], [.72, -.02], [1.2, .02], [1.5, -.10], [1.8, .10], [2.24, -.12], [2.6, -.04], [2.95, .13], [3.3, .06], [3.52, .16], [3.68, -.16], [4.0, 0], [4.5, .05], [5, .02]],
  roll: [[0, -.16], [.35, .05], [.7, .07], [1.0, .03], [1.3, -.07], [1.8, .05], [2.3, .09], [2.8, -.03], [3.1, -.08], [3.5, .07], [3.72, -.09], [4.2, .06], [4.5, .13], [5, .10]],
  adelanta: [[0, 0], [2.6, 0], [2.98, 6], [3.5, 14], [3.75, -8], [5, 0]],
  hombros: [[0, -26], [.4, 0], [.52, 16], [.8, 0], [2.7, 0], [2.95, -16], [3.3, -6], [3.5, -20], [3.68, 10], [4, 0]],
  gira: [[0, .25], [.6, 0], [1.3, -.24], [1.9, 0], [2.3, .24], [2.9, 0], [3.5, .22], [3.75, -.10], [5, -.14]],
  cejaI: [[0, [1.2, 0]], [.5, [1.1, .1]], [.9, [.5, 0]], [1.3, [1.1, -.1]], [1.8, [.3, .3]], [2.2, [.9, 0]], [2.9, [-.2, .55]], [3.4, [.9, .35]], [3.56, [.0, .5]], [3.7, [1.5, -.2]], [4.2, [.7, 0]], [5, [.8, 0]]],
  cejaD: [[0, [1.2, 0]], [.5, [1.1, .1]], [.9, [.6, 0]], [1.3, [.9, 0]], [1.8, [.8, .1]], [2.2, [1.2, -.1]], [2.9, [.7, .1]], [3.4, [.1, .5]], [3.56, [.0, .5]], [3.7, [1.5, -.2]], [4.25, [.6, 0]], [4.45, [-.45, .15]], [5, [-.35, .15]]],
  mira: [[0, [.2, -.6]], [.4, [0, .1]], [1.0, [0, 0]], [1.18, [-.9, -.1]], [1.55, [-.8, -.3]], [1.76, [0, 0]], [2.05, [0, 0]], [2.2, [.9, -.5]], [2.5, [.8, -.4]], [2.72, [0, 0]], [3.25, [0, 0]], [3.38, [.8, -.2]], [3.55, [.75, -.2]], [3.66, [0, -.1]], [5, [0, 0]]],
  // manos: x, y, giro respecto al antebrazo
  mI: [[0, [-352, 70, -.62]], [.3, [-356, 130, -.55]], [.6, [-262, 628, .15]], [.95, [-258, 634, .2]], [1.2, [-356, 300, -.75]], [1.45, [-362, 262, -.62]], [1.78, [-260, 630, .2]], [2.3, [-258, 636, .2]], [2.62, [-352, 372, -.55]], [2.8, [-364, 330, -.80]], [2.98, [-356, 366, -.50]], [3.3, [-260, 630, .2]], [3.56, [-258, 638, .2]], [3.74, [-362, 300, -.62]], [4.1, [-262, 640, .2]], [5, [-258, 634, .2]]],
  mD: [[0, [352, 20, .55]], [.26, [356, 110, .50]], [.5, [350, 170, .62]], [.62, [350, 172, .28]], [.76, [354, 176, .74]], [.92, [345, 230, .4]], [1.2, [250, 560, -.05]], [1.75, [262, 500, -.05]], [2.02, [345, 330, .4]], [2.24, [356, 160, .72]], [2.55, [366, 190, .80]], [2.92, [384, 316, .52]], [3.28, [364, 236, .60]], [3.54, [364, 256, .72]], [3.64, [376, 166, .52]], [3.95, [346, 230, .45]], [4.32, [362, 206, .52]], [4.62, [366, 186, .36]], [5, [366, 194, .44]]],
};
const GI = [[0, 'abierta'], [.45, 'abierta'], [.62, 'puno'], [1.05, 'puno'], [1.2, 'abierta'], [1.6, 'abierta'], [1.76, 'puno'], [2.42, 'puno'], [2.6, 'abierta'], [3.08, 'abierta'], [3.26, 'puno'], [3.6, 'puno'], [3.72, 'abierta'], [4.05, 'puno']];
const GD = [[0, 'abierta'], [.95, 'abierta'], [1.15, 'suelta'], [2.0, 'suelta'], [2.18, 'senala'], [2.7, 'senala'], [2.92, 'abierta'], [3.12, 'pinza'], [3.59, 'pinza'], [3.63, 'chasquido'], [4.0, 'chasquido'], [4.2, 'victoria']];
const gesto = (t, l) => { let i = 0; while (i < l.length - 1 && t >= l[i + 1][0]) i++; if (i === l.length - 1) return GESTO[l[i][1]]; const b = l[i + 1]; return entreGestos(GESTO[l[i][1]], GESTO[b[1]], suave(t, b[0] - (b[1] === 'chasquido' ? .035 : .11), b[0])); };

function crudo(t) { const g = (k) => claves(t, K[k]); return { x: g('x'), y: g('y'), yaw: g('yaw'), pitch: g('pitch'), roll: g('roll'), inclina: g('inclina') }; }
function postura(t) {
  const g = (k) => claves(t, K[k]), a = crudo(t), pelo = [0, 0]; let pend = 0;
  for (let i = 1; i <= 6; i++) { const b = crudo(Math.max(0, t - i * .034)), w = [.08, .2, .27, .22, .14, .09][i - 1];     // el pelo recuerda dónde estaba la cabeza
    pelo[0] += w * ((b.x - a.x) * 1.0 + (b.yaw - a.yaw) * 190 - (b.roll - a.roll) * 210); pelo[1] += w * ((b.y - a.y) * .62 - (b.pitch - a.pitch) * 60); pend += w * ((b.x - a.x) * .008 + (b.yaw - a.yaw) * 1.1 + (b.roll - a.roll) * 1.4); }
  if (t < .2) pelo[1] = Math.max(pelo[1], 150 * (1 - t / .2) + pelo[1] * t / .2);
  const golpe = Math.exp(-Math.max(0, t - CHASQUIDO) * 3.4) * tramo(t, CHASQUIDO, CHASQUIDO + .06), p = parpado(t), gui = suave(t, 4.32, 4.44), I = g('mI'), D = g('mD');
  return { ...a, t, estira: g('estira'), adelanta: g('adelanta'), hombros: g('hombros'), gira: g('gira'), escalaCab: 1, pelo: pelo.map((v) => limita(v, -95, 150)), pendiente: limita(pend, -.7, .7), viento: -golpe * 2.6 - .35 * suave(t, 3.7, 4.1), aire: Math.abs(a.y - crudo(Math.max(0, t - .1)).y) / 60, falda: limita(pelo[0] * .5, -30, 30) - golpe * 30,
    boca: boca(t), ladea: Math.sin(t * 5) * .6 + gui * 1.2, cejaI: g('cejaI'), cejaD: g('cejaD'), mira: g('mira'), ojoI: 1.04 * p + golpe * .15, ojoD: (1.04 * p + golpe * .15) * (1 - gui), pomulo: limita(boca(t)[2] - .3) * .6 + gui * .4,
    manoI: { x: I[0], y: I[1], giro: I[2], gesto: gesto(t, GI) }, manoD: { x: D[0], y: D[1], giro: D[2], gesto: gesto(t, GD) } };
}
const CAM = [[0, [540, 960, 1.0]], [.5, [540, 985, 1.0]], [1.3, [505, 965, 1.05]], [1.9, [535, 960, 1.05]], [2.4, [572, 945, 1.09]], [3.0, [540, 900, 1.17]], [3.5, [556, 900, 1.14]], [3.72, [540, 960, .97]], [4.2, [540, 950, 1.02]], [5, [540, 935, 1.07]]];

// ---------- Montaje ----------
const lienzo = document.getElementById('c'), g = lienzo.getContext('2d');
const grano = document.createElement('canvas'); grano.width = grano.height = 256; { const h = grano.getContext('2d'), d = h.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 110 + 90 * azar(i); d.data.set([v, v, v, 255], i * 4); } h.putImageData(d, 0, 0); }
window.listo = Promise.resolve();
window.pinta = (t, q = 1) => {
  if (lienzo.width !== Math.round(1080 * q)) { lienzo.width = Math.round(1080 * q); lienzo.height = Math.round(1920 * q); }
  const c = claves(t, CAM), te = t - CHASQUIDO, sac = te > 0 ? 16 * Math.exp(-te * 8) * Math.sin(te * 60) : 0, P = postura(t);
  const camara = (z) => { const e = mezcla(1, c[2], z); g.translate(540, 960 + sac * z); g.scale(e, e); g.translate(-mezcla(540, c[0], z), -mezcla(960, c[1], z)); };
  const mundo = (fondo, C, uno) => { fondo(g, t, camara, () => { g.save(); camara(1); if (uno) iconos(g, t, C, P, false); pintaPersonaje(g, postura(t), C); if (uno) iconos(g, t, C, P, true); g.restore(); }); };
  g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const k = tramo(t, CHASQUIDO, CHASQUIDO + .30); if (k < 1) mundo(estudio, DIA, true);
  if (k > 0) { const R = 2100 * (1 - (1 - k) ** 2.2), o = [850, 760];
    const borde = (r) => { g.beginPath(); for (let i = 0; i <= 260; i++) { const a = i / 260 * 6.2832, x = r * (1 + .07 * Math.sin(a * 9 + te * 9) + .03 * Math.sin(a * 17)); g.lineTo(o[0] + Math.cos(a) * x, o[1] + Math.sin(a) * x); } };
    if (k < 1) for (const [d, col] of [[190, '#fff3c4'], [120, '#ef3f4a'], [55, TINTA.color]]) { g.fillStyle = col; borde(R + d * (1 - k * .4)); g.fill(); }
    g.save(); if (k < 1) { borde(R); g.clip(); } mundo(isla, NOCHE, false); g.restore(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .13; g.globalCompositeOperation = 'overlay'; g.save(); g.translate(-Math.floor(azar(Math.floor(t * 12)) * 200), -Math.floor(azar(Math.floor(t * 12) + 9) * 200)); g.fillStyle = g.createPattern(grano, 'repeat'); g.fillRect(0, 0, lienzo.width + 256, lienzo.height + 256); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
};
