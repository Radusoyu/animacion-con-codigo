// Entintado: curvas suaves, línea de grosor variable y sombreado en dos tonos con borde de luz.
export const TINTA = { color: '#2a1620', grosor: 7.5 };
const LUZ = [-.62, -.78];                                     // de dónde viene la luz (arriba a la izquierda)

export function suaviza(p, cerrada = true, sub = 8) {         // Catmull-Rom -> muchos puntos
  const n = p.length, e = (i) => cerrada ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))], r = [], m = cerrada ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = e(i - 1), b = e(i), c = e(i + 1), d = e(i + 2);
    if (b[2]) { r.push([b[0], b[1]]); }                       // tercer valor = esquina viva
    for (let j = b[2] ? 1 : 0; j < sub; j++) { const s = j / sub, s2 = s * s, s3 = s2 * s, k = .5;
      const f = (q) => { const t1 = b[2] ? (c[q] - b[q]) * .5 : k * (c[q] - a[q]), t2 = c[2] ? (c[q] - b[q]) * .5 : k * (d[q] - b[q]); return (2 * s3 - 3 * s2 + 1) * b[q] + (s3 - 2 * s2 + s) * t1 + (3 * s2 - 2 * s3) * c[q] + (s3 - s2) * t2; };
      r.push([f(0), f(1)]); } }
  if (!cerrada) r.push([p[n - 1][0], p[n - 1][1]]); return r;
}
export function ruta(g, p, cerrada = true, dx = 0, dy = 0) { p.forEach(([x, y], i) => i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)); if (cerrada) g.closePath(); }

// Contorno: más gordo por abajo a la derecha, más fino donde da la luz.
export function contorno(g, p, { grosor = TINTA.grosor, color = TINTA.color, cerrada = true } = {}) {
  let ar = 0; const n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const sg = ar > 0 ? 1 : -1;
  g.strokeStyle = color; g.lineCap = 'round'; let w = 0;
  for (let i = 0; i < (cerrada ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = sg * (b[1] - a[1]) / l, ny = -sg * (b[0] - a[0]) / l, q = grosor * (.62 + .62 * Math.max(0, -(nx * LUZ[0] + ny * LUZ[1]))); w = i ? w * .7 + q * .3 : q;
    g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
}
// Trazo suelto (pliegues, mechones, cejas): afilado en las puntas.
export function trazo(g, pts, grosor = 6, color = TINTA.color, perfil = (s) => Math.sin(Math.PI * Math.min(1, s * .93 + .05)) ** .6) {
  const p = suaviza(pts, false, 8), n = p.length, A = [], B = [];
  for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = grosor * .5 * perfil(i / (n - 1)); A.push([p[i][0] - (b[1] - a[1]) / l * w, p[i][1] + (b[0] - a[0]) / l * w]); B.unshift([p[i][0] + (b[1] - a[1]) / l * w, p[i][1] - (b[0] - a[0]) / l * w]); }
  g.fillStyle = color; g.beginPath(); ruta(g, [...A, ...B]); g.fill();
}
// Forma completa: relleno, sombra (lo que queda fuera de la forma desplazada hacia la luz), borde de luz y contorno.
export function forma(g, p, { c, s, l, sombra = 26, borde = 9, grosor, linea = true, dentro, colorLinea } = {}) {
  g.save(); g.beginPath(); ruta(g, p); g.fillStyle = c; g.fill(); g.clip();
  const fuera = (d, color, q) => { g.beginPath(); g.rect(-3000, -3000, 6000, 6000); ruta(g, p, true, LUZ[0] * d * q, LUZ[1] * d * q); g.fillStyle = color; g.fill('evenodd'); };
  if (s) fuera(sombra, s, 1); if (l) fuera(borde, l, -1); if (dentro) dentro(g);
  g.restore(); if (linea) contorno(g, p, { grosor, color: colorLinea });
}
// Miembro: tubo que se ensancha y estrecha a lo largo de una curva.
export function tubo(eje, anchos, sub = 7, redondo = false) {
  const p = suaviza(eje, false, sub), n = p.length, A = [], B = [];
  for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = i / (n - 1) * (anchos.length - 1), j = Math.min(anchos.length - 2, Math.floor(k)), f = k - j, w = (anchos[j] + (anchos[j + 1] - anchos[j]) * f * f * (3 - 2 * f)) / 2;
    A.push([p[i][0] - (b[1] - a[1]) / l * w, p[i][1] + (b[0] - a[0]) / l * w]); B.unshift([p[i][0] + (b[1] - a[1]) / l * w, p[i][1] - (b[0] - a[0]) / l * w]);
    if (redondo && i === n - 1) { const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; for (let q = 1; q < 16; q++) { const h = q / 16 * Math.PI, u = Math.cos(h) * w, v = Math.sin(h) * w; A.push([p[i][0] - ty * u + tx * v, p[i][1] + tx * u + ty * v]); } } }
  return [...A, ...B];
}
