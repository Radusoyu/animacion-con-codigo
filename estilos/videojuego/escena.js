// VIDEOJUEGO: un jerbo de píxeles corre, pisa una tetera con patas, se estampa contra el cristal de la tele y sale convertido en cubos.
import * as THREE from 'three';
import { T, CENTRO, pintaJuego, POSES } from './juego.js';
import { esculpeJerbo, mezclaPose, REPOSO } from './jerbo.js';
import { TINTAS } from './escultor.js';
import { creaHabitacion, ALFOMBRA } from './habitacion.js';
import { uTubo, uCubo, matCubos } from './materiales.js';
import { Revelado } from './revelado.js';
import { curva, paso, tramo, azar, mezcla, rad } from './utiles.js';

// ---------- Lo fácil de cambiar ----------
const OBJETIVO = 34;                                            // ángulo de la cámara
const TAM = 1.85;                                               // cuánto crece el héroe al salir
const META = [-20, ALFOMBRA, 392];                              // dónde cae
const LEJOS = 985;                                              // distancia final de la cámara
const BARRIDO = 12;                                             // instantes por fotograma mientras vuela
const PARTIDA = 96 / Math.tan(rad(OBJETIVO / 2));               // distancia a la que un píxel del juego mide 10 justos

const lienzo = document.getElementById('c');
const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(1080, 1920, false); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const revelado = new Revelado(r), cam = new THREE.PerspectiveCamera(OBJETIVO, 9 / 16, 20, 2600), H = creaHabitacion(), { escena, luz } = H;

// ---------- Imagen del juego como textura de la tele ----------
const copia = document.createElement('canvas'); copia.width = 256; copia.height = 192; const gc = copia.getContext('2d');
const tex = new THREE.CanvasTexture(copia); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; uTubo.juego.value = tex;

// ---------- El héroe con volumen ----------
const heroe = new THREE.Group(), giro = new THREE.Group(), cuerpo = new THREE.Mesh(new THREE.BufferGeometry(), matCubos()); cuerpo.castShadow = cuerpo.receiveShadow = true; cuerpo.frustumCulled = false; heroe.add(giro); giro.add(cuerpo); escena.add(heroe);
const MEDIO = 44;                                               // altura del eje del tirabuzón
const P3 = {
  vuela: { gira: [0, 0, 0], cadera: 1, inclina: 16, cab: [-8, 0, 6], pieI: [-8, 4, 40, 4], pieD: [-3, 0, 46, 5], brazoI: [70, 62, 10, 20], brazoD: [80, 74, 10, 20], orejaI: [-34, -12], orejaD: [-26, -14], abre: 30, cola: [40, 12, 0], ojo: 1.1, ceja: -16, boca: .9, viento: [.2, .3, -1], onda: .35 },
  perfil: { cadera: 2, inclina: 10, cab: [-10, 0, 0], pieI: [8, 9, 10, 2], pieD: [-4, 5, 34, 2], brazoI: [80, 50, 20], brazoD: [80, 50, 20], orejaI: [-40, -12], orejaD: [-30, -12], abre: 24, cola: [50, 14, 0], ojo: 1.05, ceja: -12, boca: .8, viento: [-.1, .5, -1], onda: .3 },
  llega: { cadera: 3, inclina: -4, cab: [10, 0, 0], pieI: [6, 3, 14, 4], pieD: [6, 3, 14, 4], brazoI: [40, 105, 10], brazoD: [40, 105, 10], orejaI: [6, 6], orejaD: [6, 6], abre: 26, cola: [96, 6, 0], ojo: 1.05, ceja: -10, boca: .7, mira: [0, -.7], viento: [.35, 1, -.2], onda: .3 },
  aplasta: { estira: [1.12, .82, 1.1], cadera: -6, inclina: 14, cab: [-12, 0, 0], pieI: [2, 0, 0, 5], pieD: [2, 0, 0, 5], brazoI: [40, 60, 20], brazoD: [40, 60, 20], orejaI: [-14, -16], orejaD: [-14, -16], abre: 62, cola: [40, 10, 0], ojo: .06, ceja: 0, viento: [.5, .5, -.2], onda: .3 },
  sube: { estira: [.93, 1.09, .95], cadera: 3, inclina: -2, cab: [-6, 0, 0], brazoI: [10, 40, 20], brazoD: [10, 40, 20], pieI: [0, 0, 0, 2], pieD: [0, 0, 0, 2], orejaI: [-24, -12], orejaD: [-24, -12], abre: 14, ojo: .1, viento: [.4, -.9, -.2], onda: .2 },
  sacude: { cadera: -3, inclina: 14, cab: [8, 0, 0], brazoI: [10, 34, 30], brazoD: [10, 34, 30], pieI: [0, 0, 0, 4], pieD: [2, 0, 0, 4], orejaI: [-10, -10], orejaD: [-10, -10], abre: 50, cola: [70, 12, 0], ojo: .04, ceja: 18, viento: [.4, -.4, 0], onda: .3 },
  mira: { cadera: 0, inclina: 0, cab: [-20, 6, 0], brazoI: [16, 24, 40], brazoD: [16, 24, 40], pieI: [0, 0, 0, 2], pieD: [3, 0, 0, 3], orejaI: [4, -3], orejaD: [4, -3], abre: 10, cola: [74, 14, 0], ojo: 1.12, ceja: -5, mira: [0, .1], viento: [.8, -.6, .1], onda: .22 },
  saluda: { cadera: 0, inclina: -3, ladea: 3, cab: [-21, 9, -9], brazoI: [16, 24, 50, 0], brazoD: [22, 100, 6, 12, 4], pieI: [0, 0, 0, 2], pieD: [3, 0, 0, 3], orejaI: [-4, -3], orejaD: [2, 20], abre: 16, cola: [74, 14, 0], ojo: 1.05, ceja: -12, boca: .8, mira: [0, .2], viento: [1, -.25, .1], onda: .24 },
};
const ACTO = [[T.fuera, POSES.toma], [3.10, POSES.plasta], [3.17, P3.vuela], [3.24, P3.vuela], [3.32, P3.perfil], [3.44, P3.perfil], [3.54, P3.llega], [T.cae - .01, P3.llega], [T.cae + .05, P3.aplasta], [T.cae + .10, P3.aplasta], [3.80, P3.sube], [3.87, P3.sacude], [4.19, P3.sacude], [4.27, P3.mira], [4.44, P3.mira], [4.60, P3.saluda], [5.1, P3.saluda]];
function poseHeroe(t) {
  let i = 0; while (i < ACTO.length - 2 && t >= ACTO[i + 1][0]) i++;
  const [a, A] = ACTO[i], [b, B] = ACTO[i + 1], p = mezclaPose({ ...REPOSO, ...A }, { ...REPOSO, ...B }, paso(a, b, t));
  const s = paso(3.81, 3.88, t) * (1 - paso(4.08, 4.24, t)), f = (t - 3.81) * 2 * Math.PI * 6.5, v = (d) => s * Math.sin(f - d);   // sacudida: el cuerpo manda, cabeza y orejas llegan tarde
  p.gira = [0, 26 * v(0), 9 * v(.4)]; p.cab = [p.cab[0], p.cab[1] + 34 * v(.7), p.cab[2] + 22 * v(.9)];
  p.orejaI = [p.orejaI[0] + 30 * v(1.6), p.orejaI[1] + 16 * v(2.1)]; p.orejaD = [p.orejaD[0] - 30 * v(1.6), p.orejaD[1] - 16 * v(2.1)];
  p.viento = [p.viento[0] + 1.2 * v(1.5), p.viento[1] + .35 * s, p.viento[2]]; p.fase = -t * (t > 4.2 ? 6.5 : 13);
  if (t > 4.5) p.brazoD = [p.brazoD[0], p.brazoD[1] + 7 * Math.sin((t - 4.5) * 19), p.brazoD[2], p.brazoD[3] + 15 * Math.sin((t - 4.5) * 19 - .5) * paso(4.5, 4.62, t), p.brazoD[4]];
  if (t > 4.40 && t < 4.47) p.ojo = .08;                         // parpadeo
  return p;
}
let hecho = null;
function esculpe(t, plano) {                                    // rehace los cubos cada dos fotogramas; en la sacudida, en todos
  const rapido = t > T.fuera && t < 4.3, tp = rapido ? t : Math.floor(t * 15 + .01) / 15, id = tp.toFixed(3) + plano; if (hecho === id) return; hecho = id;
  const rej = esculpeJerbo(poseHeroe(tp)), d = rej.malla(plano ? rej.dibujo().data : null), g = cuerpo.geometry;
  for (const k in d) if (k === 'indice') g.setIndex(new THREE.Uint32BufferAttribute(d[k], 1)); else g.setAttribute(k, new THREE.Float32BufferAttribute(d[k][0], d[k][1]));
}
function colocaHeroe(t, tp = t) {
  heroe.visible = t >= T.fuera - .001; if (!heroe.visible) return;
  const k = tramo(t, T.fuera, T.cae), y0 = 96 - CENTRO.pies;
  const z = curva([[T.fuera, 14], [3.04, 34], [3.19, 660], [3.27, 640], [T.cae, META[2]]], t), y = t < T.cae ? curva([[T.fuera, y0], [3.05, y0 + 6], [3.25, y0 - 14], [3.36, y0 - 24]], t) * (1 - paso(3.30, T.cae, t)) + (META[1]) * paso(3.30, T.cae, t) : META[1];
  heroe.position.set(mezcla(CENTRO.x - 128, META[0], paso(0, 1, k)), y, z); heroe.scale.setScalar(mezcla(1, TAM, paso(3.02, 3.30, t)));
  giro.position.y = MEDIO; cuerpo.position.y = -MEDIO; cuerpo.scale.z = mezcla(.03, 1, paso(T.fuera - .01, 3.08, t));            // la lámina coge cuerpo
  // Medio tirabuzón: de frente a perfil y vuelta, ladeando el cuerpo. Nunca da la espalda.
  giro.rotation.set(rad(curva([[3.05, 0], [3.12, -12], [3.21, 0]], t)), rad(curva([[3.04, 0], [3.2, 16], [3.37, -72], [T.cae, -24], [3.8, -14], [4.3, -5], [5, -9]], t)), rad(curva([[3.18, 0], [3.33, 26], [3.46, -12], [T.cae, 0]], t)), 'ZYX');
  uCubo.relleno.value = .34 * paso(3.08, 3.18, t) * (1 - paso(3.40, T.cae, t));                                         // luz de cara solo mientras vuela
  uCubo.plano.value = 1 - paso(T.fuera + .02, 3.12, t); esculpe(tp, tp < 3.14);
}

// ---------- Cubos sueltos que saltan del cristal y de la sacudida ----------
const colores = ['pelo', 'bufanda', 'crema', 'cristal', 'raya'].map((n) => new THREE.Color(TINTAS[n][1])), trozos = [];
for (let i = 0; i < 110; i++) { const a = azar(i) * 6.28, v = 40 + azar(i + 200) * 190; trozos.push({ t0: T.fuera + azar(i + 77) * .10, p: [Math.cos(a) * 34 * azar(i + 5), -10 + Math.sin(a) * 46 * azar(i + 6), 6], v: [Math.cos(a) * v, 70 + Math.sin(a) * v, 260 + azar(i + 31) * 760], s: 2 + azar(i + 9) * 4.5, c: i % 5, vida: .9 + azar(i + 12) * .5 }); }
for (let i = 0; i < 60; i++) { const a = azar(i + 900) * 6.28; trozos.push({ t0: 3.85 + azar(i + 901) * .3, p: [META[0] + Math.cos(a) * 26, META[1] + 60 + azar(i + 902) * 60, META[2] + Math.sin(a) * 22], v: [Math.cos(a) * 170, 60 + 130 * azar(i + 903), Math.sin(a) * 130], s: 1.6 + azar(i + 904) * 2.6, c: i % 3, vida: .8 }); }
const lluvia = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .5 }), trozos.length), O = new THREE.Object3D(); trozos.forEach((q, i) => lluvia.setColorAt(i, colores[q.c])); lluvia.castShadow = lluvia.receiveShadow = true; lluvia.frustumCulled = false; escena.add(lluvia);
const GRAV = 620;
function sueltaCubos(t) {
  trozos.forEach((q, i) => {
    const e = t - q.t0, vivo = e > 0 && e < q.vida; let y = q.p[1], vy = q.v[1], x = q.p[0], z = q.p[2], resta = Math.max(0, e), piso = ALFOMBRA + q.s / 2, gir = 1;
    for (let b = 0; b < 4 && resta > 0; b++) { const tc = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAV * (y - piso)))) / GRAV, d = Math.min(tc, resta), f = .55 ** b; x += q.v[0] * f * d; z += q.v[2] * f * .7 * d; y = y + vy * d - GRAV * d * d / 2; vy = (vy - GRAV * d) * -.42; if (d === tc) y = piso + .001; resta -= d; gir = f; }
    O.position.set(x, y, z); O.rotation.set(e * 7 * gir + i, e * 5 * gir + i * 2, 0); O.scale.setScalar(vivo ? q.s * (1 - paso(q.vida * .6, q.vida, e)) * paso(0, .04, e) + .001 : .0001); O.updateMatrix(); lluvia.setMatrixAt(i, O.matrix);
  }); lluvia.instanceMatrix.needsUpdate = true; lluvia.visible = t >= T.fuera;
}

// ---------- Cámara ----------
function camara(t) {
  const k = curva([[T.cristal + .02, 0], [2.50, .10], [2.80, .92], [2.98, 1], [3.2, 1.07], [T.cae, 1.0], [4.2, .985], [5, .955]], t), fuera = paso(T.cristal + .02, 2.62, t);
  const tiembla = (t0, a) => (t > t0 ? a * Math.exp(-(t - t0) * 11) * Math.sin((t - t0) * 62) : 0), g = tiembla(T.cae, 7);
  cam.position.set(fuera * (curva([[2.4, 0], [2.95, -46], [T.cae, 30], [4.3, 14], [5, 26]], t) + 2 * Math.sin(t * 2.3)), fuera * (curva([[2.4, 0], [2.95, 30], [T.cae, -6], [5, 8]], t) + g), mezcla(PARTIDA, LEJOS, k));
  cam.lookAt(fuera * curva([[2.4, 0], [3.4, -4], [5, -2]], t), fuera * (curva([[2.4, 0], [2.95, -34], [3.3, -78], [T.cae, -116], [5, -110]], t) + g), 0); cam.rotateZ(fuera * rad(tiembla(T.cae, 1.1))); cam.updateMatrixWorld();
  return fuera;
}

window.listo = Promise.resolve();
window.pinta = (t, q = 1) => {
  const e = q < .5 ? 1 : 2; revelado.talla(1080 * e, 1920 * e);
  gc.drawImage(pintaJuego(t), 0, 0); tex.needsUpdate = true;
  const fuera = camara(t); colocaHeroe(t); sueltaCubos(t);
  uTubo.crt.value = fuera; uTubo.golpe.value = t - T.cristal; uTubo.sale.value = t - T.fuera; uTubo.seg.value = t; uTubo.brillo.value = 1; uTubo.centro.value.set(.5, 1 - 100 / 192);
  const vapor = 1 + .35 * Math.exp(-Math.max(0, t - T.fuera) * 7) * (t > T.fuera ? 1 : 0);
  luz.pantalla.intensity = 4.2 * fuera * vapor; luz.foco.intensity = 1.5 * paso(3.10, 3.4, t) * fuera; luz.lampara.intensity = 4.3 * fuera; luz.pared.intensity = 1900 * fuera; luz.cielo.intensity = .58 * fuera;
  H.planta.children.forEach((h, i) => { if (h.name === 'hoja') h.rotation.z = .02 * Math.sin(t * 2 + i) + .05 * Math.exp(-Math.max(0, t - T.cae) * 5) * (t > T.cae ? Math.sin(t * 30 + i) : 0); });
  H.antena.rotation.z = t > T.fuera ? .05 * Math.exp(-(t - T.fuera) * 4) * Math.sin((t - T.fuera) * 40) : 0;
  const mueve = t > 3.02 && t < T.cae + .02, n = mueve && e > 1 ? BARRIDO : 1, instantes = Array.from({ length: n }, (_, i) => () => { if (n > 1) colocaHeroe(t + (i / n - .5) * .25 / 30, t); });
  const dh = heroe.visible ? cam.position.distanceTo(heroe.position) : cam.position.z;
  revelado.pinta(escena, cam, { fuera, foco: mezcla(cam.position.z, dh, paso(3.0, 3.25, t)), abre: 15 * fuera * paso(2.9, 3.4, t), seg: t, instantes });
  r.getContext().finish();
};
