// Herramientas pequeñas: suavizados, azar con semilla y curvas.
export const mezcla = (a, b, k) => a + (b - a) * k;
export const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (t, a, b) => limita((t - a) / (b - a));
export const suave = (t, a, b) => { const x = tramo(t, a, b); return x * x * x * (x * (6 * x - 15) + 10); };
export const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Curva que pasa por todos los puntos [x,y,z] y devuelve n puntos repartidos por longitud.
export function curva(p, n, cerrada = false) {
  const N = p.length, en = (i) => cerrada ? p[(i + N) % N] : (i < 0 ? resta2(p[0], p[1]) : i >= N ? resta2(p[N - 1], p[N - 2]) : p[i]);
  const resta2 = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]];
  const fino = [], tr = cerrada ? N : N - 1, sub = Math.max(4, Math.ceil(n * 2 / tr));
  for (let i = 0; i < tr; i++) {
    const a = en(i - 1), b = en(i), c = en(i + 1), d = en(i + 2);
    for (let j = 0; j < sub; j++) {
      const s = j / sub, s2 = s * s, s3 = s2 * s;
      fino.push([0, 1, 2].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * s3)));
    }
  }
  fino.push([...en(tr)]);
  const L = [0];
  for (let i = 1; i < fino.length; i++) L.push(L[i - 1] + Math.hypot(fino[i][0] - fino[i - 1][0], fino[i][1] - fino[i - 1][1], fino[i][2] - fino[i - 1][2]));
  const sal = []; let j = 1;
  for (let i = 0; i < n; i++) {
    const m = L[L.length - 1] * i / (n - 1);
    while (j < L.length - 1 && L[j] < m) j++;
    const k = limita((m - L[j - 1]) / (L[j] - L[j - 1] || 1));
    sal.push(fino[j].map((v, q) => mezcla(fino[j - 1][q], v, k)));
  }
  return sal;
}

// Animación por claves: [[t, valor o lista], ...] con paso suave por cada clave.
export function claves(t, k) {
  const lista = Array.isArray(k[0][1]), v = (i) => lista ? k[i][1] : [k[i][1]], n = k.length;
  if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1];
  let i = 0; while (t > k[i + 1][0]) i++;
  const h = k[i + 1][0] - k[i][0], x = (t - k[i][0]) / h, a = v(i), b = v(i + 1);
  const pend = (j, q) => (j <= 0 || j >= n - 1) ? 0 : (v(j + 1)[q] - v(j - 1)[q]) / (k[j + 1][0] - k[j - 1][0]);
  const r = a.map((_, q) => { const x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * a[q] + (x3 - 2 * x2 + x) * h * pend(i, q) + (3 * x2 - 2 * x3) * b[q] + (x3 - x2) * h * pend(i + 1, q); });
  return lista ? r : r[0];
}
