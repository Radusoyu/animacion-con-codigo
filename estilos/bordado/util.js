// Azar con semilla, ruido suave, curvas de tiempo y color.
export const sujeta = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mezcla = (a, b, k) => a + (b - a) * k;
export const suave = (a, b, x) => { const k = sujeta((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const campana = (x, s) => Math.exp(-(x * x) / (2 * s * s));

export function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const picar = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mezcla(mezcla(picar(i, j), picar(i + 1, j), u), mezcla(picar(i, j + 1), picar(i + 1, j + 1), u), v);
}
// '#rrggbb' a luz lineal, que es como suma la luz de verdad
export const color = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const mezclaColor = (a, b, k) => a.map((v, i) => mezcla(v, b[i], k));
export function degradado(paradas, k) {   // paradas: [[0, color], [0.5, color], ...]
  for (let i = 1; i < paradas.length; i++) if (k <= paradas[i][0]) {
    const [a, ca] = paradas[i - 1], [b, cb] = paradas[i]; return mezclaColor(ca, cb, sujeta((k - a) / (b - a)));
  }
  return paradas[paradas.length - 1][1];
}
// Curva suave que pasa por los puntos. Devuelve n+1 posiciones repartidas.
export function curva(p, n) {
  const r = [], m = p.length - 1;
  for (let k = 0; k <= n; k++) {
    const s = (k / n) * m, i = Math.min(m - 1, Math.floor(s)), f = s - i;
    const q = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(m, i + 2)]];
    r.push([0, 1].map((e) => 0.5 * (2 * q[1][e] + (q[2][e] - q[0][e]) * f + (2 * q[0][e] - 5 * q[1][e] + 4 * q[2][e] - q[3][e]) * f * f + (3 * q[1][e] - q[0][e] - 3 * q[2][e] + q[3][e]) * f ** 3)));
  }
  return r;
}
