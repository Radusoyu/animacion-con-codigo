"""DESPIECE. Un reloj mecánico flota desmontado en capas, se monta en cascada y arranca.
formas.py fabrica las piezas, materiales.py les da acabado; aquí se diseña el reloj y se anima. Unidad: 1 cm. Eje del reloj: Z."""
import bpy
import numpy as np
from math import atan2, cos, exp, floor, hypot, pi, radians, sin
from mathutils import Euler, Matrix, Vector
from formas import *
import materiales as M

# ---------- lo que puedes cambiar ----------
ACERO, ORO, AZUL, CARBON = (.70, .70, .72), (.95, .56, .30), (.010, .036, .27), (.10, .105, .12)
CUERO = (.13, .042, .016)
FONDO = ((.20, .085, .032), (.010, .006, .005))                    # degradado: centro cálido y esquinas
SEPARACION = .82                                                   # cuánto se separan las piezas al flotar
MONTAJE, ARRANQUE = 1.0, 3.45                                      # segundos: empieza a cerrarse, echa a andar
HORA, MINUTO = 10, 9                                               # la hora a la que se queda
# -------------------------------------------

MOD = .02                                                          # módulo de los dientes
Z = dict(cubo=62, pin_c=16, centro=54, pin_t=14, tercera=46, pin_s=12, segundos=44, pin_e=10)   # dientes de cada rueda y piñón
def lado(p, r, grados): return (p[0] + r * cos(radians(grados)), p[1] + r * sin(radians(grados)))
def dist(a, b): return MOD * (Z[a] + Z[b]) / 2
C = (0., 0.); B = lado(C, dist("cubo", "pin_c"), 60); T = lado(C, dist("centro", "pin_t"), 165); S = lado(T, dist("tercera", "pin_s"), 260)
E = lado(S, dist("segundos", "pin_e"), -60); P = lado(E, .355, -4); V = lado(P, .5, 10)


def engrana(giro, a, b, pa, pb):
    """Giro de la rueda b para que sus huecos reciban los dientes de a."""
    al = atan2(pb[1] - pa[1], pb[0] - pa[0]); return -(Z[a] / Z[b]) * (giro - al) + al + pi + pi / Z[b]


# ---------- tiempo ----------
def suave(a, b, t): k = min(1, max(0, (t - a) / (b - a))); return k * k * k * (k * (k * 6 - 15) + 10)
def mezcla(a, b, k): return a + (b - a) * k
def claves(t, q):
    if t <= q[0][0]: return q[0][1]
    for (t0, a), (t1, b) in zip(q, q[1:]):
        if t < t1: return mezcla(a, b, suave(t0, t1, t))
    return q[-1][1]


def reloj(t):
    """Giro del eje de los minutos. Flotando gira despacio; montado, espera; al arrancar corre hasta su hora y sigue a golpes."""
    fin = radians(90 - MINUTO * 6); corre = radians(150)
    if t < ARRANQUE: return fin + corre + 1.9 * (1 - suave(-.6, 2.7, t))
    pulso = (t - ARRANQUE) * 5; tic = floor(pulso) + suave(0, .35, pulso % 1)
    return fin + corre * (1 - suave(ARRANQUE, ARRANQUE + 1.15, t)) + (tic - 7.5) * -.006


def volante(t):
    if t < ARRANQUE - .05: return .5 + .25 * sin(t * 2.2) * (1 - suave(1.5, 2.6, t))
    s = t - ARRANQUE + .05; return .5 + 1.3 * (1 - exp(-s * 5)) * sin(2 * pi * 2.5 * s)


# ---------- piezas ----------
PIEZAS = []
def pieza(o, sale, ta, dur=.55, eje=(0, 0), z=0., giro=None, vueltas=0., vuelco=(0, 0)):
    """sale: desplazamiento cuando flota; ta: segundo en que encaja; vueltas: lo que gira al entrar (tornillos)."""
    PIEZAS.append(dict(o=o, sale=Vector(sale), ta=MONTAJE + ta * .92, dur=dur, pos=Vector((*eje, z)), giro=giro or (lambda t: 0.), vueltas=vueltas, vuelco=vuelco)); return o


def construye_reloj():
    ac_rec, ac_pul, ac_sol, ac_per = M.metal("acero cepillado", ACERO, "recto", .27, .07, .16), M.metal("acero pulido", ACERO), M.metal("acero sol", (.36, .36, .39), "sol", .3, .06, .12), M.metal("platina perlada", (.5, .5, .53), "perlado", .24, .09, .4)
    ac_ray = M.metal("puentes rayados", (.46, .46, .49), "rayas", .2, .05, .6); oro_c, oro_p = M.metal("oro torneado", ORO, "circular", .22, .08, .14), M.metal("oro pulido", ORO, pulido=.09); azul = M.metal("acero azulado", AZUL, "sol", .2, .1, .08); dial = M.metal("esfera", CARBON, "sol", .42, .2, .25)
    rubi, zaf, cue, hilo, lumen, negro = M.rubi(), M.zafiro(), M.cuero(CUERO), M.mate("hilo", (.62, .47, .30), .7), M.luminoso("lumen"), M.mate("sombra", (.01, .01, .011), .4)

    # caja, tapa, bisel y cristal
    def caja(X, Y): d = circulo(X, Y, 0, 0, 1.99); return corta(une(d, *[capsula(X, Y, (sx * .96, sy * 1.35), (sx * 1.1, sy * 2.42), .3, .17) for sx in (-1, 1) for sy in (-1, 1)], k=.22), circulo(X, Y, 0, 0, 1.70))
    o = chapa("caja", contornos(caja, 2.9, 520), -.1, 1.08, ac_rec, .075, 4)
    v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get("co", v); v = v.reshape(-1, 3); q = np.maximum(np.abs(v[:, 1]) - 1.55, 0); v[:, 2] -= q ** 2 * .75; v[:, 2] = np.where(q > .25, np.maximum(v[:, 2], -.55), v[:, 2]); o.data.vertices.foreach_set("co", v.ravel()); pieza(o, (0, 0, -2.5), .55, .7)
    pieza(junta("tapa", [torno("t1", [(1.42, -.22), (1.80, -.22), (1.86, -.1), (1.42, -.1)], ac_sol), torno("t2", [(0.001, -.19), (1.43, -.19), (1.43, -.13), (0.001, -.13)], zaf, cerrado=True, bisel=.004)]), (0, 0, -3.5), .85, .7)
    pieza(torno("bisel", [(1.69, 1.0), (1.97, 1.0), (1.97, 1.1), (1.86, 1.27), (1.74, 1.29), (1.69, 1.2)], ac_pul, bisel=.02), (0, 0, 4.9), 1.75, .6)
    cup = [(0.001, 1.27)] + [(r, 1.27 - .06 * (r / 1.7) ** 2) for r in np.linspace(.2, 1.68, 9)]; pieza(torno("cristal", cup + [(1.70, 1.15)] + [(r, 1.17 - .02 * (r / 1.7) ** 2) for r in (1.6, .8, .001)], zaf, bisel=.02), (0, 0, 5.9), 1.98, .62, vuelco=(.12, .05))
    pieza(torno("aro interior", [(1.60, .86), (1.70, .86), (1.70, 1.0), (1.685, 1.02), (1.60, .9)], dial, bisel=.008), (0, 0, 4.35), 1.6)

    # correa
    for s in (-1, 1):
        n, m = 90, 22; a = np.linspace(0, 2.45, n); y = 2.02 + 1.95 * np.sin(a); z = .28 - 1.95 * (1 - np.cos(a)); ny, nz = np.sin(a), np.cos(a); an = np.interp(a, [0, 2.45], [.84, .68]); V_, uv = [], []
        for i in range(n):
            for j in range(m):
                b = 2 * pi * j / m; cx, sx = cos(b), sin(b); X = an[i] * np.sign(cx) * abs(cx) ** .28; H = .085 * np.sign(sx) * abs(sx) ** .5 * (1 + (.55 * (1 - (X / an[i]) ** 4) * np.interp(a[i], [0, .35, 1.2], [.7, 1, .3]) if sx > 0 else 0)); V_.append((X, s * (y[i] + ny[i] * H), z[i] + nz[i] * H))
        F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)] + [tuple(range(m))[::-1], tuple((n - 1) * m + j for j in range(m))]
        me = bpy.data.meshes.new("correa"); me.from_pydata(V_, [], F if s > 0 else [f[::-1] for f in F]); suaviza(me, 60); tira = [objeto("correa", me, cue)]
        for k in np.arange(.08, 2.3, .088):
            for sx in (-1, 1):
                w = np.interp(k, [0, 2.45], [.84, .68]) - .1; pts = [(sx * w, s * (2.02 + 1.95 * sin(k + d) + sin(k + d) * h), .28 - 1.95 * (1 - cos(k + d)) + cos(k + d) * h) for d, h in ((-.03, .07), (-.022, .108), (0, .118), (.022, .108), (.03, .07))]; tira.append(tubo("p", pts, .0135, hilo, 1.2, 6))
        barra = tubo("pasador", [(-.95, s * 2.12, .2), (0, s * 2.12, .2), (.95, s * 2.12, .2)], .05, ac_pul, 1., 12); pieza(junta("correa", tira + [barra]), (0, s * 1.5, -2.9), 1.15, .75, vuelco=(s * .32, 0))

    # platina y tren de ruedas
    def base(X, Y): return corta(circulo(X, Y, 0, 0, 1.66), circulo(X, Y, *B, .42), circulo(X, Y, *V, .3), circulo(X, Y, .95, -.15, .19), circulo(X, Y, -1.12, .85, .17), circulo(X, Y, -.25, 1.05, .2))
    piv = [torno("piv", [(.03, .1), (.075, .1), (.075, .14), (.03, .14)], rubi, 32, *p, bisel=.012) for p in (C, T, S, E, P)]
    pieza(junta("platina", [chapa("platina", contornos(base, 1.8, 420), 0, .12, ac_per, .02)] + piv), (0, 0, -1.55), .62, .6)
    tren = (0, 0, -.55)
    def arbol(n, partes, z0, z1): return junta(n, partes + [torno("eje", [(.001, z0), (.026, z0), (.026, z1), (.012, z1 + .03), (.001, z1 + .03)], ac_pul, 24, bisel=.004)])
    def pin(k, z, h): return chapa("pinon", [dientes(Z[k], MOD)], z, h, ac_pul, .004)
    gc = reloj; gb = lambda t: engrana(gc(t), "pin_c", "cubo", C, B); gt = lambda t: engrana(gc(t), "centro", "pin_t", C, T); gs = lambda t: engrana(gt(t), "tercera", "pin_s", T, S); ge = lambda t: engrana(gs(t), "segundos", "pin_e", S, E)
    pieza(arbol("cubo", [chapa("c1", [dientes(Z["cubo"], MOD)], .17, .07, oro_c, .006), torno("c2", [(.001, .24), (.53, .24), (.53, .31), (.001, .31)], oro_c, 120)], .12, .6), tren, .78, eje=B, giro=gb)
    pieza(arbol("rueda de centro", [rueda("r", Z["centro"], MOD, .33, .04, oro_c, 5, .06, .06, .5), pin("pin_c", .165, .1)], .12, .95), tren, .82, eje=C, giro=gc)
    pieza(arbol("rueda tercera", [rueda("r", Z["tercera"], MOD, .19, .04, oro_c, 5, .06, .055, .5), pin("pin_t", .3, .1)], .12, .5), tren, .86, eje=T, giro=gt)
    pieza(arbol("rueda de segundos", [rueda("r", Z["segundos"], MOD, .42, .035, oro_c, 5, .06, .05, .5), pin("pin_s", .165, .1)], .12, .9), tren, .90, eje=S, giro=gs)
    def esc(n=15, r=.27):
        p = []
        for i in range(n):
            for u, q in ((0, .72), (.42, .74), (.62, .98), (.70, 1.), (.72, .97), (.66, .74)): a = -(i + u) * 2 * pi / n; p.append((r * q * cos(a), r * q * sin(a)))
        return np.array(p)[::-1]
    def hue(X, Y): R = np.hypot(X, Y); a = (np.arctan2(Y, X) + pi / 5) % (2 * pi / 5) - pi / 5; return np.maximum(np.maximum(R - .155, .07 - R), -(np.abs(a * R) - .02))
    pieza(arbol("rueda de escape", [chapa("r", [esc()] + contornos(hue, .3, 220), .32, .035, ac_pul, .004), pin("pin_e", .4, .085)], .12, .6), tren, .94, eje=E, giro=ge)
    al = atan2(V[1] - P[1], V[0] - P[0])
    def ancora(X, Y): return corta(une(circulo(X, Y, 0, 0, .05), capsula(X, Y, (0, 0), (.3, 0), .028, .02), capsula(X, Y, (0, 0), (-.09, .2), .03, .024), capsula(X, Y, (0, 0), (-.09, -.2), .03, .024), capsula(X, Y, (.3, 0), (.36, .055), .02, .014), capsula(X, Y, (.3, 0), (.36, -.055), .02, .014), k=.04), circulo(X, Y, 0, 0, .018))
    pal = [chapa("ru", [np.array([(-.15, q - .03), (-.06, q - .03), (-.06, q + .03), (-.15, q + .03)])], .315, .045, rubi, .006) for q in (.215, -.215)]
    pieza(junta("áncora", [chapa("a", contornos(ancora, .45, 260), .32, .035, ac_pul, .005)] + pal), tren, .98, eje=P, giro=lambda t: al + .13 * np.tanh(3 * cos(2 * pi * 2.5 * (t - ARRANQUE + .05))) * (t > ARRANQUE))

    # puentes: rayas de Ginebra y bisel ancho pulido
    A1 = [(1.38, .30), (.62, 1.36), (.72, -.02)]; A2 = [(-1.42, .28), (-1.22, -.92), (-.42, .82)]; A3 = [(1.03, -.70)]; COR = lado(B, MOD * 1.0 * (36 + 22) / 2 + .0, -24)
    def pu1(X, Y): return corta(une(capsula(X, Y, C, B, .17, .2), capsula(X, Y, B, A1[0], .3, .2), capsula(X, Y, B, A1[1], .3, .19), capsula(X, Y, C, A1[2], .17, .15), circulo(X, Y, *COR, .25), k=.3), circulo(X, Y, *lado(B, .47, 175), .13), circulo(X, Y, *lado(B, .5, 20), .1))
    def pu2(X, Y): return corta(une(capsula(X, Y, T, S, .15), capsula(X, Y, S, E, .15, .12), capsula(X, Y, T, A2[0], .14, .19), capsula(X, Y, E, A2[1], .12, .19), capsula(X, Y, S, A2[1], .14, .18), capsula(X, Y, T, A2[2], .14, .17), k=.24), circulo(X, Y, *lado(S, .3, -100), .02))
    def pu3(X, Y): return une(circulo(X, Y, *V, .17), capsula(X, Y, V, A3[0], .11, .2), capsula(X, Y, A3[0], (1.2, -.42), .2, .14), k=.3)
    def pilar(p, h): return torno("pil", [(.001, .12), (.1, .12), (.1, h), (.001, h)], ac_pul, 40, *p, bisel=.015)
    def engaste(p, z): return junta("engaste", [torno("ch", [(.066, z), (.115, z), (.115, z + .022), (.066, z + .022)], oro_p, 48, *p, bisel=.006), torno("ru", [(.02, z - .02), (.07, z - .02), (.07, z + .012), (.03, z + .012), (.02, z)], rubi, 40, *p, bisel=.012), torno("pi", [(.001, z - .03), (.018, z - .03), (.018, z + .015), (.001, z + .02)], ac_pul, 20, *p, bisel=.004)])
    def tornillo(p, z, r=.085, g=0.):
        n = 40; h = r * .17; a0 = np.arcsin(h / r); seg = [np.array([(r * cos(a), r * sin(a)) for a in np.linspace(q + a0, q + pi - a0, n)]) for q in (0, pi)]
        o = junta("tornillo", [chapa("d", [s], .02, .035, azul, .007) for s in seg] + [torno("b", [(.001, -.25), (r * .5, -.25), (r * .5, -.0), (r * .98, .0), (r * .98, .024), (.001, .024)], azul, 40, bisel=.004)]); return o
    pieza(junta("puente de cubo", [chapa("p", contornos(pu1, 1.8, 560), .5, .13, ac_ray, .03, 3)] + [pilar(p, .52) for p in A1]), (0, 0, .55), 1.08, .55)
    pieza(junta("puente de ruedas", [chapa("p", contornos(pu2, 1.8, 560), .5, .13, ac_ray, .03, 3)] + [pilar(p, .52) for p in A2]), (0, 0, .95), 1.16, .55)
    for i, p in enumerate((C, T, S, E)): pieza(engaste(p, .615) if p is not C else junta("engaste c", [torno("ch", [(.05, .615), (.115, .615), (.115, .64), (.05, .64)], oro_p, 48, bisel=.006)]), (0, 0, 1.45 + .12 * i), 1.24 + .03 * i, .45)
    for i, p in enumerate(A1 + A2): pieza(tornillo(p, .63), (0, 0, 1.75 + .1 * (i % 3)), 1.30 + .035 * i, .5, eje=p, z=.612, vueltas=2.6, giro=lambda t, i=i: i * 1.3)
    gr = lambda t: gb(t) * 1.; pieza(junta("rochete", [rueda("r", 36, MOD, .635, .05, ac_sol, 0, bisel=.006), torno("t", [(.001, .68), (.12, .68), (.12, .72), (.001, .72)], azul, 48)]), (0, 0, 1.5), 1.34, .5, eje=B, giro=gr)
    pieza(junta("corona de carga", [rueda("r", 22, MOD, .635, .05, ac_sol, 0, bisel=.006), torno("t", [(.001, .68), (.09, .68), (.09, .715), (.001, .715)], azul, 48)]), (0, 0, 1.65), 1.38, .5, eje=COR, giro=lambda t: -(36 / 22) * (gr(t) - radians(-24)) + radians(-24) + pi + pi / 22)

    # volante, espiral y su puente
    def vol(X, Y): R = np.hypot(X, Y); a = (np.arctan2(Y, X) + pi / 3) % (2 * pi / 3) - pi / 3; llanta = np.abs(R - .422) - .038; radio = np.maximum(np.abs(a * R) - .024, R - .42); return np.minimum(np.minimum(llanta, radio), R - .075)
    masas = [torno("ms", [(.001, 0), (.032, 0), (.032, .05), (.001, .05)], oro_p, 20, bisel=.008) for _ in range(12)]
    for i, m in enumerate(masas): a = i * pi / 6 + .26; m.matrix_basis = Matrix.Translation((.455 * cos(a), .455 * sin(a), .575)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(pi / 2, 4, "Y")
    pieza(arbol("volante", [chapa("v", contornos(vol, .5, 420), .545, .06, oro_p, .012, 3)] + masas, .12, .74), (0, 0, 1.9), 1.22, .6, eje=V, giro=volante)
    a = np.linspace(0, 2 * pi * 8, 640); esp = tubo("espiral", np.c_[(.05 + .24 * a / a[-1]) * np.cos(a), (.05 + .24 * a / a[-1]) * np.sin(a), np.full(len(a), .665)], .016, azul, .3, 6); pieza(esp, (0, 0, 2.45), 1.3, .55, eje=V, giro=lambda t: volante(t) * .22)
    esp["respira"] = 1
    pieza(junta("puente del volante", [chapa("p", contornos(pu3, 1.8, 560), .71, .09, ac_ray, .03, 3), torno("pil", [(.001, .12), (.13, .12), (.13, .73), (.001, .73)], ac_pul, 48, *A3[0])]), (0, 0, 2.55), 1.42, .55)
    pieza(engaste(V, .785), (0, 0, 3.0), 1.5, .45); pieza(tornillo(A3[0], .8), (0, 0, 3.05), 1.55, .5, eje=A3[0], z=.782, vueltas=2.6, giro=lambda t: .7)

    # esfera calada, índices y agujas
    def esf(X, Y): R = np.hypot(X, Y); q = np.hypot(X - S[0], Y - S[1]); return corta(une(np.maximum(R - 1.69, 1.36 - R), np.abs(q - .335) - .04, *[capsula(X, Y, lado(S, .36, g), lado(S, 1.0, g), .022) for g in (150, 205)], k=.05), circulo(X, Y, 0, 0, .3))
    marcas = [chapa("m", [np.array([(r * cos(g) - w * sin(g) * s, r * sin(g) + w * cos(g) * s) for r, s in ((1.60, -1), (1.665, -1), (1.665, 1), (1.60, 1))])], .872, .012, ac_pul, .003) for i in range(60) if i % 5 for g in [i * pi / 30] for w in [.007]]
    marcas += [chapa("m", [np.array([(S[0] + r * cos(g) - .006 * sin(g) * s, S[1] + r * sin(g) + .006 * cos(g) * s) for r, s in ((.31, -1), (.365, -1), (.365, 1), (.31, 1))])], .872, .01, ac_pul, .002) for i in range(12) for g in [i * pi / 6]]
    pieza(junta("esfera", [chapa("e", contornos(esf, 1.8, 620), .82, .055, dial, .01)] + marcas), (0, 0, 2.95), 1.48, .6)
    for i in range(12):
        g = pi / 2 - i * pi / 6; w = .05 if i % 3 else .075; r0 = 1.385; pts = lambda w, a, b: np.array([(r * cos(g) - q * sin(g), r * sin(g) + q * cos(g)) for r, q in ((a, -w), (b, -w), (b, w), (a, w))])
        pieza(junta("índice", [chapa("i", [pts(w, r0, 1.585)], .875, .07, oro_p, .022, 3), chapa("l", [pts(w * .45, r0 + .035, 1.55)], .93, .02, lumen, .004)]), (.12 * cos(g), .12 * sin(g), 3.25 + .06 * (i % 4)), 1.56 + .016 * i, .42)
    def aguja(nombre, l, w, z, ojo):
        def f(X, Y): u = np.clip(X / l, 0, 1); hoja = np.maximum(np.abs(Y) - np.where(u < .7, w * (.45 + .55 * u / .7), w * np.clip((1 - u) / .3, 0, 1)), np.maximum(-X - .0, X - l)) * .9; return corta(une(circulo(X, Y, 0, 0, .1), hoja, capsula(X, Y, (0, 0), (-.24, 0), .03, .045), k=.05), circulo(X, Y, 0, 0, ojo))
        def h(X, Y): u = np.clip(X / l, 0, 1); return np.maximum(np.abs(Y) - (np.where(u < .7, w * (.45 + .55 * u / .7), w * np.clip((1 - u) / .3, 0, 1)) - .024), np.maximum(l * .3 - X, X - l * .86))
        hu = contornos(h, l * 1.08, 700); return junta(nombre, [chapa("a", contornos(f, l * 1.08, 700) + hu, z, .03, azul, .008), chapa("l", hu, z + .006, .016, lumen, .003)])
    pieza(aguja("aguja de las horas", .92, .085, .955, .03), (0, 0, 3.75), 1.66, .5, giro=lambda t: pi / 2 - radians(HORA * 30 + MINUTO / 2) + (gc(t) - radians(90 - MINUTO * 6)) / 12)
    pieza(aguja("aguja de los minutos", 1.42, .07, 1.005, .02), (0, 0, 3.95), 1.71, .5, giro=gc)
    def seg(X, Y): return une(circulo(X, Y, 0, 0, .035), capsula(X, Y, (-.1, 0), (.31, 0), .012, .006), circulo(X, Y, -.1, 0, .024), k=.02)
    pieza(chapa("segundero", contornos(seg, .36, 400), .915, .018, azul, .004), (0, 0, 3.8), 1.62, .5, eje=S, giro=gs)
    pieza(torno("tapón", [(.001, 1.03), (.055, 1.03), (.055, 1.06), (.001, 1.075)], oro_p, 40), (0, 0, 4.25), 1.78, .45)

    # corona
    cor = chapa("cor", [dientes(30, .021)], 0, .26, ac_pul, .022, 3); cab = torno("cab", [(.001, .25), (.22, .25), (.2, .285), (.001, .29)], ac_sol, 60); eje = torno("ej", [(.001, -.95), (.045, -.95), (.045, 0.), (.12, 0.), (.12, .01), (.001, .01)], ac_pul, 30)
    corona = junta("corona", [cor, cab, eje]); corona.data.transform(Matrix.Translation((2.05, 0, .44)) @ Matrix.Rotation(pi / 2, 4, "Y")); pieza(corona, (1.25, 0, -1.6), 1.68, .5)


# ---------- plató ----------
def panel(nombre, ancho, alto, pos, mira, fuerza, color=(1, 1, 1), borde=.25):
    """Caja de luz con los bordes difuminados: los reflejos salen limpios y con forma. La cámara no la ve."""
    me = bpy.data.meshes.new(nombre); me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); k = M.Nodos(nombre); s = k.n("ShaderNodeSeparateXYZ", {0: k.n("ShaderNodeTexCoord").outputs["Object"]})
    f = [k.n("ShaderNodeMapRange", {"Value": k.mat("ABSOLUTE", s.outputs[i]), "From Min": 1., "From Max": 1 - b}, interpolation_type="SMOOTHSTEP").outputs[0] for i, b in ((0, borde), (1, borde * min(1, ancho / alto)))]
    k.pon(k.sal.inputs[0], k.n("ShaderNodeEmission", {"Color": (*color, 1), "Strength": k.mat("MULTIPLY", k.mat("MULTIPLY", *f), fuerza)}).outputs[0]); o = objeto(nombre, me, k.m)
    o.visible_camera = o.visible_shadow = o.visible_transmission = False; coloca(o, pos, mira, ancho, alto); return o


def coloca(o, pos, mira, ancho, alto):
    p = Vector(pos); o.matrix_world = Matrix.Translation(p) @ (Vector(mira) - p).to_track_quat("-Z", "Y").to_matrix().to_4x4() @ Matrix.Diagonal((ancho / 2, alto / 2, 1, 1))


def construir():
    global cam, barrido
    s = bpy.context.scene; construye_reloj()
    w = bpy.data.worlds.new("plató"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.012, .009, .008, 1)
    panel("cenital", 9, 5, (.5, 6.5, 8.5), (0, .2, .5), 5.2, (1, .97, .93), .35); panel("lateral", 3, 11, (-8.5, -1.5, 3.5), (0, 0, .5), 7.5, (1, .93, .84), .4)
    panel("contra", 2.2, 10, (8, 3.5, 1.5), (0, 0, .5), 9, (.78, .88, 1), .4); panel("frontal", 7, 2.2, (1.5, -9, 1.2), (0, 0, .3), 4.2, (1, .8, .6), .5); panel("bajo", 6, 6, (-2, -2, -9), (0, 0, 0), 1.3, (1, .62, .36), .5)
    panel("relleno", 5, 7, (7.5, -7, 1.5), (0, 0, 0), 1.7, (1, .86, .7), .6)
    barrido = panel("barrido", 1.6, 16, (-20, 0, 9), (0, 0, 0), 45, (1, .95, .88), .6)
    c = bpy.data.cameras.new("cam"); c.sensor_fit = "VERTICAL"; c.sensor_height = 36; c.dof.use_dof = True; c.dof.aperture_blades = 9; c.clip_end = 200; cam = bpy.data.objects.new("cam", c); s.collection.objects.link(cam); s.camera = cam
    k = M.Nodos("fondo"); q = k.n("ShaderNodeSeparateXYZ", {0: k.n("ShaderNodeTexCoord").outputs["Window"]}); x, y = k.mat("MULTIPLY", k.mat("SUBTRACT", q.outputs[0], .56), .75), k.mat("SUBTRACT", q.outputs[1], .56); d = k.mat("SQRT", k.mat("ADD", k.mat("MULTIPLY", x, x), k.mat("MULTIPLY", y, y)))
    f = k.n("ShaderNodeMapRange", {"Value": d, "From Min": .0, "From Max": .56}, interpolation_type="SMOOTHERSTEP").outputs[0]; k.pon(k.sal.inputs[0], k.n("ShaderNodeEmission", {"Color": k.n("ShaderNodeMixRGB", {0: f, 1: (*FONDO[0], 1), 2: (*FONDO[1], 1)}).outputs[0]}).outputs[0])
    me = bpy.data.meshes.new("fondo"); me.from_pydata([(-60, -60, -70), (60, -60, -70), (60, 60, -70), (-60, 60, -70)], [], [(0, 1, 2, 3)]); o = objeto("fondo", me, k.m); o.parent = cam
    for v in ("diffuse", "glossy", "transmission", "shadow", "volume_scatter"): setattr(o, "visible_" + v, False)
    cy = s.cycles; cy.max_bounces = 5; cy.glossy_bounces = 4; cy.transmission_bounces = 3; cy.transparent_max_bounces = 12; cy.diffuse_bounces = 1; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6; cy.samples = 28; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .035
    s.render.use_persistent_data = False; cy.denoising_use_gpu = True      # con datos guardados, cada fotograma tardaba el triple
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Punchy"; s.view_settings.exposure = .35


def flota(t, ta, dur):
    """1 = flotando, 0 = en su sitio. Entra acelerando, se pasa una pizca y asienta."""
    abre = SEPARACION * (.86 + .14 * suave(-.4, .95, t)); u = min(1, max(0, (t - ta + dur) / dur)); k = abre * (1 - u ** 2.3 * (3.3 - 2.3 * u))
    return k if t < ta else .012 * exp(-(t - ta) * 13) * sin((t - ta) * 34)


def posar(t):
    golpe = sum(exp(-(t - p["ta"]) * 16) * sin((t - p["ta"]) * 42) * f for p, f in PESOS() if t > p["ta"]) * .018
    raiz = Matrix.Translation((0, 0, -golpe))
    for i, p in enumerate(PIEZAS):
        k = flota(t, p["ta"], p["dur"]); lento = max(k, 0); m = raiz @ Matrix.Translation(p["pos"] + p["sale"] * k + Vector((0, 0, .035 * sin(t * 2.3 + i * 1.7) * min(1, lento * 3))))
        m = m @ Euler((p["vuelco"][0] * lento, p["vuelco"][1] * lento, 0)).to_matrix().to_4x4() @ Matrix.Rotation(p["giro"](t) + p["vueltas"] * 2 * pi * lento, 4, "Z")
        if "respira" in p["o"]: e = 1 + .05 * sin(volante(t)); m = m @ Matrix.Diagonal((e, e, 1, 1))
        p["o"].matrix_world = m
    # cámara: órbita (azimut, altura), distancia y punto mirado
    az = radians(claves(t, [[-.3, -128], [1.3, -34], [2.75, -112], [3.6, -84], [4.75, -110], [5.6, -107]])); al = radians(claves(t, [[-.3, 24], [.5, 14], [1.35, 25], [2.75, 56], [3.6, 67], [3.85, 67], [4.75, 57], [5.6, 59]])); d = claves(t, [[-.4, 2.5], [.35, 3.3], [1.3, 18], [2.75, 14.2], [3.6, 4.6], [3.85, 4.5], [4.75, 13.1], [5.6, 12.7]])
    z = claves(t, [[-.3, .05], [.4, .75], [1.35, 1.3], [2.75, .15], [3.6, .55], [3.85, .55], [4.75, .1]]); m = Vector((claves(t, [[1.3, 0], [2.75, .12], [3.6, V[0] - .2], [3.85, V[0] - .16], [4.75, .12]]), claves(t, [[1.3, 0], [2.75, -.25], [3.6, V[1] + .3], [3.85, V[1] + .26], [4.75, -.25]]), z)); temblor = Vector((sin(t * 1.9), sin(t * 2.3 + 1), sin(t * 1.7 + 2))) * .012 * d / 14
    pos = m + Vector((cos(az) * cos(al), sin(az) * cos(al), sin(al))) * d + temblor; cam.matrix_world = Matrix.Translation(pos) @ (m - pos).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    c = cam.data; c.lens = claves(t, [[.3, 34], [1.4, 58], [2.8, 56]]); c.dof.focus_distance = max(.6, d - claves(t, [[-.3, .75], [.5, .9], [1.3, 1.2], [2.75, .85], [3.6, .0], [3.85, .0], [4.75, .95]])); c.dof.aperture_fstop = claves(t, [[.2, .34], [1.3, .16], [2.8, .15], [3.6, .42], [3.85, .42], [4.75, .15]])
    x = mezcla(-11, 11, suave(ARRANQUE + .25, ARRANQUE + 1.35, t)); coloca(barrido, (x, 3.5, 8.5), (x * .1, 0, .6), 1.6, 15)


def PESOS(): return [(p, {"caja": 0, "bisel": 1., "cristal": 1.3, "platina": .8, "puente de cubo": .6, "puente de ruedas": .5, "esfera": .6}.get(p["o"].name, 0)) for p in PIEZAS]
