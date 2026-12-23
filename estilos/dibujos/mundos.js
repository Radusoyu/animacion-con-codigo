// Los dos escenarios y los iconos que saca de la mano. Cada fondo pinta sus capas con distinta profundidad.
import { TINTA, suaviza, ruta, trazo, forma, tubo } from './trazo.js';
import { mezcla, limita, tramo, suave, azar, muelle } from './utiles.js';

const capa = (g, camara, z, f) => { g.save(); camara(z); f(); g.restore(); };
const caja = (x, y, w, h) => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];
const redonda = (x, y, w, h, r) => suaviza([[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]], true, 4);
const poli = (g, p, c, cerrada = true) => { g.fillStyle = c; g.beginPath(); ruta(g, p, cerrada); g.fill(); };
const circulo = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
// Hoja grande con nervio; se dobla con el viento.
function hoja(g, x, y, ang, largo, ancho, c, s, l, dobla = .3, grosor = 7, cortes = 0) {
  const eje = Array.from({ length: 6 }, (_, i) => { const k = i / 5, a = ang + dobla * k * k; return [x + Math.cos(a) * largo * k, y + Math.sin(a) * largo * k]; });
  let p = tubo(eje, [ancho * .12, ancho * .85, ancho, ancho * .72, 4], 6);
  if (cortes) { const m = p.length; p = p.map((q, i) => { const k = i < m / 2 ? i / (m / 2) : (m - i) / (m / 2), e = eje[Math.min(5, Math.round(k * 5))], d = k > .18 && k < .92 && i % 5 === 2 ? .52 : 1; return [mezcla(e[0], q[0], d), mezcla(e[1], q[1], d)]; }); }
  forma(g, p, { c, s, l, sombra: ancho * .22, borde: 7, grosor }); trazo(g, eje.slice(0, 5), 8, s, (k) => 1 - k * .8);
  for (let i = 1; i < 5; i++) for (const d of [-1, 1]) { const a = ang + dobla * (i / 5) ** 2 + d * .8, e = eje[i]; trazo(g, [e, [e[0] + Math.cos(a) * ancho * .19, e[1] + Math.sin(a) * ancho * .19], [e[0] + Math.cos(a - d * .2) * ancho * .36, e[1] + Math.sin(a - d * .2) * ancho * .36]], 5, s, (k) => 1 - k); }
}

export function estudio(g, t, camara, personaje) {
  const L = '#a45a1c';                                        // línea de fondo, más suave que la del personaje
  capa(g, camara, .15, () => {
    poli(g, caja(-200, -200, 1500, 2400), '#f6ad38'); circulo(g, 560, 760, 520, '#fbc254'); circulo(g, 560, 760, 400, '#ffd377');
    for (let i = 0; i < 9; i++) { g.save(); g.translate(560, 760); g.rotate(i / 9 * 6.283 + t * .12); poli(g, [[-34, -560], [34, -560], [70, -1500], [-70, -1500]], 'rgba(255,211,119,.38)'); g.restore(); }
  });
  capa(g, camara, .4, () => {                                 // ventana con ciudad
    forma(g, caja(770, 300, 420, 560), { c: '#7fd0cf', s: '#5cb2b8', sombra: 30, colorLinea: L, dentro: () => { circulo(g, 930, 470, 60, '#fff0c2'); for (let i = 0; i < 6; i++) { const h = 120 + 170 * azar(i + 3); poli(g, caja(760 + i * 72, 860 - h, 66, h), i % 2 ? '#3a93a0' : '#2f7f90'); for (let j = 0; j < 5; j++) if (azar(i * 7 + j) > .4) poli(g, caja(774 + i * 72, 874 - h + j * 40, 14, 20), '#ffe08a'); } const n = (t * 26) % 520; for (const [x, y] of [[700 + n, 380], [560 + n, 440]]) { circulo(g, x, y, 26, '#fdf6e6'); circulo(g, x + 32, y - 10, 32, '#fdf6e6'); circulo(g, x + 66, y, 24, '#fdf6e6'); } } });
    poli(g, caja(968, 300, 16, 560), '#fff0cf'); poli(g, caja(770, 560, 420, 16), '#fff0cf'); forma(g, caja(744, 856, 470, 34), { c: '#fff0cf', s: '#dda15a', sombra: 12, colorLinea: L, grosor: 6 });
    const c = ['#e2553d', '#1c8f8a', '#fff0cf', '#c8391f', '#2f4a72', '#ffd06a'];
    for (const [y0, n] of [[640, 0], [930, 20], [1220, 40]]) { let x = 20; for (let i = 0; i < 8; i++) { const w = 26 + 20 * azar(n + i), h = 130 + 70 * azar(n + i + .5); if (azar(n + i + .2) < .16) { x += 34; continue; } forma(g, caja(x, y0 - h, w, h), { c: c[Math.floor(azar(n + i + .7) * 6)], s: 'rgba(110,40,20,.35)', sombra: 9, colorLinea: L, grosor: 5 }); poli(g, caja(x + 5, y0 - h + 22, w - 10, 7), 'rgba(255,240,207,.65)'); x += w + 3; }
      forma(g, caja(-60, y0, 410, 26), { c: '#c8722a', s: '#94501c', sombra: 9, colorLinea: L, grosor: 6 }); }
    for (let i = 0; i < 7; i++) hoja(g, 286, 636, -2.7 + i * .38, 130 + 40 * azar(i), 52, '#2c9a78', '#17695c', '#7fd6a0', .45 * (i - 3) / 3 + .05 * Math.sin(t * 2 + i), 5);
    forma(g, suaviza([[244, 580, 1], [330, 580, 1], [318, 640, 1], [256, 640, 1]]), { c: '#e2553d', s: '#a8341f', sombra: 12, colorLinea: L, grosor: 6 });
  });
  capa(g, camara, .6, () => { const b = .05 * Math.sin(t * 2.2) * Math.exp(-t * .3); g.save(); g.translate(170, -120); g.rotate(b); trazo(g, [[0, 0], [0, 200], [0, 330]], 8, TINTA.color, () => 1); poli(g, [[-90, 430], [90, 430], [300, 1100], [-260, 1100]], 'rgba(255,240,190,.20)'); circulo(g, 0, 436, 34, '#fff6d8'); forma(g, suaviza([[-34, 320, 1], [34, 320, 1], [70, 370], [118, 432, 1], [-118, 432, 1], [-70, 370]]), { c: '#12918a', s: '#0a625f', l: '#5fd3bf', sombra: 26 }); g.restore(); });
  personaje();
  capa(g, camara, 1.12, () => {                               // mesa: ella salta desde detrás
    const y = 1660 + 14 * Math.exp(-Math.max(0, t - .45) * 9) * Math.sin(Math.max(0, t - .45) * 40);
    poli(g, caja(-200, y + 40, 1500, 760), '#93401b'); forma(g, caja(-200, y, 1500, 90), { c: '#e07a35', s: '#b4531f', l: '#ffb46a', sombra: 26, borde: 14 }); for (let i = 0; i < 6; i++) trazo(g, [[-100 + i * 260, y + 30 + i % 3 * 14], [40 + i * 260, y + 26 + i % 3 * 14], [150 + i * 250, y + 34 + i % 3 * 14]], 5, '#b4531f');
    forma(g, redonda(120, y - 118, 118, 130, 22), { c: '#fff3dc', s: '#dcae86', sombra: 24, dentro: () => circulo(g, 178, y - 52, 26, '#f0563a') }); trazo(g, [[122, y - 92], [72, y - 74], [84, y - 28], [124, y - 22]], 17, TINTA.color, () => 1); trazo(g, [[122, y - 92], [72, y - 74], [84, y - 28], [124, y - 22]], 6, '#fff3dc', () => 1);
    for (const i of [0, 1]) trazo(g, [0, 1, 2, 3].map((k) => [158 + i * 40 + 13 * Math.sin(t * 3 + k * 1.6 + i), y - 140 - k * 34]), 11, 'rgba(255,250,235,.75)');
    g.save(); g.translate(890, y + 4); forma(g, [[-150, -150, 1], [96, -150, 1], [120, 0, 1], [-140, 0, 1]], { c: '#2f3f63', s: '#1d2744', l: '#6f8bbd', sombra: 20 }); circulo(g, -18, -76, 17, '#ffc23d'); g.restore();
  });
}

export function isla(g, t, camara, personaje) {
  const e = t - 3.6, sube = (d, f = 10, r = 5) => muelle(e - d, f, r);
  capa(g, camara, .1, () => {
    const c = g.createLinearGradient(0, 0, 0, 1300); [['0', '#07394a'], ['.45', '#0d6d73'], ['.8', '#38a392'], ['1', '#f3b46a']].forEach(([k, v]) => c.addColorStop(+k, v)); g.fillStyle = c; g.fillRect(-200, -200, 1500, 1600);
    for (let i = 0; i < 46; i++) { const b = .4 + .6 * Math.abs(Math.sin(t * 2.4 + i * 2)); circulo(g, azar(i) * 1200 - 60, azar(i + .5) * 640 - 40, 2 + 3.4 * azar(i + .7) * b, '#c9f5dc'); }
  });
  capa(g, camara, .25, () => {                                // sol a rayas que sube de golpe
    const y = 1500 - 740 * sube(.04, 8, 5), R = 455; g.save(); g.beginPath(); g.rect(-300, -300, 1700, 1560); g.clip();
    for (let i = 0; i < 16; i++) { g.save(); g.translate(540, y); g.rotate(i / 16 * 6.283 + t * .16); poli(g, [[-26, -500], [26, -500], [88, -1700], [-88, -1700]], 'rgba(255,166,84,.15)'); g.restore(); }
    circulo(g, 540, y, R + 60, 'rgba(255,170,90,.35)'); circulo(g, 540, y, R, '#ff7a45'); g.save(); g.beginPath(); g.arc(540, y, R, 0, 7); g.clip(); poli(g, caja(0, y - R, 1080, R * .78), '#ffa24d'); poli(g, caja(0, y - R, 1080, R * .42), '#ffc861'); for (let i = 0; i < 7; i++) poli(g, caja(0, y + 40 + i * 62, 1080, 10 + i * 7), '#0f6f74'); g.restore(); g.restore();
  });
  capa(g, camara, .4, () => {
    const y = 1260; poli(g, suaviza([[-200, 1400], [-120, 1120], [60, 960], [190, 1050], [300, 1190], [420, 1270], [420, 1400]]), '#0a5a64'); poli(g, suaviza([[720, 1400], [760, 1240], [880, 1080], [1010, 990], [1150, 1080], [1300, 1300], [1300, 1400]]), '#0c4f5e');
    poli(g, caja(-200, y, 1500, 900), '#0b5f6b'); for (let i = 0; i < 44; i++) { const k = azar(i + .1), yy = y + 14 + k * 420, w = (40 + 150 * k) * (.5 + .5 * Math.sin(t * 3 + i * 1.9)), x = 540 + (azar(i + .4) - .5) * (500 + 700 * k); trazo(g, [[x - w, yy], [x, yy + 3], [x + w, yy]], 7 + 9 * k, i % 3 ? '#ff9a55' : '#7fe0c4'); }
    for (let i = 0; i < 5; i++) { const x = 150 + i * 62 + t * 34, yy = 420 - i * 34 + 70 * (i % 2), a = 15 * Math.sin(t * 14 + i); trazo(g, [[x - 30, yy - a], [x - 12, yy - 9], [x, yy], [x + 12, yy - 9], [x + 30, yy - a]], 9, '#07323f'); }
  });
  capa(g, camara, .7, () => {                                 // palmeras
    for (const [x, y, h, s, d] of [[110, 1500, 940, 1, .06], [985, 1520, 800, -1, .10]]) { const k = mezcla(.55, 1, sube(d, 9, 5)), top = [x + s * 60 + 10 * Math.sin(t * 1.6), y - h * k + 900 * (1 - tramo(e, d - .1, d + .10)) ** 2];
      const b = top[1] + h * k; forma(g, tubo([[x - s * 40, b + 120], [x - s * 24, b - h * .4 * k], [x + s * 10, b - h * .75 * k], top], [66, 46, 38, 34], 8), { c: '#7a2c34', s: '#4a1430', l: '#ff8a3c', sombra: 17, borde: 9 }); for (let i = 1; i < 10; i++) { const q = i / 10, px = mezcla(x - s * 34, top[0], q), py = mezcla(b + 60, top[1], q); trazo(g, [[px - 20, py], [px, py + 9], [px + 20, py]], 5, '#4a1430'); }
      for (let i = 0; i < 8; i++) hoja(g, ...top, -3.3 + i * .50, 300 * k, 92 * k, i % 2 ? '#0f8a78' : '#0c7469', '#074a50', '#ffb15c', (i < 4 ? -.75 : .75) + .10 * Math.sin(t * 3 + i) - 1.0 * Math.exp(-Math.max(0, e) * 3), 6, 1); }
  });
  personaje();
  capa(g, camara, 1.3, () => {                                // hojas de primer plano que brotan
    const F = [[-20, 1900, -1.15, 640, 210, '#0f8a78', '#07525a'], [1100, 1910, -2.0, 660, 220, '#0c7a70', '#06464f'], [150, 1990, -1.45, 520, 190, '#ef4b46', '#9c1f3c'], [930, 2000, -1.72, 520, 190, '#ff7a3d', '#b8382f'], [-60, 1760, -.55, 420, 170, '#ffa93d', '#cf5a2c'], [1140, 1760, -2.62, 420, 170, '#ef4b46', '#9c1f3c'], [400, 2060, -1.75, 440, 170, '#0f8a78', '#07525a'], [700, 2060, -1.35, 440, 170, '#0d8074', '#06484f']];
    F.forEach(([x, y, a, l, w, c, s], i) => { const k = sube(.05 + i * .025, 10, 5); if (k > .02) hoja(g, x, y, a + .05 * Math.sin(t * 2.2 + i), l * k, w * Math.min(1, k), c, s, i % 2 ? '#ffd27a' : '#6fe0c0', (i % 2 ? -.4 : .4) + .06 * Math.sin(t * 2.7 + i), 9, i < 2 || i > 5 ? 1 : 0); });
  });
  for (let i = 0; i < 60; i++) {                              // pétalos que salen despedidos del chasquido
    const te = e - .02 * azar(i), a = azar(i + .1) * 6.283, v = 500 + 1500 * azar(i + .2), r = (1 - Math.exp(-te * 3)) / 3; if (te <= 0) continue;
    const x = 850 + Math.cos(a) * v * r + 60 * Math.sin(t * 3 + i) * te, y = 760 + Math.sin(a) * v * r + 170 * te * te + 60 * te, w = (15 + 17 * azar(i + .4)) * limita((Math.hypot((x - 540) / 1.15, Math.max(0, 800 - y)) - 230) / 90), giro = t * (2 + 5 * azar(i + .6)) + i, f = .25 + .75 * Math.abs(Math.cos(t * 5 + i));
    if (w < 9) continue; g.save(); g.translate(x, y); g.rotate(giro); g.scale(1, f); forma(g, suaviza([[-w, 0, 1], [0, -w * .62], [w, 0, 1], [0, w * .62]]), { c: ['#ffc23d', '#ef3f4a', '#7ff0d0', '#ff8a3c'][i % 4], s: 'rgba(80,10,40,.3)', sombra: 6, grosor: 4.5 }); g.restore();
  }
}

// ---------- Iconos ----------
const I = {
  play: (g) => { forma(g, suaviza(Array.from({ length: 12 }, (_, i) => [74 * Math.cos(i * .5236), 74 * Math.sin(i * .5236)])), { c: '#ffc23d', s: '#e08a26', l: '#fff0b0', sombra: 20, borde: 9 }); forma(g, [[-22, -36, 1], [42, 0, 1], [-22, 36, 1]], { c: '#2f3f63', grosor: 5 }); },
  bombilla: (g, t) => { for (let i = 0; i < 7; i++) { const a = -3.6 + i * .68, r = 92 + 8 * Math.sin(t * 9 + i); trazo(g, [[Math.cos(a) * r, -18 + Math.sin(a) * r], [Math.cos(a) * (r + 15), -18 + Math.sin(a) * (r + 15)], [Math.cos(a) * (r + 30), -18 + Math.sin(a) * (r + 30)]], 11, '#fff6d0'); } forma(g, suaviza([[0, -84], [48, -66], [66, -20], [44, 20], [27, 46], [-27, 46], [-44, 20], [-66, -20], [-48, -66]]), { c: '#ffd84a', s: '#ee9a26', l: '#fffbe0', sombra: 22, borde: 11 }); trazo(g, [[-20, 32], [-24, -10], [0, 8], [24, -10], [20, 32]], 7, '#b4531f', () => 1); forma(g, redonda(-28, 46, 56, 38, 9), { c: '#5a74a6', s: '#2f3f63', sombra: 12, grosor: 6 }); },
  camara: (g) => { forma(g, [[52, -14, 1], [104, -46, 1], [104, 48, 1], [52, 18, 1]], { c: '#0a625f', s: '#063f42', sombra: 12 }); forma(g, redonda(-86, -46, 144, 96, 22), { c: '#12918a', s: '#0a625f', l: '#5fd3bf', sombra: 20, borde: 8 }); for (const x of [-48, 20]) forma(g, suaviza(Array.from({ length: 10 }, (_, i) => [x + 32 * Math.cos(i * .628), -68 + 32 * Math.sin(i * .628)])), { c: '#ffc23d', s: '#d9822a', sombra: 11, grosor: 6 }); circulo(g, -50, -8, 9, '#f0563a'); },
  corazon: (g, t) => { const k = 1 + .09 * Math.sin(t * 12); g.scale(k, k); forma(g, suaviza([[0, 66, 1], [-70, 2], [-64, -52], [-26, -60], [0, -30, 1], [26, -60], [64, -52], [70, 2]]), { c: '#ff5a63', s: '#c42745', l: '#ffb0a8', sombra: 22, borde: 9 }); },
  bocadillo: (g, t) => { forma(g, suaviza([[-84, -10], [-66, -56], [0, -70], [66, -56], [84, -10], [62, 36], [4, 46], [-26, 48, 1], [-58, 82, 1], [-52, 40, 1]]), { c: '#fffaf0', s: '#dfb796', sombra: 18 }); for (let i = 0; i < 3; i++) circulo(g, -36 + i * 36, -10 - 11 * Math.max(0, Math.sin(t * 9 - i * .9)), 11, '#12918a'); },
  claqueta: (g, t) => { const a = -.42 * Math.abs(Math.sin(t * 4.4)); const raya = (y) => () => { for (let i = 0; i < 5; i++) poli(g, [[-90 + i * 44, y], [-68 + i * 44, y], [-84 + i * 44, y + 34], [-106 + i * 44, y + 34]], '#fffaf0'); }; g.save(); g.translate(-80, -24); g.rotate(a); g.translate(80, 24); forma(g, caja(-80, -60, 160, 32), { c: '#2f3f63', dentro: raya(-60) }); g.restore(); forma(g, caja(-80, -26, 160, 100), { c: '#2f3f63', s: '#1d2744', l: '#6f8bbd', sombra: 16, dentro: () => { for (const y of [6, 36]) poli(g, caja(-58, y, 116, 8), '#8fb0dc'); } }); },
};
const LISTA = ['bombilla', 'play', 'camara', 'corazon', 'bocadillo', 'claqueta'];
export function iconos(g, t, C, P, delante) {                 // brotan de la mano, giran alrededor de ella y vuelven al chasquido
  LISTA.forEach((n, i) => {
    const nace = 1.22 + i * .085, e = t - nace; if (e <= 0 || t > 3.72) return;
    const a = 3.35 + i / 6 * 6.283 * suave(t, nace, nace + .55) + 1.75 * (t - 1.3), z = Math.sin(a), k = suave(t, nace, nace + .50), rec = suave(t, 3.28 + i * .02, 3.58);
    if (rec < 1 && (z > 0) !== delante && k > .3 || (k <= .3 && !delante)) return;
    let x = 540 + 420 * Math.cos(a), y = 1035 + 205 * z + 22 * Math.sin(t * 3 + i * 2); const m = [190, 1080]; x = mezcla(m[0], x, k); y = mezcla(m[1], y, k) + 40 * Math.sin(k * Math.PI); x = mezcla(x, 905, rec ** .8); y = mezcla(y, 900, rec) + 190 * Math.sin(rec * Math.PI);
    const s = muelle(e, 13, 6) * (1.22 + .30 * z) * (1 - rec) ; if (s < .16) return; g.save(); g.translate(x, y); g.rotate(.16 * Math.sin(t * 2.6 + i * 1.3) + (1 - k) * -2.4 + rec * 3); g.scale(s * mezcla(1, .92 + .08 * Math.cos(t * 5 + i), k), s); I[n](g, t); g.restore();
  });
}
