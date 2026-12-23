// CÓMIC VIVO — una gata con capa cruza la página rompiendo viñetas y salta fuera del papel.
// gata.js = cuerpo y poses · imprenta.js = tinta, trama y planchas · ciudad.js = decorado y viñetas
import { rad, mezcla, lim, paso, sale, entra, curva, ruido, azar } from './util.js';
import { pose, mezclaPose, galope, esqueleto, capa, CU, CV } from './gata.js';
import { Pluma, cmy, poli, disco, trazo, calle, tejado, luna, nube, estrellas, contorno, marco, esquirlas, velocidad, polvo } from './ciudad.js';
import { crearImprenta } from './imprenta.js';

// ---- Lo fácil de cambiar --------------------------------------------------------------------------------------
const TRAMA = 9.5;                                  // separación de los puntos, en píxeles
const LINEA = 9;                                    // grosor del contorno
const DESAJUSTE = [[2.6, -1.4], [-2.2, 1.8], [.4, 3]];   // error de cada plancha: cian, magenta, amarillo
const NOCHE = cmy(1, .82, .08), NOCHE_CLARA = cmy(.92, .28, 0), PAPEL = cmy(0, 0, 0);
const T = { salto1: 1.0, rompe1: 1.42, cae1: 1.6, salto2: 2.22, rompe2: 2.64, cae2: 2.8, impulso: 3.2, vuelo: 3.36, tapa: 3.73, golpe: 3.89, destello: 4.5 };
const SUELO = [1430, 2440, 3420];                    // altura del tejado en cada viñeta

const fondo = new Pluma(), delante = new Pluma(), imprimir = crearImprenta(document.getElementById('c'));
const norm = (v) => v.map((x) => x / Math.hypot(...v));
const por = (A, B) => A.map((f) => [0, 1, 2].map((j) => f[0] * B[0][j] + f[1] * B[1][j] + f[2] * B[2][j]));
const giro = (guino, inclina, ladea) => { const [a, b, c] = [guino, inclina, ladea].map(rad), s = Math.sin, k = Math.cos;
  return por([[k(c), -s(c), 0], [s(c), k(c), 0], [0, 0, 1]], por([[1, 0, 0], [0, k(b), -s(b)], [0, s(b), k(b)]], [[k(a), 0, -s(a)], [0, 1, 0], [s(a), 0, k(a)]])); };

// ---- La actriz: dónde está, cómo mira y qué pose tiene en cada momento ----------------------------------------
const CAPA = { dir: 168, riza: 16, onda: 24, vueltas: 1.1, ritmo: 2.1, fase: 0, largo: 1.65, ancho: .46, alabeo: 52, pliegue: .055, cuenco: .1, lado: 0 };
function entre(t, claves) {                          // claves = [t, pose, suavizado?]
  let i = 0; while (i < claves.length - 2 && t > claves[i + 1][0]) i++;
  const [a, p] = claves[i], [b, q, f = (k) => paso(0, 1, k)] = claves[i + 1]; return mezclaPose(p, q, f(lim((t - a) / (b - a))));
}
const ZANCADA = 2.55;                                // zancadas por segundo
function actriz(t) {
  if (t >= T.tapa) return heroina(t);
  const g1 = galope(t * ZANCADA + .56), g2 = galope((t - T.cae1) * ZANCADA + .12);
  const v = entre(t, [[0, g1], [T.salto1 - .14, g1], [T.salto1, pose('agachada')], [T.salto1 + .14, pose('salto'), sale], [T.rompe1 + .02, pose('salto')], [T.cae1 - .06, pose('picado')], [T.cae1 + .07, pose('aterriza'), sale], [T.cae1 + .2, g2], [T.salto2 - .13, g2],
    [T.salto2, pose('agachada')], [T.salto2 + .14, pose('salto'), sale], [2.5, pose('recogida')], [T.cae2 - .05, pose('picado')], [T.cae2 + .08, pose('aterriza'), sale], [T.cae2 + .34, pose('alAcecho')], [T.impulso - .06, pose('alAcecho')], [T.vuelo - .03, pose('agachada')], [T.vuelo + .1, pose('embiste'), sale], [T.tapa, pose('embiste')]]);
  v[4] += curva([[0, 20], [T.salto1 - .1, 26], [T.salto1 + .2, 12], [T.rompe1, 0], [T.cae1, -24], [T.salto2, -26], [T.salto2 + .3, -8], [T.cae2, 0], [T.cae2 + .3, 16], [T.vuelo, 0]], t);   // mira al lector
  const x = curva([[0, 500], [T.salto1 - .1, 560], [T.salto1 + .15, 430], [T.rompe1, 600], [T.cae1, 640], [T.salto2 - .1, 540], [T.salto2 + .15, 640], [T.rompe2, 450], [T.cae2, 520], [T.cae2 + .3, 545], [T.vuelo, 545], [T.tapa, 560]], t);
  const s0 = SUELO[0], s1 = SUELO[1], s2 = SUELO[2];
  let pies = t < T.salto1 ? s0 - 26 * Math.max(0, -Math.cos(6.283 * (t * ZANCADA + .56))) * (1 - paso(T.salto1 - .2, T.salto1, t)) : t < T.cae1 ? arco(t, T.salto1, T.cae1, s0, s1, 330) : t < T.salto2 ? s1 - 22 * Math.max(0, -Math.cos(6.283 * ((t - T.cae1) * ZANCADA + .12))) * paso(T.cae1 + .2, T.cae1 + .3, t) * (1 - paso(T.salto2 - .2, T.salto2, t)) : t < T.cae2 ? arco(t, T.salto2, T.cae2, s1, s2, 260) : s2;
  const vuela = lim((t - T.vuelo) / (T.tapa - T.vuelo));
  const e = esqueleto(v, t), guino = curva([[0, 22], [T.salto1, 28], [T.salto1 + .2, 58], [T.cae1, 152], [T.salto2, 154], [T.salto2 + .2, 122], [T.rompe2, 100], [T.cae2, 62], [T.cae2 + .3, 66], [T.impulso, 78], [T.vuelo, 88], [T.tapa, 90]], t);
  const esc = mezcla(curva([[0, 372], [T.salto1, 390], [T.salto1 + .3, 590], [T.cae1, 400], [T.salto2, 390], [T.salto2 + .3, 610], [T.cae2, 420], [T.impulso, 445]], t), 1500, entra(vuela));
  const y = pies + e.bajo * esc * .98 - 520 * vuela ** 1.4 - 1500 * vuela ** 6;
  const aire = Math.max(paso(T.salto1, T.salto1 + .1, t) * (1 - paso(T.cae1, T.cae1 + .15, t)), paso(T.salto2, T.salto2 + .1, t) * (1 - paso(T.cae2, T.cae2 + .15, t)));
  const quieta = paso(T.cae2 + .1, T.cae2 + .45, t) * (1 - paso(T.impulso + .05, T.vuelo + .05, t));
  const c = { ...CAPA, dir: 168 - 58 * paso(T.rompe1 - .05, T.cae1, t) * (1 - paso(T.cae1 + .02, T.cae1 + .3, t)) - 62 * paso(T.rompe2 - .05, T.cae2, t) * (1 - paso(T.cae2 + .02, T.cae2 + .4, t)) + 36 * quieta, riza: 16 + 24 * quieta, onda: 24 - 12 * quieta, ancho: .46 + .16 * aire + .3 * vuela, alabeo: mezcla(52, 8, paso(T.rompe2, T.cae2 + .1, t)), lado: .35 * quieta };
  return { e, esc, x, y, pies, aire: Math.max(aire, vuela), R: giro(guino, mezcla(7, 14, vuela), -10 * paso(T.salto1, T.salto1 + .15, t) * (1 - paso(T.rompe1, T.cae1, t)) * -1), dist: mezcla(5.4 - 2 * aire, 1.9, paso(0, 1, vuela)), capa: capa(e, c, t), ceno: .45 + .35 * paso(T.cae2, T.impulso, t), oido: .12 + .55 * aire + .5 * vuela, luz: norm([-.5, .72, .62]), contra: norm([.85, .25, -.35]) };
}
const arco = (t, a, b, ya, yb, alto) => { const k = (t - a) / (b - a), s = -4 * alto; return mezcla(ya, yb, k ** 1.7) + s * k * (1 - k) * (1 - k * .5); };
function heroina(t) {
  const d = t - T.golpe, cae = lim((t - T.tapa) / (T.golpe - T.tapa)), v = entre(t, [[T.tapa, pose('embiste')], [T.golpe, pose('picado')], [T.golpe + .1, mezclaPose(pose('heroina'), pose('agachada'), .7), sale], [T.golpe + .34, pose('heroina')], [5.2, pose('heroina')]]);
  const res = d > 0 ? Math.exp(-6 * d) * Math.cos(d * 17) : 0, respira = Math.sin(t * 5) * .8; v[3] += respira + 8 * res; v[4] += 9 * paso(.1, .5, d); v[5] += 5 * paso(.15, .5, d);
  const e = esqueleto(v, t), esc = 610 + 14 * d;
  const c = { ...CAPA, dir: 112 + 26 * paso(0, .5, d) - 10 * Math.max(0, d), riza: 62, onda: 20, vueltas: .9, ritmo: 1.5, fase: 1.2, largo: 1.9, ancho: 1.02, alabeo: 0, pliegue: .085, cuenco: .34, lado: .1 };
  return { e, esc, aire: 0, x: 545, y: 1560 + e.bajo * esc * .93 - 1500 * (1 - cae) ** 1.2 + 22 * res, pies: 1560, R: giro(80, 10, 0), dist: 3.1, capa: capa(e, c, t), ceno: .62, oido: .08 + .3 * Math.max(0, res), luz: norm([-.55, .62, .66]), contra: norm([.75, .45, -.3]) };
}

// ---- La cámara recorre la página -------------------------------------------------------------------------------
const tiembla = (t, t0, f) => { const d = t - t0; return d < 0 || d > .5 ? 0 : f * Math.exp(-9 * d) * Math.sin(d * 70); };
function camara(t) {
  if (t >= T.tapa) { const d = t - T.golpe; return { x: 540, y: 960 + tiembla(t, T.golpe, 34), z: 1.03 + .035 * paso(T.golpe, 5.2, t), r: .8 * (1 - paso(T.golpe, 5.2, t)) }; }
  return { x: 540 + 14 * ruido(t * 1.3), y: curva([[0, 990], [T.salto1 - .1, 1030], [T.rompe1, 1420], [T.cae1 + .05, 2060], [T.salto2 - .05, 2090], [T.rompe2, 2480], [T.cae2 + .08, 3030], [T.impulso, 3010], [T.tapa, 2960]], t) + tiembla(t, T.rompe1, 26) + tiembla(t, T.rompe2, 26) + tiembla(t, T.cae2, 16),
    z: curva([[0, 1.0], [T.salto1, 1.06], [T.rompe1, 1.0], [T.cae1, 1.03], [T.salto2, 1.07], [T.rompe2, 1.0], [T.cae2, 1.02], [T.impulso, 1.12], [T.tapa, 1.0]], t), r: curva([[0, -1.6], [T.rompe1, 1.8], [T.salto2, 1.4], [T.rompe2, -1.8], [T.cae2, -1], [T.tapa, 0]], t) };
}

// ---- Páginas ---------------------------------------------------------------------------------------------------
function cielo(d, v, a, b, y0, y1) { const g = d.col.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); d.mancha(poli(contorno(v)), g); }
function paginaCarrera(d, t) {
  d.mancha(poli([[-900, -900], [2000, -900], [2000, 5000], [-900, 5000]]), PAPEL);
  const ab = (t0) => sale((t - t0) / .13);
  const V0 = [[42, -420], [1038, -420], [1038, 560], [42, 604]], V1 = [[42, 650], [1038, 606], [1038, 1600], [42, 1560]], V2 = [[42, 1606], [1038, 1646], [1038, 2570], [42, 2620]], V3 = [[42, 2666], [1038, 2616], [1038, 3680], [42, 3680]];
  V1.roto = [{ lado: 2, en: .33, radio: 300, fuera: 78, k: ab(T.rompe1), s: 3 }]; V2.roto = [{ lado: 0, en: .67, radio: 270, fuera: 60, k: ab(T.rompe1 + .02), s: 8 }, { lado: 2, en: .62, radio: 300, fuera: 78, k: ab(T.rompe2), s: 5 }]; V3.roto = [{ lado: 0, en: .38, radio: 270, fuera: 60, k: ab(T.rompe2 + .02), s: 11 }];
  const ve = camara(t), ve0 = ve.y - 1050, ve1 = ve.y + 1050, visible = (v) => v[2][1] > ve0 && v[0][1] < ve1;
  if (visible(V0)) { d.dentro(poli(contorno(V0)), () => { cielo(d, V0, NOCHE, cmy(1, .5, 0), 0, 640); estrellas(d, 42, -100, 1000, 480, 26, 4); nube(d, 260 + t * 14, 250, 300, 44, cmy(.75, .2, 0)); nube(d, 860 + t * 22, 380, 260, 36, cmy(.75, .2, 0)); calle(d, 'medio', 40, 1040, 640, 170, 190, 60 + t * 20, 21); }); marco(d, V0); }
  const corre1 = 1650 * t;
  if (visible(V1)) { d.dentro(poli(contorno(V1)), () => { cielo(d, V1, NOCHE, NOCHE_CLARA, 640, 1300); luna(d, 300 - t * 20, 850, 150); calle(d, 'lejos', 0, 1080, 1420, 150, 330, 300 + corre1 * .12, 5); calle(d, 'medio', 0, 1080, 1460, 230, 330, corre1 * .3, 9); velocidad(d, 40, 1040, 700, 1400, 13, t, 2, 2); tejado(d, 0, 1080, SUELO[0], corre1 * .85, 1640); velocidad(d, 40, 1040, 1180, 1430, 9, t, 31, false); }); estallido(d, V1, 700, 1590, t - T.rompe1, t); marco(d, V1); }
  const corre2 = -1650 * (t - T.cae1) * 1;
  if (visible(V2)) { d.dentro(poli(contorno(V2)), () => { cielo(d, V2, cmy(0, .5, 1), cmy(0, .06, .9), 1620, 2420); luna(d, 640, 2050, 330, .12); calle(d, 'medio', 0, 1080, 2470, 210, 400, 200 + corre2 * .12, 33); velocidad(d, 40, 1040, 1700, 2380, 12, t, 6, 1, -1); tejado(d, 0, 1080, SUELO[1], corre2 * .85, 2660, cmy(1, .7, .05)); velocidad(d, 40, 1040, 2150, 2440, 9, t, 77, false, -1); }); estallido(d, V2, 700, 1620, t - T.rompe1, t); estallido(d, V2, 420, 2600, t - T.rompe2, t); marco(d, V2); }
  if (visible(V3)) { d.dentro(poli(contorno(V3)), () => { cielo(d, V3, NOCHE, NOCHE_CLARA, 2640, 3420); estrellas(d, 42, 2660, 1000, 400, 22, 9); calle(d, 'lejos', 0, 1080, 3440, 160, 420, 90 + (t - 2.8) * 16, 51); calle(d, 'medio', 0, 1080, 3480, 280, 330, 130 + (t - 2.8) * 34, 62); tejado(d, 0, 1080, SUELO[2], 30, 3720);
      const k = paso(T.vuelo - .05, T.vuelo + .1, t); if (k > 0) rayos(d, 545, 3050, k, t); }); marco(d, V3); }
}
// Rayos de tinta y papel que nacen donde se rompe el borde
function estallido(d, v, x, y, dt, t) { const k = dt < 0 ? 0 : paso(0, .05, dt) * (1 - paso(.12, .36, dt)); if (k > 0) d.dentro(poli(contorno(v)), () => rayos(d, x, y, k * 1.3, t, 120 + 700 * dt)); }
function rayos(d, x, y, k, t, hueco = 330) { for (let i = 0; i < 46; i++) { const a = (i + azar(i) * .8) / 46 * 6.283, r0 = hueco + 160 * azar(i * 3 + Math.floor(t * 15)), g = .012 + .035 * azar(i * 5), R = 1700; const p = poli([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a - g * k) * R, y + Math.sin(a - g * k) * R], [x + Math.cos(a + g * k) * R, y + Math.sin(a + g * k) * R]]); i % 3 ? d.negro(p) : d.mancha(p, cmy(0, 0, .1)); } }
function paginaFinal(d, t) {
  const dt = t - T.golpe, g = d.col.createLinearGradient(0, 0, 0, 1500); g.addColorStop(0, cmy(1, .86, .1)); g.addColorStop(1, cmy(1, .5, 0)); d.mancha(poli([[-300, -300], [1400, -300], [1400, 2300], [-300, 2300]]), g);
  estrellas(d, -20, 0, 1120, 700, 34, 3); luna(d, 560, 740, 505, .16);
  nube(d, 90 + t * 16, 420, 330, 52, cmy(1, .62, .02)); nube(d, 1000 - t * 18, 930, 300, 46, cmy(1, .62, .02));
  calle(d, 'medio', -60, 1140, 1540, 190, 330, 40 + t * 9, 71);
  calle(d, 'cerca', -60, 1140, 1660, 260, 250, 90 + t * 20, 14);
  // cornisa de piedra
  const y = 1540; d.mancha(poli([[-60, y - 130], [1140, y - 148], [1140, 2100], [-60, 2100]]), cmy(.3, .1, .02)); d.linea([[-60, y - 130], [500, y - 142], [1140, y - 148]], 7, 10, 7);
  for (let i = 0; i < 7; i++) { const x = -20 + i * 185; d.linea([[540 + (x - 540) * .8, y - 138], [x, y + 215]], 2, 5, 7); }
  const y0 = y; { const y = y0 + 105; 
  d.negro(poli([[-60, y + 116], [1140, y + 104], [1140, y + 190], [-60, y + 196]]));
  for (let i = 0; i < 8; i++) { const x = -40 + i * 158; d.mancha(poli([[x, y + 128], [x + 96, y + 127], [x + 88, y + 250], [x + 14, y + 252]]), cmy(.55, .3, .02)); d.negro(poli([[x + 60, y + 127], [x + 96, y + 127], [x + 88, y + 250], [x + 48, y + 252]])); d.linea([[x, y + 128], [x + 14, y + 252], [x + 88, y + 250], [x + 96, y + 127]], 5, 8, 5); }
  d.negro(poli([[-60, y + 252], [1140, y + 246], [1140, y + 285], [-60, y + 290]]));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const x = -90 + j * 200 + (i % 2) * 100, Y = y + 288 + i * 74; if (azar(i * 7 + j) > .45) d.linea([[x + 6, Y + 5], [x + 90, Y + 3], [x + 196, Y + 5]], 3, 5, 2); d.linea([[x, Y], [x + 1, Y + 74]], 4, 7, 4); d.linea([[x, Y + 74], [x + 200, Y + 73]], 5, 8, 5); if (azar(i * 3 + j * 11) > .6) d.negro(poli([[x + 120, Y + 6], [x + 194, Y + 6], [x + 194, Y + 70], [x + 160, Y + 40]])); }
  }
  if (dt > 0) { const k = sale(dt / .12); for (let i = 0; i < 9; i++) { let x = 545 + (i - 4) * 46, Y = y + 20, a = 1.57 - (i - 4) * .3, m = [[x, Y]]; for (let j = 0; j < 4; j++) { a += (azar(i * 4 + j) - .5) * 1.1; x += Math.cos(a) * 44 * k; Y += Math.sin(a) * 26 * k; m.push([x, Y]); } d.linea(m, 10, 6, 1); } }   // grietas
}

// ---- Telón: la capa pasa por delante de la cámara -------------------------------------------------------------
function telon(t, cam) {
  const k = (t - T.tapa + .22) / .47; if (k <= 0 || k >= 1) return null;
  const m = new Float32Array((CU + 1) * (CV + 1) * 3), yc = mezcla(-3.3, 3.3, k + .06 * Math.sin(k * 6.283));
  for (let j = 0; j <= CV; j++) for (let i = 0; i <= CU; i++) { const u = i / CU * 2 - 1, v = j / CV * 2 - 1, o = 3 * (j * (CU + 1) + i), ab = 1 + .25 * v;
    const f = Math.sin(u * 9 * ab + v * 2.2 + t * 6) * .11 + Math.sin(u * 17 + v * 3.5 - t * 9) * .035;
    m[o] = u * 1.5 + v * .22 + f * .4; m[o + 1] = yc - v * 1.95 + .2 * Math.cos(u * 3 + t * 8) + .07 * Math.sin(u * 11); m[o + 2] = 1 + f * 1.6; }
  return { malla: m, R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], x: cam.x, y: cam.y, esc: 540 / cam.z, dist: 8, solapa: 1 };
}

// ---- Un fotograma ----------------------------------------------------------------------------------------------
window.listo = Promise.resolve();
window.pinta = (t) => {
  const cam = camara(t), a = actriz(t), c = Math.cos(rad(cam.r)) * cam.z, s = Math.sin(rad(cam.r)) * cam.z;
  const M = [c, s, -s, c, 540 - c * cam.x + s * cam.y, 960 - s * cam.x - c * cam.y], det = cam.z * cam.z, I = [c / det, -s / det, s / det, c / det];
  const aPantalla = [M[0], M[1], 0, M[2], M[3], 0, M[4], M[5], 1], aPagina = [I[0], I[1], 0, I[2], I[3], 0, -(I[0] * M[4] + I[2] * M[5]), -(I[1] * M[4] + I[3] * M[5]), 1];
  for (const d of [fondo, delante]) { d.limpia(); d.coloca(M); }
  if (t < T.tapa) {
    paginaCarrera(fondo, t); sombra(fondo, a, t);
    for (const [d, n, s, f] of [[fondo, 34, 3, 1.5], [delante, 6, 60, 2.1]]) { esquirlas(d, 700, 1600, t - T.rompe1, n, s, [.1, 1], f); esquirlas(d, 420, 2610, t - T.rompe2, n, s + 38, [-.1, 1], f); }
    polvo(delante, 640, SUELO[1], t - T.cae1, 9, 5); polvo(delante, 520, SUELO[2], t - T.cae2, 12, 15, 1.2); polvo(delante, 560, SUELO[0], t - T.salto1, 7, 25, .8); polvo(delante, 470, SUELO[1], t - T.salto2, 7, 35, .8);
  } else { paginaFinal(fondo, t); sombra(fondo, a, t); polvo(delante, 545, 1530, t - T.golpe, 14, 8, 1.6); esquirlas(delante, 545, 1500, t - T.golpe, 16, 90, [0, -1], .9); }
  bigotes(delante, a); if (t > T.destello) destello(delante, a, t - T.destello);
  const tl = telon(t, cam), base = { R: a.R, x: a.x, y: a.y, esc: a.esc, dist: a.dist };
  imprimir({ gata: { ...base, esq: a.e, ceno: a.ceno, oido: a.oido }, telas: [{ ...base, malla: a.capa }, ...(tl ? [tl] : [])], aPagina, aPantalla, luz: a.luz, contra: a.contra, linea: LINEA, halo: 5, sombra: [70 * a.aire * cam.z, 95 * a.aire * cam.z], paso: TRAMA, desvio: DESAJUSTE, fondoColor: fondo.col.canvas, fondoTinta: fondo.tin.canvas, delanteColor: delante.col.canvas, delanteTinta: delante.tin.canvas });
};
// Punto de la cabeza (en sus ejes) -> página
function enPagina(a, q) {
  const p = [0, 1, 2].map((i) => a.e.cabeza[i] + 1.24 * (q[0] * a.e.ejes[0][i] + q[1] * a.e.ejes[1][i] + q[2] * a.e.ejes[2][i])), v = a.R.map((f) => f[0] * p[0] + f[1] * p[1] + f[2] * p[2]), k = a.dist / Math.max(.2, a.dist - v[2]);
  return [a.x + v[0] * k * a.esc, a.y - v[1] * k * a.esc, v[2], k];
}
function bigotes(d, a) {
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const q = [0, .25, .5, .75, 1].map((k) => enPagina(a, [.17 - .1 * k * k, -.055 - i * .013 + (.03 - i * .035) * k - .035 * k * k, s * (.065 + .27 * k)]));
    if (q[0][2] < enPagina(a, [.05, -.05, 0])[2] - .02) continue;            // el lado que no se ve
    const g = a.esc * q[0][3] / 100; d.mancha(trazo(q, .5, g * 1.6, 1), PAPEL); d.linea(q, .6, g * .85, .4);
  }
}
function destello(d, a, dt) {
  const k = Math.sin(Math.PI * lim(dt / .42)); if (k <= 0) return; const [x, y] = enPagina(a, [.17, .05, .1]), L = 170 * k, g = dt * 1.1, p = [];
  for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283 + g, r = i % 4 === 0 ? L : i % 4 === 2 ? L * .34 : L * .1; p.push([x + Math.cos(an) * r, y + Math.sin(an) * r]); }
  d.negro(poli(p.map(([X, Y]) => [x + (X - x) * 1.13, y + (Y - y) * 1.13]))); d.mancha(poli(p), PAPEL);
}
function sombra(d, a, t) {
  const suelo = t >= T.tapa ? 1530 : t < T.salto1 + .3 ? SUELO[0] : t < T.salto2 + .3 ? SUELO[1] : SUELO[2], alto = lim((suelo - a.pies + (t >= T.tapa ? 1560 - (a.y - a.e.bajo * a.esc * .93) : 0)) / 420), w = a.esc * mezcla(.9, .3, alto) * (t > T.cae2 ? .85 : .95), mx = t >= T.tapa ? [-99, 2000] : [50, 1030]; if (alto >= 1 || a.pies > suelo + 60) return;
  const p = []; for (let i = 0; i <= 40; i++) { const q = i / 40 * 6.283, r = 1 + .1 * ruido(i * 1.7); p.push([lim(a.x + Math.cos(q) * w * r, ...mx), suelo + 14 + Math.sin(q) * w * .085 * r]); } d.negro(poli(p));
}
