"""La forma del monstruo: cuerpo de pera, hocico, boca que se abre y miembros. Coordenadas propias: mira hacia -y, mide 2,2 de alto."""
import numpy as np
EJES = np.array([1.0, .88, 1.10]); OJO = np.array([.352, -.64, .37]); R_OJO = .335; BASE = -1.10
def norm(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def suave(a, b, x): k = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def ancho(z): return 1 - .15 * z / EJES[2] - .05 * np.exp(-((z - .02) / .22)**2)
def hocico(x, z): return .20 * np.exp(-((x / .40)**2 + ((z + .13) / .27)**2)) + .06 * np.exp(-(((np.abs(x) - .40) / .22)**2 + ((z + .10) / .22)**2))
def superficie(u):   # de una dirección unidad a un punto de la piel
    p = u * EJES; s = ancho(p[:, 2]); p[:, 0] *= s; p[:, 1] *= s; p[:, 1] -= hocico(p[:, 0], p[:, 2]) * suave(.0, -.5, u[:, 1]); return p
def frente(x, z):    # y de la piel por delante
    w = np.clip(z / EJES[2], -.98, .98); s = ancho(z); r = np.sqrt(np.clip(1 - w**2 - (x / s)**2, .0, 1)); return -r * EJES[1] * s - hocico(x, z) * suave(.0, .5, r)
def normal(p):
    e = .01; s = ancho(p[:, 2]); n = np.stack([p[:, 0] / s**2, p[:, 1] / (EJES[1] * s)**2, p[:, 2] / EJES[2]**2 + .12 * (1 - (p[:, 2] / EJES[2])**2)], -1); n = norm(n); f = n[:, 1] < -.35
    if f.any(): x, z = p[f, 0], p[f, 2]; m = np.stack([-(frente(x + e, z) - frente(x - e, z)) / (2 * e), np.ones(f.sum()), -(frente(x, z + e) - frente(x, z - e)) / (2 * e)], -1); k = suave(-.35, -.6, n[f, 1])[:, None]; n[f] = norm(n[f] * (1 - k) - norm(m) * k)
    return n
# ---- Boca: una línea que se separa y arrastra la piel de alrededor ----
def linea(x, b): w, _, _, s = b; return -.27 + .15 * s * np.clip(x / w, -1.35, 1.35)**2 - .06 * max(s, 0)
def hueco(x, b): e = np.clip(1 - (x / b[0])**2, 0, 1)**.55; return b[1] * e, b[2] * e
def abre(p, b):      # mueve puntos de la piel delantera para dejar sitio a la boca
    f = (p[:, 1] < -.2) & (np.abs(p[:, 0]) < b[0]); q = p.copy()
    if f.any(): x, z = p[f, 0], p[f, 2]; d = z - linea(x, b); a, c = hueco(x, b); z2 = np.where(d > 0, z + a * np.exp(-d / .35), z - c * np.exp(d / .42)); q[f, 2] = z2; q[f, 1] = p[f, 1] + frente(x, z2) - frente(x, z)
    return q
# ---- Miembros: cadenas con sección ovalada ----
class Miembro:
    def __init__(self, P, a, b, ref=(0, -1, 0)):
        self.P, self.a, self.b = np.asarray(P, float), np.asarray(a, float), np.asarray(b, float); T = norm(np.gradient(self.P, axis=0)); F = np.asarray(ref, float) - T * (T @ np.asarray(ref, float))[:, None]; F = norm(F); self.T, self.F, self.S = T, F, np.cross(T, F)
    def punto(self, u, f):   # u: 0 raíz, 1 punta; f: ángulo alrededor (0 = delante)
        x = np.clip(u, 0, 1) * (len(self.P) - 1); i = np.minimum(x.astype(int), len(self.P) - 2); k = (x - i)[:, None]; L = lambda A: A[i] * (1 - k) + A[i + 1] * k; a, b = L(self.a[:, None]), L(self.b[:, None]); F, S, T = norm(L(self.F)), norm(L(self.S)), norm(L(self.T)); c, s = np.cos(f)[:, None], np.sin(f)[:, None]
        return L(self.P) + S * s * a + F * c * b, norm(S * s * b + F * c * a), T
def bezier(a, m, b, n=12): k = np.linspace(0, 1, n)[:, None]; a, m, b = map(np.asarray, (a, m, b)); return a * (1 - k)**2 + 2 * m * k * (1 - k) + b * k**2
def capsula(n, r, ini=.0, fin=.75):   # radio que se cierra redondo en la punta
    k = np.linspace(0, 1, n); return r * np.sqrt(np.clip(1 - np.clip((k - fin) / (1 - fin), 0, 1)**2, .0004, 1)) * (1 - ini * (1 - k))
def oreja(lado, ang, lag, volcada):
    n = 14; k = np.linspace(0, 1, n); a = .30 + (ang - .30) * suave(0, .55, k) + .45 * k * suave(.3, 2., ang) + lag[0] * k * lado; f = .25 * k + volcada * suave(0, .6, k) + lag[1] * k; d = np.stack([np.sin(a) * lado, -np.sin(f), np.cos(a)], -1); d = norm(d)
    P = np.array([.40 * lado, .02, .86]) + np.concatenate([[[0, 0, 0]], np.cumsum(d[:-1], 0)]) * 1.12 / (n - 1); w = .06 + .215 * np.sin(np.pi * np.clip(k * .93 + .05, 0, 1))**.75; w[-1] = .02; return Miembro(P, w, .30 * w + .012, (0, -1, .15))
def brazo(lado, mano):
    h = np.array([.80 * lado, -.30, -.18]); m = np.array([mano[0] * lado, mano[1], mano[2]]); codo = (h + m) / 2 + np.array([.26 * lado, -.02, -.16]); r = capsula(16, .175, 0, .84); r[:9] *= np.linspace(.95, .78, 9); r[9:] *= np.interp(np.linspace(0, 1, 7), [0, .5, 1], [.78, 1.05, 1.0]); P = bezier(h, codo, m, 16); k = suave(.35, .75, norm(P[-2:-1] - P[-1:])[0, 1]); return Miembro(P, r, r * .92, (0, -(1 - k), k))     # si la mano apunta a cámara, los dedos se abren en horizontal
def dedos(br, lado, cierra):
    e, T, F, S = br.P[-1], br.T[-1], br.F[-1], br.S[-1]; r = []
    for g in (-1, 0, 1, 1.9): d = norm(T + S * .55 * g + F * cierra * .5); b = e - T * .07 + S * .085 * g + F * .02; l = .24 if g < 1.5 else .17; r.append(Miembro(bezier(b, b + d * l * .6, b + d * l + F * cierra * .07 - T * cierra * .04, 9), capsula(9, .056, -.15, .55), capsula(9, .050, -.15, .55), F))
    return r
def pie(lado): r = capsula(12, .25, .15, .6); return Miembro(bezier([.40 * lado, -.25, -.98], [.46 * lado, -.62, -.92], [.52 * lado, -1.02, -1.04], 12), r, r * .70, (0, 0, 1))
def cuerno(l): k = np.linspace(0, 1, 40); r = (.088 * (1 - k)**.62 + .004) * (1 + .07 * np.abs(np.sin(k * 15))); return Miembro(bezier([.20 * l, -.26, .96], [.23 * l, -.36, 1.34], [.44 * l, -.40, 1.52], 40), r, r)
def ceja(lado, alto, inc): k = np.linspace(-1, 1, 10); x = OJO[0] + k * .20; z = OJO[2] + R_OJO + .09 + alto - .07 * k**2 + inc * .28 * k; y = OJO[1] - .16 + .12 * k**2 + .10 * (k > 0) * k; r = .045 * np.sqrt(np.clip(1 - k**2, .02, 1)); return Miembro(np.stack([x * lado, y, z], -1), r, r, (0, -1, .3))
def parpado(psi, v, borde, arriba, R):   # concha alrededor del ojo; v: 0 en el borde, 1 atrás
    fin = 2.2 if arriba else -2.2; e = borde - (.10 if arriba else -.05) * np.sin(psi)**2; be = e + (fin - e) * v; return R * np.stack([np.sin(psi), -np.cos(psi) * np.cos(be), np.cos(psi) * np.sin(be)], -1)
