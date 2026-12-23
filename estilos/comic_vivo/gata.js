// La gata: esqueleto, poses clave, galope y capa. Todo en unidades de "tronco" (de cadera a hombros = 1).
// Ejes: x hacia delante, y hacia arriba, z hacia su costado derecho.
import { rad, mezcla, paso, curva } from './util.js';

// Ángulos en grados medidos desde "colgando hacia abajo"; positivo = hacia delante.
// del = [brazo, antebrazo, mano, apertura]   tras = [muslo, pierna, metatarso, pie, apertura]
export const POSES = {
  firme:    { lomo: 6, cuerpo: 0, cuello: 48, cabeza: [0, 0, 0], delI: [-22, 6, 80, 4], delD: [-18, 2, 80, 4], trasI: [32, -38, 6, 88, 5], trasD: [26, -40, 4, 88, 5], cola: [150, -60, 14] },
  agachada: { lomo: 26, cuerpo: -4, cuello: 22, cabeza: [6, 0, 0], delI: [-62, 40, 88, 12], delD: [-58, 34, 88, 12], trasI: [92, -58, 48, 90, 14], trasD: [86, -60, 46, 90, 14], cola: [172, -44, 26] },
  salto:    { lomo: -14, cuerpo: 18, cuello: 26, cabeza: [6, 0, 0], delI: [74, 96, 108, 6], delD: [58, 62, 70, 8], trasI: [-46, -66, -62, -30, 6], trasD: [-30, -78, -58, -40, 8], cola: [184, -30, 24] },
  recogida: { lomo: 34, cuerpo: 0, cuello: 20, cabeza: [0, 0, 0], delI: [22, -84, -60, 10], delD: [40, -52, -30, 10], trasI: [88, -34, 40, 70, 12], trasD: [74, -48, 34, 60, 12], cola: [150, -90, 30] },
  picado:   { lomo: 8, cuerpo: -34, cuello: 24, cabeza: [14, 0, 0], delI: [58, 42, 60, 8], delD: [72, 58, 74, 8], trasI: [-10, -78, -30, -20, 10], trasD: [14, -86, -20, -10, 10], cola: [140, -50, 30] },
  aterriza: { lomo: 24, cuerpo: -16, cuello: 34, cabeza: [4, 0, 0], delI: [-34, 34, 86, 12], delD: [-16, 40, 86, 12], trasI: [78, -52, 34, 84, 12], trasD: [64, -58, 30, 84, 12], cola: [130, -40, 30] },
  alAcecho: { lomo: 18, cuerpo: 6, cuello: 42, cabeza: [4, 0, 0], delI: [-30, 14, 84, 7], delD: [-20, 8, 84, 7], trasI: [84, -58, 36, 88, 14], trasD: [80, -60, 34, 88, 14], cola: [156, -84, 20] },
  // hacia la cámara: garras por delante, patas traseras muy atrás
  embiste:  { lomo: -8, cuerpo: 6, cuello: 24, cabeza: [2, 0, 0], delI: [66, 84, 112, 34], delD: [44, 58, 96, 30], trasI: [-40, -78, -70, -30, 22], trasD: [-34, -84, -66, -30, 22], cola: [168, -40, 30] },
  // plano final: manos plantadas y abiertas, grupa alta detrás
  heroina:  { lomo: 20, cuerpo: -11, cuello: 46, cabeza: [5, 0, 0], delI: [-44, 44, 90, 40], delD: [-14, 40, 92, 44], trasI: [66, -44, 24, 86, 56], trasD: [58, -46, 22, 86, 56], cola: [200, -66, 20], lado: 1.35 },
};
const plana = (p) => [p.lomo, p.cuerpo, p.cuello, ...p.cabeza, ...p.delI, ...p.delD, ...p.trasI, ...p.trasD, ...p.cola, p.lado ?? 0];
const P = Object.fromEntries(Object.entries(POSES).map(([k, v]) => [k, plana(v)]));
export const pose = (n) => P[n];
export const mezclaPose = (a, b, k) => a.map((x, i) => mezcla(x, b[i], k));

// ---- Galope: cada pata recorre su ciclo; delanteras y traseras van a contratiempo -----------------------------
const CICLO_DEL = [[0, [66, 82, 98]], [.15, [38, 32, 84]], [.33, [-16, -12, 62]], [.5, [-52, -58, -20]], [.68, [-12, -98, -110]], [.85, [48, -4, -10]]];
const CICLO_TRAS = [[0, [76, 18, 36, 98]], [.2, [26, -30, 14, 90]], [.4, [-34, -58, -42, 24]], [.55, [-46, -82, -92, -70]], [.74, [22, -88, -24, -40]], [.89, [80, -22, 46, 70]]];
function ciclo(tabla, f) {
  f -= Math.floor(f); const n = tabla.length;
  return tabla[0][1].map((_, j) => curva([...[-2, -1].map((q) => [tabla[n + q][0] - 1, tabla[n + q][1][j]]), ...tabla.map(([a, v]) => [a, v[j]]), [1, tabla[0][1][j]], [1 + tabla[1][0], tabla[1][1][j]]], f));
}
export function galope(f) {
  const w = Math.cos(2 * Math.PI * f);
  return [10 + 24 * w, -3 + 7 * Math.sin(2 * Math.PI * f), 27 - 7 * w, 4 * w, 0, 0,
    ...ciclo(CICLO_DEL, f + .5), 4, ...ciclo(CICLO_DEL, f + .39), 4,
    ...ciclo(CICLO_TRAS, f), 5, ...ciclo(CICLO_TRAS, f - .1), 5,
    176 - 14 * w, -26, 26, 0];
}

// ---- Esqueleto: de ángulos a conos redondeados [ax,ay,az,ra, bx,by,bz,rb] -------------------------------------
const mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const colgar = (o, largo, g, ab, s) => { const a = rad(g), b = rad(ab) * s, c = Math.cos(a); return [o[0] + largo * Math.sin(a), o[1] - largo * c * Math.cos(b), o[2] + largo * Math.sin(b) * (Math.abs(c) * .5 + .5)]; };
export function esqueleto(v, t) {
  const [lomo, cuerpo, cuello, hp, hy, hr] = v, L = rad(lomo), C = rad(cuerpo);
  const gira = ([x, y, z]) => [x * Math.cos(C) - y * Math.sin(C), x * Math.sin(C) + y * Math.cos(C), z];
  const pelvis = gira([-.5 * Math.cos(L), -.5 * Math.sin(L), 0]), medio = gira([0, .03, 0]), pecho = gira([.46 * Math.cos(L), -.46 * Math.sin(L), 0]);
  const n = rad(cuello), nuca = [pecho[0] + .27 * Math.cos(n), pecho[1] + .27 * Math.sin(n) + .02, 0];
  const cabeza = [nuca[0] + .16 * Math.cos(n * .7), nuca[1] + .16 * Math.sin(n * .7) + .03, 0];
  const conos = [], mete = (a, ra, b, rb) => conos.push([...a, ra, ...b, rb]);
  mete(pelvis, .165, medio, .165); mete(medio, .17, pecho, .215); mete(mas(pecho, gira([-.02, -.07, 0])), .19, mas(pecho, gira([.13, -.03, 0])), .15); mete(mas(pecho, [.04, .04, 0]), .17, nuca, .135);
  const patas = [];
  for (const [i, s] of [[6, -1], [10, 1]]) {                         // delanteras
    const h = mas(pecho, gira([.05, -.06, .125 * s])), codo = colgar(h, .3, v[i] + cuerpo, v[i + 3], s), mun = colgar(codo, .33, v[i + 1] + cuerpo * .4, v[i + 3] * .5, s);
    const mano = colgar(mun, .115, v[i + 2], v[i + 3] * .3, s);
    mete(h, .125, codo, .078); mete(codo, .078, mun, .05); mete(mun, .052, mano, .062);
    dedos(mun, mano, s); patas.push(mano);
  }
  for (const [i, s] of [[14, -1], [19, 1]]) {                        // traseras
    const h = mas(pelvis, gira([.03, -.03, .1 * s])), rod = colgar(h, .35, v[i] + cuerpo, v[i + 4], s), cor = colgar(rod, .35, v[i + 1] + cuerpo * .5, v[i + 4] * .3, s);
    const met = colgar(cor, .23, v[i + 2], v[i + 4] * .3, s), pie = colgar(met, .11, v[i + 3], 0, s);
    mete(h, .16, rod, .09); mete(rod, .092, cor, .046); mete(cor, .044, met, .048); mete(met, .048, pie, .056); mete(pie, .05, mas(pie, [.03, 0, .02 * s]), .045); patas.push(pie);
  }
  function dedos(a, b, s) {                                           // dos dedos que marcan la mano
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(...d), u = d.map((x) => x / m);
    mete(mas(mas(b, u, .03), [0, -.012, .026]), .04, mas(mas(b, u, .052), [0, -.02, .028]), .036);
    mete(mas(mas(b, u, .03), [0, -.012, -.026]), .04, mas(mas(b, u, .052), [0, -.02, -.028]), .036);
  }
  let q = mas(pelvis, gira([-.1, .06, 0])), ang = v[24] + cuerpo; const colaPts = [q];
  for (let k = 0; k < 8; k++) {
    const a = rad(ang + v[25] * (k / 7) ** 1.3 * 1.6 + v[26] * (k / 7) * Math.sin(t * 9 - k * .75)), sg = mas(q, [.125 * Math.cos(a), .125 * Math.sin(a), .05 * Math.sin(t * 6 - k * .6) * k / 7 - v[27] * .19 * Math.cos(k * .27)]);
    mete(q, .05 - .002 * k, sg, .048 - .0022 * k); q = sg; colaPts.push(q);
  }
  // matriz de la cabeza (filas = ejes locales)
  const [a, b, c] = [rad(hp), rad(hy), rad(hr)], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  const ex = [ca * cb, -sa, ca * sb], ey0 = [sa * cb, ca, sa * sb], ez0 = [-sb, 0, cb];
  const ey = ey0.map((x, i) => x * cc + ez0[i] * sc), ez = ez0.map((x, i) => x * cc - ey0[i] * sc);
  return { conos, cabeza, ejes: [ex, ey, ez], pelvis, medio, pecho, nuca, patas, bajo: Math.min(...patas.map((p) => p[1])) - .06 };
}

// ---- Capa: una malla que nace en el cuello y viaja en ondas ---------------------------------------------------
export const CU = 72, CV = 80;
export function capa(e, c, t) {
  const pos = new Float32Array((CU + 1) * (CV + 1) * 3), O = mas(e.nuca, mas(e.pecho, e.nuca, -1), .62);
  let p = [O[0] - .05, O[1] + .1, 0]; const R = rad(c.alabeo), h = c.largo / CV;
  for (let j = 0; j <= CV; j++) {
    const v = j / CV, a = rad(c.dir + c.riza * v * v + c.onda * v ** .8 * Math.sin(6.283 * (c.vueltas * v - c.ritmo * t) + c.fase));
    const T = [Math.cos(a), Math.sin(a), 0], N = [-T[1], T[0], 0];
    if (j) p = mas(mas(p, T, h), [0, 0, 1], h * c.lado * v);
    const al = R * paso(0, .35, v), A = [N[0] * Math.sin(al), N[1] * Math.sin(al), Math.cos(al)], B = [N[0] * Math.cos(al), N[1] * Math.cos(al), -Math.sin(al)];
    const ancho = .13 + c.ancho * v ** .8, pl = c.pliegue * v ** .85, k = paso(0, .2, v);
    for (let i = 0; i <= CU; i++) {
      const u = (i / CU) * 2 - 1, w = u * 2.35, vu = 1 - .13 * v * v * u * u;
      const f = Math.cos(u * 8.6 + 2.2 * Math.sin(v * 3 - t * 7) + c.fase) + .45 * Math.cos(u * 15 - t * 9 + v * 4) * v;
      const q = mas(mas(p, A, u * ancho), B, pl * f - c.cuenco * u * u * v), r = mas(O, [Math.cos(w) * -.075 - .0, Math.cos(w) * .15, Math.sin(w) * .185]);
      const o = 3 * (j * (CU + 1) + i);
      for (let m = 0; m < 3; m++) pos[o + m] = mezcla(r[m], q[m] * vu + p[m] * (1 - vu), k);
    }
  }
  // la tela no puede meterse en el cuerpo: se empuja fuera de cada hueso, siempre hacia arriba y hacia fuera
  for (let q = 2 * (CU + 1) * 3; q < pos.length; q += 3) for (let vuelta = 0; vuelta < 2; vuelta++) for (const n of [0, 1, 2, 14, 19, 15, 20]) {
    const [ax, ay, az, ra, bx, by, bz, rb] = e.conos[n], d = [bx - ax, by - ay, bz - az], w = [pos[q] - ax, pos[q + 1] - ay, pos[q + 2] - az];
    const h = Math.min(1, Math.max(0, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))), r = w.map((x, i) => x - d[i] * h), l = Math.hypot(...r) || 1e-4, R0 = mezcla(ra, rb, h) + .045;
    if (l < R0) { const k = (R0 - l) / l; pos[q] += r[0] * k * .4; pos[q + 1] += r[1] * k; pos[q + 2] += r[2] * k; }
  }
  return pos;
}
