// Matemáticas pequeñas que comparten todos los archivos.
export const rad = (g) => (g * Math.PI) / 180;
export const mezcla = (a, b, k) => a + (b - a) * k;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (t, a, b) => lim((t - a) / (b - a));
export const paso = (a, b, x) => { const k = tramo(x, a, b); return k * k * (3 - 2 * k); };
export const sale = (k) => 1 - (1 - lim(k)) ** 3;              // arranca rápido y frena
export const entra = (k) => lim(k) ** 2.2;                      // arranca lento y acelera
export const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Recorre claves [segundo, valor] pasando por todas con curva suave y sin pasarse (Hermite).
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
    return izq * der <= 0 ? 0 : (2 * izq * der) / (izq + der);
  };
  const m0 = pend(i) * h, m1 = pend(i + 1) * h, k2 = k * k, k3 = k2 * k;
  return a * (2 * k3 - 3 * k2 + 1) + m0 * (k3 - 2 * k2 + k) + b * (3 * k2 - 2 * k3) + m1 * (k3 - k2);
}

// Marcos: matrices 3x4 [ejes x,y,z por columnas | posición]. Todo devuelve un marco nuevo.
export const marco = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
export function por(a, b) {
  const r = new Array(12);
  for (let c = 0; c < 4; c++) for (let f = 0; f < 3; f++)
    r[c * 3 + f] = a[f] * b[c * 3] + a[3 + f] * b[c * 3 + 1] + a[6 + f] * b[c * 3 + 2] + (c === 3 ? a[9 + f] : 0);
  return r;
}
export const mover = (m, x, y, z) => por(m, marco(x, y, z));
export const escalar = (m, x, y = x, z = x) => por(m, [x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0]);
export function girar(m, gx, gy = 0, gz = 0) {                  // grados; primero Y, luego X, luego Z
  const [a, b, c] = [rad(gx), rad(gy), rad(gz)], s = Math.sin, k = Math.cos;
  let r = m;
  if (gy) r = por(r, [k(b), 0, -s(b), 0, 1, 0, s(b), 0, k(b), 0, 0, 0]);
  if (gx) r = por(r, [1, 0, 0, 0, k(a), s(a), 0, -s(a), k(a), 0, 0, 0]);
  if (gz) r = por(r, [k(c), s(c), 0, -s(c), k(c), 0, 0, 0, 1, 0, 0, 0]);
  return r;
}
export const punto = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
export function inversa(m) {
  const [a, d, g, b, e, h, c, f, i, x, y, z] = m;
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C);
  const r = [A * D, B * D, C * D, (c * h - b * i) * D, (a * i - c * g) * D, (b * g - a * h) * D, (b * f - c * e) * D, (c * d - a * f) * D, (a * e - b * d) * D];
  return [...r, -(r[0] * x + r[3] * y + r[6] * z), -(r[1] * x + r[4] * y + r[7] * z), -(r[2] * x + r[5] * y + r[8] * z)];
}
const norma = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function apuntar(desde, hacia, frente = [0, 0, 1]) {     // marco en «desde» con el eje Y mirando a «hacia»
  const y = norma([hacia[0] - desde[0], hacia[1] - desde[1], hacia[2] - desde[2]]);
  let x = cruz(y, frente); if (Math.hypot(...x) < .05) x = cruz(y, [.3, .1, 1]); x = norma(x);
  return [...x, ...y, ...cruz(x, y), ...desde];
}
export const largo = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
