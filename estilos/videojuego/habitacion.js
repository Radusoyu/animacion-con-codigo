// LA HABITACIÓN: tele de tubo con patitas, alfombra, planta, taza y lámpara. Una unidad = un píxel del juego.
// El centro del cristal está en (0, 0, 0) y la cámara mira desde +Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { matTubo, matSuelo, matAlfombra, matPared, matLoza, liso } from './materiales.js';
import { azar } from './utiles.js';

export const PISO = -168, ALFOMBRA = PISO + 3;
const caja = (an, al, r) => { const s = new THREE.Shape(), x = an / 2, y = al / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
const marcoTele = (an, al, r, dy, han, hal, hr, fondo, bisel) => { const s = caja(an, al, r), h = caja(han, hal, hr); s.holes.push(new THREE.Path(h.getPoints(10).map((p) => new THREE.Vector2(p.x, p.y - dy)).reverse())); return new THREE.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 5, curveSegments: 12 }).translate(0, dy, 0); };

export function creaHabitacion() {
  RectAreaLightUniformsLib.init();
  const e = new THREE.Scene(); e.background = new THREE.Color('#0d0714');
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = e) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };

  // Tele
  const tele = new THREE.Group(); e.add(tele);
  const crema = liso('#e8cfa4', .34), negro = liso('#17101c', .3), madera = liso('#7a3a34', .5), metal = liso('#d9c3a0', .25, { metalness: .85 });
  const vidrio = pon(new THREE.PlaneGeometry(256, 192, 96, 72), matTubo(), 0, 0, 0, tele); vidrio.castShadow = vidrio.receiveShadow = false;
  pon(marcoTele(296, 242, 26, -12, 266, 206, 26, 8, 4), crema, 0, 0, 10, tele);
  pon(new THREE.PlaneGeometry(284, 220), new THREE.MeshBasicMaterial({ color: '#050306' }), 0, 0, -9, tele);
  pon(marcoTele(272, 208, 24, 0, 258, 199, 22, 6, 1.5), negro, 0, 0, 2, tele);
  pon(new RoundedBoxGeometry(310, 256, 92, 5, 16), madera, 0, -12, -58, tele);
  pon(new RoundedBoxGeometry(220, 180, 70, 4, 20), madera, 0, -6, -112, tele);
  for (let i = 0; i < 5; i++) pon(new RoundedBoxGeometry(108, 3, 6, 2, 1.4), negro, -66, -111 - i * 5, 23.5, tele);          // altavoz
  for (const [x, a] of [[60, .6], [90, -.9]]) { const g = new THREE.Group(); g.position.set(x, -119, 22); g.rotation.z = a; tele.add(g); const c = pon(new THREE.CylinderGeometry(10.5, 12, 9, 28), negro, 0, 0, 4, g); c.rotation.x = Math.PI / 2; const c2 = pon(new THREE.CylinderGeometry(8, 8.6, 4, 28), metal, 0, 0, 9, g); c2.rotation.x = Math.PI / 2; pon(new RoundedBoxGeometry(3, 15, 6, 2, 1), negro, 0, 0, 11, g); }
  const piloto = pon(new THREE.SphereGeometry(2.6, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .35, .3) }), 117, -119, 22, tele); piloto.castShadow = false;
  for (const x of [-1, 1]) for (const z of [-10, -110]) { const p = pon(new THREE.CylinderGeometry(6, 3.4, 40, 16), madera, x * 118, -149, z, tele); p.rotation.z = x * .22; }
  const antena = new THREE.Group(); antena.position.set(0, 113, -45); tele.add(antena); pon(new THREE.SphereGeometry(17, 28, 14, 0, 7, 0, 1.6), negro, 0, -2, 0, antena);
  for (const x of [-1, 1]) { const v = new THREE.Group(); v.rotation.z = -x * .62; v.rotation.x = -.1; antena.add(v); pon(new THREE.CylinderGeometry(1, 1.7, 104, 10), metal, 0, 62, 0, v); pon(new THREE.SphereGeometry(3.4, 14, 10), metal, 0, 115, 0, v); }

  // Cuarto
  const suelo = pon(new THREE.PlaneGeometry(1500, 1500), matSuelo(), 0, PISO, 420); suelo.rotation.x = -Math.PI / 2;
  pon(new THREE.PlaneGeometry(1600, 900), matPared(), 0, PISO + 450, -170); pon(new THREE.BoxGeometry(1600, 34, 8), liso('#a98774', .5), 0, PISO + 17, -166);
  const alf = pon(new THREE.CylinderGeometry(212, 214, 3, 96), [liso('#8e2348', 1), matAlfombra(), liso('#8e2348', 1)], -4, PISO + 1.5, 372); alf.rotation.y = Math.PI / 2;
  const fleco = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.5, 13, 3, 6), liso('#e0bd8c', 1), 170), o = new THREE.Object3D();
  for (let i = 0; i < 170; i++) { const a = i / 170 * 6.2832, r = 221 + azar(i) * 3; o.position.set(-4 + Math.cos(a) * r, PISO + 1.6, 372 + Math.sin(a) * r); o.rotation.set(Math.PI / 2, 0, a - Math.PI / 2 + (azar(i + 9) - .5) * .35, 'XYZ'); o.updateMatrix(); fleco.setMatrixAt(i, o.matrix); } fleco.castShadow = fleco.receiveShadow = true; e.add(fleco);

  // Planta de hojas largas en maceta, a la izquierda; prima lejana de las pitas del juego
  const pl = new THREE.Group(); pl.position.set(-236, PISO, -84); e.add(pl);
  pon(new THREE.LatheGeometry([[0, 0], [34, 0], [42, 60], [47, 62], [47, 72], [40, 72], [38, 62], [0, 62]].map((p) => new THREE.Vector2(...p)), 40), liso('#c4573f', .7), 0, 0, 0, pl);
  const verde = liso('#2c8a72', .5, { side: THREE.DoubleSide });
  for (let i = 0; i < 17; i++) { if (Math.sin(i * 2.4) > .3) continue; const L = 150 + azar(i) * 110, an = 13 + azar(i + 5) * 6, cu = .5 + azar(i + 3) * .8, P = [], I = []; for (let k = 0; k <= 16; k++) { const s = k / 16, w = an * Math.sin(Math.PI * Math.min(1, s * .86 + .14)) ** .8, y = L * s * (1 - s * cu * .35), z = L * cu * s * s * .55; P.push(-w, y, z + 3, 0, y, z - 2, w, y, z + 3); if (k) { const b = k * 3; I.push(b - 3, b, b - 2, b - 2, b, b + 1, b - 2, b + 1, b - 1, b - 1, b + 1, b + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const h = pon(g, verde, 0, 60, 0, pl); h.rotation.y = i * 2.4; h.name = 'hoja'; }

  // Taza en el suelo, a la derecha, con el mismo dibujo que la tetera del cangrejo
  const ta = new THREE.Group(); ta.position.set(150, ALFOMBRA, 330); ta.rotation.y = -.5; e.add(ta); const loza = matLoza();
  pon(new THREE.LatheGeometry([[20, 1], [25, 3], [30, 14], [32, 34], [33, 50], [31, 51], [29.5, 49], [28, 18], [0, 12]].map((p) => new THREE.Vector2(...p)), 56), loza, 0, 0, 0, ta);
  const asa = pon(new THREE.TorusGeometry(14, 3.8, 14, 30, 3.5), liso('#1f8c94', .25), 31, 28, 0, ta); asa.rotation.z = -1.75; const te = pon(new THREE.CircleGeometry(28.6, 40), liso('#5a2418', .08), 0, 42, 0, ta); te.rotation.x = -Math.PI / 2;
  // Cojín detrás de la taza
  const co = pon(new RoundedBoxGeometry(150, 150, 44, 8, 22), liso('#b53a52', .95), 232, PISO + 66, -88); co.rotation.set(-.24, -.42, .10);

  // Luces: la pantalla (verde agua), una lámpara cálida fuera de cuadro y un relleno mínimo
  const luz = { pantalla: new THREE.RectAreaLight('#8fe6cf', 0, 240, 180), foco: new THREE.SpotLight('#86e2cc', 0, 0, .95, .9, 0), lampara: new THREE.SpotLight('#ffd2a2', 0, 0, .5, .8, 0), pared: new THREE.PointLight('#ff9a5c', 0, 0, 1.2), cielo: new THREE.HemisphereLight('#8f90c8', '#6a3a55', 0) };
  luz.pantalla.position.set(0, 0, 12); luz.pantalla.lookAt(0, 0, 500);
  luz.foco.position.set(0, 26, 20); luz.foco.target.position.set(0, -80, 420); luz.lampara.position.set(-420, 520, 1250); luz.lampara.target.position.set(0, -90, 330); luz.pared.position.set(330, 190, -80);
  for (const [l, n, f] of [[luz.foco, 30, 1500], [luz.lampara, 300, 2400]]) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = n; l.shadow.camera.far = f; l.shadow.bias = -.0008; l.shadow.normalBias = 1.2; l.shadow.radius = 5; }
  for (const l of Object.values(luz)) { e.add(l); if (l.target) e.add(l.target); }
  return { escena: e, tele, vidrio, luz, planta: pl, antena };
}
