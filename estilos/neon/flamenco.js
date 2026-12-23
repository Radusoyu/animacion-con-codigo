// El flamenco, dibujado con tubos. Mira hacia +x, con el centro del cuerpo en (0,0,0).
// flamenco(postura) devuelve una lista de tubos: { nombre, color, r, pts, negro }.
import { curva, mezcla } from './utiles.js';

const CUELLO_S = [[.36, .02], [.62, .16], [.70, .44], [.52, .72], [.36, .98], [.44, 1.25], [.66, 1.30]];
const CUELLO_VUELO = [[.36, .04], [.62, .14], [.86, .30], [1.04, .52], [1.20, .74], [1.38, .90], [1.60, .90]];
const ANCHO = [.20, .135, .095, .078, .070, .078, .105];
const PLUMAS = 9;

export const POSE_BASE = {
  estirado: 0,                 // 0 cuello en S, 1 cuello de vuelo
  cabeceo: 0,                  // baja o sube el cuello entero
  ala: 1.2, punta: 0,          // ángulo del ala (radianes sobre la horizontal) y retraso de la punta
  torsion: 0,                  // gira la pala del ala: 0 plumas hacia atrás, 1 plumas colgando (se ve entera de frente)
  abierta: 1,                  // 0 plegada, 1 desplegada
  pata1: [-1.571, -1.571], pata2: [-.95, -2.9],   // ángulos de los dos huesos de cada pata
};

export function flamenco(p0) {
  const p = { ...POSE_BASE, ...p0 }, T = [];
  const pon = (nombre, color, pts, n, r = .021, extra = {}) => T.push({ nombre, color, r, pts: curva(pts, n, extra.cerrado), ...extra });

  // Cuello: una línea central y dos tubos paralelos que se funden con el cuerpo.
  const c = CUELLO_S.map((a, i) => { const b = CUELLO_VUELO[i], g = p.cabeceo * i / 6;
    const x = mezcla(a[0], b[0], p.estirado) - .36, y = mezcla(a[1], b[1], p.estirado) - .02;
    return [.36 + x * Math.cos(g) - y * Math.sin(g), .02 + x * Math.sin(g) + y * Math.cos(g), 0]; });
  const lado = (s) => c.map((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(6, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [q[0] - s * (b[1] - a[1]) / l * ANCHO[i], q[1] + s * (b[0] - a[0]) / l * ANCHO[i], 0]; });
  const atras = lado(1).reverse(), alante = lado(-1).reverse();
  const h = c[6], d = Math.atan2(h[1] - c[5][1], h[0] - c[5][0]) * .55 - .12;
  const cab = (x, y, z = 0) => [h[0] + x * Math.cos(d) - y * Math.sin(d), h[1] + x * Math.sin(d) + y * Math.cos(d), z];
  pon('lomo', 'coral', [cab(.13, .055), ...atras.slice(0, 6), [.06, .335, 0], [-.30, .31, 0], [-.62, .15, 0], [-.90, -.05, 0]], 90, .026);
  pon('pecho', 'coral', [cab(.10, -.075), ...alante.slice(0, 6), [.44, -.16, 0], [.20, -.33, 0], [-.14, -.37, 0], [-.50, -.25, 0], [-.88, -.09, 0]], 90, .026);
  pon('pico', 'crema', [cab(.15, .055), cab(.25, .035), cab(.335, -.045), cab(.345, -.17), cab(.315, -.205), cab(.275, -.15), cab(.215, -.085), cab(.13, -.075)], 40, .021, { negro: [.40, .66] });
  pon('ojo', 'turquesa', Array.from({ length: 8 }, (_, i) => cab(.03 + .026 * Math.cos(i * .785), .015 + .026 * Math.sin(i * .785))), 18, .012, { cerrado: true });

  // Costillas y cola: dan volumen al cuerpo cuando gira.
  [[.17, .30, -.30], [-.12, .30, -.34], [-.42, .22, -.26]].forEach(([x, arriba, abajo], i) => {
    for (const s of [1, -1]) pon('costilla', 'ambar', [[x + .03, arriba, s * .03], [x + .09, arriba * .45, s * (.21 - .04 * i)], [x + .09, abajo * .4, s * (.21 - .04 * i)], [x + .02, abajo, s * .03]], 18, .013);
  });
  [.14, 0, -.13].forEach((y, i) => pon('cola', 'ambar', [[-.70, -.02 + y * .4, 0], [-.92, .02 + y, (i - 1) * .05], [-1.13, -.07 + y * 1.9, (i - 1) * .09]], 14, .017));

  // Alas: un brazo y plumas en forma de U que se abren en abanico.
  const ab = mezcla(.42, 1, p.abierta);
  for (const s of [1, -1]) {
    const enAla = (e, a) => { const f = p.ala + p.punta * e * e, g = p.torsion * mezcla(.6, 1, e), alto = a * Math.sin(g);
      return [a * Math.cos(g), .23 + e * Math.sin(f) + alto * Math.cos(f), s * (.07 + e * Math.cos(f) - alto * Math.sin(f))]; };
    const brazo = [[0, .22], [.26 * ab, .05], [.60 * ab, .26], [.98 * ab, .20]];
    pon('brazo', 'coral', brazo.map((q) => enAla(...q)), 30, .026, { ala: s });
    const br = curva(brazo.map((q) => [...q, 0]), PLUMAS * 2);
    for (let i = 0; i < PLUMAS; i++) {
      const k = i / (PLUMAS - 1), b = br[i * 2], ang = mezcla(-.12, 1.36, k ** .9) * mezcla(.25, 1, p.abierta), largo = mezcla(.50, .92, Math.sin(k * 2.0) ** 1.2);
      const dir = [Math.sin(ang), -Math.cos(ang)], nor = [dir[1], -dir[0]];
      const pt = (l, w) => enAla(b[0] + dir[0] * l + nor[0] * w - k * .10 * l * l, b[1] + dir[1] * l + nor[1] * w);
      const w = .042 * mezcla(.6, 1, p.abierta);
      pon('pluma', 'coral', [pt(.05, -w * .5), pt(largo * .45, -w * 1.15), pt(largo * .86, -w), pt(largo, 0), pt(largo * .86, w), pt(largo * .45, w * 1.15), pt(.05, w * .5)], 34, .0165, { ala: s });
      if (i % 2 === 0 || i > 5) pon('plumilla', 'ambar', [pt(.10, 0), pt(largo * .32, 0), pt(largo * .58, 0)], 10, .013, { ala: s });
    }
  }

  // Patas: dos huesos, articulación y pie palmeado.
  [[p.pata1, .075], [p.pata2, -.075]].forEach(([[a, b], z], i) => {
    const cad = [-.04, -.33], ro = [cad[0] + .60 * Math.cos(a), cad[1] + .60 * Math.sin(a)], pie = [ro[0] + .68 * Math.cos(b), ro[1] + .68 * Math.sin(b)];
    const dob = b + 1.571, F = (l, m, zz) => [pie[0] + l * Math.cos(dob) - m * Math.sin(dob), pie[1] + l * Math.sin(dob) + m * Math.cos(dob), z + zz];
    const med = (u, v, k) => [mezcla(u[0], v[0], k), mezcla(u[1], v[1], k), z];
    pon('pata' + i, 'coral', [[...cad, z], med(cad, ro, .5), med(cad, ro, .93), med(ro, pie, .07), med(ro, pie, .5), [...pie, z]], 44, .021);
    pon('pata' + i, 'ambar', [F(0, .01, 0), F(.17, 0, .10), F(.15, 0, .03), F(.21, 0, 0), F(.15, 0, -.03), F(.17, 0, -.10), F(0, .01, 0)], 26, .014);
  });
  return T;
}
