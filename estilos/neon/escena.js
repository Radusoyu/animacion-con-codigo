// NEÓN: un letrero antiguo en un callejón mojado. El flamenco se enciende, aletea por posturas, se suelta y aterriza en el charco.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { flamenco } from './flamenco.js';
import { Tubos, Luces, TIPO } from './tubos.js';
import { U, matTubo, matEstela, matLadrillo, matMortero, matChapa, matSuelo, matTira } from './materiales.js';
import { Revelado } from './revelado.js';
import { mezcla, limita, tramo, suave, azar, curva, claves } from './utiles.js';

// ---------- Lo fácil de cambiar ----------
const COLOR = { coral: [1, .13, .055], ambar: [1, .40, .07], crema: [1, .62, .34], turquesa: [.03, .80, .62] };
const T = { suelta: 2.2, golpe: 3.5 };                       // segundos: se separa de la pared y toca el charco
const POSTURAS = [1.22, .42, -.70];                          // ángulos del ala dibujados en la pared
const COMPAS = [[1.22, 0], [1.42, 1], [1.58, 2], [1.74, 1], [1.88, 0], [2.02, 2], [2.14, 0]];   // [segundo, postura]
const INSTANTES = 12;                                        // subfotogramas por fotograma (desenfoque de movimiento)
const EN_PARED = [0, 2.32, .16], CHARCO = [0, 0, 3.1];
const ALTO_PIE = 1.63;

// ---------- Actuación ----------
const vuelo = {
  pos: [[T.suelta, EN_PARED], [2.36, [-.10, 2.14, .42]], [2.62, [.26, 2.38, 1.7]], [2.92, [.46, 2.62, 4.2]], [3.16, [.26, 2.50, 5.3]], [3.36, [.06, 2.22, 4.1]], [T.golpe, [.03, ALTO_PIE, CHARCO[2]]]],
  giro: [[T.suelta, 0], [2.40, .05], [2.70, -.55], [3.00, -1.35], [3.25, -1.85], [T.golpe, -2.10], [4.2, -2.20]],
  cabeceo: [[T.suelta, 0], [2.36, -.10], [2.62, .34], [2.95, .16], [3.20, .0], [3.38, .30], [T.golpe, .16], [3.75, 0]],
  alabeo: [[T.suelta, 0], [2.6, -.12], [2.92, .26], [3.2, .16], [T.golpe, 0]],
  ala: [[T.suelta, 1.22], [2.38, 1.42], [2.54, -.72], [2.70, 1.05], [2.86, -.62], [3.02, .95], [3.18, -.30], [3.34, .85], [3.44, .95], [3.58, -.05], [3.86, .50], [4.15, .84], [4.55, .70], [5, .78]],
  torsion: [[T.suelta, 0], [2.6, .25], [3.1, .45], [3.4, 1.0], [3.7, .8], [4.2, 1.02], [5, .95]],
  estirado: [[T.suelta, 0], [2.6, .55], [3.0, .6], [3.3, .35], [T.golpe, .25], [3.9, 0]],
  cuello: [[3.4, 0], [3.58, -.42], [3.86, .16], [4.15, -.05], [4.6, .03], [5, 0]],
};
function estadoVuelo(t) {
  const g = (k, x = t) => claves(x, vuelo[k]); const te = Math.max(0, t - T.golpe), enAgua = suave(t, T.golpe - .02, T.golpe + .02);
  const hunde = te > 0 ? .30 * Math.exp(-te * 4.2) * Math.sin(te * 9.5) : 0;          // las patas ceden y rebotan
  const pos = [...g('pos')]; pos[1] -= hunde; if (te > 0) pos[1] = Math.max(.6, pos[1]) + .008 * Math.sin(te * 3);
  const va = suave(t, 2.35, 2.75), baja = suave(t, 3.12, 3.46), dobla = Math.asin(limita(hunde / 1.5, -.1, .45)) * 1.6;
  const p1 = [mezcla(mezcla(-1.571, -2.55, va), -1.40, baja) + enAgua * (-.17 - dobla), mezcla(mezcla(-1.571, -2.75, va), -1.32, baja) + enAgua * (-.25 + dobla)];
  const rec = suave(t, 3.72, 4.15);
  const p2 = [mezcla(mezcla(mezcla(-.95, -2.45, va), -1.25, baja), -.92, rec), mezcla(mezcla(mezcla(-2.9, -2.80, va), -1.15, baja), -2.88, rec)];
  const v = g('ala') - g('ala', t - .05);
  return { pos, giro: g('giro'), cabeceo: g('cabeceo'), alabeo: g('alabeo'), pose: { ala: g('ala'), punta: limita(-v * .55, -.5, .5), torsion: g('torsion'), abierta: 1, estirado: g('estirado'), cabeceo: g('cuello'), pata1: p1, pata2: p2 } };
}
const M = new THREE.Matrix4(), EU = new THREE.Euler(), QU = new THREE.Quaternion(), UNO = new THREE.Vector3(1, 1, 1), VT = new THREE.Vector3();
function coloca(e, tubos, plano = 0) {                        // plano=1 aplasta el flamenco contra la pared
  EU.set(e.alabeo, e.giro, e.cabeceo, 'YZX'); M.compose(VT.set(...e.pos), QU.setFromEuler(EU), UNO); const m = M.elements;
  for (const b of tubos) for (const p of b.pts) { const [x, y, z0] = p, z = z0 * (1 - plano);
    p[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; p[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; p[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
  return tubos;
}

// ---------- Encendido ----------
const parpadeo = (t, n, desde, dura) => {                     // tartamudea como un tubo viejo y se estabiliza
  if (t < desde) return 0; const k = tramo(t, desde, desde + dura); if (k >= 1) return 1;
  return azar(Math.floor(t * 15) * 7.3 + n * 13.7) < .35 + .65 * k ? .55 + .45 * k : .06;
};
const zumbido = (t, n) => .95 + .05 * Math.sin(t * 37 + n * 5) * Math.sin(t * 11.3 + n);
const ORDEN = { pata0: [-.3, .35], pata1: [-.1, .35], pecho: [-.05, .5], lomo: [.30, .5], cola: [.55, .2], costilla: [.62, .25], pico: [.92, .2], ojo: [1.05, .1], brazo: [.80, .25] };

function letrero(t) {                                         // tubos del flamenco mientras sigue en la pared
  const sal = [], post = COMPAS.reduce((a, [s, p]) => t >= s ? p : a, 0);
  POSTURAS.forEach((ala, k) => {
    const e = { pos: [EN_PARED[0], EN_PARED[1], [.17, .23, .11][k]], giro: 0, cabeceo: 0, alabeo: 0 };
    const ts = coloca(e, flamenco({ ala }), 1); let n = 0;
    ts.forEach((b, i) => {
      const deAla = 'ala' in b || b.nombre === 'plumilla'; if (!deAla && k) return;
      if (deAla && b.ala === -1) { for (const p of b.pts) { p[0] -= .20; p[1] -= .03; p[2] -= .035; } }   // el ala de detrás, desplazada
      if (deAla && b.ala === -1 && b.nombre !== 'brazo' && n++ % 2) return;
      let [d, l] = ORDEN[b.nombre] || [.85 + .03 * (i % 12), .12];
      const on = deAla ? (k === post ? 1 : 0) : 1;
      b.hasta = tramo(t, d, d + l); b.brillo = on * parpadeo(t, i + k * 50, d, l + .25) * zumbido(t, i); sal.push(b);
    });
  });
  return sal;
}
const conColor = (ts) => { for (const b of ts) if (typeof b.color === 'string') b.color = COLOR[b.color]; return ts; };

// ---------- Lo que se queda siempre en la pared ----------
const arco = (r, a, b, z = .085) => curva(Array.from({ length: 24 }, (_, i) => { const g = mezcla(a, b, i / 23); return [.06 + r * Math.cos(g), 2.70 + r * Math.sin(g), z]; }), 90);
const ola = (y, x0, x1, f) => curva(Array.from({ length: 22 }, (_, i) => { const x = mezcla(x0, x1, i / 21); return [x, y + .055 * Math.sin(x * 9 + f), .09]; }), 80);
const FIJOS = [
  ...[[1.36, -.55, 1.42], [1.36, 1.52, 3.70], [1.24, -.50, 1.0], [1.24, 1.10, 3.62]].map(([r, a, b], i) => ({ pts: arco(r, a, b), r: i < 2 ? .024 : .016, color: COLOR.turquesa, n: i })),
  ...[[.68, -1.05, -.16, 0], [.68, .24, 1.12, 0], [.52, -.82, .88, 1.3], [.36, -.5, .56, 2.6]].map(([y, a, b, f], i) => ({ pts: ola(y, a, b, f), r: .019, color: COLOR.turquesa, n: 6 + i })),
];
const gris = [.3, .3, .3], RIGIDOS = [];
const recto = (a, b, r, tipo) => ({ pts: [a, a.map((v, i) => mezcla(v, b[i], .5)), b], r, color: gris, tipo });
const electrodos = (ts) => ts.flatMap((b) => b.tipo || b.r < .015 || b.cerrado ? [] : [0, b.pts.length - 1].map((i) => {
  const a = b.pts[i], c = b.pts[i ? i - 2 : 2], l = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) || 1, d = a.map((v, k) => (v - c[k]) / l);
  return recto(a.map((v, k) => v - d[k] * .012), a.map((v, k) => v + d[k] * .055), b.r * 1.28, TIPO.metal); }));
const soportes = (ts, paso) => ts.flatMap((b) => { if (b.cerrado || b.r < .015) return []; const s = []; let L = 0; b.pts.forEach((p, i) => { if (i) L += Math.hypot(p[0] - b.pts[i - 1][0], p[1] - b.pts[i - 1][1]); if (L > paso || i === 4) { L = 0;
  s.push(recto([p[0], p[1], 0], [p[0], p[1], p[2] - b.r], .010, TIPO.vidrio), recto([p[0], p[1], 0], [p[0], p[1], .035], .021, TIPO.metal), recto([p[0] - .028, p[1], p[2] - .004], [p[0] + .028, p[1], p[2] - .004], .0085, TIPO.metal)); } }); return s; });
const cable = (p) => ({ pts: curva(p, 46), r: .013, color: gris, tipo: TIPO.goma });
const CAJA = [1.34, 1.02, .10];
function monta() {
  const pared = conColor(letrero(0)).filter((b) => !['plumilla', 'costilla', 'pluma'].includes(b.nombre));
  RIGIDOS.push(...electrodos(FIJOS), ...soportes(FIJOS, .55), ...soportes(pared, .60));
  RIGIDOS.push({ pts: curva([[-1.62, 0, .13], [-1.62, 3, .13], [-1.62, 7, .13]], 30), r: .085, color: gris, tipo: TIPO.metal });       // bajante
  for (const y of [.55, 2.35, 4.15, 5.9]) RIGIDOS.push(recto([-1.62, y, .13], [-1.62, y + .09, .13], .105, TIPO.metal), recto([-1.76, y + .045, .05], [-1.48, y + .045, .05], .022, TIPO.metal));
  RIGIDOS.push({ pts: curva([[1.62, .1, .06], [1.62, 1.2, .06], [1.62, 4, .06], [1.62, 7, .06]], 40), r: .024, color: gris, tipo: TIPO.metal });  // tubo de la acometida
  for (const y of [1.6, 3.1, 4.6]) RIGIDOS.push(recto([1.555, y, .05], [1.685, y, .05], .02, TIPO.metal));
  for (const b of FIJOS) { const a = b.pts[0], z = .04; RIGIDOS.push(cable([[a[0], a[1], a[2]], [a[0] + .03, a[1] - .10, z], [mezcla(a[0], CAJA[0], .5), mezcla(a[1], CAJA[1], .55) - .12, z], [CAJA[0] - .05 + .03 * b.n / 4, CAJA[1] + .16, .08]])); }
}
function cablesFlamenco(t) {                                  // cuelgan de la caja; al soltarse el pájaro, caen y se balancean
  const k = tramo(t, T.suelta + .02, T.suelta + .30) ** 2, te = Math.max(0, t - T.suelta - .25), b = Math.exp(-te * 2.6) * Math.sin(te * 11) * .16 * (te > 0);
  return [[-.04, 2.00], [.40, 2.16], [-.62, 2.50]].map(([x, y], i) => { const cx = mezcla(x, .62 + .2 * i + b * (1 + i * .3), k), cy = mezcla(y, .40 + .07 * i, k);
    return cable([[cx, cy, mezcla(.12, .06, k)], [mezcla(x + .07, .70 + .18 * i + b * .7, k), mezcla(y - .35, .62, k), .05], [mezcla(.62, .92 + .08 * i, k), mezcla(1.15 + .1 * i, .80 - .04 * i, k), .05], [CAJA[0] - .02 + i * .04, CAJA[1] + .17, .09]]); });
}

// ---------- Escena ----------
const lienzo = document.getElementById('c'), W = 1080, H = 1920;
const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, preserveDrawingBuffer: true }); ren.setPixelRatio(1); ren.outputColorSpace = THREE.LinearSRGBColorSpace; ren.autoClear = true;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, W / H, .1, 60);
const luz = new Luces(700); U.tLuz.value = luz.tex;
const neon = new Tubos(matTubo(), 16000), fijo = new Tubos(neon.malla.material, 9000), estela = new Tubos(matEstela(), 26000); esc.add(neon.malla, fijo.malla, estela.malla);
let suelo, rtE, rtR, rev, lluvia, gotas, rvT = -1;

function paredes() {
  const g = new RoundedBoxGeometry(.405, .128, .11, 3, .017), filas = 50, col = 21, n = filas * col, m = new THREE.InstancedMesh(g, matLadrillo(), n), tono = new Float32Array(n), o = new THREE.Object3D();
  for (let f = 0, i = 0; f < filas; f++) for (let c = 0; c < col; c++, i++) { const a = azar(i), b = azar(i + .5);
    o.position.set((c - col / 2) * .425 + (f % 2) * .2125 + (a - .5) * .012, f * .148 + .06 + (b - .5) * .008, -.055 + (azar(i + .3) - .55) * .026); o.rotation.set((a - .5) * .03, (b - .5) * .035, (azar(i + .7) - .5) * .016); o.scale.set(.985 + .02 * a, .96 + .06 * b, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); tono[i] = azar(i + .9); }
  g.setAttribute('aTono', new THREE.InstancedBufferAttribute(tono, 1)); m.frustumCulled = false;
  const mor = new THREE.Mesh(new THREE.PlaneGeometry(11, 9), matMortero()); mor.position.set(0, 4.4, -.032);
  const ch = matChapa(), caja = new THREE.Mesh(new RoundedBoxGeometry(.46, .34, .17, 3, .02), ch), tapa = new THREE.Mesh(new RoundedBoxGeometry(.40, .28, .02, 2, .008), ch); caja.position.set(...CAJA); tapa.position.set(CAJA[0], CAJA[1], .19);
  esc.add(m, mor, caja, tapa);
}
function tiras(n, mat) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [k, s] of [['aA', 3], ['aB', 3], ['aCol', 3], ['aAncho', 1]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; esc.add(m); return { n, g, m };
}
const ponTira = (o, i, a, b, c, w) => { const g = o.g.attributes; g.aA.array.set(a, i * 3); g.aB.array.set(b, i * 3); g.aCol.array.set(c, i * 3); g.aAncho.array[i] = w; };
const subeTiras = (o) => { for (const k of ['aA', 'aB', 'aCol', 'aAncho']) o.g.attributes[k].needsUpdate = true; };

const GOTAS = 1500, CHISPAS = 320, PALETA = [COLOR.coral, COLOR.ambar, COLOR.turquesa, COLOR.crema];
function salpica(t) {                                         // corona de neón líquido: columnas de gotas y rocío fino
  for (let i = 0; i < GOTAS; i++) {
    const col = i % 34, rocio = i > 1000, k = Math.floor(i / 34) / 30, a = rocio ? azar(i + 1000) * 6.283 : (col + .22 * (azar(i) - .5)) / 34 * 6.283 + .5 * k * (azar(col) - .5);
    const f = .72 + .5 * azar(col + 70), te = t - T.golpe - .03 * azar(i + 2000), vr = rocio ? .4 + 3.4 * azar(i + 3000) : (.55 + 1.35 * k) * f, vy = rocio ? 1.5 + 5.6 * azar(i + 4000) ** 1.4 : (1.6 + 5.0 * k) * f;
    const en = (s) => [CHARCO[0] + Math.cos(a) * (.10 + vr * s), .02 + vy * s - 4.9 * s * s, CHARCO[2] + Math.sin(a) * (.10 + vr * s)];
    const viva = te > 0 && en(te)[1] > .015 ? 1 : 0, c = PALETA[rocio ? Math.floor(azar(i + 5000) * 4) : col % 3].map((v) => v * viva * (rocio ? 2.0 : 2.4) * tramo(te, -.05, .22) * Math.exp(-te * .8));
    ponTira(gotas, i, en(te - (rocio ? .022 : .034)), en(te + .004), c, viva * (rocio ? .009 : .017) * (.6 + azar(i + 6000)));
  }
  for (let j = 0; j < CHISPAS; j++) {                         // cortocircuito al soltarse: chispas que saltan de los soportes
    const i = GOTAS + j, te = t - T.suelta - .10 * azar(j + .1), a = azar(j + .2) * 6.283, v = .8 + 3.8 * azar(j + .3) ** 2, foco = [[-.62, 2.50], [.40, 2.16], [-.04, 2.0], [.55, 3.4], [-.04, 1.0]][j % 5], roce = (s) => (1 - Math.exp(-s * 2.2)) / 2.2;
    const en = (s) => [foco[0] + Math.cos(a) * v * roce(s), foco[1] + (Math.sin(a) * v + 1.2) * roce(s) - 3.2 * s * s, .12 + (.4 + 2.6 * azar(j + .4)) * roce(s)];
    const vida = .35 + .75 * azar(j + .5), viva = te > 0 && te < vida && en(te)[1] > .01 ? 1 : 0, c = [1, .50, .14].map((x) => x * viva * 7 * (1 - te / vida) ** 1.5);
    ponTira(gotas, i, en(Math.max(0, te - .035)), en(te), c, viva * .008);
  }
  subeTiras(gotas);
}
function llueve(t) {
  for (let i = 0; i < lluvia.n; i++) {
    const v = 7.5 + 2.5 * azar(i + .2), alto = 7.5, ciclo = (azar(i + .4) * alto + v * t) / alto, n = Math.floor(ciclo), y = alto * (1 - (ciclo - n)), x = (azar(i + n * 3.3) - .5) * 6.5, z = .25 + azar(i + n * 5.1 + .6) * 8.5, l = v * .024;
    ponTira(lluvia, i, [x + .05 * l, y + l, z], [x, y, z], [1, .97, .92], .0042);
  }
  subeTiras(lluvia);
}

function prepara(t) {
  const enPared = t < T.suelta; let vivos;
  if (enPared) vivos = conColor(letrero(t));
  else {
    const e = estadoVuelo(t), plano = 1 - suave(t, T.suelta, T.suelta + .22); vivos = coloca(e, conColor(flamenco(e.pose)), plano);
    for (const b of vivos) if (b.ala === -1) for (const p of b.pts) { p[0] -= .20 * plano; p[1] -= .03 * plano; p[2] -= .035 * plano; }
    const chispa = 1 + 1.1 * Math.exp(-(((t - T.suelta) / .05) ** 2)) + 1.6 * Math.exp(-(((t - T.golpe) / .07) ** 2));
    vivos.forEach((b, i) => { b.brillo = zumbido(t, i) * chispa; });
  }
  const fondo = FIJOS.map((b) => ({ ...b, brillo: (b.n === 2 && azar(Math.floor(t * 14)) < .25 && t < 1.6 ? .25 : 1) * zumbido(t, b.n) * (1 + .8 * Math.exp(-(((t - T.golpe) / .12) ** 2))) }));
  neon.pon([...vivos, ...electrodos(vivos)]); fijo.pon([...fondo, ...RIGIDOS, ...cablesFlamenco(t)]);

  // Estela: huellas del flamenco por posturas, como un letrero que se queda un instante en el aire, y cintas continuas.
  const es = []; let n = 0;
  if (t > T.suelta) {
    for (let k = 0; k < 7; k++) { const tk = T.suelta + .20 + k * .16, ed = t - tk; if (ed < .03 || ed > 1.1 || tk > T.golpe - .06) continue;
      const e = estadoVuelo(tk), f = .42 * Math.exp(-ed * 3.6) * tramo(ed, .03, .08); for (const b of coloca(e, conColor(flamenco(e.pose)))) if (['lomo', 'pecho', 'brazo', 'pico', 'pata0', 'pata1'].includes(b.nombre) || (b.nombre === 'pluma' && n++ % 2)) { b.brillo = f; b.r *= .8; b.negro = null; b.color = b.color.map((v, i) => mezcla(v, COLOR.turquesa[i], .75 * tramo(ed, .05, .6))); es.push(b); } }
    const hist = []; for (let i = 0; i < 44; i++) { const s = t - i * .021; if (s < T.suelta + .05) break; const e = estadoVuelo(s), f = flamenco(e.pose); coloca(e, f); const br = f.filter((b) => b.nombre === 'pluma'); hist.push([br[8].pts[16], br[17].pts[16], br[6].pts[16], br[15].pts[16], f.find((b) => b.nombre === 'cola').pts[13]]); }
    if (hist.length > 3) for (let j = 0; j < 5; j++) { const pts = hist.map((h) => h[j]); for (let s = 0; s < 3; s++) { const a = Math.floor(s * pts.length / 3), z = Math.min(pts.length, Math.floor((s + 1) * pts.length / 3) + 1); if (z - a < 2) continue;
      es.push({ pts: curva(pts.slice(a, z), 30), r: .017 - .004 * s, color: [COLOR.ambar, COLOR.coral, COLOR.turquesa][s], brillo: [.9, .55, .28][s] * (1 - suave(t, T.golpe, T.golpe + .7)) }); } }
  }
  estela.malla.visible = es.length > 0; if (es.length) estela.pon(es);

  luz.vacia(); luz.deTubos(vivos.map((b) => ({ ...b, brillo: b.brillo * mezcla(.55, .62, suave(t, 2.4, 3)) })), .27); luz.deTubos(fondo, .30); luz.deTubos(es.slice(-15), .4);
  luz.segmento([-3.6, 7.2, 5.5], [-2.6, 7.4, 4.5], [5.5, 2.9, 1.1]);        // farola lejana, fuera de cuadro
  luz.sube(); U.nLuz.value = luz.n; salpica(t); llueve(t);
}
const CAMARA = {
  pos: [[0, [-.95, 1.35, 9.9]], [1.2, [-.45, 1.45, 9.5]], [2.2, [.10, 1.55, 9.5]], [2.9, [.42, 1.95, 13.2]], [3.5, [.40, 1.95, 13.6]], [4.2, [.18, 1.80, 13.1]], [5, [-.10, 1.72, 12.7]]],
  mira: [[0, [0, 1.85, 0]], [1.2, [0, 1.90, 0]], [2.2, [.02, 1.95, .2]], [2.9, [.12, 1.75, 2]], [3.5, [.02, .95, 3]], [4.2, [0, .78, 3]], [5, [0, .80, 3]]],
};
function camara(t, jx, jy) {
  const p = claves(t, CAMARA.pos), m = claves(t, CAMARA.mira), te = t - T.golpe, tem = te > 0 ? .045 * Math.exp(-te * 6) * Math.sin(te * 46) : 0;
  cam.position.set(p[0] + .02 * Math.sin(t * 1.7), p[1] + tem + .015 * Math.sin(t * 2.3), p[2]); cam.lookAt(m[0], m[1] + tem * .6, m[2]); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[8] += jx * 2 / rtE.width; cam.projectionMatrix.elements[9] += jy * 2 / rtE.height;
  U.VP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.camara.value.copy(cam.position);
}
function ajusta(q) {
  if (rvT === q) return; rvT = q; const w = Math.round(W * q / 2) * 2, h = Math.round(H * q / 2) * 2; ren.setSize(w, h, false);
  rtE = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); rtR = new THREE.WebGLRenderTarget(w * .75 | 0, h * .75 | 0, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); rev = new Revelado(ren, w, h); suelo.material.uniforms.tRef.value = rtR.texture;
}
const oro = [[.25, -.38], [-.38, .12], [.38, .38], [-.12, -.12], [.05, .30], [-.30, -.30], [.42, -.05], [-.05, .45]];
let listoOk; window.listo = new Promise((r) => { listoOk = r; });
monta(); paredes();
suelo = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), matSuelo()); suelo.rotation.x = -Math.PI / 2; suelo.position.z = 7; suelo.frustumCulled = false; esc.add(suelo);
['coral', 'ambar', 'turquesa'].forEach((c, i) => { U['C' + (i + 1)].value.set(...COLOR[c]); }); U.golpe.value.set(CHARCO[0], CHARCO[2], T.golpe, 0);
lluvia = tiras(1500, matTira(true)); gotas = tiras(GOTAS + CHISPAS, matTira(false));
listoOk();

window.pinta = (t, q = 1) => {
  ajusta(q); rev.vacia(); const n = q < .6 ? 2 : INSTANTES;
  for (let k = 0; k < n; k++) {
    const s = Math.max(0, t + ((k + .5) / n - .5) * .5 / 30); camara(s, ...oro[k % 8]); U.t.value = s; prepara(s); U.golpe.value.w = suave(s, T.golpe, T.golpe + .2);
    U.espejo.value = -1; suelo.visible = false; ren.setRenderTarget(rtR); ren.render(esc, cam);
    U.espejo.value = 1; suelo.visible = true; ren.setRenderTarget(rtE); ren.render(esc, cam); rev.acumula(rtE.texture, 1 / n);
  }
  rev.revela(t, .085, .86);
};
