// El patrón del bordado: decide dónde va cada puntada, de qué color es y cuándo se cose.
// Medidas en píxeles del lienzo (1080x1920, y hacia abajo); z es la altura sobre la tela.
import { azar, ruido, color, mezcla, mezclaColor, degradado, curva, sujeta, suave, campana } from './util.js';
import { COLORES, TIEMPOS, TIGRE, ACTO } from './ajustes.js';

export const GRUPO = { quieto: 0, cabeza: 1, quijada: 2, parpado: 3, iris: 4, colmilloAlto: 5, bocaBaja: 6, garganta: 7, cuerpo: 8, flor: 9, bigote: 10, pestana: 11, estallido: 12 };
export const SEDA = 1, ORO = 2, ACERO = 3;
export const DATOS = 20;   // números por puntada

const C = Object.fromEntries(Object.entries(COLORES).map(([k, v]) => [k, color(v)]));
const lista = [];
const r = azar(2027);
const entre = (a, b) => a + (b - a) * r();

// Una puntada: de (x0,y0) a (x1,y1). t = cuándo empieza; dur = lo que tarda; fin = cuándo se va (solo hilos viajeros).
function puntada(o) {
  lista.push(o.x0, o.y0, o.x1, o.y1, o.z0 ?? 0, o.z1 ?? o.z0 ?? 0, o.ancho ?? 3.4, o.arco ?? 4,
    ...o.c, o.mat ?? SEDA, o.t ?? 0, r(), o.grupo ?? 0, o.curva ?? 0, o.gx ?? 0, o.gy ?? 0, o.dur ?? 0.16, o.fin ?? 99);
}
// Un cordón largo hecho de tramos seguidos. cuando(k) da el segundo en que pasa por la fracción k.
function cordon(pts, { paso = 15, ancho = 6, c = C.oro, mat = ORO, z = 5, grupo = 0, cuando, fin }) {
  let largo = 0; const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(largo += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const n = Math.max(2, Math.round(largo / paso)), en = (s) => {
    let i = 1; while (i < d.length - 1 && d[i] < s) i++;
    const f = (s - d[i - 1]) / (d[i] - d[i - 1] || 1); return [mezcla(pts[i - 1][0], pts[i][0], f), mezcla(pts[i - 1][1], pts[i][1], f)];
  };
  for (let i = 0; i < n; i++) {
    const a = en((largo * i) / n), b = en((largo * (i + 1)) / n), t = cuando(i / n), h = typeof z === 'function' ? z : () => z;
    puntada({ x0: a[0], y0: a[1], x1: b[0], y1: b[1], z0: h(i / n), z1: h((i + 1) / n), ancho, arco: 0, c, mat, grupo, t, dur: Math.max(0.004, cuando((i + 1) / n) - t), fin: fin ? fin(i / n) : 99 });
  }
}

// Reparte los puntos de una curva a la misma distancia, para que la aguja vaya justo delante de su hebra
function aCompas(pts, n) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => { const s = (k / n) * d[d.length - 1]; let i = 1; while (i < d.length - 1 && d[i] < s) i++; const f = (s - d[i - 1]) / (d[i] - d[i - 1]); return [0, 1].map((e) => mezcla(pts[i - 1][e], pts[i][e], f)); });
}

// ───────── Tigre ─────────
// Medidas de la cara: (0,0) está entre los ojos y se dibuja solo la mitad derecha; la otra es su espejo.
export const OJO = { x: 124, y: 0, ancho: 71, arriba: 45, abajo: 30, giro: -0.24 };
export const labio = (x) => { x = Math.abs(x); return 203 + 34 * Math.sin(sujeta(x / 105) * Math.PI * 0.62) - 24 * suave(100, 175, x); };
const RAYAS = [   // cada raya: puntos por los que pasa y grosor máximo
  [[[0, -318], [2, -262], [0, -205], [1, -160]], 17], [[[16, -122], [48, -150], [92, -168], [146, -160]], 19],
  [[[20, -168], [54, -205], [104, -224], [160, -214]], 22], [[[24, -218], [54, -258], [98, -282], [140, -282]], 20],
  [[[44, -58], [84, -104], [146, -130], [208, -108], [238, -50]], 21], [[[182, -132], [226, -158], [270, -150], [300, -112]], 22],
  [[[196, -182], [238, -204], [276, -200]], 16], [[[250, -72], [296, -74], [332, -34], [340, 14]], 22],
  [[[200, 10], [248, 16], [292, 48], [308, 100]], 21], [[[212, 62], [258, 92], [286, 146], [286, 200]], 24],
  [[[196, 118], [234, 156], [254, 216], [246, 274]], 25], [[[176, 190], [206, 238], [212, 300], [192, 350]], 22],
  [[[352, 36], [374, 92], [374, 150]], 20], [[[340, 150], [354, 210], [336, 272]], 23], [[[302, 246], [300, 304], [270, 356]], 22],
  [[[120, 330], [130, 372], [112, 418]], 16], [[[40, 72], [34, 34], [24, -8], [26, -50]], 7],
];
const CUERPO = [
  [[[20, 470], [90, 500], [170, 490], [235, 450]], 24], [[[30, 540], [120, 580], [220, 562], [300, 500]], 30],
  [[[40, 630], [140, 668], [250, 640], [345, 560]], 32], [[[60, 720], [170, 756], [290, 720], [390, 640]], 32], [[[300, 440], [350, 470], [392, 520]], 26],
];
const GUIAS = [   // hacia dónde crece el pelo: x, y, dirección
  [0, 100, 0, -1], [0, -50, 0, -1], [0, -200, 0, -1], [0, -310, 0, -1], [44, 60, 0.42, -0.9], [60, -90, 0.25, -0.97], [120, -80, 0.45, -0.9], [120, -200, 0.42, -0.9],
  [205, -160, 0.72, -0.69], [205, -70, 0.85, -0.52], [240, 0, 1, -0.02], [175, 62, 0.88, 0.47], [310, -40, 1, -0.1], [300, 110, 0.9, 0.44], [230, 180, 0.74, 0.67], [340, 240, 0.78, 0.62],
  [200, 320, 0.5, 0.87], [100, 400, 0.25, 0.97], [0, 420, 0, 1], [60, 182, 0.85, 0.52], [125, 198, 0.92, 0.4], [24, 214, 0.4, 0.9], [0, 280, 0, 1], [60, 285, 0.35, 0.94],
  [0, 620, 0, 1], [180, 600, 0.35, 0.94], [340, 520, 0.62, 0.78], [370, 700, 0.4, 0.92],
];
function direccion(x, y) {
  const s = x < 0 ? -1 : 1, ax = Math.abs(x); let u = 0, v = 0;
  for (const [gx, gy, dx, dy] of GUIAS) for (const e of [1, -1]) {
    const p = 1 / (((ax - gx * e) ** 2 + (y - gy) ** 2) + 60) ** 1.7; u += dx * e * p; v += dy * p;
  }
  const a = Math.atan2(v, u * s) + (ruido(x * 0.011 + 40, y * 0.011) - 0.5) * 0.7; return [Math.cos(a), Math.sin(a)];
}
function relieve(x, y) {   // volumen de la cabeza, como el relleno que se pone debajo de la seda
  const ax = Math.abs(x);
  if (y > 520) return 22 + 50 * Math.max(0, 1 - (x / 430) ** 2);
  const craneo = 118 * Math.sqrt(Math.max(0, 1 - (x / 405) ** 2 - ((y - 40) / 440) ** 2));
  return 40 + craneo + 66 * campana(ax - 62, 58) * campana(y - 182, 48) + 46 * campana(x, 42) * suave(-140, 0, y) * suave(190, 130, y) + 30 * campana(ax - 112, 50) * campana(y + 80, 34)
    - 34 * campana(ax - 124, 52) * campana(y, 34) + 26 * campana(ax - 232, 66) * campana(y - 96, 80) + 34 * campana(x, 72) * campana(y - 285, 42) - 20 * campana(x, 26) * campana(y - 205, 26);
}
const pendiente = (x, y) => [(relieve(x + 5, y) - relieve(x - 5, y)) / 10, (relieve(x, y + 5) - relieve(x, y - 5)) / 10];
function enOjo(ax, y) {   // coordenadas dentro del ojo: s de -1 a 1 y la altura girada
  const dx = ax - OJO.x, dy = y - OJO.y, k = Math.cos(OJO.giro), q = Math.sin(OJO.giro);
  return [(dx * k + dy * q) / OJO.ancho, -dx * q + dy * k];
}
const dentroOjo = (ax, y) => { const [s, h] = enOjo(ax, y), b = 1 - s * s; return b > 0 && h > -OJO.arriba * b && h < OJO.abajo * b; };

// Dibujo guía a color. No sale en la película: solo lo miran las puntadas para saber su color.
function lienzoGuia() {
  const W = 1000, H = 1300, g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  const L = COLORES, mancha = (x, y, rx, ry, c, a = 1, giro = 0) => { for (const e of [1, -1]) {
    g.save(); g.translate(x * e, y); g.rotate(giro * e); g.scale(rx, ry); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    d.addColorStop(0, c); d.addColorStop(0.55, c + 'd0'); d.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = d; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); if (!x) break; } };
  g.fillStyle = L.naranja; g.fillRect(0, 0, W, H); g.translate(500, 430);
  mancha(0, -260, 260, 170, L.oxido, 0.75); mancha(0, 30, 62, 170, L.oxido, 0.55); mancha(330, 0, 130, 210, L.oxido, 0.35); mancha(120, -160, 100, 70, L.miel, 0.7);
  mancha(140, -80, 74, 34, L.crema, 1, -0.45); mancha(144, -80, 50, 20, L.marfil, 1, -0.45); mancha(74, 62, 46, 60, L.miel, 0.9);
  mancha(232, 118, 120, 96, L.crema, 0.95, 0.6); mancha(180, 62, 70, 40, L.marfil, 0.9, 0.5); mancha(255, 262, 120, 130, L.crema, 1, 0.5); mancha(120, 385, 190, 90, L.crema, 1);
  mancha(74, 188, 122, 74, L.marfil); mancha(74, 188, 100, 60, L.marfil); mancha(0, 285, 135, 82, L.marfil); mancha(0, 285, 110, 70, L.marfil);
  mancha(0, 560, 170, 330, L.crema, 1); mancha(0, 560, 120, 300, L.marfil, 0.9); mancha(330, 640, 200, 260, L.oxido, 0.5);
  g.fillStyle = L.tinta;
  for (const [pts, grosor] of [...RAYAS, ...CUERPO]) for (const e of [1, -1]) {
    const m = pts.map(([x, y], i) => [(x + (e < 0 ? Math.sin(x * 3 + i) * 5 : 0)) * e, y + (e < 0 ? Math.cos(y * 2 + i) * 6 : 0)]), q = curva(m, 26), n = q.length - 1;
    const lado = (s) => q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = grosor * 0.62 * Math.sin(Math.PI * Math.min(1, (i / n) * 0.86 + 0.12)) ** 0.7 * s; return [p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w]; });
    g.beginPath(); [...lado(1), ...lado(-1).reverse()].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.fill();
  }
  for (const e of [1, -1]) {   // ojera oscura y puntos del bigote
    g.save(); g.scale(e, 1); g.translate(OJO.x, OJO.y); g.rotate(OJO.giro); g.beginPath(); g.ellipse(4, 4, 84, 42, 0, 0, 7); g.fill(); g.restore();
    g.beginPath(); g.moveTo(66 * e, 12); g.quadraticCurveTo(48 * e, 44, 50 * e, 92); g.quadraticCurveTo(62 * e, 48, 92 * e, 26); g.fill();
    for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { g.beginPath(); g.arc((62 + i * 24 + f * 5) * e, 158 + f * 19 + i * 3, 4.6, 0, 7); g.fill(); }
  }
  const d = g.getImageData(0, 0, W, H).data, lin = Float32Array.from({ length: 256 }, (_, i) => color('#' + i.toString(16).padStart(2, '0').repeat(3))[0]);
  return (x, y) => { const i = (sujeta(Math.round(y + 430), 0, H - 1) * W + sujeta(Math.round(x + 500), 0, W - 1)) * 4; return [lin[d[i]], lin[d[i + 1]], lin[d[i + 2]]]; };
}
const BORDE = curva([[0, -306], [100, -304], [196, -262], [262, -190], [306, -100], [342, 0], [384, 100], [404, 200], [376, 296], [318, 360], [240, 412], [150, 452], [70, 482], [0, 492]], 90);
function contorno(y) { for (let i = 1; i < BORDE.length; i++) if (BORDE[i][1] >= y) return BORDE[i][0] + (y > 20 ? 16 * Math.abs(Math.sin(y * 0.042)) - 8 : 0); return 0; }

function tigre() {
  const { x: X, y: Y, escala: S } = TIGRE, pinta = lienzoGuia(), T = TIEMPOS;
  const poner = (o) => puntada({ ...o, x0: X + o.x0 * S, y0: Y + o.y0 * S, x1: X + o.x1 * S, y1: Y + o.y1 * S });
  const oscuro = (c) => c[0] + c[1] + c[2] < 0.12;
  const pelo = (x, y, grupo, { relleno = false, t, c, z = 0, largo = entre(30, 52), dir } = {}) => {
    const [dx, dy] = dir ?? direccion(x, y), tope = grupo === GRUPO.cabeza && Math.abs(x) < 176 && y < labio(x) ? Math.max(8, (labio(x) + 5 - y) / Math.max(0.12, dy)) : 99, l = Math.min(tope, relleno ? 40 : largo), ex = x + dx * l, ey = y + dy * l, [gx, gy] = pendiente(x, y);
    let q = c ?? pinta(x + dx * l * 0.3 + entre(-3, 3), y + dy * l * 0.3 + entre(-3, 3)); const linea = oscuro(q);
    const m = 0.84 + 0.32 * r(); q = q.map((v, i) => v * m * (i === 2 ? 0.9 + 0.2 * r() : 1)); if (relleno) q = q.map((v) => v * 0.55);
    const radio = Math.hypot(x, (y - 60) * 0.92), onda = ruido(x * 0.014 + 9, y * 0.014 + 5) * 0.55 + r() * 0.1;
    const cuando = t ?? (linea ? mezcla(...T.rayas, sujeta(radio / 520) ** 1.7) + onda * 0.35 : mezcla(...T.pelo, sujeta(radio / 620) ** 1.6) + onda) + (relleno ? 0.02 : 0);
    const h = relieve(x, y) + z;
    poner({ x0: x, y0: y, x1: ex, y1: ey, z0: h + (relleno ? -9 : 0) + entre(0, 5), z1: h + (gx * dx + gy * dy) * l * 0.6 + (relleno ? -9 : 2) + entre(0, 6), ancho: relleno ? 7 : entre(2.7, 3.9), arco: relleno ? 1 : entre(3, 7),
      c: q, grupo, t: cuando, gx, gy, curva: entre(-3, 3), dur: entre(0.14, 0.24) });
  };
  // Cabeza, quijada y cuerpo. Primero un relleno ancho y encima la seda fina.
  for (const [cuantas, relleno] of [[9000, true], [47000, false]]) for (let i = 0; i < cuantas; i++) {
    const y = entre(-322, 492), x = entre(-400, 400), ax = Math.abs(x);
    if (ax > contorno(y) - 6 * ruido(y * 0.05, 3) || dentroOjo(ax, y) || (ax < 58 - Math.abs(y - 128) * 0.6 && y > 100 && y < 166)) continue;
    const abajo = y > labio(x) && ax < 172 && y < 318 - (ax / 172) ** 2 * 70, junto = !abajo && ax < 176 && labio(x) - y < 34 && labio(x) - y > -4;
    pelo(x, y, abajo ? GRUPO.quijada : GRUPO.cabeza, { relleno, z: abajo ? 10 : 0, largo: abajo ? entre(20, 34) : junto ? 24 : (ax > 250 && y > 20) || y > 370 ? entre(46, 78) : undefined });
  }
  for (const [cuantas, relleno] of [[5000, true], [21000, false]]) for (let i = 0; i < cuantas; i++) {
    const y = entre(330, 830), x = entre(-440, 440);
    if (Math.abs(x) > 300 + 130 * Math.sqrt(sujeta((y - 330) / 330)) + 8 * ruido(y * 0.06, 8)) continue;
    pelo(x, y, GRUPO.cuerpo, { relleno, z: y <= 520 ? 40 - relieve(x, y) : 0, t: mezcla(...T.cuerpo, sujeta((y - 330) / 500)) + ruido(x * 0.012, y * 0.012) * 0.5 + r() * 0.1 });
  }
  for (const e of [1, -1]) {
    // Orejas: dorso negro, borde naranja y pelusa crema
    const ox = 222, oy = -250;
    for (let i = 0; i < 5200; i++) {
      const a = entre(-Math.PI, Math.PI), f = Math.sqrt(r()), relleno = i < 700, x = ox + Math.cos(a) * 92 * f, y = oy - 34 + Math.sin(a) * 100 * f, dentro = Math.hypot((x - ox + 6) / 62, (y - oy + 18) / 72);
      const c = dentro > 1.18 ? (r() < 0.85 ? C.tinta : C.oxido) : dentro > 0.98 ? C.naranja : degradado([[0, C.rosado], [0.45, C.crema], [1, C.marfil]], dentro + entre(-0.25, 0.25));
      const [dx, dy] = dentro > 0.98 ? [Math.cos(a) * 0.5 + 0.1, -0.8] : [-0.35 + (x - ox) * 0.012 * -1, -0.9], n = Math.hypot(dx, dy), l = dentro > 0.98 ? entre(20, 32) : entre(34, 60);
      if (dentro < 0.98 && y < oy - 60) continue;
      poner({ x0: x * e, y0: y, x1: (x + (dx / n) * l) * e, y1: y + (dy / n) * l, z0: 46 + (dentro < 1 ? -6 : 8) + entre(0, 5) - relleno * 8, z1: 52 + entre(0, 6) - relleno * 8, ancho: relleno ? 7 : entre(2.7, 3.8), arco: 5,
        c: c.map((v) => v * entre(0.8, 1.15) * (relleno ? 0.5 : 1)), grupo: GRUPO.cabeza, gx: 0.25 * e * (x - ox) / 90, gy: 0.2, curva: entre(-4, 4), t: mezcla(...T.rayas, 0.75) + r() * 0.3 + (dentro < 1.18 ? 0.35 : 0) });
    }
    // Ojo: iris en rayos de seda, pupila, brillo, párpado y pestañas
    const enCara = (s, h) => { const k = Math.cos(OJO.giro), q = Math.sin(OJO.giro), dx = s * OJO.ancho; return [(OJO.x + dx * k - h * q) * e, OJO.y + dx * q + h * k]; };
    const zo = relieve(OJO.x, 0) + 2, tejeOjo = (a, r0, r1, c, z, ancho = 2.6) => { const [cx, cy] = enCara(0.1, -5); poner({ x0: cx + Math.cos(a) * r0, y0: cy + Math.sin(a) * r0, x1: cx + Math.cos(a) * r1, y1: cy + Math.sin(a) * r1, z0: zo + z, z1: zo + z - 1, ancho, arco: 2, c, grupo: GRUPO.iris, t: T.oculto }); };
    for (let i = 0; i < 260; i++) tejeOjo(entre(0, 6.3), 32, 74, C.tinta, -4, 5);
    for (let i = 0; i < 620; i++) { const a = entre(0, 6.3), k = r(); tejeOjo(a, 13 + k * 20, 26 + k * 17, mezclaColor(degradado([[0, C.irisClaro], [0.6, C.iris], [1, C.irisBorde]], k + entre(-0.15, 0.15)), C.irisClaro, Math.max(0, Math.sin(a)) * 0.5).map((v) => v * 1.35), 1 + (1 - k) * 2 + r()); }
    for (let i = 0; i < 90; i++) tejeOjo(entre(0, 6.3), 0, 13.5, C.tinta, 6 + r(), 3.4);
    for (let i = 0; i < 9; i++) { const [bx, by] = enCara(0.1, -5); poner({ x0: bx - 13 + i * 1.3, y0: by - 13 + i * 0.4, x1: bx - 10 + i * 1.3, y1: by - 6 + i * 0.5, z0: zo + 12, ancho: 3.4, arco: 2, c: [2.4, 2.4, 2.3], grupo: GRUPO.iris, t: T.oculto }); }
    for (let i = 0; i < 1500; i++) {
      const s = entre(-0.97, 0.72), b = 1 - s * s, h = mezcla(-OJO.arriba, OJO.abajo, r()) * b, [x0, y0] = enCara(s, h), [x1, y1] = enCara(s + entre(0.28, 0.46), (h + 3) * Math.max(0, 1 - (s + 0.36) ** 2) / b - 3), k = (h + OJO.arriba * b) / ((OJO.arriba + OJO.abajo) * b), pest = k > 0.76;
      poner({ x0, y0, x1, y1, z0: zo + 22 + entre(0, 4), z1: zo + 23 + entre(0, 4), ancho: 3, arco: 4, c: pest ? C.tinta : mezclaColor(C.miel, C.naranja, sujeta(0.35 + k * 0.9 + entre(-0.2, 0.2))).map((v) => v * entre(0.5, 0.75)), grupo: pest ? GRUPO.pestana : GRUPO.parpado, t: T.rayas[0] + (pest ? 0 : 0.3) + r() * 0.5, gy: h * 0.012 });
    }
    for (let i = 0; i < 260; i++) {   // borde negro de abajo
      const s = entre(-1.08, 1.04), rim = (q) => OJO.abajo * Math.max(0, 1 - q * q) + entre(1, 8), [x0, y0] = enCara(s, rim(s)), [x1, y1] = enCara(s + 0.2, rim(s + 0.2));
      poner({ x0, y0, x1, y1, z0: zo + 25 + r() * 3, ancho: 3.4, arco: 4, c: C.tinta, grupo: GRUPO.cabeza, t: T.rayas[0] + r() * 0.3 });
    }
    // Labios
    for (const [g, dy, z] of [[GRUPO.cabeza, -2, 9], [GRUPO.quijada, 7, 16]]) for (let i = 0; i < 380; i++) {
      const x = entre(0, 170), y = labio(x) + dy + entre(-4, 4), x1 = x + entre(14, 24); poner({ x0: x * e, y0: y, x1: x1 * e, y1: labio(x1) + dy + entre(-3, 3), z0: relieve(x, y) + z, z1: relieve(x1, y) + z, ancho: 3.6, arco: 4, c: C.tinta, grupo: g, t: T.rayas[0] + r() * 0.4 });
    }
    // Colmillos e incisivos: arriba cuelgan del labio, abajo suben con la quijada
    const diente = (cx, base, punta, w, grupo) => { for (let i = 0; i < w * 9; i++) {
      const s = entre(-1, 1), k0 = r() * 0.55, k1 = Math.min(1, k0 + entre(0.3, 0.5)), f = (k) => w * Math.sqrt(1 - k) , comba = (k) => (cx > 20 ? -7 * k * k : 0);
      poner({ x0: (cx + s * f(k0) + comba(k0)) * e, y0: mezcla(base, punta, k0), x1: (cx + s * f(k1) + comba(k1)) * e, y1: mezcla(base, punta, k1), z0: 116 + 16 * Math.sqrt(1 - s * s), z1: 112 + 12 * Math.sqrt(1 - s * s), ancho: 3.2, arco: 3, gx: s * 0.9 * e, c: mezclaColor(C.marfil, C.miel, sujeta(0.55 - k0 * 1.2 + entre(-0.1, 0.1))).map((v) => v * 1.3), grupo, t: T.oculto });
    } };
    diente(78, 196, 318, 20, GRUPO.colmilloAlto); diente(60, 240, 138, 17, GRUPO.bocaBaja);
    for (let i = 0; i < 3; i++) { diente(9 + i * 17, 188, 222 - i, 8, GRUPO.colmilloAlto); diente(7 + i * 13, 232, 200, 6.5, GRUPO.bocaBaja); }
    // Bigotes: hebras sueltas de seda blanca
    for (let i = 0; i < 9; i++) {
      const f = i % 3, x = 78 + (i * 13) % 50, y = 160 + f * 20, l = entre(230, 330), pts = [0, 0.33, 0.66, 1].map((k) => [(x + l * k) * e, y - 16 + f * 30 * k + 60 * k * k * (0.3 + f * 0.35)]);
      cordon(curva(pts, 24).map(([a, b]) => [X + a * S, Y + b * S]), { paso: 14, ancho: 2.6, c: [1.05, 1, 0.9], mat: SEDA, z: (k) => relieve(x, y) + 12 + 60 * Math.sin(k * 2.2), grupo: GRUPO.bigote, cuando: (k) => T.bigotes + f * 0.05 + k * 0.22 });
    }
  }
  // Nariz de satén
  for (let i = 0; i < 1500; i++) {
    const y = entre(104, 164), w = 56 - Math.max(0, y - 122) * 1.05, x = entre(-1, 1) * w, fosa = campana(Math.abs(x) - 30, 9) * campana(y - 138, 7), l = entre(12, 20);
    poner({ x0: x, y0: y, x1: x + entre(-2, 2), y1: Math.min(y + l, 168), z0: relieve(x, y) + 12, z1: relieve(x, y + l) + 10, ancho: 3.2, arco: 3, c: mezclaColor(mezclaColor(C.nariz, C.rosado, 0.5 * campana(y - 112, 10)), C.tinta, sujeta(fosa * 1.6 + (Math.abs(x) > w - 5 ? 0.8 : 0) + campana(x, 3) * 0.6)).map((v) => v * entre(0.85, 1.1)),
      gx: x * 0.012, gy: (y - 122) * 0.012, grupo: GRUPO.cabeza, t: T.rayas[0] + r() * 0.35 });
  }
  for (let i = 0; i < 90; i++) { const y = entre(160, 196); poner({ x0: entre(-3, 3), y0: y, x1: entre(-3, 3), y1: y + 12, z0: relieve(0, y) + 12, ancho: 3.4, c: C.tinta, grupo: GRUPO.cabeza, t: T.rayas[0] + 0.2 }); }
  // Garganta y lengua, escondidas debajo hasta que abre la boca
  for (let i = 0; i < 5200; i++) {
    const y = entre(170, 425), x = entre(-1, 1) * 184 * Math.sqrt(sujeta((445 - y) / 170)), h = Math.hypot(x / 120, (y - 300) / 90), a = Math.atan2(y - 290, x), c = degradado([[0, C.negroBoca], [0.55, C.negroBoca], [1.1, C.granate], [1.6, C.encia]], h + entre(-0.1, 0.1));
    poner({ x0: x, y0: y, x1: x + Math.cos(a) * 26, y1: y + Math.sin(a) * 26, z0: 78 + 14 * Math.min(1, h) + r() * 4, ancho: 4.6, arco: 3, c, gx: -x * 0.004, gy: -(y - 300) * 0.004, grupo: GRUPO.garganta, t: T.oculto });
  }
  for (let i = 0; i < 2600; i++) {
    const s = entre(-1, 1), k = r(), w = 58 * Math.sqrt(Math.max(0.02, 1 - (k * 1.0) ** 3)) , x = s * w, y = mezcla(110, 236, k), l = entre(16, 28);
    poner({ x0: x, y0: y, x1: x * 0.97, y1: y + l, z0: 98 + 18 * (1 - s * s) - 14 * campana(s, 0.09) + r() * 3, ancho: 3.8, arco: 4, gx: s * 0.7 - 0.6 * Math.sin(sujeta(s * 6, -3.14, 3.14)) * -0.5, c: mezclaColor(C.lengua, C.granate, sujeta(0.75 - k * 0.9 + campana(s, 0.07) * 0.5)).map((v) => v * entre(0.85, 1.15)), grupo: GRUPO.bocaBaja, t: T.oculto });
  }
}

// ───────── Peonías, hojas y oro ─────────
function peonia(cx, cy, R, paleta, [ta, tb], giro = 0, z = 60) {
  const anillos = [[1, 7], [0.86, 6], [0.71, 6], [0.56, 5], [0.42, 5], [0.29, 4], [0.18, 3]];
  anillos.forEach(([f, n], a) => { for (let i = 0; i < n; i++) {
    const ang = giro + a * 0.37 + (i / n) * 6.283 + entre(-0.1, 0.1), largo = R * f * entre(0.93, 1.06), semi = (4.3 / n) * entre(0.95, 1.12), fase = r() * 6, zp = z + a * 11 + (i % 2) * 5;
    const borde = (u) => 1 - 0.2 * Math.abs(u) ** 3 + 0.022 * Math.sin(u * 9 + fase) - 0.09 * campana(u - 0.25 * Math.sin(fase), 0.09);
    const en = (u, v) => { const rr = largo * v * borde(u), b = ang + u * semi * Math.min(1, 0.35 + 0.75 * v ** 0.7); return [cx + Math.cos(b) * rr, cy + Math.sin(b) * rr]; };
    const cuando = (v) => mezcla(ta, tb, 1 - f) * 1 + (1 - v) * 0.1 + (i / n) * 0.22, luzPetalo = entre(0.85, 1.12);
    const hilos = Math.round((largo * largo * semi * 1.5) / 62);
    for (let k = 0; k < hilos * 1.15; k++) {
      const relleno = k < hilos * 0.15, u = entre(-0.97, 0.97), v = Math.sqrt(mezcla(0.02, 0.86, r())), w = Math.min(0.995, v + entre(24, 44) / largo), [x0, y0] = en(u, v), [x1, y1] = en(u, w);
      const c = degradado(paleta, v + entre(-0.1, 0.1)).map((q) => q * luzPetalo * entre(0.88, 1.12) * (relleno ? 0.6 : 1)), lx = Math.cos(ang), ly = Math.sin(ang), copa = 34 * f;
      puntada({ x0, y0, x1, y1, z0: zp + copa * v * v + entre(0, 4) - relleno * 5, z1: zp + copa * w * w + entre(0, 4) - relleno * 5, ancho: relleno ? 7 : entre(2.9, 4), arco: relleno ? 1 : 5, c, grupo: GRUPO.flor,
        gx: lx * 0.55 * v - ly * u * 0.5, gy: ly * 0.55 * v + lx * u * 0.5, curva: entre(-2, 2), t: cuando(v) + r() * 0.08 });
    }
    const pts = []; for (let k = 0; k <= 26; k++) pts.push(en(-1 + k / 13, 1.0));
    cordon(pts, { paso: 9, ancho: 3.8, z: zp + 34 * f + 6, grupo: GRUPO.flor, cuando: (k) => cuando(1) + 0.12 + k * 0.16 });
  } });
  for (let i = 0; i < 70; i++) { const a = i * 2.4, d = Math.sqrt(i / 70) * R * 0.1, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; puntada({ x0: x, y0: y, x1: x + Math.cos(a + 1) * 9, y1: y + Math.sin(a + 1) * 9, z0: z + 96 - d * 0.3, ancho: 6, arco: 9, c: C.oro, mat: ORO, grupo: GRUPO.flor, t: ta + r() * 0.2 }); }
}
function hoja(x, y, ang, L, W, t, z = 24) {
  const doblez = entre(-0.5, 0.5), eje = (v) => { const a = ang + doblez * v; return [x + Math.cos(a) * L * v, y + Math.sin(a) * L * v, a]; }, ancho = (v) => W * Math.sin(Math.PI * Math.min(1, v ** 0.8)) ** 0.85 * (1 + 0.07 * Math.sin(v * 26)), tono = entre(0.8, 1.15);
  for (let i = 0; i < (L * W) / 13; i++) {
    const relleno = i < (L * W) / 90, lado = r() < 0.5 ? 1 : -1, v = entre(0.02, 0.93), k = Math.sqrt(r()) * 0.9, k1 = Math.min(1, k + 0.36), v1 = Math.min(0.99, v + 0.1 * (k1 - k) / 0.36), [ax, ay, a] = eje(v), [bx, by, b] = eje(v1);
    const c = mezclaColor(lado > 0 ? C.hojaClara : C.hoja, C.hojaOscura, sujeta(1 - k * 1.1 + entre(-0.15, 0.15))).map((q) => q * tono * entre(0.85, 1.15) * (relleno ? 0.6 : 1));
    puntada({ x0: ax - Math.sin(a) * ancho(v) * k * lado, y0: ay + Math.cos(a) * ancho(v) * k * lado, x1: bx - Math.sin(b) * ancho(v1) * k1 * lado, y1: by + Math.cos(b) * ancho(v1) * k1 * lado, z0: z + 8 * k + entre(0, 4) - relleno * 5, ancho: relleno ? 7 : entre(3, 4), arco: relleno ? 1 : 5, c,
      gx: -Math.sin(a) * lado * -0.45, gy: Math.cos(a) * lado * -0.45, grupo: GRUPO.flor, t: t + v * 0.3 + r() * 0.08 });
  }
  const nervio = []; for (let i = 0; i <= 16; i++) nervio.push(eje((i / 16) * 0.97).slice(0, 2));
  cordon(nervio, { paso: 11, ancho: 5, z: z + 13, grupo: GRUPO.flor, cuando: (k) => t + 0.1 + k * 0.3 });
}
function oro() {
  const { x, y, radio } = TIGRE.disco, [ta, tb] = TIEMPOS.disco;
  for (let i = 0, d = 170; d <= radio; i++, d += 9.5) {   // sol de hilo de oro tendido en círculos
    const n = 90, inicio = i * 2.399, pts = []; for (let k = 0; k <= n; k++) pts.push([x + Math.cos(inicio + (k / n) * 6.283) * d, y + Math.sin(inicio + (k / n) * 6.283) * d]);
    const t = mezcla(ta, tb, i / 34) - (i % 3) * 0.12; cordon(pts, { paso: 14, ancho: 6.4, z: 6, cuando: (k) => t + k * 0.75 });
  }
  for (const d of [radio + 16, radio + 25]) { const pts = []; for (let k = 0; k <= 120; k++) pts.push([x + Math.cos(k / 19.1) * d, y + Math.sin(k / 19.1) * d]); cordon(pts, { paso: 14, ancho: 8, z: 8, cuando: (k) => ta + 0.3 + k * 1.2 }); }
  const voluta = (cx, cy, R, giro, e, t) => { for (const s of [0, 9]) { const pts = []; for (let k = 0; k <= 60; k++) { const a = giro + e * k * 0.17, q = (R - s) * (1 - (k / 60) * 0.86); pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.86]); } cordon(pts, { paso: 11, ancho: 6, z: 6, cuando: (k) => t + k * 0.6 }); } };
  for (const e of [1, -1]) {   // nubes de oro arriba y abajo
    const X = (q) => 540 + e * q;
    voluta(X(400), 175, 78, e > 0 ? 2.6 : 0.5, e, -0.5); voluta(X(275), 128, 56, e > 0 ? 2.4 : 0.7, e, -0.3); voluta(X(478), 300, 46, e > 0 ? 3 : 0.14, -e, -0.2); voluta(X(150), 92, 44, e > 0 ? 2.4 : 0.7, e, 0);
    for (const s of [0, 9, 18]) cordon(curva([[X(80), 150 + s], [X(210), 196 + s], [X(330), 262 + s], [X(420), 268 + s], [X(500), 228 + s]], 40), { paso: 12, ancho: 6, z: 6, cuando: (k) => -0.4 + s * 0.01 + k * 0.7 });
  }
}
// Hebras sueltas que cruzan la tela tirando de una aguja y se meten en el bordado
export const VIAJES = [];
function viajeros() {
  const tintes = [C.naranja, C.oro, C.crema, C.oro, C.naranja, C.carmin, C.oro, C.hojaClara];
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4, lejos = 760, x = 540, y = 900, t0 = -0.55 + i * 0.062, dura = entre(0.75, 1.05), giro = entre(-1, 1), R0 = entre(120, 330);
    const pts = curva([[x + Math.cos(a) * lejos, y + Math.sin(a) * lejos * 1.35], [x + Math.cos(a + giro * 0.5) * 520, y + Math.sin(a + giro * 0.5) * 640], [x + Math.cos(a + giro * 1.3) * 330, y + Math.sin(a + giro * 1.3) * 420], [x + Math.cos(a + giro * 2.3) * 300, y + Math.sin(a + giro * 2.3) * 330], [x + Math.cos(a + giro * 3) * R0, y - 100 + Math.sin(a + giro * 3) * R0]], 90);
    const z = (k) => 215 - 120 * suave(0.86, 1, k) + 18 * Math.sin(k * 11 + i), c = tintes[i % tintes.length], cuando = (k) => t0 + dura * k;
    cordon(pts, { paso: 13, ancho: c === C.oro ? 5.5 : 4.6, c, mat: c === C.oro ? ORO : SEDA, z, cuando, fin: (k) => t0 + dura * (0.55 + k * 0.72) });
    VIAJES.push({ pts: aCompas(pts, 90), z, t0, dura });
  }
}

// Con el rugido saltan hebras de seda y oro por detrás de la cabeza y forman una melena
function estallido() {
  for (let i = 0; i < 96; i++) {
    const a = -Math.PI * 1.13 + (i / 95) * Math.PI * 1.26 + entre(-0.03, 0.03), largo = entre(330, 640), rizo = entre(-0.35, 0.35), pts = [];
    for (let k = 0; k <= 30; k++) { const f = k / 30, d = 250 + largo * f, b = a + rizo * f * f + 0.05 * Math.sin(f * 7 + i); pts.push([540 + Math.cos(b) * d, 760 + Math.sin(b) * d * 1.05]); }
    const c = [C.oro, C.naranja, C.oro, C.carmin, C.crema][i % 5], t = ACTO.remata + 0.02 + r() * 0.12, dur = entre(0.22, 0.4);
    cordon(pts, { paso: 13, ancho: c === C.oro ? 5 : entre(3.4, 4.6), c, mat: c === C.oro ? ORO : SEDA, z: (k) => 34 + 190 * k ** 1.3, grupo: GRUPO.estallido, cuando: (k) => t + dur * (1 - (1 - k) ** 0.5) });
  }
}

export function bordar() {
  const T = TIEMPOS;
  oro();
  const rosa = [[0, C.granate], [0.35, C.carmin], [0.72, C.rosa], [1, C.rosaClaro]], coral = [[0, C.granate], [0.3, C.carmin], [0.8, C.carmin], [1, C.rosa]];
  const hojas = [[150, 1330, -2.2, 250, 62], [60, 1290, -1.35, 230, 54], [950, 1320, -0.9, 250, 62], [1030, 1270, -1.75, 220, 52], [330, 1450, -1.9, 190, 48], [750, 1470, -1.2, 190, 48], [60, 1660, 2.7, 210, 60], [1020, 1690, 0.4, 210, 60],
    [360, 1660, 2.2, 230, 62], [720, 1670, 0.9, 230, 62], [380, 1800, 1.9, 200, 56], [740, 1800, 1.1, 200, 56], [150, 1740, 1.6, 230, 60], [930, 1770, 1.5, 230, 60], [110, 500, -2.6, 150, 40], [80, 560, 2.2, 190, 46], [975, 480, -0.5, 150, 40], [1000, 545, 0.9, 190, 46], [45, 760, 1.9, 170, 40], [1035, 740, 1.2, 170, 40]];
  hojas.forEach(([x, y, a, L, W], i) => hoja(x, y, a, L, W, mezcla(...T.hojas, (i * 0.37) % 1)));
  peonia(70, 480, 104, coral, [T.flores[0] + 0.3, T.flores[1]], 0.4, 40); peonia(1012, 462, 100, coral, [T.flores[0] + 0.5, T.flores[1]], 1.4, 40);
  peonia(198, 1500, 226, rosa, T.flores, 0.2, 105); peonia(886, 1516, 236, rosa, [T.flores[0] + 0.25, T.flores[1] + 0.1], 0.9, 105); peonia(536, 1668, 226, coral, [T.flores[0] + 0.45, T.flores[1] + 0.2], 0.5, 125);
  tigre();
  viajeros();
  estallido();
  return new Float32Array(lista);
}
