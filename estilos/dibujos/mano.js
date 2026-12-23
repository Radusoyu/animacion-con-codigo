// Manos: palma, cuatro dedos y pulgar con falanges que se doblan en profundidad.
// Cada dedo: [inclinación lateral, doblez 1, doblez 2, doblez 3] en grados. 0 = estirado hacia arriba; 90 = apunta a cámara; 180 = plegado.
import { forma, tubo, trazo, contorno, ruta, suaviza } from './trazo.js';
import { mezcla } from './utiles.js';
export const GESTO = {     //  índice             corazón            anular             meñique            pulgar
  abierta: [[-13, 6, 8, 8], [-2, 0, 6, 6], [9, 4, 8, 8], [22, 8, 10, 10], [-58, 0, 10, 0]],
  suelta: [[-9, 12, 18, 14], [-1, 16, 22, 16], [6, 20, 24, 18], [14, 24, 26, 18], [-42, 0, 20, 0]],
  senala: [[-3, 0, 4, 4], [2, 92, 70, 25], [6, 96, 70, 25], [10, 98, 70, 25], [-10, 0, 55, 1]],
  pinza: [[-10, 14, 20, 18], [-15, 36, 44, 20], [4, 84, 66, 22], [9, 92, 68, 22], [-24, 0, -34, 0]],
  chasquido: [[-7, 4, 8, 8], [0, 98, 74, 25], [5, 98, 72, 25], [10, 98, 70, 25], [-62, 0, 14, 0]],
  puno: [[-3, 94, 74, 25], [1, 96, 74, 25], [5, 97, 72, 25], [9, 98, 70, 25], [-6, 0, 62, 1]],
  victoria: [[-15, 0, 4, 4], [10, 0, 4, 4], [5, 96, 72, 25], [9, 98, 70, 25], [6, 0, 58, 1]],
};
export const entreGestos = (a, b, k) => a.map((d, i) => d.map((v, j) => mezcla(v, b[i][j], k)));
const BASE = [[-43, -112, 33, 112], [-14, -127, 34, 124], [17, -125, 32, 114], [45, -106, 28, 88]], G = Math.PI / 180;

export function mano(g, { x, y, ang, esc = 1, espejo = 1, gesto, dorso = false }, piel) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(esc * espejo, esc);
  const op = { c: piel.c, s: piel.s, l: piel.l, sombra: 11, borde: 4, grosor: 6 };
  const dedos = BASE.map(([bx, by, w, largo], i) => { const [lat, a, b, c] = gesto[i], fal = [[a, .44], [a + b, .32], [a + b + c, .24]]; let px = bx, py = by, prof = 0; const eje = [[px, py]];
    for (const [d, f] of fal) { const l = largo * f * Math.cos(d * G); prof += largo * f * Math.sin(d * G); px += Math.sin(lat * G) * l; py -= Math.cos(lat * G) * l; eje.push([px, py]); }
    return { eje, w: w * (1 + prof / 900), plegado: a > 62, lat, a }; });
  const pinta = (d) => { const e = d.eje, k = d.w;
    if (d.plegado) { const b = e[0], n = e[1], p = e[3], alto = Math.max(34, Math.abs(p[1] - n[1]) + k * .9), cx = (b[0] + n[0]) / 2, y0 = Math.min(b[1], n[1]) - 10; forma(g, suaviza([[cx - k * .5, y0 + 8], [cx - k * .22, y0 - 5], [cx + k * .22, y0 - 5], [cx + k * .5, y0 + 8], [cx + k * .53, y0 + alto * .7], [cx + k * .3, y0 + alto], [cx - k * .3, y0 + alto], [cx - k * .53, y0 + alto * .7]]), op); trazo(g, [[cx - k * .32, y0 + alto * .52], [cx, y0 + alto * .56], [cx + k * .32, y0 + alto * .52]], 3.4, piel.p); return; }
    const p = tubo(e, [k * 1.02, k * .98, k * 1.0, k * .86], 6, true), f = e[3], q = e[2], l = Math.hypot(f[0] - q[0], f[1] - q[1]) || 1, ux = (f[0] - q[0]) / l, uy = (f[1] - q[1]) / l;
    forma(g, p, op);
    if (dorso) { g.save(); g.translate(f[0], f[1]); g.rotate(Math.atan2(ux, -uy)); g.fillStyle = piel.una; g.beginPath(); g.ellipse(0, -3, k * .27, k * .36, 0, 0, 7); g.fill(); g.restore(); }
    else trazo(g, [[e[1][0] - k * .3, e[1][1] + 2], [e[1][0], e[1][1] + 5], [e[1][0] + k * .3, e[1][1] + 1]], 3, piel.p); };
  dedos.filter((d) => !d.plegado).reverse().forEach(pinta);
  const palma = suaviza([[-33, 26], [-40, -8], [-55, -48], [-60, -92], [-52, -119], [-14, -131], [22, -129], [54, -112], [59, -78], [49, -30], [36, 4], [34, 26]], true, 7);
  forma(g, palma, { ...op, linea: false, sombra: 14 });
  const lado = (a, b) => contorno(g, suaviza(a.concat(b), false, 7), { grosor: 6, cerrada: false });
  lado([[-33, 26], [-40, -8], [-55, -48]], [[-60, -92], [-59, -112]]); lado([[60, -108]], [[59, -78], [49, -30], [36, 4], [34, 26]]);
  if (!dorso && !dedos[1].plegado) { trazo(g, [[-52, -82], [-20, -76], [18, -86], [34, -98]], 3.4, piel.p); trazo(g, [[-46, -66], [-14, -52], [2, -20]], 3.6, piel.p); }
  dedos.filter((d) => d.plegado).reverse().forEach(pinta);
  // Pulgar: nace del lateral de la palma; en puño cruza por delante.
  const [ta, , tb, cruza] = gesto[4], bx = -34, by = -36, l1 = 66, l2 = 54, a1 = ta * G, a2 = (ta + tb) * G, n = [bx + Math.sin(a1) * l1, by - Math.cos(a1) * l1], f = [n[0] + Math.sin(a2) * l2, n[1] - Math.cos(a2) * l2];
  const t = tubo([[bx + 6, by + 16], [bx, by], n, f], [50, 43, 37, 31], 6, true); forma(g, t, op);
  g.save(); g.fillStyle = piel.c; g.beginPath(); g.ellipse(bx + 14, by + 22, 30, 25, .5, 0, 7); g.fill(); g.restore();
  if (cruza < .5) trazo(g, [[bx + 26, by - 26], [bx + 32, by + 2], [bx + 20, by + 28]], 4, piel.p);
  g.restore();
}
