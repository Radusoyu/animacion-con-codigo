// La presentadora. Todo sale de una postura: { x, y, estira, inclina, yaw, pitch, roll, boca, ojos, manos... }.
// La cara vive sobre un volumen: cada rasgo se coloca en 3D y se gira, por eso la cabeza gira de verdad.
import { TINTA, suaviza, ruta, contorno, trazo, forma, tubo } from './trazo.js';
import { mano } from './mano.js';
import { mezcla, limita, azar } from './utiles.js';

const punto = (o, x, y, a) => [o[0] + x * Math.cos(a) - y * Math.sin(a), o[1] + x * Math.sin(a) + y * Math.cos(a)];
const elipse = (cx, cy, rx, ry, n = 18, a = 0) => Array.from({ length: n }, (_, i) => { const h = i / n * 6.2832, x = Math.cos(h) * rx, y = Math.sin(h) * ry; return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; });

function cabeza(P) {                                          // proyección de los puntos de la cabeza
  const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
  const p3 = (x, y, z) => { const X = x * cy + z * sy, Z = -x * sy + z * cy; return [X, y * cp + Z * sp, Z * cp - y * sp]; };
  const piel = (x, y, d = 0) => { const k = Math.max(0, 1 - (x / 232) ** 2 - ((y - 10) / 330) ** 2); return p3(x, y, 195 * Math.sqrt(k) + d); };
  return { p3, piel, en: (l, d = 0) => l.map(([x, y, e]) => { const q = piel(x, y, d); return e ? [q[0], q[1], e] : [q[0], q[1]]; }) };
}
// Mechón: raíz y punta en 3D; la punta llega tarde al movimiento (arrastre) y se mueve con el aire.
function mechon(g, H, P, C, i, [x0, y0, z0], [x1, y1, z1], [x2, y2, z2], [x3, y3, z3], ancho, op = {}) {
  const v = P.pelo, aire = Math.sin(P.t * 3.1 + i * 1.7) * 5 + P.viento * (26 + 10 * Math.sin(P.t * 13 + i * 2.1));
  const q = (x, y, z, k) => { const a = H.p3(x, y, z); return [a[0] + (v[0] + aire) * k * k, a[1] + v[1] * k * k]; };
  const eje = [q(x0, y0, z0, 0), q(x1, y1, z1, .45), q(x2, y2, z2, .8), q(x3, y3, z3, 1.1)];
  const p = tubo(eje, op.perfil || [ancho * .55, ancho, ancho * .82, 5], 14);
  forma(g, p, { c: op.c || C.pelo, s: C.peloS, l: C.peloL, sombra: ancho * .24, borde: 6, grosor: 7 });
  const m = suaviza(eje, false, 3); trazo(g, m.slice(2, -1).map(([x, y], j) => [x + ancho * .12 * Math.sin(j), y]), 4.5, C.peloLin);
  return eje;
}

function ojo(g, H, P, C, lado) {                              // lado: -1 izquierda de la imagen, 1 derecha
  const cx = lado * 84, cy = 14, ab = limita(lado > 0 ? P.ojoD : P.ojoI, 0, 1.25), w = 50, sup = mezcla(27 - P.pomulo * 46, -47, ab), inf = mezcla(14, 33, limita(ab * 1.2)) - P.pomulo * 11;
  const L = (x, y) => [cx + x * lado, cy + y];
  const arriba = [L(-w * .92, 12), L(-w * .55, mezcla(15, sup * .80, limita(ab * 3))), L(0, sup), L(w * .55, sup * .82), L(w * 1.02, -4)], abajo = [L(w * .72, inf * .72), L(0, inf), L(-w * .6, inf * .76)];
  const hueco = H.en([[...arriba[0], 1], ...arriba.slice(1, 4), [...arriba[4], 1], ...abajo], 2), sup3 = H.en(arriba, 4);
  if (ab > .07) {
    g.save(); g.beginPath(); ruta(g, suaviza(hueco)); g.fillStyle = C.blanco; g.fill(); g.clip();
    const [ix, iy] = H.piel(cx + P.mira[0] * 19, cy - 3 + P.mira[1] * 14, 2), f = Math.max(.6, Math.cos(P.yaw + cx / 300));
    const disco = (r, c, dx = 0, dy = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(ix + dx, iy + dy, r * f, r, 0, 0, 7); g.fill(); };
    disco(33, TINTA.color); disco(28.5, C.iris); g.save(); g.beginPath(); g.ellipse(ix, iy, 28 * f, 28, 0, 0, 7); g.clip(); g.fillStyle = C.irisL; g.beginPath(); g.ellipse(ix, iy + 25, 26 * f, 20, 0, 0, 7); g.fill(); g.restore();
    disco(15.5, TINTA.color); disco(9, '#fff', -10 * f, -12); disco(4.5, '#fff', 10 * f, 9);
    g.beginPath(); ruta(g, suaviza(H.en(arriba, 2), false), false); const u = H.en([L(w * 1.1, -90), L(-w * 1.1, -90)]); g.lineTo(...u[0]); g.lineTo(...u[1]); g.closePath(); g.translate(0, 11); g.fillStyle = C.blancoS; g.globalCompositeOperation = 'multiply'; g.fill();
    g.restore();
  }
  const pest = (s) => .5 + .62 * s;                          // pestaña de arriba, más gruesa hacia fuera, con rabillo
  trazo(g, [...sup3, H.en([L(w * 1.32, -17)], 0)[0]], 17, TINTA.color, (s) => Math.min(1, s * 6) * pest(s) * Math.min(1, (1 - s) * 7));
  trazo(g, H.en([L(w * .86, sup * .62), L(w * 1.12, sup * .72 - 4), L(w * 1.28, sup * .92 - 9)]), 9, TINTA.color, (s) => 1 - s);
  if (ab > .15) trazo(g, H.en([L(w * .82, inf * .62), L(w * .2, inf + 1), L(-w * .4, inf * .92)]), 4.5, C.pielLin);
  if (ab > .4) trazo(g, H.en([L(-w * .7, sup * .75 - 12), L(0, sup - 15), L(w * .8, sup * .72 - 10)]), 4.5, C.pielLin);
  else if (ab < .12) trazo(g, H.en([L(-w * .4, 28), L(w * .3, 32)]), 4, C.pielLin);
  // ceja
  const [alto, giro] = lado > 0 ? P.cejaD : P.cejaI, e = (x, y) => L(x, -76 - alto * 20 + y - giro * x * .32);
  trazo(g, H.en([e(-w * .95, 8), e(-w * .3, -7), e(w * .4, -10), e(w * 1.15, 9)], 6), 19, C.ceja, (s) => (s < .12 ? .55 + s * 3.7 : 1 - (s - .12) * .82));
}

function boca(g, H, P, C) {                                   // [ancho, abierta, sonrisa, dientes arriba, lengua, morritos]
  const [w, a, s, d, l, m] = P.boca, cy = 146, sup = [], inf = [];
  for (let i = 0; i <= 8; i++) { const u = i / 4 - 1, e = 1 - u * u; sup.push([u * w + P.ladea * 5, cy - s * 15 * u * u - a * .30 * e ** .7 + s * 7 * e + (Math.abs(u) < .3 ? m * 3 : 0)]); inf.push([u * w + P.ladea * 5, cy - s * 15 * u * u + a * .78 * e ** .62 + s * 7 * e]); }
  const S = H.en(sup, 8), I = H.en(inf, 8), aire = suaviza([[...S[0], 1], ...S.slice(1, 8), [...S[8], 1], ...I.slice(1, 8).reverse()]);
  if (a > 3) {
    g.save(); g.beginPath(); ruta(g, aire); g.fillStyle = C.boca; g.fill(); g.clip();
    const c = H.piel(P.ladea * 5, cy + a * .78 + s * 7 + 12 - l * 26, 6); g.fillStyle = C.lengua; g.beginPath(); g.ellipse(c[0], c[1], w * .62, 25, 0, 0, 7); g.fill();
    if (d > .02) { const t = S.map(([x, y], i) => [x, y + d * (10 + 13 * (1 - (i / 4 - 1) ** 2))]); g.beginPath(); ruta(g, [...suaviza(S, false), ...suaviza(t, false).reverse()]); g.fillStyle = '#fffaf0'; g.fill(); }
    g.restore(); contorno(g, aire, { grosor: 6.5 });
  } else trazo(g, S, 9, TINTA.color, (x) => .55 + .45 * Math.sin(x * 3.14));
  for (const i of [0, 8]) { const k = i ? 1 : -1, q = S[i]; trazo(g, [[q[0] - 1 * k, q[1] - 6], [q[0] + 6 * k, q[1]], [q[0] + 3 * k, q[1] + 7]], 6 * limita(.3 + s)); }
  const b = I[4]; trazo(g, [[b[0] - w * .32, b[1] + 15], [b[0], b[1] + 19 + m * 3], [b[0] + w * .32, b[1] + 15]], 5, C.pielLin);
}

export function pintaCabeza(g, P, C, capa) {
  const H = cabeza(P), en3 = (l) => l.map(([x, y, z]) => H.p3(x, y, z).slice(0, 2));
  if (capa === 'atras') {                                     // melena de detrás: masa grande y mechones con volumen
    const M = (i, ...r) => mechon(g, H, P, { ...C, pelo: C.peloAtras }, i, ...r);
    const v = P.pelo, masa = [[-150, -225], [0, -275], [150, -230], [248, -110], [282, 40], [276, 175], [205, 268], [0, 250], [-205, 268], [-276, 175], [-282, 40], [-248, -110]].map(([x, y]) => { const k = Math.max(0, (y + 60) / 330), q = H.p3(x, y, -60); return [q[0] + v[0] * k * k, q[1] + v[1] * k * k]; });
    forma(g, suaviza(masa), { c: C.peloAtras, s: C.peloS, sombra: 40 });
    for (const s of [-1, 1]) { M(3 + s, [s * 60, 60, -110], [s * 105, 200, -110], [s * 90, 300, -100], [s * 128, 352, -90], 96);
      M(6 + s, [s * 150, -40, -80], [s * 232, 150, -80], [s * 190, 278, -70], [s * 246, 330, -60], 108); M(9 + s, [s * 190, -120, -40], [s * 296, 60, -40], [s * 250, 215, -30], [s * 322, 262, -20], 112); }
    return;
  }
  // cuello de la cara, oreja y contorno de la cara
  const lejos = Math.sign(P.yaw) || 1, orj = (s) => { const f = en3([[s * 186, -14, -20], [s * 214, -26, -32], [s * 226, 6, -38], [s * 212, 46, -30], [s * 184, 58, -15]]); forma(g, suaviza(f), { c: C.piel, s: C.pielS, sombra: 10, borde: 3 });
    const b = H.p3(s * 206, 60, -28), a = P.pendiente + P.roll * -1; g.save(); g.translate(b[0], b[1]); g.rotate(a); forma(g, elipse(0, 7, 8, 8), { c: C.oro, linea: true, grosor: 4 }); forma(g, suaviza([[0, 14, 1], [23, 52], [0, 76], [-23, 52]]), { c: C.acento, s: C.acentoS, l: C.oro, sombra: 9, borde: 4, grosor: 6 }); g.restore(); };
  orj(-lejos); if (Math.abs(P.yaw) < .28) orj(lejos);
  const cara = suaviza(en3([[0, -236, 40], [118, -205, 25], [184, -110, 15], [193, -10, 25], [180, 78, 35], [146, 160, 55], [82, 222, 92], [0, 246, 112], [-82, 222, 92], [-146, 160, 55], [-180, 78, 35], [-193, -10, 25], [-184, -110, 15], [-118, -205, 25]]));
  forma(g, cara, { c: C.piel, s: C.pielS, l: C.pielL, sombra: 25, borde: 8, dentro: () => {
    g.fillStyle = C.pielS; g.beginPath(); ruta(g, suaviza(H.en([[-190, -190], [-190, -52], [-120, -98], [-40, -128], [60, -96], [150, -48], [205, -10], [205, -190]]))); g.fill();     // sombra que echa el flequillo
    for (const s of [-1, 1]) { const q = H.piel(s * 122, 88); g.fillStyle = C.rubor; g.beginPath(); g.ellipse(q[0], q[1], 40 * Math.max(.3, Math.cos(P.yaw + s * .55)), 24, 0, 0, 7); g.fill(); [[-20, -5], [-3, 6], [14, -6], [27, 7]].forEach(([x, y]) => { const f = H.piel(s * (118 + x), 72 + y); g.fillStyle = C.peca; g.beginPath(); g.arc(f[0], f[1], 3.4, 0, 7); g.fill(); }); }
  } });
  boca(g, H, P, C); ojo(g, H, P, C, -1); ojo(g, H, P, C, 1);
  // nariz: sobresale, así que al girar la cabeza se adelanta a los demás rasgos
  const nz = (l) => l.map(([x, y, d]) => H.piel(x, y, d)), k = P.yaw >= 0 ? 1 : -1;
  g.fillStyle = C.pielS; g.beginPath(); ruta(g, suaviza(nz([[-17, 92, 6], [k * 4, 74, 34], [17, 92, 6], [2, 101, 6]]))); g.fill();
  trazo(g, nz([[k * 11, 34, 16], [k * 13, 60, 34], [k * 15, 77, 44], [k * 2, 91, 30], [k * -11, 90, 14]]), 7.5, TINTA.color, (s) => s < .4 ? s * 1.2 : 1 - (s - .4) * .9);
  g.fillStyle = C.pielLin; const lunar = H.piel(58, 172); g.beginPath(); g.arc(lunar[0], lunar[1], 5, 0, 7); g.fill();
  // pelo de delante: coronilla y flequillo que nacen de la raya
  const v = P.pelo, casco = suaviza([[-72, -214, 95], [-150, -178, 85], [-196, -96, 60], [-206, 6, 30], [-238, 26, -10], [-262, -70, -30], [-232, -196, -30], [-130, -290, -20], [10, -318, -10], [150, -286, -20], [240, -190, -30], [264, -66, -30], [240, 26, -10], [208, 0, 30], [192, -92, 60], [110, -160, 100]].map(([x, y, z]) => { const q = H.p3(x, y, z), k = Math.max(0, (y + 200) / 260); return [q[0] + v[0] * .25 * k, q[1] + v[1] * .2 * k]; }));
  const F = (i, ...r) => mechon(g, H, i > 21 ? { ...P, pelo: [v[0] * .5, limita(v[1] * .3, -45, 10)], viento: P.viento * .7 } : P, C, i, ...r);
  F(20, [-185, -120, 20], [-238, 10, 25], [-214, 128, 30], [-262, 214, 30], 88); F(21, [185, -120, 20], [240, 10, 25], [216, 128, 30], [268, 205, 30], 92);
  forma(g, casco, { c: C.pelo, s: C.peloS, l: C.peloL, sombra: 30, borde: 10, dentro: () => { for (const [a, b, c2, w] of [[[-190, -160], [-130, -232], [-60, -262], 26], [[-20, -270], [70, -266], [150, -222], 24], [[-215, -100], [-196, -150], [-182, -170], 14]]) trazo(g, [a, b, c2].map(([x, y]) => H.p3(x, y, 60).slice(0, 2)), w, C.peloL); } });
  F(22, [-66, -236, 85], [-140, -170, 130], [-184, -72, 100], [-206, 30, 75], 84, { perfil: [40, 90, 66, 5] });
  F(23, [-60, -244, 85], [70, -196, 160], [168, -92, 105], [208, 44, 72], 104, { perfil: [46, 112, 84, 5] });
  F(24, [-64, -248, 90], [36, -178, 168], [96, -118, 160], [158, -58, 120], 74, { perfil: [36, 78, 56, 4] });
  F(25, [-70, -246, 90], [-52, -176, 170], [6, -122, 176], [58, -92, 160], 58, { perfil: [30, 62, 44, 4] });
}

function brazo(g, hombro, muneca, fuera, C, L1 = 262, L2 = 236) {   // dos huesos y manga con pliegues
  let dx = muneca[0] - hombro[0], dy = muneca[1] - hombro[1], d = Math.hypot(dx, dy); const m = L1 + L2 - 4; if (d > m) { dx *= m / d; dy *= m / d; d = m; } d = Math.max(d, 70);
  // El codo sale siempre hacia fuera; entre medias se acerca a la cámara (se acorta) en vez de saltar de lado.
  const ux = dx / d, uy = dy / d, b = Math.acos(limita((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = limita((-uy * fuera + ux * .55) * 2.6, -1, 1);
  const dobla = k, codo = [hombro[0] + ux * Math.cos(b) * L1 - uy * Math.sin(b) * L1 * k, hombro[1] + uy * Math.cos(b) * L1 + ux * Math.sin(b) * L1 * k], fin = [hombro[0] + dx, hombro[1] + dy], ang = Math.atan2(fin[1] - codo[1], fin[0] - codo[0]);
  const u = [Math.cos(ang), Math.sin(ang)], n = [-u[1], u[0]], med = (p, q, k) => [mezcla(p[0], q[0], k), mezcla(p[1], q[1], k)];
  const op = { c: C.ropa, s: C.ropaS, l: C.ropaL, sombra: 25, borde: 9 };
  const funde = (p, r, dx = 0, dy = 0) => { g.fillStyle = C.ropa; g.beginPath(); g.arc(p[0] + dx, p[1] + dy, r, 0, 7); g.fill(); };
  forma(g, tubo([codo, med(hombro, codo, .5), hombro], [128, 142, 136], 12, true), op); funde(hombro, 61, -fuera * 16, 6);
  forma(g, tubo([med(codo, fin, .84), med(codo, fin, .45), codo], [102, 130, 130], 12, true), op); funde(med(codo, hombro, .06), 55);
  for (const [k, l, s] of [[-.02, 52, 1], [.12, 40, 1]]) { const p = med(codo, fin, k + .06), i = dobla > 0 ? 1 : -1; trazo(g, [[p[0] + n[0] * 62 * i, p[1] + n[1] * 62 * i], [p[0] + n[0] * (62 - l * .5) * i + u[0] * 9 * s, p[1] + n[1] * (62 - l * .5) * i + u[1] * 9 * s], [p[0] + n[0] * (62 - l) * i, p[1] + n[1] * (62 - l) * i]], 7); }
  const p1 = med(codo, fin, .80), p2 = med(codo, fin, 1.0); forma(g, tubo([p1, med(p1, p2, .5), p2], [104, 98, 88], 5), { c: C.puno, s: C.punoS, l: C.punoL, sombra: 18, borde: 6 });
  for (const k of [-.28, 0, .28]) trazo(g, [[p1[0] + u[0] * 9 + n[0] * k * 92, p1[1] + u[1] * 9 + n[1] * k * 92], [p2[0] - u[0] * 7 + n[0] * k * 84, p2[1] - u[1] * 7 + n[1] * k * 84]], 4, C.punoS);
  return { fin, ang };
}

function torso(g, P, C) {
  const tw = P.gira, X = (x, z = 0) => x * Math.cos(tw) + z * Math.sin(tw), T = (l) => suaviza(l.map(([x, y, z = 0, e]) => [X(x, z), y, e]));
  const res = 8 * Math.sin(P.t * 3.4) - P.aire * 8;
  forma(g, T([[-150, 640], [150, 640], [184, 800], [196, 1100], [188, 1700], [-188, 1700], [-196, 1100], [-184, 800]]), { c: C.pant, s: C.pantS, l: C.pantL, sombra: 40, dentro: () => { trazo(g, [[X(0, 60), 712], [X(6, 60), 800], [X(-10, 60), 850]], 6); trazo(g, [[X(0, 60), 850], [X(0), 1200], [X(0), 1700]], 9, TINTA.color, () => 1); for (const s of [-1, 1]) trazo(g, [[X(s * 150), 735], [X(s * 128), 790], [X(s * 166), 830]], 6); } });   // pantalón
  forma(g, T([[-158, 646, 40], [0, 664, 70], [158, 646, 40], [160, 690, 40], [0, 708, 70], [-160, 690, 40]]), { c: C.cinto, s: C.cintoS, sombra: 12, grosor: 6 });
  forma(g, suaviza([[X(0, 80) - 26, 662], [X(0, 80) + 26, 662], [X(0, 80) + 26, 708], [X(0, 80) - 26, 708]].map((p) => [...p, 1])), { c: C.oro, linea: true, grosor: 5 });
  forma(g, T([[-66, 318, 30], [0, 344, 40], [66, 318, 30], [170, 370, 10], [178, 520, 40], [162, 660, 40], [0, 680, 70], [-162, 660, 40], [-178, 520, 40], [-170, 370, 10]]), { c: C.camiseta, s: C.camisetaS, sombra: 34, dentro: () => {
    const cx = X(4, 95); g.save(); g.translate(cx, 520 + res * .4); g.scale(Math.cos(tw - .1), 1); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * 6.2832 + .13); g.fillStyle = C.acento; g.beginPath(); g.moveTo(-11, -56); g.lineTo(0, -86); g.lineTo(11, -56); g.fill(); g.restore(); } g.fillStyle = C.acento; g.beginPath(); g.arc(0, 0, 45, 0, 7); g.fill(); g.fillStyle = C.camiseta; g.beginPath(); g.arc(13, -11, 38, 0, 7); g.fill(); g.restore(); } });
  trazo(g, [[X(-64, 60), 326], [X(0, 80), 362], [X(64, 60), 326]], 12, C.camisetaS, () => 1);
  // cuello
  const cu = P.cuello; forma(g, suaviza([[cu[0] - 58, cu[1] - 34, 1], [cu[0] + 58, cu[1] - 34, 1], [X(60, 20), 300], [X(76, 20), 336], [X(0, 40), 366], [X(-76, 20), 336], [X(-60, 20), 300]]), { c: C.piel, s: C.pielS, sombra: 16, borde: 5, dentro: () => { g.fillStyle = C.pielS; g.beginPath(); g.ellipse(cu[0] + 14, cu[1] - 2, 88, 72, 0, 0, 7); g.fill(); } });
  trazo(g, [[X(-46, 50), 338], [X(-16, 60), 350]], 5, C.pielLin); trazo(g, [[X(46, 50), 338], [X(16, 60), 350]], 5, C.pielLin);
  // chaqueta abierta
  for (const s of [-1, 1]) {
    const vuela = P.falda * (s > 0 ? 1 : .8), j = T([[s * 74, 306, 30], [s * 160, 326, 0], [s * 232, 366, -10], [s * 256, 470, -10], [s * 244, 640, 0], [s * 250 + vuela * .5, 742, 0], [s * 122 + vuela, 762, 70], [s * 112 + vuela * .6, 620, 84], [s * 96, 470, 88], [s * 70, 380, 76]]);
    forma(g, j, { c: C.ropa, s: C.ropaS, l: C.ropaL, sombra: 34, borde: 11 });
    forma(g, T([[s * 246 + vuela * .4, 716, 0], [s * 252 + vuela * .5, 768, 0], [s * 124 + vuela, 794, 70], [s * 121 + vuela, 742, 70]]), { c: C.puno, s: C.punoS, l: C.punoL, sombra: 16, borde: 6 });
    trazo(g, [[X(s * 80, 80), 396], [X(s * 106, 90), 480], [X(s * 121, 88) + vuela * .5, 620], [X(s * 131, 75) + vuela, 744]], 9, C.oro, () => 1);
    trazo(g, [[X(s * 226), 560], [X(s * 186, 30), 584], [X(s * 160, 45), 576]], 7); trazo(g, [[X(s * 232), 604], [X(s * 200, 25), 632]], 6);
    const bol = [[X(s * 166, 55), 648], [X(s * 212, 20), 590]]; trazo(g, bol, 13, TINTA.color, () => 1); trazo(g, bol, 5, C.oro, () => 1);
    forma(g, T([[s * 62, 292, 16], [s * 104, 284, -10], [s * 134, 318, 0], [s * 116, 380, 50], [s * 84, 414, 76], [s * 72, 362, 60]]), { c: C.puno, s: C.punoS, l: C.punoL, sombra: 14, borde: 6 });
    trazo(g, [[X(s * 88, 10), 308], [X(s * 102, 40), 346], [X(s * 88, 66), 392]], 4, C.punoS);
  }
}

// P: postura completa. C: paleta del escenario.
export function pintaPersonaje(g, P, C) {
  g.save(); g.translate(P.x, P.y + 1010); g.rotate(P.inclina); g.scale(1 / Math.sqrt(P.estira), P.estira); g.translate(0, -1010);
  const base = [P.adelanta, 215 + P.hombros * .3]; P.cuello = [base[0] * .8, base[1] + 20];
  const cab = (capa) => { g.save(); g.translate(base[0], base[1]); g.rotate(P.roll); g.scale(P.escalaCab, P.escalaCab); g.translate(0, -205); pintaCabeza(g, P, C, capa); g.restore(); };
  const piel = { c: C.piel, s: C.pielS, l: C.pielL, p: C.pielLin, una: C.acento }, tw = P.gira;
  const brazos = [['I', -1], ['D', 1]].map(([n, s]) => ({ m: P['mano' + n], h: [s * 196 * Math.cos(tw), 392 + P.hombros - s * Math.sin(tw) * 14], s }));
  const pon = ({ m, h, s }) => { const r = brazo(g, h, [m.x, m.y], s, C); mano(g, { x: r.fin[0] + Math.cos(r.ang) * 14, y: r.fin[1] + Math.sin(r.ang) * 14, ang: r.ang + Math.PI / 2 + m.giro, esc: m.esc || 1.12, espejo: (m.dorso ? 1 : -1) * s * -1, gesto: m.gesto, dorso: m.dorso }, piel); };
  cab('atras'); brazos.filter((b) => b.m.atras).forEach(pon); torso(g, P, C); cab('delante'); brazos.filter((b) => !b.m.atras).forEach(pon);
  g.restore();
}
