// EL JUEGO por dentro: qué pasa en la pantalla de 256 x 192 en cada segundo.
import { curva, lim, paso, tramo, azar, sale, entra, mezcla } from './utiles.js';
import { AN, AL, SUELO, creaMundo, pintaCapa } from './mundo.js';
import { carrera, esculpeJerbo, mezclaPose, TALLER } from './jerbo.js';
import { esculpeCangrejo, TETERA } from './cangrejo.js';

// ---------- Tiempos (segundos) ----------
export const T = { agacha: 1.0, salta: 1.13, muerde: 1.43, tapa: 1.79, silba: 2.13, cristal: 2.37, fuera: 2.97, cae: 3.60 };
const VEL = 120;                                                // píxeles por segundo: 4 enteros por fotograma
const TAM = .8;                                                 // tamaño del héroe dentro del juego
const CERCA = 1.3;                                              // tamaño al estamparse contra el cristal
export const CENTRO = { x: 128, pies: 152 };                    // dónde se estampa contra el cristal

const mundo = creaMundo(), lienzo = new OffscreenCanvas(AN, AL), g = lienzo.getContext('2d', { willReadFrequently: true });
const sello = new OffscreenCanvas(TALLER.an, TALLER.al), gs = sello.getContext('2d');
const avance = (t) => { const f = 1.72, i = 1.14; if (t < i) return VEL * t; const k = lim((t - i) / (f - i)); return VEL * i + VEL * (f - i) * (k - k * k / 2); };

// ---------- Posturas del héroe ----------
export const POSES = {
  agacha: { gira: [0, 58, 0], estira: [1.08, .86, 1.05], cadera: -5, inclina: 34, cab: [-22, -10, 0], pieI: [6, 0, 0, 0], pieD: [-4, 0, 0, 0], brazoI: [-60, 20, 30], brazoD: [-60, 20, 30], orejaI: [-70, -12], orejaD: [-64, -12], cola: [40, 6, 0], ojo: .8, ceja: 16, mira: [.5, .5], viento: [-1, -.1, -.1], onda: .25 },
  estira: { gira: [0, 58, 0], estira: [.92, 1.12, .95], cadera: 5, inclina: 12, cab: [-26, -12, 0], pieI: [-14, 2, 70, 0], pieD: [-19, -3, 74, 0], brazoI: [130, 20, 10], brazoD: [118, 20, 10], orejaI: [-66, -14], orejaD: [-60, -14], cola: [30, 4, 0], ojo: 1, ceja: 8, mira: [.4, .6], viento: [-.7, -.8, -.1], onda: .22 },
  bola: { gira: [0, 58, 0], cadera: -1, inclina: 44, cab: [16, -6, 0], pieI: [12, 11, -10, 0], pieD: [15, 8, -10, 0], brazoI: [70, 10, 60], brazoD: [70, 10, 60], orejaI: [-58, -18], orejaD: [-52, -18], cola: [30, 22, 0], ojo: .1, viento: [-.8, .5, -.1], onda: .3 },
  abre: { gira: [0, 44, 0], cadera: 2, inclina: -4, cab: [14, -6, 0], pieI: [6, 6, 14, 3], pieD: [2, 9, 20, 3], brazoI: [40, 88, 10], brazoD: [40, 88, 10], orejaI: [12, 8], orejaD: [16, 8], abre: 26, cola: [80, 8, 0], ojo: 1.05, ceja: 14, boca: .3, mira: [.2, -.9], viento: [-.35, 1, -.1], onda: .3 },
  pisa: { gira: [0, 38, 0], estira: [1.12, .78, 1.1], cadera: -6, inclina: 14, cab: [6, -6, 0], pieI: [3, 0, 0, 3], pieD: [1, 0, 0, 3], brazoI: [20, 74, 10], brazoD: [20, 74, 10], orejaI: [-20, -20], orejaD: [-14, -20], abre: 34, cola: [70, 10, 0], ojo: .3, ceja: 6, viento: [-.5, .3, -.1], onda: .3 },
  ufano: { gira: [0, 24, 0], cadera: 1, inclina: -6, cab: [-8, 4, 7], pieI: [2, 0, 0, 2], pieD: [1, 0, 0, 2], brazoI: [30, 60, 100], brazoD: [30, 60, 100], orejaI: [-4, -2], orejaD: [2, -2], abre: 20, cola: [66, 14, 0], ojo: .62, ceja: -10, boca: .25, mira: [.1, .3], viento: [-.6, -.8, 0], onda: .2 },
  quema: { gira: [0, 12, 0], estira: [.94, 1.06, .96], cadera: 4, inclina: -6, cab: [18, 0, 0], pieI: [2, 5, -8, 2], pieD: [1, 0, -8, 2], brazoI: [30, 110, 20], brazoD: [30, 110, 20], orejaI: [6, 0], orejaD: [8, 0], abre: 6, cola: [96, 0, 0], ojo: 1.1, ceja: -16, boca: .7, mira: [0, -1], viento: [-.2, 1, 0], onda: .35 },
  dispara: { gira: [-14, 0, 0], cadera: 2, inclina: 0, cab: [-6, 0, 0], pieI: [3, -6, 40, 6], pieD: [3, -4, 40, 6], brazoI: [30, 140, 0], brazoD: [30, 140, 0], orejaI: [-50, -14], orejaD: [-50, -14], abre: 30, cola: [10, 6, 0], ojo: 1.1, ceja: -16, boca: 1, viento: [.25, -1, -.4], onda: .3 },
  plasta: { gira: [0, 0, 0], estira: [1.1, .97, .5], cadera: 1, cab: [0, 0, 7], pieI: [9, 12, -80, 11], pieD: [9, 5, -80, 13], brazoI: [20, 138, 6], brazoD: [20, 112, 6], orejaI: [-4, 6], orejaD: [0, -4], abre: 33, cola: [70, 16, 60], ojo: 1.05, ceja: -18, boca: .85, moflete: 3.4, mira: [.2, .1], viento: [1, .3, 0], onda: .4 },
  pegado: { gira: [0, 0, 0], estira: [1.04, .97, .7], cadera: 0, cab: [2, 0, -5], pieI: [6, 2, -60, 5], pieD: [6, 1, -60, 5], brazoI: [66, 92, 10], brazoD: [66, 80, 10], orejaI: [2, 6], orejaD: [-6, -4], abre: 24, cola: [70, 16, 40], ojo: 1.05, ceja: -12, boca: .3, moflete: 2, mira: [0, 0], viento: [.7, -.8, 0], onda: .25 },
  toma: { gira: [0, 0, 0], estira: [1.06, .84, 1], cadera: -5, inclina: 16, cab: [-14, 0, 0], pieI: [0, 0, 0, 3], pieD: [0, 0, 0, 3], brazoI: [-40, 40, 20], brazoD: [-40, 40, 20], orejaI: [-40, -10], orejaD: [-40, -10], abre: 24, cola: [60, 10, 30], ojo: .8, ceja: 18, boca: 0, mira: [0, .2], viento: [.6, -.7, -.3], onda: .25 },
};
// [segundo, postura]: entre dos claves se mezcla, pero solo se redibuja quince veces por segundo
const GUION = [[T.agacha, 'agacha'], [T.salta - .03, 'agacha'], [T.salta + .05, 'estira'], [1.27, 'bola'], [1.52, 'bola'], [1.64, 'abre'], [T.tapa - .02, 'abre'], [T.tapa + .03, 'pisa'], [T.tapa + .15, 'ufano'], [1.99, 'ufano'], [2.05, 'quema'], [T.silba - .01, 'quema'], [T.silba + .05, 'dispara'], [T.cristal - .03, 'dispara'], [T.cristal, 'plasta'], [2.55, 'plasta'], [2.66, 'pegado'], [2.80, 'pegado'], [2.88, 'toma'], [T.fuera - .04, 'toma'], [T.fuera, 'plasta']];
function poseJuego(t) {
  if (t < T.agacha) return carrera(Math.floor(t * 15 + .01));
  let i = 0; while (i < GUION.length - 1 && t >= GUION[i + 1][0]) i++;
  const a = GUION[i], b = GUION[Math.min(i + 1, GUION.length - 1)], p = mezclaPose(POSES[a[1]], POSES[b[1]], b === a ? 0 : paso(a[0], b[0], t));
  p.fase = -t * 13; if (t > T.salta + .08 && t < 1.68) p.gira = [p.gira[0] + 360 * paso(T.salta + .06, 1.64, t), p.gira[1], p.gira[2]];
  if (t > 2.6 && t < 2.66) p.ojo = .1; return p;
}
function sitio(t) {                                             // pies del héroe en la pantalla y tamaño
  const x = curva([[0, 101], [T.salta, 101], [T.tapa, 126], [T.silba, 126], [T.cristal, CENTRO.x]], t);
  let y = 0; const tapa = 57;
  if (t > T.salta && t < T.tapa) { const k = tramo(t, T.salta, T.tapa); y = tapa * k + 4 * 44 * k * (1 - k); }
  else if (t >= T.tapa && t < T.silba) y = tapa - 5 * Math.exp(-(t - T.tapa) * 14) + (t > 1.97 ? (Math.floor(t * 30) % 2) * 2 : 0);
  else if (t >= T.silba && t < T.cristal) y = curva([[T.silba, tapa], [2.24, 66], [T.cristal, -14]], t);
  else if (t >= T.cristal) y = mezcla(-14 - 6 * paso(2.42, 2.52, t), SUELO - CENTRO.pies, paso(2.50, 2.72, t));
  const tam = t < T.silba ? TAM : t < T.cristal ? mezcla(TAM, CERCA, entra(tramo(t, T.silba, T.cristal))) : 1 + (CERCA - 1) * (1 - paso(2.50, 2.72, t)) - .12 * paso(2.8, 2.9, t) + .12 * paso(2.92, T.fuera, t);
  return { x: Math.round(x), y: Math.round(SUELO - y), tam };
}

// ---------- Efectos: humo, polvo y chispas, siempre a base de discos de píxel ----------
const disco = (x, y, r, tonos) => {
  x = Math.round(x); y = Math.round(y); const R = Math.ceil(r);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (d > r) continue; g.fillStyle = tonos[d > r - 1 && i + j > -r * .4 ? 3 : -i * .6 - j > r * .45 ? 0 : i * .5 + j > r * .5 ? 2 : 1]; g.fillRect(x + i, y + j, 1, 1); }
};
const VAPOR = ['#ffffff', '#f1fae8', '#bfe0d2', '#78b0b0'], POLVO = ['#fff0b8', '#ffd08a', '#e89a5c', '#a8504c'];
function nube(t, t0, x, y, n, fuerza, dura, sem, tonos, dir = 0, abre = 3.14) {
  if (t < t0 || t > t0 + dura) return; const k = (t - t0) / dura;
  for (let i = 0; i < n; i++) { const a = dir + (azar(sem + i) - .5) * abre, v = fuerza * (.4 + .6 * azar(sem + i + 40)), r = (2.5 + 4.5 * azar(sem + i + 80)) * Math.min(1, k * 6 + .4) * (1 - k) ** .7; if (r > .7) disco(x + Math.sin(a) * v * sale(k), y - Math.cos(a) * v * sale(k), r, tonos); }
}
const estrella = (x, y, r, c) => { g.fillStyle = c; for (let i = 0; i <= r; i++) { const w = Math.max(0, Math.round((r - i) * .28)); for (const s of [-1, 1]) { g.fillRect(x + s * i - 0, y - w, 1, 2 * w + 1); g.fillRect(x - w, y + s * i, 2 * w + 1, 1); } } };

// ---------- El cangrejo ----------
function poseCangrejo(t) {
  const c = (k) => curva(k, t), m = T.muerde, b = T.silba, tiembla = t > 1.94 && t < b ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
  const mira = t < 1.12 ? [-1, .1] : t < 1.75 ? [c([[1.12, -1], [1.5, -.2], [1.75, 0]]), c([[1.12, .1], [1.3, .9]])] : t < 2.5 ? [0, 1] : [c([[2.5, 0], [2.7, -.9], [2.95, .9], [3.15, 0]]), c([[2.5, 1], [2.7, 0]])];
  return {
    paso: t < 1.75 ? t * 26 : t > 3.15 && t < 3.75 ? t * 26 : 1.2, mira,
    pinzaI: [c([[1.08, -34], [1.3, -37], [m, -23], [1.62, -30], [1.8, -36], [3.3, -36], [3.8, -44]]), c([[1.08, 22], [1.3, 14], [m, 63], [1.6, 40], [1.8, 20], [b, 28], [2.5, 20], [3.3, 20], [3.8, 40]]), 24],
    pinzaD: [c([[3.3, 33], [3.8, 40]]), c([[1.2, 16], [m, 22], [1.8, 12], [b, 24], [2.6, 14], [3.3, 14], [3.8, 34]]) + (t > 3.9 ? Math.max(0, Math.sin((t - 3.9) * 17)) * 7 : 0), 26],
    abreI: c([[1.05, 22], [1.3, 46], [m - .03, 48], [m, 0], [1.6, 0], [1.8, 26], [3.8, 30]]), giroI: c([[1.08, 0], [1.3, 12], [m, -16], [1.7, 0]]), abreD: 18,
    parpado: c([[1.05, .55], [1.2, .15], [1.55, .25], [T.tapa - .01, .25], [T.tapa + .02, 0], [2.5, 0], [2.9, .5], [3.3, .4], [3.9, .12]]), ojosY: c([[T.tapa, 0], [T.tapa + .06, 6], [2, 2], [b, 7], [2.5, 0], [3.8, 0], [4, 4]]),
    boca: c([[1.75, 0], [1.82, .8], [2.05, .4], [b, 1], [2.45, .7], [2.7, 0], [3.9, 0], [4.05, .55]]),
    aplasta: c([[T.tapa - .01, 0], [T.tapa + .03, .24], [T.tapa + .13, -.07], [1.97, 0], [b - .02, -.05], [b + .04, .2], [b + .16, -.05], [2.42, 0]]), hincha: c([[1.93, 0], [b - .01, .11], [b + .07, 0]]),
    ladea: tiembla * 2.2, tapa: t < b ? (tiembla > 0 ? 2 : 0) : t < 2.72 ? 4 * 74 * tramo(t, b, 2.72) * (1 - tramo(t, b, 2.72)) : 0, tapaGiro: t > b && t < 2.72 ? 360 * tramo(t, b, 2.72) : tiembla * 3,
  };
}
const sitioCangrejo = (t) => ({ x: Math.round(132 + (avance(1.8) - avance(t)) + 26 * lim(1.72 - t, 0, 2) + curva([[3.1, 0], [3.8, 62]], t)), y: Math.round(SUELO + curva([[3.1, 0], [3.8, 22]], t)), tam: curva([[3.1, 1], [3.8, 1.22]], t) });

function estampa(im, x, y, an, al, suelo) { gs.clearRect(0, 0, TALLER.an, TALLER.al); gs.putImageData(im, 0, 0); g.drawImage(sello, 0, 0, an, al, x - an / 2, y - (al - suelo), an, al); }

// Dibuja el juego en el segundo t. Sin héroe cuando ya ha salido.
export function pintaJuego(t) {
  const tp = Math.floor(t * 15 + .01) / 15, a = avance(t), golpe = (t0, f) => (t > t0 && t < t0 + .25 ? Math.round(f * Math.exp(-(t - t0) * 12) * (Math.floor(t * 30) % 2 ? 1 : -1)) : 0), dy = golpe(T.tapa, 3) + golpe(T.silba, 4) + golpe(T.cristal, 4);
  g.clearRect(0, 0, AN, AL); for (const c of mundo) if (!c.delante) pintaCapa(g, c, a, c.v >= .25 ? Math.max(0, dy) : 0);
  g.save(); g.translate(0, dy);
  const c = sitioCangrejo(t); if (c.x < 330) {
    g.fillStyle = '#8f3a50'; g.fillRect(c.x - 40, SUELO + 1, 82, 2); g.fillRect(c.x - 32, SUELO + 3, 66, 1);
    if (t >= T.silba) for (let i = 0; i < 9; i++) { const k = lim((t - T.silba) / .5), h = i * 9 * sale(k * 3); if (k < 1) disco(c.x + Math.sin(i * 2.1 + t * 22) * (2 + i * .5), c.y - 52 - h, (9 - i * .25) * (1 - k) ** .6 + .5, VAPOR); }
    estampa(esculpeCangrejo(poseCangrejo(tp), c.tam).dibujo(), c.x, c.y, TETERA.an, TETERA.al, TETERA.suelo);
    if (t > 1.95) for (let i = 0; i < 7; i++) { const t0 = 1.95 + i * .055; nube(t, t0, c.x - 34, c.y - 46, 2, 16, .32, i * 7 + 300, VAPOR, -.7, .8); }
    nube(t, T.silba, c.x, c.y - 54, 16, 48, .5, 500, VAPOR, 0, 3.4);
  }
  if (t < T.salta) for (let i = 0; i < 7; i++) { const n = Math.floor(t / .1333) - i, t0 = n * .1333; if (n >= 0 || t < .9) nube(t, t0, 96 - (a - avance(t0)), SUELO - 2, 3, 9, .42, n * 5 + 200, POLVO, -.9, 1.4); }
  nube(t, T.salta, 96 - (a - avance(T.salta)), SUELO - 2, 10, 24, .4, 90, POLVO, 0, 3.6); nube(t, T.tapa, 126, SUELO - 57, 8, 26, .3, 60, VAPOR, 0, 4.2);
  if (t < T.fuera) { const s = sitio(t); estampa(esculpeJerbo(poseJuego(tp), s.tam).dibujo(), s.x, s.y, TALLER.an, TALLER.al, TALLER.suelo); }
  if (t > T.muerde - .01 && t < T.muerde + .12) estrella(c.x - 20, c.y - 92, t < T.muerde + .05 ? 11 : 6, '#fffbe0');
  g.restore(); for (const c2 of mundo) if (c2.delante) pintaCapa(g, c2, a);
  return lienzo;
}
