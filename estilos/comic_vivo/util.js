// Matemáticas pequeñas que comparten todos los archivos.
export const rad = (g) => (g * Math.PI) / 180;
export const mezcla = (a, b, k) => a + (b - a) * k;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const paso = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const sale = (k) => 1 - (1 - lim(k)) ** 3;             // arranca rápido y frena
export const entra = (k) => lim(k) ** 2.4;                     // arranca lento y acelera
export const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const ruido = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mezcla(azar(i), azar(i + 1), u) * 2 - 1; };
// Recorre una lista de claves [tiempo, valor] con curva suave que pasa por todas (Hermite).
export function curva(claves, t) {
  const n = claves.length;
  if (t <= claves[0][0]) return claves[0][1];
  if (t >= claves[n - 1][0]) return claves[n - 1][1];
  let i = 0; while (t > claves[i + 1][0]) i++;
  const [t0, a] = claves[i], [t1, b] = claves[i + 1], h = t1 - t0, k = (t - t0) / h;
  const pend = (j) => {
    if (j <= 0 || j >= n - 1) return 0;
    const izq = (claves[j][1] - claves[j - 1][1]) / (claves[j][0] - claves[j - 1][0]);
    const der = (claves[j + 1][1] - claves[j][1]) / (claves[j + 1][0] - claves[j][0]);
    return izq * der <= 0 ? 0 : (2 * izq * der) / (izq + der);    // sin pasarse de largo
  };
  const m0 = pend(i) * h, m1 = pend(i + 1) * h, k2 = k * k, k3 = k2 * k;
  return a * (2 * k3 - 3 * k2 + 1) + m0 * (k3 - 2 * k2 + k) + b * (3 * k2 - 2 * k3) + m1 * (k3 - k2);
}
