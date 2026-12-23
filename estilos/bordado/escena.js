// Bordado de seda y oro sobre terciopelo. Unas ciento noventa mil puntadas, cada una con su hebra, su brillo y su sombra.
//   ajustes.js: colores y tiempos · patron.js: el dibujo · sombreadores.js: luz y materia · este archivo: cámara y actuación
import { bordar, VIAJES, DATOS, ACERO } from './patron.js';
import { HILO_V, HILO_F, PANTALLA_V, LUZ_F, COPIA_F, DIFUMINA_F, REVELADO_F } from './sombreadores.js';
import { ACTO, CALIDAD, TERCIOPELO } from './ajustes.js';
import { color, suave, mezcla, sujeta, ruido } from './util.js';

const lienzo = document.getElementById('c'), g = lienzo.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
g.getExtension('EXT_color_buffer_float'); g.getExtension('OES_texture_float_linear'); g.getExtension('EXT_float_blend');

// ── Actuación ──
const muelle = (x, f, d) => (x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(f * x));
function acto(t) {   // un primer rugido, baja y coge aire, y un segundo que lo rompe todo
  const uno = Math.max(0, muelle(t - ACTO.ruge, 13, 9)) * mezcla(0.84, 0.6, suave(...ACTO.calla, t)), dos = Math.max(0, muelle(t - ACTO.remata, 14, 8));
  const golpe = (t0, d) => suave(t0, t0 + 0.12, t) * Math.exp(-Math.max(0, t - t0) * d), voz = Math.min(1, golpe(ACTO.ruge, 1.6) + golpe(ACTO.remata, 0.35));
  const coge = suave(...ACTO.cogeAire, t) * (1 - suave(ACTO.ruge - 0.03, ACTO.ruge + 0.14, t)) + suave(ACTO.calla[0], ACTO.remata - 0.05, t) * (1 - suave(ACTO.remata - 0.03, ACTO.remata + 0.14, t));
  const calma = suave(1.6, 2.0, t) * Math.sin((t - 1.6) * 3.6) * 0.5 * (1 - suave(ACTO.ruge, ACTO.ruge + 0.12, t));
  return {
    rugido: mezcla(uno, 1.04, dos) + 0.025 * Math.sin(t * 47) * voz - 0.06 * coge, aire: coge * 1.4 + calma + 0.5 * voz,
    abierto: suave(...ACTO.abreOjos, t), temblor: golpe(ACTO.ruge, 2.6) * 0.7 + golpe(ACTO.remata, 1.5),
  };
}
// ── Cámara ── empieza cerca y ladeada, se aleja mientras se cose y se acerca con el rugido
function camara(t, lente) {
  const k = suave(-1.3, 2.2, t), { rugido, temblor: tiembla } = acto(t), golpe = rugido + 0.25 * suave(ACTO.remata, 5, t);
  const temblor = (s) => (ruido(t * 22, s) - 0.5) * 16 * tiembla;
  const mira = [mezcla(470, 540, k) + temblor(1), mezcla(770, 945, k) - 26 * golpe + temblor(5), 60];
  const lejos = mezcla(1700, 2760, k) - 170 * golpe - 40 * Math.sin(t * 0.9), a = mezcla(-0.3, 0.035, k) + 0.03 * Math.sin(t * 0.8), b = mezcla(0.36, 0.1, k) + 0.02 * Math.sin(t * 0.7 + 1);
  const ojo = [mira[0] + Math.sin(a) * lejos + lente[0], mira[1] + Math.sin(b) * lejos + lente[1], mira[2] + Math.cos(a) * Math.cos(b) * lejos];
  return { ojo, mira, giro: mezcla(-0.09, 0, k) };
}
const resta = (a, b) => a.map((v, i) => v - b[i]), cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unidad = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const por = (A, B) => { const R = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) R[c * 4 + f] += A[k * 4 + f] * B[c * 4 + k]; return R; };
function matrices({ ojo, mira, giro }, jx, jy) {
  const z = unidad(resta(ojo, mira)), x = unidad(cruz([Math.sin(giro), -Math.cos(giro), 0], z)), y = cruz(z, x);   // en el patrón la y va hacia abajo
  const foco = 1 / Math.tan(0.352), asp = 1080 / 1920, n = 300, l = 6000;
  const vista = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, ojo), -punto(y, ojo), -punto(z, ojo), 1];
  const P = [foco / asp, 0, 0, 0, 0, foco, 0, 0, jx, jy, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0];
  const iP = [asp / foco, 0, 0, 0, 0, 1 / foco, 0, 0, 0, 0, 0, (n - l) / (2 * l * n), (asp / foco) * jx, jy / foco, -1, (l + n) / (2 * l * n)];
  const iV = [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, ...ojo, 1];
  return [por(P, vista), por(iV, iP)];
}

// ── Gráfica ──
function programa(v, f) {
  const p = g.createProgram(); for (const [tipo, txt] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const s = g.createShader(tipo); g.shaderSource(s, txt); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); g.attachShader(p, s); }
  g.bindAttribLocation(p, 0, 'tira'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); }
  return { usa(v) { g.useProgram(p); let k = 0; for (const [n, x] of Object.entries(v)) { if (!u[n]) continue; if (x instanceof WebGLTexture) { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, x); g.uniform1i(u[n], k++); } else if (x.length === 16) g.uniformMatrix4fv(u[n], false, x); else if (x.length) g[`uniform${x.length}fv`](u[n], x); else g.uniform1f(u[n], x); } } };
}
function placa(w, h, formatos, prof) {
  const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb);
  const tex = formatos.map(([f, filtro], i) => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.texStorage2D(g.TEXTURE_2D, 1, f, w, h); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, filtro], [g.TEXTURE_MAG_FILTER, filtro], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, x, 0); return x; });
  g.drawBuffers(formatos.map((_, i) => g.COLOR_ATTACHMENT0 + i));
  if (prof) { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT32F, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r); }
  return { fb, tex, w, h };
}
const hilo = programa(HILO_V, HILO_F), luces = programa(PANTALLA_V, LUZ_F), copia = programa(PANTALLA_V, COPIA_F), difumina = programa(PANTALLA_V, DIFUMINA_F), revela = programa(PANTALLA_V, REVELADO_F);
const TRAMOS = 8, tira = []; for (let i = 0; i <= TRAMOS; i++) tira.push(i / TRAMOS, -1, i / TRAMOS, 1);
const puntadas = bordar(), agujas = new Float32Array(VIAJES.length * DATOS), cuantas = puntadas.length / DATOS;
function malla(datos, uso) {
  const v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(tira), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, datos, uso);
  for (let i = 0; i < 5; i++) { g.enableVertexAttribArray(i + 1); g.vertexAttribPointer(i + 1, 4, g.FLOAT, false, DATOS * 4, i * 16); g.vertexAttribDivisor(i + 1, 1); }
  return { v, b };
}
const bordado = malla(puntadas, g.STATIC_DRAW), acero = malla(agujas, g.DYNAMIC_DRAW), pantalla = g.createVertexArray();
g.bindVertexArray(pantalla); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
const pasada = (prog, destino, v, w = destino.w, h = destino.h) => { g.bindFramebuffer(g.FRAMEBUFFER, destino?.fb ?? null); g.viewport(0, 0, w, h); prog.usa(v); g.bindVertexArray(pantalla); g.drawArrays(g.TRIANGLES, 0, 3); };

let placas;
function prepara(q) {
  const W = Math.round(1080 * CALIDAD.escala * Math.min(1, q * 1.5) / 2) * 2, H = Math.round((W * 1920) / 1080); if (placas?.W === W) return;
  const F = g.RGBA16F, cerca = g.NEAREST, liso = g.LINEAR;
  placas = { W, ficha: placa(W, H, [[F, cerca], [F, cerca], [F, cerca]], true), luz: placa(W, H, [[F, liso]]), suma: placa(1080, 1920, [[g.RGBA32F, liso]]), a1: placa(540, 960, [[F, liso]]), a2: placa(540, 960, [[F, liso]]), b1: placa(270, 480, [[F, liso]]), b2: placa(270, 480, [[F, liso]]) };
}
function colocaAgujas(t) {
  VIAJES.forEach(({ pts, z, t0, dura }, i) => {
    const k = (t - t0) / dura, en = (q) => { const s = sujeta(q, 0, 0.9999) * (pts.length - 1), j = Math.floor(s); return [mezcla(pts[j][0], pts[j + 1][0], s - j), mezcla(pts[j][1], pts[j + 1][1], s - j), z(q)]; };
    const a = en(k), d = en(k + 0.02), l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, viva = k > 0 && k < 0.985, L = 120 * suave(1, 0.9, k);
    agujas.set([a[0], a[1], a[0] + ((d[0] - a[0]) / l) * L, a[1] + ((d[1] - a[1]) / l) * L, a[2], a[2] - 90 * suave(0.85, 1, k) + 4, 6.5, 0, 1, 1, 1, ACERO, viva ? -99 : 99, i / 7, 0, 0, 0, 0, 0.01, 99], i * DATOS);
  });
  g.bindBuffer(g.ARRAY_BUFFER, acero.b); g.bufferSubData(g.ARRAY_BUFFER, 0, agujas);
}

window.listo = Promise.resolve(); console.log('puntadas:', cuantas);
window.pinta = async (tiempo, q = 1) => {
  prepara(q); const n = Math.max(4, Math.round(CALIDAD.muestras * Math.min(1, q * 1.2))), { ficha, luz, suma, a1, a2, b1, b2 } = placas, tela = color(TERCIOPELO);
  g.bindFramebuffer(g.FRAMEBUFFER, suma.fb); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
  for (let i = 0; i < n; i++) {
    const h2 = (i * 0.754877) % 1, h3 = (i * 0.569840) % 1, t = tiempo + ((i + 0.5) / n - 0.5) / 75, a = i * 2.39996, rl = Math.sqrt((i + 0.5) / n);
    const abre = mezcla(26, 9, suave(0, 2, t)), cam = camara(t, [Math.cos(a) * rl * abre, Math.sin(a) * rl * abre]);
    const [M, I] = matrices(cam, ((h2 - 0.5) * 2) / 1080, ((h3 - 0.5) * 2) / 1920), v = acto(t);
    // la luz cruza la tela de lado a lado y se planta delante del tigre cuando ruge
    const barre = mezcla(mezcla(-250, 1250, suave(-0.3, 1.9, t)), 190, suave(1.8, 2.5, t)) + 60 * Math.sin(t * 1.3), fuente = [barre + (h2 - 0.5) * 150, mezcla(180, 330, suave(0, 3, t)) + (h3 - 0.5) * 150, 820];
    colocaAgujas(t);
    g.bindFramebuffer(g.FRAMEBUFFER, ficha.fb); g.viewport(0, 0, ficha.w, ficha.h); g.clearBufferfv(g.COLOR, 0, [0, 0, 0, 0]); g.clearBufferfv(g.COLOR, 1, [0, 0, 0, 0]); g.clearBufferfv(g.COLOR, 2, [0, 0, 1, 0]); g.clearBufferfv(g.DEPTH, 0, [1]);
    g.enable(g.DEPTH_TEST); hilo.usa({ camara: M, ojoCam: cam.ojo, t, ...v });
    g.bindVertexArray(bordado.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, tira.length / 2, cuantas); g.bindVertexArray(acero.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, tira.length / 2, VIAJES.length);
    g.disable(g.DEPTH_TEST);
    pasada(luces, luz, { gColor: ficha.tex[0], gTang: ficha.tex[1], gNorm: ficha.tex[2], camara: M, inversa: I, ojoCam: cam.ojo, luz: fuente, luzB: [1350, 1500, 420], tela, t, rugido: v.rugido, semilla: i });
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); pasada(copia, suma, { foto: luz.tex[0], parte: 1 / n }); g.disable(g.BLEND);
  }
  pasada(difumina, a1, { foto: suma.tex[0], paso: [1.3 / 540, 0], corte: 0.95 }); pasada(difumina, a2, { foto: a1.tex[0], paso: [0, 1.3 / 960], corte: 0 });
  pasada(difumina, b1, { foto: a2.tex[0], paso: [2.4 / 270, 0], corte: 0 }); pasada(difumina, b2, { foto: b1.tex[0], paso: [0, 2.4 / 480], corte: 0 });
  pasada(revela, null, { foto: suma.tex[0], brilloA: a2.tex[0], brilloB: b2.tex[0], t: tiempo }, 1080, 1920);
  g.finish();
};
