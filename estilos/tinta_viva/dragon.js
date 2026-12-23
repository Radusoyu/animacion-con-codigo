// El dragón: solo geometría. Todo son cintas (trazos de pincel) y manchas en coordenadas del papel (1080x1920, y hacia abajo).
import { ShapeUtils, Vector2 } from 'three';

export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mez = (a, b, k) => a + (b - a) * k;
export const suave = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rebote = (k, f = 1.6) => { k = lim(k) - 1; return k * k * ((f + 1) * k + f) + 1; };
export const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ondula = (x) => Math.sin(x) + .5 * Math.sin(x * 2.17 + 1.3);

// ---------- Camino que recorre el dragón: primero la pincelada, luego la subida y el anillo alrededor del sol ----------
const PASOS = [[-150, 1560], [40, 1545], [260, 1490], [500, 1478], [730, 1500], [885, 1440], [930, 1320], [850, 1222], [660, 1190], [440, 1170], [265, 1085],
  [180, 915], [172, 700], [270, 470], [450, 335], [660, 318], [840, 425], [925, 620], [900, 830], [765, 985], [580, 1012], [430, 940], [352, 830], [372, 735], [445, 690]];
const GIRO = [[0, 1.12], [900, 1.12], [1300, -1.05], [1900, -1.05], [2330, 1.1], [9999, 1.1]];   // dónde queda el lomo (radianes): al cambiar de signo, el cuerpo rueda
const cr = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
function curva(p, n, cerrada = false) {
  const r = [], N = p.length, q = (i) => cerrada ? p[(i + N) % N] : p[lim(i, 0, N - 1)];
  for (let i = 0; i < (cerrada ? N : N - 1); i++) for (let j = 0; j < n; j++) {
    const k = j / n, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); r.push([cr(a[0], b[0], c[0], d[0], k), cr(a[1], b[1], c[1], d[1], k)]);
  }
  if (!cerrada) r.push(p[N - 1].slice()); return r;
}
const camino = (() => {   // el mismo camino, muestreado cada 4 px
  const p = curva(PASOS, 60), r = [p[0]]; let resto = 4;
  for (let i = 1; i < p.length; i++) {
    let [x, y] = p[i - 1], dx = p[i][0] - x, dy = p[i][1] - y, l = Math.hypot(dx, dy), h = 0;
    while (l - h >= resto) { h += resto; r.push([x + dx * h / l, y + dy * h / l]); resto = 4; } resto -= l - h;
  } return r;
})();
export const LARGO_CAMINO = (camino.length - 1) * 4;
const enTabla = (tb, x) => { let i = 1; while (i < tb.length - 1 && tb[i][0] < x) i++; const [a, u] = tb[i - 1], [b, v] = tb[i]; return mez(u, v, suave(a, b, x)); };

// ---------- Constructor de cintas ----------
// Cada vértice lleva: posición, (u, v), tipo, tinta, sequedad, semilla, largo, medio ancho, giro, vida, color, cobertura
export const POR_VERTICE = 14;
export class Pintura {
  constructor() { this.v = []; this.i = []; }
  vert(x, y, u, w, o) { this.v.push(x, y, u, w, o.tipo ?? 0, o.tinta ?? 1, o.seco ?? .3, o.sem ?? 0, o.largo ?? 1, o.medio ?? 1, o.giro ?? 0, o.vida ?? 1, o.color ?? 0, o.cubre ?? .5); return this.v.length / POR_VERTICE - 1; }
  /** Trazo de pincel que pasa por los puntos. ancho: medio ancho máximo; perfil(k): presión de 0 a 1 a lo largo. */
  trazo(pts, ancho, o = {}) {
    const p = curva(pts, o.fino ?? 6), perfil = o.perfil ?? ((k) => Math.pow(Math.sin(Math.PI * Math.pow(k, .55)), .8));
    let L = 0; const s = p.map((q, i) => i ? (L += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])) : 0);
    const d = { ...o, largo: L, medio: ancho }; let ant = -1;
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const w = Math.max(.35, ancho * perfil(L ? s[i] / L : 0)); d.medio = w; if (o.giroPor) d.giro = o.giroPor(s[i] / L);
      const m = 1.15, A = this.vert(p[i][0] + nx * w * m, p[i][1] + ny * w * m, s[i], m, d); this.vert(p[i][0] - nx * w * m, p[i][1] - ny * w * m, s[i], -m, d);
      if (ant >= 0) this.i.push(ant, ant + 1, A, A, ant + 1, A + 1); ant = A;
    }
  }
  mancha(pts, o) {   // forma cerrada rellena
    const c = curva(pts, 7, true).map(([x, y]) => new Vector2(x, y)); if (ShapeUtils.isClockWise(c)) c.reverse();
    const b = c.map((q) => this.vert(q.x, q.y, 0, 0, { ...o, tipo: 3 })); for (const f of ShapeUtils.triangulateShape(c, [])) this.i.push(b[f[0]], b[f[1]], b[f[2]]);
  }
  cuadro(x, y, rx, ry, ang, o) {   // gota o sol: el sombreador dibuja el borde
    const c = Math.cos(ang), s = Math.sin(ang), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => this.vert(x + a * rx * c - b * ry * s, y + a * rx * s + b * ry * c, a, b, o)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
}

// ---------- Cuerpo ----------
export const ANCHO = 66;
const perfilCuerpo = (d, L) => ANCHO * (mez(.72, 1, suave(0, 900, d)) * mez(1, .13, Math.pow(suave(L * .5, L, d), 1.1)));

/** e: { cabeza, cola, vida(s), nace, calma, boca, t } -> añade el dragón entero a la pintura */
export function dragon(P, e) {
  const { cabeza, cola, t } = e, L = cabeza - cola;
  const punto = (s) => {
    const i = lim(s / 4, 0, camino.length - 1.001), j = Math.floor(i), k = i - j, a = camino[j], b = camino[j + 1], u = camino[Math.max(0, j - 6)], w = camino[Math.min(camino.length - 1, j + 7)];
    let tx = w[0] - u[0], ty = w[1] - u[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const d = cabeza - s, amp = e.calma * 15 * e.vida(s) * suave(60, 500, d), o = amp * Math.sin(d * .0088 - t * 6.2);
    return { x: mez(a[0], b[0], k) + ty * o, y: mez(a[1], b[1], k) - tx * o, tx, ty, nx: ty, ny: -tx };   // n apunta a la izquierda de la marcha
  };
  const giro = (s) => enTabla(GIRO, s);
  const ancho = (s) => { const v = e.vida(s), d = cabeza - s, bruto = 74 * Math.pow(lim((s - cola) / 60), .5) * Math.pow(lim(d / 26 + .1), .5) * (1 + .1 * Math.sin(s * .011 + 1)); return mez(bruto, perfilCuerpo(d, L) * (1 + .1 * e.golpe * Math.sin(d * .012 - t * 20)), v); };

  const trozo = 32, n = Math.ceil(L / trozo); let ant = -1;
  const patas = [[2790, -1, 1], [2650, 1, 1], [1440, 1, 1], [715, -1, 1.05]];
  if (e.cola > 0 || e.vida(cola + 50) > .1) penacho(P, punto(cola + 10), t, e.vida(cola + 50));
  for (let i = 0; i < n; i++) {
    const s0 = cola + L * i / n, sm = cola + L * (i + .5) / n, dm = cabeza - sm;
    for (const [d, lado, q] of patas) if (lado > 0 && Math.abs(d - dm) <= L / n / 2) pata(P, punto(sm), ancho(sm), giro(sm), lado, q * e.vida(sm) * suave(1500, 2100, s0 + d * .2), t, d, e);
    const g = giro(sm), atras = Math.abs(Math.sin(g)) > .75; if (atras) aleta(P, punto(sm), ancho(sm), g, e.vida(sm), i, t, dm, L);
    const base = []; for (let j = 0; j <= 4; j++) {
      const s = s0 + (L / n) * j / 4 + (j === 4 ? 1 : 0), p = punto(s), w = ancho(s), o = { tipo: 2, tinta: 1, seco: .4, sem: 3, largo: L, medio: w, giro: giro(s), vida: e.vida(s), cubre: 1 }, m = 1.14;
      const A = P.vert(p.x + p.nx * w * m, p.y + p.ny * w * m, cabeza - s, m, o); P.vert(p.x - p.nx * w * m, p.y - p.ny * w * m, cabeza - s, -m, o); base.push(A);
    }
    for (let j = 1; j < 5; j++) { const a = base[j - 1], b = base[j]; P.i.push(a, a + 1, b, b, a + 1, b + 1); }
    if (!atras) aleta(P, punto(sm), ancho(sm), g, e.vida(sm), i, t, dm, L);
    for (const [d, lado, q] of patas) if (lado < 0 && Math.abs(d - dm) <= L / n / 2) pata(P, punto(sm), ancho(sm), giro(sm), lado, q * e.vida(sm) * suave(1500, 2100, s0 + d * .2), t, d, e);
  }
  if (e.nace > .02) testa(P, punto(cabeza - 4), e);
}

function aleta(P, p, w, g, vida, i, t, d, L) {
  if (vida < .15 || d < 40) return;
  const s = Math.sin(g), lar = w * (.75 + .62 * azar(i)) * vida, on = .22 * Math.sin(d * .016 - t * 9 + azar(i));
  for (let j = 0; j < 2; j++) {
    const c = j * 16 - 8, bx = p.x + p.nx * w * .86 * s - p.tx * c, by = p.y + p.ny * w * .86 * s - p.ty * c, l = lar * (j ? .62 : 1);
    const q = (a, b) => [bx + p.nx * s * l * a - p.tx * l * b, by + p.ny * s * l * a - p.ty * l * b];
    P.trazo([q(-.1, -.12), q(.4, .16 + on * .4), q(.78, .62 + on), q(.9, 1.18 + on * 1.7)], w * .19 * vida, { tinta: (j ? .4 : .75) + .7 * azar(i + 31), seco: .5, sem: i + j * 57, cubre: .7, fino: 4, perfil: (k) => Math.pow(1 - k, .7) * (.6 + .4 * Math.min(1, k * 6)) });
  }
}

function penacho(P, p, t, v) {
  for (let i = 0; i < 17; i++) {
    const a = (i - 8) / 8, l = v * (120 + 95 * (1 - a * a) + 40 * azar(i + 9)), on = .25 * ondula(t * 4.2 - i * .35);
    const q = (x, y) => [p.x - p.tx * l * x + p.nx * l * y, p.y - p.ty * l * x + p.ny * l * y];
    P.trazo([q(-.1, 0), q(.3, a * .34), q(.68, a * .46 + on * .4), q(1, a * .3 + on)], 8 * v, { tinta: .5 + .9 * azar(i + 3), seco: .55, sem: i + 400, cubre: .3, perfil: (k) => Math.sin(Math.PI * Math.pow(k, .7)) });
  }
}

// ---------- Patas: muslo, antebrazo y cuatro garras ----------
function pata(P, p, w, g, lado, tam, t, d, e) {
  if (tam < .05) return;
  const vaiven = Math.sin(t * 5.5 + d * .01) * .16 * (.4 + e.calma), del = d < 2000;
  const s = del ? (lado > 0 ? 1 : -1) : (lado > 0 ? 1 : -1) * Math.sign(-g || 1), u = 62 * tam;   // s: hacia qué costado sale
  const dir = (a) => { const c = Math.cos(a), h = Math.sin(a) * s; return [-p.tx * c + p.nx * h, -p.ty * c + p.ny * h]; };
  const A = [p.x + p.nx * s * w * .2, p.y + p.ny * s * w * .2], d1 = dir(.95 + vaiven), B = [A[0] + d1[0] * u * 2.05, A[1] + d1[1] * u * 2.05], d2 = dir(del ? 2.35 - vaiven : 2.2 - vaiven), C = [B[0] + d2[0] * u * 1.55, B[1] + d2[1] * u * 1.55];
  for (let i = 0; i < 6; i++) { const l = u * (1.1 + .5 * azar(i + d)), k = dir(.5 - i * .16 + vaiven); P.trazo([B, [B[0] + k[0] * l * .5, B[1] + k[1] * l * .5], [B[0] + k[0] * l + p.tx * l * .1, B[1] + k[1] * l + p.ty * l * .1]], u * .1, { tinta: .9, seco: .5, sem: i + d, cubre: .4 }); }
  const cinta = (a, b, m, w0, w1, sem, cubre) => P.trazo([a, m, b], u * w0, { tipo: 2, giro: s * 1.0, sem, cubre, fino: 9, perfil: (k) => mez(1, w1, k) * Math.pow(Math.min(1, .55 + k * 5), .6) });
  const medio = (a, b, k) => [(a[0] + b[0]) / 2 + (b[1] - a[1]) * k, (a[1] + b[1]) / 2 - (b[0] - a[0]) * k];
  cinta(A, B, medio(A, B, .1 * s), .56, .6, d, .9); cinta(B, C, medio(B, C, -.08 * s), .36, .62, d + 1, 1);
  const ang = Math.atan2(C[1] - B[1], C[0] - B[0]);
  for (const [i, a, l] of [[0, -1.0, .95], [1, -.38, 1.25], [2, .2, 1.3], [3, .82, 1.1], [4, 2.5, .8]]) {
    const abre = a * (1 + .12 * Math.sin(t * 7 + i)) * s, x = Math.cos(ang + abre), y = Math.sin(ang + abre), x2 = Math.cos(ang + abre * .5 + .75 * s), y2 = Math.sin(ang + abre * .5 + .75 * s), m = u * l;
    const K = [C[0] + x * m * .75, C[1] + y * m * .75], T = [K[0] + x * m * .18 + x2 * m * .32, K[1] + y * m * .18 + y2 * m * .32];
    P.trazo([C, [C[0] + x * m * .4, C[1] + y * m * .4], K], u * .17, { tinta: .35, seco: .1, tipo: 1, cubre: 1, sem: i, perfil: (k) => .8 + .35 * Math.sin(k * 9) * k });
    P.trazo([C, [C[0] + x * m * .4 - y * 3, C[1] + y * m * .4 + x * 3], K], u * .07, { tinta: 1.1, seco: .2, cubre: .2, sem: i + 9 });
    P.trazo([K, [K[0] + x * m * .22, K[1] + y * m * .22], T, [T[0] + x2 * m * .22, T[1] + y2 * m * .22]], u * .125, { tinta: 1.7, seco: 0, cubre: 1, sem: i, perfil: (k) => Math.pow(1 - k, .6) });
  }
}

// ---------- Cabeza de perfil. Coordenadas propias: x hacia el hocico, y hacia arriba, 1 = media cabeza ----------
function testa(P, p, e) {
  const { t } = e, j = Math.min(camino.length - 7, Math.round((e.cabeza + 190) / 4)), H = 205 * e.nace;
  const ang = Math.atan2(camino[j + 6][1] - camino[j - 6][1], camino[j + 6][0] - camino[j - 6][0]) + e.cabeceo * lim(enTabla(GIRO, e.cabeza) * 2.4, -1, 1), c = Math.cos(ang), s = Math.sin(ang), ox = p.x, oy = p.y, voltea = lim(enTabla(GIRO, e.cabeza) * 2.4, -1, 1);   // al rodar el cuerpo, la cabeza cambia de lado
  const m = (x, y) => { x = (x + .82) * H; y *= H * voltea; return [ox + x * c + y * s, oy + x * s - y * c]; };
  const M = (pts) => pts.map(([x, y]) => m(x, y));
  const jc = Math.cos(-e.boca), js = Math.sin(-e.boca), J = (pts) => M(pts.map(([x, y]) => { x += .28; y += .14; return [x * jc - y * js - .28, x * js + y * jc - .14]; }));
  const tr = (pts, w, o = {}) => P.trazo(M(pts), w * H, { cubre: .25, seco: .25, ...o }), tj = (pts, w, o = {}) => P.trazo(J(pts), w * H, { cubre: .25, seco: .25, ...o });
  const punta = (k) => Math.pow(1 - k, .75) * Math.min(1, .35 + k * 5), viento = 1 + 1.3 * e.calma;

  // Melena: mechones que salen de la nuca y ondean hacia atrás
  const mechon = (i, n, lej) => {
    const k = i / (n - 1), y0 = mez(.62, -.62, k), x0 = -.42 - .34 * Math.sin(k * Math.PI) + .1 * azar(i), l = (1.25 + .65 * azar(i + 20)) * (lej ? 1.25 : .95), a = mez(.85, -.75, k) + (azar(i + 5) - .5) * .35;
    const on = (f) => .13 * viento * f * ondula(t * 4.6 - f * 2.6 - i * .22), f = (u) => [x0 - Math.cos(a) * l * u, y0 + Math.sin(a) * l * u * (1 - .35 * u) + on(u) + .16 * u * u];
    tr([f(0), f(.25), f(.5), f(.76), f(1)], lej ? .05 : .036, { tinta: (lej ? .3 : .75) + .8 * azar(i + 40), seco: .6, sem: i + (lej ? 900 : 0), cubre: lej ? .15 : .45, perfil: (q) => Math.sin(Math.PI * Math.pow(q, .5)) });
  };
  for (let i = 0; i < 30; i++) mechon(i, 30, true);

  // Cuernos de ciervo (el del fondo, más claro)
  const cuerno = (dx, dy, tin, k) => {
    const B = (pts) => pts.map(([x, y]) => [-.34 + dx + (x + .34) * k, .52 + dy + (y - .52) * k]), o = { tinta: tin, seco: .42, cubre: .95, perfil: (q) => 1 - .72 * q };
    tr(B([[-.34, .52], [-.62, .86], [-1.0, 1.08], [-1.42, 1.2], [-1.78, 1.5]]), .075, { ...o, sem: 71 }); tr(B([[-.66, .88], [-.72, 1.16], [-.62, 1.45]]), .05, { ...o, sem: 72 });
    tr(B([[-1.08, 1.1], [-1.2, 1.4], [-1.14, 1.68]]), .045, { ...o, sem: 73 }); tr(B([[-1.4, 1.19], [-1.68, 1.16], [-1.95, 1.25]]), .036, { ...o, sem: 74 });
    for (let i = 0; i < 6; i++) tr(B([[-.42 - i * .12, .66 + i * .075], [-.5 - i * .12, .6 + i * .075]]), .012, { tinta: 1.6, sem: i });
  };
  cuerno(.24, .02, .38, .9);
  for (let i = 0; i < 26; i++) mechon(i, 26, false);

  // Mandíbula inferior y boca
  const BOCA = J([[-.3, -.1], [.1, -.2], [.5, -.2], [.8, -.06]]);
  P.mancha([...M([[-.35, .06], [.2, .06], [.72, .05]]), ...BOCA.slice().reverse()], { tinta: 1.9, cubre: 1, sem: 5 });
  const lengua = .05 * Math.sin(t * 9);
  tj([[-.2, -.1], [.15, -.06], [.45, .02 + lengua], [.72, -.02 + lengua], [.95, .12 + lengua * 2]], .085, { tipo: 1, color: 1, tinta: 1.25, cubre: 1, sem: 8, perfil: (k) => Math.pow(1 - k, .5) * .95 + .05 });
  P.mancha(J([[-.5, -.02], [-.2, -.16], [.12, -.24], [.45, -.24], [.68, -.17], [.86, -.02], [.95, -.14], [.86, -.33], [.55, -.45], [.15, -.5], [-.25, -.52], [-.62, -.5]]), { tinta: .1, cubre: 1, sem: 6 });
  tj([[-.45, -.3], [0, -.38], [.4, -.36], [.75, -.25]], .13, { tipo: 1, tinta: 1.0, sem: 11 });
  tj([[-.55, -.52], [-.2, -.53], [.15, -.5], [.55, -.45], [.86, -.33], [.95, -.14], [.87, -.02]], .034, { tinta: 1.4, sem: 12 });
  tj([[-.25, -.14], [.12, -.24], [.45, -.24], [.68, -.17], [.87, -.02]], .02, { tinta: 1.5, sem: 13 });
  const diente = (f, x, y, l, w, inc = 0) => { const q = [[x - w, y], [x + w, y], [x + inc + .02, y + l]], F = f === 'j' ? J(q) : M(q); P.mancha([F[0], F[1], F[2]], { tinta: .015, cubre: 1 }); P.trazo([F[0], F[2], F[1]], .011 * H, { tinta: 1.5, cubre: .1, seco: 0, fino: 5, perfil: () => 1 }); };
  diente('j', .72, -.12, .25, .045, .03); diente('j', .5, -.2, .13, .035); diente('j', .32, -.22, .11, .032); diente('j', .14, -.22, .1, .03);

  // Cráneo, hocico y carrillo
  P.mancha(M([[-.80, .34], [-.66, .52], [-.36, .66], [-.06, .62], [.1, .44], [.32, .31], [.55, .32], [.74, .45], [.93, .45], [1.08, .3], [1.1, .13], [1.0, .0], [.84, .04], [.68, -.02], [.5, .04], [.3, -.03], [.08, .02], [-.12, -.08], [-.3, -.18], [-.4, -.36], [-.58, -.38], [-.76, -.2]]), { tinta: .16, cubre: 1, sem: 7 });
  tr([[-.72, .3], [-.56, .42], [-.3, .5], [-.05, .5]], .17, { tipo: 1, tinta: 1.15, sem: 21 }); tr([[-.8, .1], [-.68, .12], [-.45, .16], [-.22, .1]], .17, { tipo: 1, tinta: .7, sem: 20 }); tr([[-.7, -.2], [-.6, -.26], [-.42, -.2], [-.3, .02]], .19, { tipo: 1, tinta: .85, sem: 22 }); tr([[-.74, -.1], [-.62, -.3], [-.45, -.32]], .12, { tipo: 1, tinta: 1.1, sem: 29 });
  tr([[.1, .34], [.35, .24], [.6, .27], [.82, .36]], .09, { tipo: 1, tinta: .8, sem: 23 }); tr([[.86, .34], [1.0, .26], [1.02, .1]], .10, { tipo: 1, tinta: .9, sem: 24 });
  for (let i = 0; i < 4; i++) tr([[.24 + i * .09, .33 - i * .008], [.21 + i * .09, .24], [.23 + i * .09, .16]], .016, { tinta: .95, sem: 30 + i });   // arrugas del hocico
  tr([[-.1, .62], [.1, .44], [.32, .31], [.55, .32], [.74, .46], [.93, .46], [1.09, .3], [1.11, .12], [1.0, .0]], .04, { tinta: 1.5, sem: 25 });
  tr([[1.02, .0], [.84, .04], [.68, -.02], [.5, .04], [.3, -.03], [.08, .02], [-.12, -.08], [-.32, -.2], [-.36, -.36]], .03, { tinta: 1.5, sem: 26 });
  tr([[.9, .32], [.82, .25], [.86, .16], [.96, .17], [.97, .25]], .026, { tinta: 1.9, sem: 27, seco: 0 });   // ollar
  tr([[.7, .16], [.76, .28], [.72, .4]], .017, { tinta: 1.0, sem: 28 });
  diente('m', .9, .02, -.29, .05, .01); diente('m', .62, .0, -.15, .04); diente('m', .42, .01, -.13, .036); diente('m', .22, -.01, -.12, .034);

  // Ojo con iris de oro bajo una ceja pesada
  P.mancha(M([[-.2, .3], [-.06, .4], [.1, .36], [.17, .25], [.04, .2], [-.12, .21]]), { tinta: .0, cubre: 1 });
  const parp = e.parpadeo, iris = m(.03, .3); P.cuadro(iris[0], iris[1], .092 * H, .092 * H * parp, ang, { tipo: 4, color: 2, tinta: 1.3, cubre: 1, sem: 1 }); P.cuadro(iris[0], iris[1], .038 * H, .075 * H * parp, ang + .25, { tipo: 4, tinta: 2.4, cubre: 1, sem: 2 });
  const br = m(.055, .335); P.cuadro(br[0], br[1], .017 * H, .017 * H, 0, { tipo: 4, tinta: 0, cubre: 1, sem: 1 });
  tr([[-.24, .28], [-.08, .39], [.08, .385], [.2, .27]], .036, { tinta: 2, sem: 41, seco: 0 }); tr([[-.2, .28], [-.06, .195], [.08, .19], [.17, .24]], .018, { tinta: 1.4, sem: 42 });
  tr([[.24, .32], [.08, .47], [-.12, .55], [-.36, .53]], .07, { tinta: 1.9, sem: 43, cubre: .9 });
  for (let i = 0; i < 9; i++) { const a = 2.75 - i * .17, l = .42 + .22 * azar(i + 60), x = .06 - i * .052, y = .5 + .06 * Math.sin(i * .4), on = .07 * viento * ondula(t * 5 - i * .4); tr([[x, y], [x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5 + .05], [x + Math.cos(a) * l + on, y + Math.sin(a) * l + on]], .034, { tinta: 1.5, seco: .45, sem: i + 60, perfil: punta }); }

  // Oreja, espinas del carrillo y barba
  P.mancha(M([[-.52, .4], [-.8, .62], [-1.2, .62 + .04 * Math.sin(t * 6)], [-.95, .42], [-.62, .26]]), { tinta: .3, cubre: 1 }); tr([[-.5, .4], [-.8, .62], [-1.2, .62 + .04 * Math.sin(t * 6)], [-.95, .42], [-.6, .25]], .027, { tinta: 1.5, sem: 51 });
  for (let i = 0; i < 40; i++) {   // mechones cortos que nacen del carrillo y tapan el corte con el cuello
    const k = (i % 20) / 19, fila = i < 20 ? 0 : 1, y = mez(.34, -.5, k), x = -.78 + fila * .2 + .17 * Math.sin(k * 3.1) + .07 * azar(i + 80), a = 3.05 + k * 1.15 + (azar(i + 81) - .5) * .3, l = (.62 + .4 * azar(i + 82)) * (fila ? .8 : 1.15), on = .07 * viento * ondula(t * 5 - i * .3);
    tr([[x, y], [x + Math.cos(a) * l * .35, y + Math.sin(a) * l * .35 + .05], [x + Math.cos(a) * l * .72 + on * .3, y + Math.sin(a) * l * .72 + .03 + on * .5], [x + Math.cos(a) * l + on, y + Math.sin(a) * l + on]], .055, { tinta: .7 + 1.1 * azar(i + 83), seco: .5, sem: i + 80, cubre: .65, perfil: punta });
  }
  tr([[-.28, .12], [-.42, -.02], [-.4, -.2], [-.24, -.3]], .024, { tinta: 1.3, sem: 55 }); tr([[-.36, .2], [-.54, .02], [-.52, -.24]], .018, { tinta: .9, sem: 56 });
  for (let i = 0; i < 14; i++) { const q = m(.38 + .5 * azar(i + 300), .12 + .2 * azar(i + 320)); P.cuadro(q[0], q[1], (.008 + .012 * azar(i)) * H, .012 * H, 0, { tipo: 4, tinta: .8, cubre: .2, sem: i }); }
  for (let i = 0; i < 12; i++) { const x = .72 - i * .085, l = .36 + .3 * azar(i + 90) + .02 * i, on = .11 * viento * ondula(t * 4.5 - i * .3); tj([[x, -.38 - .01 * i], [x - .12, -.38 - l * .55], [x - .38 + on, -.4 - l]], .026, { tinta: .7 + .8 * azar(i + 7), seco: .5, sem: i + 90, perfil: punta }); }

  // Bigotes
  const bigote = (y0, fase, amp, tin, w) => { const f = (u) => { const g = fase + u * 3.7; return [1.0 + Math.sin(g) * .62 * Math.min(1, u * 2.4) - u * u * 1.05 * amp, y0 + .1 * u + (1 - Math.cos(g)) * .42 * u * amp + .14 * viento * u * ondula(t * 4 - u * 4 + fase)]; }; tr(Array.from({ length: 11 }, (_, i) => f(i / 10)), w, { tinta: tin, seco: .15, cubre: .6, sem: 100 + fase, perfil: (k) => Math.pow(1 - k, .55) * Math.min(1, .5 + k * 4) }); };
  bigote(.1, .1, -1.35, 1.5, .034); bigote(.16, .35, 1.25, 1.1, .028);
  cuerno(0, 0, 1.35, 1);
}
