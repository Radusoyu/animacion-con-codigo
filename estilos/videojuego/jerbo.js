// EL HÉROE: un jerbo explorador de orejas enormes, gafas de aviador y bufanda larguísima.
// Mira hacia +Z y pisa en y = 0. Todas las medidas van en cubitos (un cubito = un píxel del juego).
import { marco, mover, girar, escalar, punto, apuntar, largo, mezcla, lim } from './utiles.js';
import { M, bola, barra, Rejilla } from './escultor.js';

// ---------- Pose de reposo; cada postura cambia solo lo que necesita ----------
export const REPOSO = {
  y: 0, gira: [0, 0, 0], estira: [1, 1, 1],                      // cuerpo entero: altura, giro (cabeceo, guiñada, alabeo) y aplastado
  cadera: 0, inclina: 0, ladea: 0, cab: [0, 0, 0],               // tronco y cabeza
  orejaI: [-8, 0], orejaD: [-8, 0], abre: 17,                    // cada oreja: hacia atrás/adelante y cuánto se dobla
  brazoI: [18, 14, 30, 0, 0], brazoD: [18, 14, 30, 0, 0],        // adelante, hacia fuera, codo, codo de lado y cuánto se alarga
  pieI: [0, 0, 0, 0], pieD: [0, 0, 0, 0],                        // adelante, altura, giro de punta, hacia fuera
  cola: [60, 14, 0], ojo: 1, mira: [0, 0], ceja: 0, boca: 0, moflete: 0,
  viento: [.25, -1, -.2], onda: .12, fase: 0,
};
export function mezclaPose(a, b, k) {
  const r = {}; for (const c in REPOSO) { const x = a[c] ?? REPOSO[c], y = b[c] ?? REPOSO[c]; r[c] = Array.isArray(x) ? REPOSO[c].map((v, i) => mezcla(x[i] ?? v, y[i] ?? v, k)) : mezcla(x, y, k); }
  return r;
}

export function jerbo(pose, tam = 1) {
  const p = { ...REPOSO, ...pose }, P = [];
  let r = escalar(mover(marco(), 0, p.y, 0), tam * p.estira[0], tam * p.estira[1], tam * p.estira[2]);
  r = mover(girar(mover(r, 0, 28, 0), ...p.gira), 0, -28, 0);

  // Tronco en forma de pera
  const cad = girar(mover(r, 0, 14.5 + p.cadera, 0), p.inclina, 0, p.ladea);
  const pecho = (x, y, z) => (z > 3 && x * x / 80 + (y + 1) * (y + 1) / 150 < 1 ? M.crema : M.pelo);
  P.push(bola(mover(cad, 0, 2, 0), 12.5, 12, 11.5, pecho, 1, 1), bola(mover(cad, 0, 10, .5), 9.5, 9, 8.5, (x, y, z) => (z > 2.5 && Math.abs(x) < 6 ? M.crema : M.pelo), 1, 1));

  const planta = (x, y, z) => (z > .6                             // almohadillas por debajo, dedos por arriba
    ? ((x * x) / 9 + ((y - 7) ** 2) / 20 < 1 || (y > 14 && y < 18 && Math.abs(Math.abs(x) - 2.6) < 1.2) ? M.rosa : M.crema)
    : y > 16 && Math.abs(Math.abs(x) - 1.7) < .5 ? M.noche : M.crema);
  // Patas de saltador: muslo gordo, caña fina y pie larguísimo
  for (const [s, pie] of [[-1, p.pieI], [1, p.pieD]]) {
    const parte = s < 0 ? 2 : 3, a = punto(cad, s * 8, -1, -1), t = girar(mover(r, s * (9.5 + pie[3]), 3.4 + pie[1], pie[0] - 2), pie[2], s * 10);
    const tob = punto(t, 0, 2, -3), med = [(a[0] + tob[0]) / 2, (a[1] + tob[1]) / 2, (a[2] + tob[2]) / 2], d = largo(a, tob), sob = Math.sqrt(Math.max(0, 17 * 17 * tam * tam - d * d)) / 2;
    const del = punto(r, s * 2, 0, 10).map((v, i) => v - punto(r, 0, 0, 0)[i]), ld = Math.hypot(...del), rod = med.map((v, i) => v + del[i] / ld * sob);
    P.push(barra(apuntar(a, rod), largo(a, rod), 7 * tam, 5 * tam, M.pelo, 2, parte), barra(apuntar(rod, tob), largo(rod, tob), 4 * tam, 2.5 * tam, M.pelo, 2, parte));
    P.push(barra(girar(mover(t, 0, 0, -5), 90), 17, 3.6, 5.2, planta, 3, parte, .72));
  }

  // Cola: látigo fino con borla blanca y negra
  let c = girar(mover(cad, 0, -5, -8), -p.cola[0], p.cola[2]);
  for (let i = 0; i < 8; i++) { P.push(barra(c, 6, 1.9, 1.7, M.pelo, 0, 4)); c = girar(mover(c, 0, 5.6, 0), p.cola[1] * (i < 4 ? 1.4 : -1.2)); }
  P.push(bola(mover(c, 0, 2, 0), 4.2, 6.5, 4.2, M.noche, 1, 4), bola(mover(c, 0, 8, 0), 3.2, 5, 3.2, M.crema, 2, 4));

  // Brazos cortos
  for (const [s, b] of [[-1, p.brazoI], [1, p.brazoD]]) {
    let h = girar(girar(mover(cad, s * 9.5, 12, 2.5), -b[0]), 0, 0, s * b[1]); h = girar(h, 180);
    const parte = s < 0 ? 5 : 6, mas = b[4] || 0; P.push(barra(h, 9 + mas, 3.5, 2.9, M.pelo, 3, parte)); h = girar(girar(mover(h, 0, 9 + mas, 0), b[2]), 0, 0, -s * (b[3] || 0));
    P.push(barra(h, 7.5 + mas, 2.9, 2.7, M.pelo, 3, parte), bola(mover(h, 0, 9.8 + mas, 0), 4.6, 4.7, 4, M.crema, 4, parte));
  }

  // Bufanda: vuelta al cuello y dos colas de tela que siguen al viento con retraso
  P.push(bola(mover(cad, 0, 16, .8), 12.6, 4.6, 11.2, M.bufanda, 4, 7), bola(mover(cad, 0, 19, .5), 11, 3.4, 10, M.bufanda, 4, 8));
  for (const s of [-1, 1]) {
    let q = punto(cad, s < 0 ? -4 : 5, 16, -9); const n = s < 0 ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const o = p.onda * (.5 + i * .28), f = p.fase - i * .75 + (s > 0 ? 1.1 : 0);
      const d = [p.viento[0] + Math.cos(f) * o * .35 + (s > 0 ? .1 : 0), p.viento[1] + Math.sin(f) * o - i * .05 + (s > 0 ? -.22 : 0), p.viento[2] + Math.cos(f * .8) * o * .6], l = Math.hypot(...d) || 1;
      const w = q.map((v, e) => v + d[e] / l * 6.2 * tam); if (w[1] < 2) w[1] = 2;
      const raya = i === n - 2 || i === n - 4;
      P.push(barra(apuntar(q, w, [.25, .5, .85]), largo(q, w), (4.4 + i * .16) * tam, (4.5 + i * .16) * tam, raya ? M.raya : M.bufanda, 3, 9 + (s > 0 ? 1 : 0), .4)); q = w;
    }
  }

  // Cabeza: más grande que el cuerpo
  const cab = girar(mover(cad, 0, 19, 1), ...p.cab), K = 20;
  P.push(bola(mover(cab, 0, 13, 1), 19, 15.5, 15.5, (x, y, z) => (z > 4 && y < -3.5 - Math.abs(x) * .12 && y > -20 ? M.crema : M.pelo), 5, K));
  P.push(bola(mover(cab, -8.5, 6.5, 9.5), 9 + p.moflete, 7, 7 , M.crema, 6, K), bola(mover(cab, 8.5, 6.5, 9.5), 9 + p.moflete, 7, 7, M.crema, 6, K));
  P.push(bola(mover(cab, 0, 7.5, 14), 6.5, 5, 6.2, (x, y, z) => (z > 1 && Math.abs(x) < 5.4 && Math.abs(y + 3.1 - x * x * .11) < .62 ? M.boca : M.crema), 7, K));
  if (p.boca > .02) P.push(bola(mover(cab, 0, 2.6, 15.5), 3.6 + p.boca, 4.4 * p.boca, 4.2, (x, y) => (y < -1.4 * p.boca ? M.rosa : M.boca), 9, K));
  P.push(bola(mover(cab, 0, 11, 20), 3.2, 2.4, 2.2, M.rosa, 10, K + 1));
  for (const s of [-1, 1]) {
    const o = girar(mover(cab, s * 10.2, 13.2, 11.4), -4, s * 24), ab = lim(p.ojo);
    const pinta = (x, y) => {
      const cae = ab > .95 ? 9 : -7.4 + 13.4 * ab; if (y > cae) return y - cae < 1.5 ? M.noche : M.pelo;             // párpado con su raya de pestañas
      if ((x * x) / 43 + (y * y) / 57 > .86) return M.cuero;                                             // cerco que separa el ojo de la mejilla
      const px = x + s * .9 - p.mira[0] * 2.2, py = y - .2 - p.mira[1] * 2.4, d = (px * px) / 17 + (py * py) / 29;
      if (((px + 1.3) ** 2) / 2.9 + ((py - 1.9) ** 2) / 3.6 < 1 || (px > 1 && px < 2.6 && py > -2.9 && py < -1.3)) return M.brillo;
      return d < .74 ? (py < -2.5 ? M.iris : M.pupila) : d < 1.05 ? M.pupila : M.ojo;
    };
    P.push(bola(o, 6.6, 7.6, 5.4, pinta, 8, K + 2 + (s > 0 ? 1 : 0)));
    P.push(barra(girar(mover(cab, s * 6.5, 23.2, 13), 0, 0, s * (-90 + p.ceja)), 7, 1.2, 1, M.noche, 9, K + 6));
    P.push(barra(girar(mover(cab, s * 13, 8, 13.5), -20, 0, s * -74), 13, .62, .5, M.noche, 2, 30), barra(girar(mover(cab, s * 13, 6, 13.5), -20, 0, s * -92), 13, .62, .5, M.noche, 2, 30));
    // Gafas de aviador en la frente
    const g = girar(mover(cab, s * 7, 26, 8), -48, s * 14);
    P.push(bola(g, 6.6, 5.6, 3.4, (x, y) => (x * x / 26 + y * y / 18 < 1 ? (x + y > 2.4 && x + y < 4.6 ? M.brillo : M.cristal) : M.cuero), 9, K + 4));
    // Orejas: cuatro tramos que se doblan hacia la punta
    const [atras, dobla] = s < 0 ? p.orejaI : p.orejaD; let e = girar(girar(mover(cab, s * 10, 24, -3), atras), 0, 0, -s * p.abre); e = girar(e, 0, s * 12);
    const R = [4.6, 7.6, 8.4, 6.6, 2.6], dentro = (r) => (x, y, z) => (z > .3 && Math.abs(x) < r * .62 ? M.rosa : M.pelo);
    for (let i = 0; i < 4; i++) { P.push(barra(e, 9, R[i], R[i + 1], i === 3 ? (x, y, z) => (y > 5 ? M.noche : dentro(4.6)(x, y, z)) : dentro(R[i] * .5 + R[i + 1] * .5), 4, 15 + (s > 0 ? 1 : 0), .36)); e = girar(mover(e, 0, 8.6, 0), dobla, 0, -s * 2.5); }
  }
  const cinta = mover(cab, 0, 23, 0); P.push(bola(girar(cinta, 8), 15, 2, 14, M.cuero, 6, K + 5));
  return P;
}

const taller = new Rejilla(156, 156, 130, 30);
export const TALLER = { an: 156, al: 156, suelo: 30 };
export const esculpeJerbo = (pose, tam) => taller.esculpe(jerbo(pose, tam));

// ---------- Carrera: ocho dibujos por ciclo, como en una hoja de juego de la época ----------
const paso8 = (f) => {                                          // recorrido de un pie: apoya, empuja, recoge y adelanta
  const T = [[16, 0, 8], [6, 0, 0], [-6, 0, 0], [-17, 3, 34], [-21, 12, 66], [-8, 15, 40], [8, 13, 8], [19, 6, -16]]; return T[((f % 8) + 8) % 8];
};
export function carrera(f, extra = {}) {
  const a = paso8(f), b = paso8(f + 4), sube = [0, -2, 0, 4, 6, 3, 0, 0][f % 4 + (f % 4 > 3 ? 4 : 0)] , bot = [-3, -4, 1, 5][f % 4], s = Math.sin(f / 8 * Math.PI * 2);
  return { gira: [0, 58, 0], cadera: 1 + bot, inclina: 20, cab: [-14 - bot * .8, -10, 0], pieI: [...a, 0], pieD: [...b, 0],
    brazoI: [-55 * s + 10, 16, 70], brazoD: [55 * s + 10, 16, 70], orejaI: [-44 - bot * 2.2, -9 - bot * 1.6], orejaD: [-38 - bot * 2.6, -8 - bot * 1.8], abre: 14,
    cola: [64 + bot * 2, 10 + bot, 0], ceja: 12, viento: [-1, .10, -.12], onda: .34, fase: -f / 8 * Math.PI * 2, mira: [.4, 0], ...extra };
}
