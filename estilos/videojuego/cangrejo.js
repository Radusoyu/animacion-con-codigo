// EL ENEMIGO: un cangrejo ermitaño gruñón que vive dentro de una tetera de loza. Cuando le pisan la tapa, silba.
import { marco, mover, girar, escalar, punto, apuntar, largo, lim, rad } from './utiles.js';
import { M, bola, barra, Rejilla } from './escultor.js';

export const CALMA = {
  y: 0, aplasta: 0, hincha: 0, ladea: 0, tapa: 0, tapaGiro: 0,    // tetera: aplastado, hinchazón, tapa que salta
  pinzaI: [-34, 22, 24], pinzaD: [33, 16, 26],                    // dónde está cada pinza
  abreI: 22, abreD: 14, giroI: 0, giroD: 0,                       // cuánto se abre y hacia dónde apunta
  ojos: [0, 0], ojosY: 0, parpado: .55, mira: [-1, .1], boca: 0, paso: 0,
};
export function cangrejo(pose, tam = 1) {
  const p = { ...CALMA, ...pose }, P = [], r = escalar(mover(marco(), 0, p.y, 0), tam);
  // Tetera
  const g = 1 + p.hincha, te = escalar(girar(mover(r, 1, 17, -4), 0, 0, p.ladea), g * (1 + p.aplasta * .35), g * (1 - p.aplasta), g);
  const loza = (x, y) => {
    if (y < -9 && y > -11.5) return M.filete; if (y > 12.5 && y < 14.2) return M.filete;
    const u = x - (y > 1 ? 0 : 7), cu = Math.round(u / 14) * 14, cy = y > 1 ? 6.5 : -4, d = Math.hypot(u - cu, (y - cy) * 1.05);
    return d < 2 ? M.bufanda : d < 4.3 && Math.abs(Math.sin(Math.atan2(y - cy, u - cu) * 2)) < .75 ? M.filete : M.loza;
  };
  P.push(bola(mover(te, 0, 17, 0), 26, 19.5, 23, loza, 2, 1), bola(mover(te, 0, 0, 0), 18, 4, 16, M.filete, 1, 1));
  let c = mover(te, -21, 12, 6); for (const [z, l, a, b] of [[58, 11, 6.5, 5], [-22, 10, 5, 3.8], [-8, 6, 3.6, 4.6]]) { c = girar(c, 0, 0, z); P.push(barra(c, l, a, b, M.loza, 1, 2)); c = mover(c, 0, l - 1, 0); }
  P.push(bola(mover(c, 0, 4, 0), 5, 1.8, 5, M.filete, 3, 2));
  let h = girar(mover(te, 19, 28, 0), 0, 0, -62); for (const [z, l] of [[0, 9], [-48, 9], [-48, 10], [-44, 11]]) { h = girar(h, 0, 0, z); P.push(barra(h, l, 3.2, 3.2, M.filete, 1, 3)); h = mover(h, 0, l, 0); }
  const ta = girar(mover(te, 0, 34 + p.tapa, 0), 0, 0, p.tapaGiro);
  P.push(bola(ta, 14.5, 5.5, 13.5, (x, y) => (y < 0 ? M.filete : M.loza), 3, 4), bola(mover(ta, 0, 7, 0), 3.6, 3.4, 3.6, M.bufanda, 4, 5));
  // Cuerpo, patas y cara
  P.push(bola(mover(r, 0, 12, 9), 22, 9.5, 14, (x, y, z) => (y < -2.5 && z > 4 ? M.panza : M.coraza), 5, 6));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const f = p.paso + i * 2.1 + (s > 0 ? 1 : 0), a = punto(r, s * 14, 11, 6 - i * 7), pie = punto(r, s * (23 + i * 6) + Math.cos(f) * 3.5, Math.max(0, Math.sin(f)) * 5 + 1.5, 11 - i * 9), rod = [(a[0] + pie[0]) / 2 + s * 4, Math.max(a[1], pie[1]) + 7 * tam, (a[2] + pie[2]) / 2];
    P.push(barra(apuntar(a, rod), largo(a, rod), 3.4 * tam, 2.9 * tam, M.coraza, 4, 7 + i + (s > 0 ? 3 : 0)), barra(apuntar(rod, pie), largo(rod, pie), 3 * tam, 1.2 * tam, M.coraza, 4, 7 + i + (s > 0 ? 3 : 0)));
  }
  P.push(bola(mover(r, 0, 9.5, 21), 5 + p.boca * 1.5, .9 + p.boca * 3.6, 4, M.boca, 7, 14));
  for (const s of [-1, 1]) {
    const a = punto(r, s * 6.5, 17, 15), b = punto(r, s * 8.5 + p.ojos[0], 27 + p.ojosY + p.ojos[1], 21), o = girar(mover(marco(), ...b), -6, s * 6 + p.mira[0] * 14); o.splice(0, 9, ...o.slice(0, 9).map((v) => v * tam));
    P.push(barra(apuntar(a, b), largo(a, b), 2.8 * tam, 2.6 * tam, M.coraza, 5, 15));
    P.push(bola(o, 7.4, 7.6, 6.6, (x, y) => {
      const cae = 7.6 * (1 - p.parpado * 1.35) + s * x * -.28; if (y > cae) return y - cae < 1.3 ? M.noche : M.coraza;
      const X = x - p.mira[0] * 2.6, Y = y - p.mira[1] * 2.6; if ((X + 1.2) ** 2 + (Y - 1.4) ** 2 < 1.5) return M.brillo; return X * X + Y * Y < 9.5 ? M.pupila : M.ojo;
    }, 8, 16 + (s > 0 ? 1 : 0)));
  }
  // Pinzas
  for (const [s, q, ab, gi] of [[-1, p.pinzaI, p.abreI, p.giroI], [1, p.pinzaD, p.abreD, p.giroD]]) {
    const G = s < 0 ? 1.18 : .95, a = punto(r, s * 17, 12, 14), b = punto(r, ...q), cod = [(a[0] + b[0]) / 2 + s * (4 + Math.max(0, b[1] - 24 * tam) * .32), a[1] + (b[1] - a[1]) * .42 - 3, (a[2] + b[2]) / 2 + 3], id = 20 + (s > 0 ? 3 : 0);
    P.push(barra(apuntar(a, cod), largo(a, cod), 3.6 * tam, 3.4 * tam, M.coraza, 6, id + 2), barra(apuntar(cod, b), largo(cod, b), 3.6 * tam, 4.4 * tam, M.coraza, 6, id + 2));
    const m = escalar(girar(mover(marco(), ...b), 0, 0, gi), tam * G);
    P.push(bola(mover(m, 0, 4, 0), 9.4, 8.4, 6.6, (x, y) => (y < -4 ? M.panza : M.coraza), 9, id));
    for (const d of [-1, 1]) { let u = girar(mover(m, d * 4, 8, 0), 0, 0, -d * (ab * .9 + 6)); P.push(barra(u, 8, 5, 4.2, M.coraza, 9, id + (d > 0 ? 1 : 0), .85)); u = girar(mover(u, 0, 8, 0), 0, 0, d * 30); P.push(barra(u, 7.5, 4.1, 1.1, (x, y) => (y > 4 ? M.panza : M.coraza), 9, id + (d > 0 ? 1 : 0), .85)); }
  }
  return P;
}
const taller = new Rejilla(150, 130, 90, 16);
export const TETERA = { an: 150, al: 130, suelo: 16 };
export const esculpeCangrejo = (pose, tam) => taller.esculpe(cangrejo(pose, tam));
