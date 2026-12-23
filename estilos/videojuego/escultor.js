// El taller de cubitos. Un personaje es una lista de piezas (elipsoides y cápsulas); aquí se convierten
// en una rejilla de cubos. De esa MISMA rejilla sale el dibujo plano del juego (mirada de frente)
// y la malla con volumen que cae en la habitación. Por eso al salir de la tele cuadra píxel a píxel.
import { inversa, lim } from './utiles.js';

// ---------- Paleta: cada material es una rampa [luz, base, sombra, oscuro, línea] ----------
export const TINTAS = {
  pelo: ['#ffd27a', '#f2a03f', '#cf6a33', '#94402f', '#4c1c33'],
  crema: ['#fff8e0', '#fae5b9', '#e3b48c', '#ad7468', '#5a2a44'],
  rosa: ['#ffb49c', '#f0807a', '#c95468', '#8d3355', '#4c1c33'],
  bufanda: ['#ff7058', '#e62f45', '#ad1c46', '#72133e', '#3a0c2b'],
  raya: ['#fff3d0', '#ffd98c', '#dc9a62', '#9c5a54', '#3a0c2b'],
  noche: ['#6d4470', '#45264f', '#321a3e', '#25122f', '#1c0c24'],
  ojo: ['#fffef2', '#fff8e4', '#ead9c8', '#a98a94', '#2a1130'],
  pupila: ['#2f1636', '#2a1130', '#2a1130', '#1c0c24', '#1c0c24'],
  iris: ['#a34c3c', '#8a3c3a', '#6d2c38', '#4c1c33', '#2a1130'],
  brillo: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'],
  cuero: ['#c98352', '#94553c', '#6c3636', '#4a2233', '#2a1130'],
  cristal: ['#c8fff0', '#4fd6c2', '#279c9c', '#1a6a78', '#123c4c'],
  coraza: ['#ff9cb0', '#d5508c', '#97307a', '#5f1f60', '#2c1036'],
  panza: ['#ffd9c0', '#f3a5a0', '#cc6a8a', '#8a3a72', '#2c1036'],
  loza: ['#fffef0', '#ecf1de', '#b5d2ca', '#6d9ca6', '#26405a'],
  filete: ['#4fc4b8', '#1f8c94', '#17637a', '#144560', '#122a42'],
  boca: ['#7a1f45', '#5f153c', '#4a1033', '#36092a', '#2a0722'],
};
export const NOMBRES = Object.keys(TINTAS);
export const M = Object.fromEntries(NOMBRES.map((n, i) => [n, i + 1]));
const aRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const RAMPAS = [null, ...NOMBRES.map((n) => TINTAS[n].map(aRGB))];
const aLineal = (c) => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
const LINEAL = RAMPAS.map((r) => r && r.map((c) => c.map(aLineal)));

// ---------- Piezas ----------
// mat puede ser un número o una función (x, y, z) -> material, en coordenadas de la pieza. pri: quién gana si se solapan.
export const bola = (m, rx, ry, rz, mat, pri = 0, parte = 1) => ({ tipo: 0, m, a: rx, b: ry, c: rz, mat, pri, parte });
export const barra = (m, largo, r0, r1, mat, pri = 0, parte = 1, plano = 1) => ({ tipo: 1, m, a: largo, b: r0, c: r1, plano, mat, pri, parte });

export class Rejilla {
  constructor(an, al, fo, suelo) {                              // suelo: filas que quedan por debajo de y = 0
    Object.assign(this, { an, al, fo, suelo }); const n = an * al * fo;
    this.mat = new Uint8Array(n); this.pri = new Int8Array(n); this.parte = new Uint8Array(n); this.nor = new Int8Array(n * 3);
  }
  esculpe(piezas) {
    const { an, al, fo, suelo, mat, pri, parte, nor } = this; mat.fill(0); pri.fill(-128);
    this.lim = [an, al, fo, -1, -1, -1];
    for (const p of piezas) {
      const m = p.m, v = inversa(m), ext = [0, 0, 0], cen = [m[9], m[10], m[11]];
      for (let f = 0; f < 3; f++) {
        if (p.tipo === 0) ext[f] = Math.hypot(m[f] * p.a, m[3 + f] * p.b, m[6 + f] * p.c);
        else { const r = Math.max(p.b, p.c); cen[f] += m[3 + f] * p.a / 2; ext[f] = Math.abs(m[3 + f] * p.a / 2) + r * Math.hypot(m[f], m[3 + f], m[6 + f] * Math.min(1, p.plano)); }
      }
      const o = [an / 2, suelo, fo / 2], tam = [an, al, fo], ini = [], fin = [];
      for (let f = 0; f < 3; f++) { ini[f] = Math.max(1, Math.floor(cen[f] - ext[f] + o[f] - .5)); fin[f] = Math.min(tam[f] - 2, Math.ceil(cen[f] + ext[f] + o[f] - .5)); }
      for (let k = ini[2]; k <= fin[2]; k++) for (let j = ini[1]; j <= fin[1]; j++) for (let i = ini[0]; i <= fin[0]; i++) {
        const X = i + .5 - o[0], Y = j + .5 - o[1], Z = k + .5 - o[2];
        const x = v[0] * X + v[3] * Y + v[6] * Z + v[9], y = v[1] * X + v[4] * Y + v[7] * Z + v[10], z = v[2] * X + v[5] * Y + v[8] * Z + v[11];
        let gx, gy, gz;
        if (p.tipo === 0) {
          gx = x / p.a; gy = y / p.b; gz = z / p.c; if (gx * gx + gy * gy + gz * gz > 1) continue;
          gx /= p.a; gy /= p.b; gz /= p.c;
        } else {
          const h = lim(y / p.a), r = p.b + (p.c - p.b) * h; gx = x; gy = y - h * p.a; gz = z / p.plano;
          if (gx * gx + gy * gy + gz * gz > r * r) continue; gz /= p.plano;
        }
        const q = i + an * (j + al * k); if (p.pri < pri[q]) continue;
        const c = typeof p.mat === 'function' ? p.mat(x, y, z) : p.mat; if (!c) continue;
        mat[q] = c; pri[q] = p.pri; parte[q] = p.parte;
        const nx = v[0] * gx + v[1] * gy + v[2] * gz, ny = v[3] * gx + v[4] * gy + v[5] * gz, nz = v[6] * gx + v[7] * gy + v[8] * gz, l = 127 / (Math.hypot(nx, ny, nz) || 1);
        nor[q * 3] = nx * l; nor[q * 3 + 1] = ny * l; nor[q * 3 + 2] = nz * l;
        const L = this.lim; if (i < L[0]) L[0] = i; if (j < L[1]) L[1] = j; if (k < L[2]) L[2] = k; if (i > L[3]) L[3] = i; if (j > L[4]) L[4] = j; if (k > L[5]) L[5] = k;
      }
    }
    return this;
  }

  // Dibujo plano: tonos por la luz, contorno selectivo y limpieza de píxeles sueltos.
  dibujo(luz = [-.45, .72, .53]) {
    const { an, al, fo, mat, nor, parte } = this, im = new ImageData(an, al), D = im.data;
    const cm = new Uint8Array(an * al), cz = new Int16Array(an * al).fill(-999), ct = new Int8Array(an * al), cp = new Uint8Array(an * al);
    const [x0, y0, z0, x1, y1, z1] = this.lim;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (let k = z1; k >= z0; k--) {
      const q = i + an * (j + al * k); if (!mat[q]) continue;
      const s = i + an * j, l = (nor[q * 3] * luz[0] + nor[q * 3 + 1] * luz[1] + nor[q * 3 + 2] * luz[2]) / 127;
      cm[s] = mat[q]; cz[s] = k; cp[s] = parte[q]; ct[s] = l > .80 ? 0 : l > .22 ? 1 : l > -.28 ? 2 : 3; break;
    }
    const lee = (a, i, j) => a[i + an * j], tono = ct.slice();
    for (let j = 1; j < al - 1; j++) for (let i = 1; i < an - 1; i++) {
      const s = i + an * j; if (!cm[s]) continue;
      const z = cz[s], arr = cz[s + an], izq = cz[s - 1], der = cz[s + 1], aba = cz[s - an];
      if (arr - z > 5 || lee(cz, i - 1, j + 1) - z > 7) tono[s] = Math.min(3, tono[s] + 1);          // sombra que echa la pieza de encima
      const hueco = Math.max(arr, izq, der, aba) - z, borde = [arr, izq, der, aba].some((v) => v < -900);
      if (borde) tono[s] = (arr < -900 || izq < -900) && ct[s] < 2 && aba > -900 && der > -900 ? 3 : 4;  // más claro donde da la luz
      else if (hueco > 4) tono[s] = ct[s] < 2 ? 3 : 4;                                               // línea interior solo donde hay salto de fondo
    }
    for (let j = 1; j < al - 1; j++) for (let i = 1; i < an - 1; i++) {                               // fuera píxeles huérfanos
      const s = i + an * j; if (!cm[s]) continue; const v = [s + 1, s - 1, s + an, s - an].filter((n) => cm[n] === cm[s]);
      if (v.length > 2 && v.every((n) => tono[n] !== tono[s])) tono[s] = tono[v[0]];
    }
    for (let j = 0; j < al; j++) for (let i = 0; i < an; i++) {
      const s = i + an * j; if (!cm[s]) continue; const c = RAMPAS[cm[s]][tono[s]], d = (i + an * (al - 1 - j)) * 4;
      D[d] = c[0]; D[d + 1] = c[1]; D[d + 2] = c[2]; D[d + 3] = 255;
    }
    return im;
  }

  // Malla: una cara por cada lado de cubo que da al aire, con la sombra de contacto en las esquinas.
  malla(plano) {                                                // plano: dibujo del que copiar el color al cruzar el cristal
    const { an, al, fo, mat, suelo } = this, [x0, y0, z0, x1, y1, z1] = this.lim;
    const P = [], N = [], T = [], C = [], F = [], A = [], U = [], I = [];
    const paso = [1, an, an * al], o = [an / 2, suelo, fo / 2], e = [0, 0, 0];
    for (let k = z0; k <= z1; k++) for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const q = i + an * (j + al * k); if (!mat[q]) continue;
      const base = LINEAL[mat[q]], vr = .94 + .12 * (((i * 73 + j * 151 + k * 199) % 17) / 16);
      const d = (i + an * (al - 1 - j)) * 4;
      for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
        if (mat[q + s * paso[f]]) continue;
        const u = (f + 1) % 3, w = (f + 2) % 3, n = P.length / 3; e[0] = i; e[1] = j; e[2] = k;
        const ao = [];
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const pu = paso[u] * (a * 2 - 1), pw = paso[w] * (b * 2 - 1), g = q + s * paso[f];
          const l1 = mat[g + pu] ? 1 : 0, l2 = mat[g + pw] ? 1 : 0, l3 = mat[g + pu + pw] ? 1 : 0, oc = l1 && l2 ? 3 : l1 + l2 + l3; ao.push(1 - oc * .2);
          const v = [i - o[0], j - o[1], k - o[2]]; v[f] += s > 0 ? 1 : 0; v[u] += a; v[w] += b; P.push(v[0], v[1], v[2]);
          const nn = [0, 0, 0], tt = [0, 0, 0]; nn[f] = s; tt[u] = 1; N.push(...nn); T.push(...tt); U.push(a, b); A.push(1 - oc * .2);
          C.push(base[1][0] * vr, base[1][1] * vr, base[1][2] * vr);
          if (plano && plano[d + 3]) F.push(aLineal(plano[d]), aLineal(plano[d + 1]), aLineal(plano[d + 2])); else F.push(...base[1]);
        }
        const cara = ao[0] + ao[2] > ao[1] + ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
        for (const c of s > 0 ? cara : cara.slice().reverse()) I.push(n + c);
      }
    }
    return { position: [P, 3], normal: [N, 3], tangente: [T, 3], color: [C, 3], planoColor: [F, 3], oclusion: [A, 1], uv: [U, 2], indice: I };
  }
}
