// Herramientas pequeñas: suavizados, azar con semilla y claves.
export const mezcla = (a, b, k) => a + (b - a) * k;
export const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (t, a, b) => limita((t - a) / (b - a));
export const suave = (t, a, b) => { const x = tramo(t, a, b); return x * x * x * (x * (6 * x - 15) + 10); };
export const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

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

// Rebote amortiguado: 0 al empezar, se pasa de 1 y se asienta.
export const muelle = (x, frec = 11, freno = 6) => x <= 0 ? 0 : 1 - Math.exp(-freno * x) * Math.cos(frec * x);
