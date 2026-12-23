// TINTA VIVA. Una pincelada cruza el papel, sangra y se convierte en un dragón que se enrosca en un sol bermellón.
// Dos capas: los trazos vivos (dragon.js) y el papel, que recuerda la tinta y la deja correr (simulación de agua y pigmento).
import { Pintura, POR_VERTICE, LARGO_CAMINO, dragon, lim, mez, suave, rebote, azar } from './dragon.js';
import * as S from './sombreadores.js';

// ---------- Para tocar ----------
const COLOR = { papel: [.955, .922, .850], tinta: [1.0, .97, .90], rojo: [.13, 1.75, 2.25], oro: [.80, .56, .20] };   // tinta y rojo son absorciones: cuánto se comen de rojo, verde y azul
const SOL = { x: 566, y: 668, r: 272, t: 3.57 };
const PINCELADA = { inicio: 600, fin: 1235, t: .55 }, SALTO = { t0: .92, t1: 3.3 }, COLA_FINAL = 420;
const ESTALLIDO = { x: 905, y: 1370, t: .84 };   // de aquí sale la cabeza
const PASOS_AGUA = 12;      // pasos de simulación por fotograma: más pasos, más corre la tinta
const W = 1080, H = 1920, FPS = 30;

// ---------- Guion: todo depende de t ----------
const FIN = LARGO_CAMINO - 4;
function guion(t) {
  const k = suave(0, 1, Math.pow(lim((t - SALTO.t0) / (SALTO.t1 - SALTO.t0)), .92));
  const bruto = PINCELADA.inicio + (PINCELADA.fin - PINCELADA.inicio) * (1 - Math.pow(1 - lim(t / PINCELADA.t), 2.2));
  const cabeza = bruto - 26 * suave(.6, .9, t) * (1 - suave(.92, 1.05, t)) + (FIN - PINCELADA.fin) * k;
  const frente = mez(1330, -260, suave(.72, 1.95, t)), g = t - SOL.t, golpe = g > 0 ? Math.exp(-5 * g) : 0;
  return {
    t, cabeza, cola: COLA_FINAL * suave(2.5, 3.5, t), vida: (s) => suave(frente - 110, frente + 110, s), nace: rebote((t - .80) / .30, 2.1), calma: mez(1, .5, suave(2.7, 3.4, t)),
    golpe, cabeceo: .10 * Math.sin(t * 3.1) * mez(1, .35, suave(3, 3.4, t)) - .14 * golpe * Math.sin(g * 16) - .12 * suave(3.1, 3.5, t),
    boca: .16 + .09 * Math.sin(t * 4.4) + .34 * suave(.86, 1.04, t) * (1 - suave(1.7, 2.2, t)) - .2 * suave(3.25, 3.5, t) * (1 - suave(3.55, 3.62, t)) + .42 * suave(3.55, 3.72, t) * (1 - .45 * suave(4.2, 4.8, t)),
    parpadeo: 1 - .92 * Math.max(0, 1 - Math.abs(t - 3.3) / .09),
  };
}
function camara(t) {
  const k = suave(.6, 2.2, t), z = mez(1.32, 1.0, k) + .045 * suave(3.3, 5.2, t) + .06 * Math.exp(-7 * Math.abs(t - SOL.t)) * (t > SOL.t ? 1 : .3) + .07 * Math.exp(-6 * Math.abs(t - ESTALLIDO.t - .04)), g = t - SOL.t, q = g > 0 ? 9 * Math.exp(-7 * g) : 0;
  const x = 470 + 260 * suave(.35, .95, t) - 330 * suave(1.0, 1.5, t) + 140 * suave(1.6, 2.4, t), y = mez(1180, 860, suave(1.0, 1.9, t)) + 100 * suave(2.1, 3.1, t), mx = 540 / z, my = 960 / z;
  return [lim(x + q * Math.sin(g * 47), mx, W - mx), lim(y - 40 * suave(3.3, 5, t) + q * Math.cos(g * 39), my, H - my), z];
}

function gotas(P, n, cx, cy, t0, t, color, tam, lejos, sem, sentido, seca) {   // salpicadura: sale deprisa, se frena y queda redonda
  if (t < t0) return;
  for (let i = 0; i < n; i++) {
    const a = sentido === undefined ? azar(i + sem) * 6.283 : sentido + (azar(i + sem) - .5) * 1.5, r = azar(i + sem + 500), dur = .16 + .2 * azar(i + sem + 90), k = lim((t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    const d0 = color ? SOL.r * 1.04 : 20, d = d0 + lejos * Math.pow(azar(i + sem + 33), 1.7) * e, q = tam * (.18 + Math.pow(r, 5) * 1.0) * (.5 + .5 * k), est = 1 + 3.2 * (1 - k) + .5 * azar(i + 7);
    P.cuadro(cx + Math.cos(a) * d, cy + Math.sin(a) * d, q * est * 1.3, q * 1.3, a, { tipo: 4, color, tinta: (color ? 1.05 : 1.3) * (seca ? 1 - suave(.25, .8, t - t0) : 1), cubre: k < 1 || seca ? .6 : .3, sem: i + sem });   // solo moja el papel la gota que ya ha caído (cubre < .5)
  }
}
function pintar(t) {
  const P = new Pintura(), e = guion(t);
  if (t > SOL.t - .07) { const k = lim((t - SOL.t + .07) / .07), r = SOL.r * mez(1.22, 1, k * k) * (1 + .018 * e.golpe); P.cuadro(SOL.x, SOL.y, r * 1.12, r * 1.12, .4, { tipo: 5, color: 1, tinta: k * k * 1.02, cubre: k, sem: 2, vida: lim((t - SOL.t) / .5) }); }
  gotas(P, 90, SOL.x, SOL.y, SOL.t - .01, t, 1, 34, 420, 10); gotas(P, 40, SOL.x, SOL.y, SOL.t, t, 2, 9, 210, 700);
  gotas(P, 20, 915, 1380, PINCELADA.t - .2, t, 0, 17, 380, 210, -1.2); gotas(P, 14, 330, 1480, -.4, t, 0, 12, 300, 310, -1.7);
  gotas(P, 70, ESTALLIDO.x, ESTALLIDO.y, ESTALLIDO.t, t, 0, 26, 820, 1210, -2.0, true);
  dragon(P, e); return P;
}

// ---------- WebGL ----------
const cv = document.getElementById('c'), gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('Hace falta WebGL2 con texturas de coma flotante');
gl.getExtension('OES_texture_float_linear');
function programa(vs, fs) {
  const p = gl.createProgram(); for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
}
function lienzo(w, h, f = gl.RGBA16F) {
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h };
}
const pTrazo = programa(S.VERT_TRAZO, S.TRAZO), pPapel = programa(S.VERT, S.PAPEL), pInicio = programa(S.VERT, S.INICIO), pAgua = programa(S.VERT, S.AGUA), pDesenfoque = programa(S.VERT, S.DESENFOQUE), pFinal = programa(S.VERT, S.FINAL);
const papel = lienzo(W, H), capaPapel = lienzo(W, H), capa = lienzo(W, H), borroso = [lienzo(W / 2, H / 2), lienzo(W / 2, H / 2)];
let agua = [lienzo(W, H), lienzo(W, H)];
const MUESTRAS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), ms = gl.createFramebuffer(), rb = gl.createRenderbuffer();
gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MUESTRAS, gl.RGBA16F, W, H);
gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);

const vacio = gl.createVertexArray(), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
[[2, 0], [2, 2], [4, 4], [4, 8], [2, 12]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, POR_VERTICE * 4, o * 4); });

function pasada(pr, destino, tex = {}, val = {}) {
  gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, destino ? destino.fb : null); gl.viewport(0, 0, destino ? destino.w : W, destino ? destino.h : H); gl.disable(gl.BLEND); gl.bindVertexArray(vacio); valores(pr, tex, val); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function valores(pr, tex, val) {
  let i = 0; for (const [n, o] of Object.entries(tex)) if (pr.u[n]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.uniform1i(pr.u[n], i++); }
  for (const [n, v] of Object.entries(val)) if (pr.u[n]) Array.isArray(v) ? gl['uniform' + v.length + 'fv'](pr.u[n], v) : gl.uniform1f(pr.u[n], v);
}
function trazos(P, destino, cam, mancha, oro = 0) {
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P.v), gl.STREAM_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(P.i), gl.STREAM_DRAW);
  gl.useProgram(pTrazo.p); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  valores(pTrazo, { uPapel: papel }, { uCam: cam, uMancha: mancha, uOro: oro }); gl.drawElements(gl.TRIANGLES, P.i.length, gl.UNSIGNED_INT, 0); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, destino.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
}

// El agua avanza a pasos fijos desde el fotograma 0. Si se pide un instante anterior, se vuelve a empezar: el resultado es siempre el mismo.
const PREVIO = 10; let hecho = -1;   // fotogramas de tinta corrida antes de empezar, para que el primero ya sangre
function empapar(n) {
  if (hecho < 0 || n < hecho) { pasada(pInicio, agua[0], { uPapel: papel }); hecho = -PREVIO; }
  else hecho++;
  for (; hecho <= n; hecho++) {
    trazos(pintar(hecho < 0 ? 0 : hecho / FPS), capaPapel, [W / 2, H / 2, 1], 1);
    for (let i = 0; i < PASOS_AGUA; i++) { pasada(pAgua, agua[1], { uAgua: agua[0], uCapa: capaPapel, uPapel: papel }); agua.reverse(); }
  } hecho = n;
}
window.listo = (async () => { pasada(pPapel, papel); })();
window.pinta = async (t) => {
  const n = Math.round(t * FPS); if (n !== hecho) empapar(n);
  const cam = camara(t), g = t - SOL.t;
  trazos(pintar(t), capa, cam, 0, g > .06 ? (g - .06) * 4300 : 0);
  pasada(pDesenfoque, borroso[0], { uTex: capa }, { uDir: [2 / W, 0] }); pasada(pDesenfoque, borroso[1], { uTex: borroso[0] }, { uDir: [0, 2 / H] });
  pasada(pFinal, null, { uCapa: capa, uBorroso: borroso[1], uAgua: agua[0], uPapel: papel }, { uCam: cam, uT: t, uOnda: [SOL.x, SOL.y, g > 0 ? g : -1], uOnda2: [ESTALLIDO.x, ESTALLIDO.y, t > ESTALLIDO.t ? t - ESTALLIDO.t : -1], uColPapel: COLOR.papel, uColTinta: COLOR.tinta, uColRojo: COLOR.rojo, uColOro: COLOR.oro });
  gl.finish();
};
if (navigator.webdriver !== true) { const t0 = performance.now(); (async function bucle() { await window.pinta(((performance.now() - t0) / 1000) % 5); requestAnimationFrame(bucle); })(); }   // en el navegador se ve en bucle
