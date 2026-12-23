"""La cocinera. Todo se coloca según el diccionario de la pose: cabeza, cara, brazos, sartén y tortilla."""
import bpy, numpy as np
from math import cos, pi, radians, sin
from mathutils import Euler, Matrix, Vector
from ajustes import COLORES as C, NACE, LANZA, CAE, GIRO
from barro import Pella, bola, bultos, campana, churro, esfera, material, paso, tubo

def vacio(nombre, padre=None): o = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(o); o.parent = padre; return o
def muelle(t, t0, f=22, d=9): s = max(0, t - t0); return 0.0 if t <= t0 else 1 - np.exp(-d * s) * cos(f * s)

def pirueta(t, altura):
    """Ángulo de la vuelta a cada altura (0 base, 1 cabeza): la cabeza tira y el cuerpo se retuerce hasta que la alcanza."""
    t0, dura, retraso = GIRO; k = paso(0, 1, (t - t0 - retraso * (1 - np.asarray(altura, float))) / dura); amaga = campana(t - t0 + .03, .07) * np.asarray(altura, float); return 2 * pi * k - .45 * amaga
def rota(p, a):
    """Gira puntos alrededor del eje vertical."""
    p = np.asarray(p, float); c, s = np.cos(a), np.sin(a); return np.stack([p[..., 0] * c - p[..., 1] * s, p[..., 0] * s + p[..., 1] * c, p[..., 2]], -1)

# ───────── Formas ─────────
def craneo(d):
    """Cabeza: mandíbula ancha, frente estrecha y barbilla que sale. d son direcciones desde el centro."""
    x, y, z = d.T; ancho = 1 + .13 * campana(z + .42, .3) - .13 * paso(.1, 1, z); p = np.stack([x * ancho, y * .93, z * 1.1], 1)
    f = campana(x, .3) * campana(z + .82, .2) * (y < .3); p[:, 1] -= .13 * f; p[:, 2] -= .05 * f
    m = campana(np.abs(x) - .52, .2) * campana(z + .2, .2) * paso(.1, -.4, y); return p * (1 + .07 * m)[:, None]
def en_cara(x, z, fuera=0.0):
    """Punto de la piel que cae en (x, z), visto de frente."""
    d = np.array([[x, -.8, z]], float)
    for _ in range(12): d /= np.linalg.norm(d); p = craneo(d)[0]; d[0, 0] += (x - p[0]) * .8; d[0, 2] += (z - p[2]) * .8; d[0, 1] = -np.sqrt(max(.02, 1 - d[0, 0] ** 2 - d[0, 2] ** 2))
    p = craneo(d / np.linalg.norm(d))[0]; return p + np.array([x * .6, -1, z * .4]) / np.linalg.norm([x * .6, 1, z * .4]) * fuera
def tronco(d):
    r = np.hypot(d[:, 0], d[:, 1]) + 1e-9; dz = d[:, 2]; h = .5 + .5 * np.sign(dz) * np.abs(dz) ** .85; perfil = np.interp(h, [0, .06, .2, .4, .6, .78, .9, 1], [1.1, 1.18, 1.1, 1.08, .97, .8, .52, .36])
    q = perfil * (1 - np.abs(dz) ** 5) ** .35; return np.stack([d[:, 0] / r * q, d[:, 1] / r * q * .86, h * 2.2], 1)

MOUTH_Z = -.5
class Cocinera:
    def __init__(s):
        marmol = [C["jersey"], C["panuelo"], C["piel"], C["mostaza"], C["delantal"], C["pared"], C["panuelo"]]; s.piel = skin = material("piel", C["piel"], "#d97f5e", .4, tintes=True, piel=.28, marmol=marmol); carne = material("carne", C["piel"], "#d97f5e", .5, piel=.28); nariz = material("nariz", C["nariz"], "#c9573f", .6, piel=.3, brillo=.3)
        s.jersey = material("jersey", C["jersey"], "#8c4a78", .5, marmol=marmol); rojo = material("pañuelo", C["panuelo"], "#8f1d17", .5); crema = material("lunar", C["lunar"]); tela = material("delantal", C["delantal"], "#d8bd8d", .5)
        ceja = material("ceja", C["ceja"], "#4a2c22", .5, surcos=1.6, huellas=.3, piel=.03); pelo = material("pelo", C["pelo"], "#7d6d90", .7, surcos=1.2, huellas=.4); ojo = material("ojo", "#f7f1e2", vetas=.1, huellas=.12, rugoso=.25, brillo=.7, relieve=.22); negro = material("pupila", "#0d0a0c", huellas=.1, rugoso=.18, piel=0, brillo=1.0, relieve=.3)
        diente = material("diente", C["diente"], vetas=.2, huellas=.2, rugoso=.3, brillo=.6, relieve=.12); lengua = material("lengua", C["lengua"], piel=.35, brillo=.5); oro = material("pendiente", C["mostaza"], brillo=.5)
        # cuerpo
        s.cuerpo = vacio("cuerpo"); v, c = esfera(6); s.v6, s.c6 = v, c; s.tron = tronco(v); s.busto = Pella("busto", v, c, s.jersey, s.cuerpo)
        s.mandil = Pella("mandil", v, c, tela, s.cuerpo); s.bolsillo = Pella("bolsillo", v, c, tela, s.cuerpo); s.cinta = [tubo("cinta", tela, s.cuerpo) for _ in range(2)]
        # cabeza
        s.cabeza = vacio("cabeza"); v7, c7 = esfera(7); s.cr = craneo(v7); s.v7 = v7; s.cara = Pella("cara", v7, c7, skin, s.cabeza); s.sube = s.cara_frente()
        s.nariz = bola("nariz", nariz, s.cabeza, 6, (.36, .42, .43), blando=.035); s.aletas = [bola("aleta", nariz, s.cabeza, 5, (.17, .2, .16)) for _ in range(2)]
        s.orejas = [bola("oreja", carne, s.cabeza, 5, (.13, .24, .3), (e * 1.03, .08, .02), (0, e * .25, e * .5)) for e in (-1, 1)]; s.lobulos = [bola("hueco", nariz, s.cabeza, 4, (.05, .13, .17), (e * 1.12, -.04, .04), (0, e * .25, e * .5)) for e in (-1, 1)]
        s.pend = [bola("pendiente", oro, s.cabeza, 4, (.09, .09, .1), (e * 1.09, .03, -.34)) for e in (-1, 1)]
        s.ojos, s.pupilas, s.parpados, s.brillos = [], [], [], []
        for e in (-1, 1): s.ojos.append(bola("ojo", ojo, s.cabeza, 5, blando=.006)); s.pupilas.append(bola("pupila", negro, s.cabeza, 4, (.125, .05, .14), blando=.02)); s.brillos.append(bola("brillo", ojo, s.cabeza, 3, (.032, .02, .036))); s.parpados.append(Pella("párpado", v * .3, c, carne, s.cabeza))
        s.cejas = [tubo("ceja", ceja, s.cabeza, 60, 30) for _ in range(2)]
        s.dientes = [bola("diente", diente, s.cabeza, 4, blando=.012, cuadra=.62) for _ in range(12)]; s.lengua = bola("lengua", lengua, s.cabeza, 5, (.26, .2, .1))
        # pañuelo, lunares, nudo y pelo
        s.gorro = Pella("pañuelo", v7, c7, rojo, s.cabeza); s.lunares = []
        for i in range(46):
            z = 1 - (i + .5) / 46 * 1.05; a = i * 2.399; d = np.array([[np.sqrt(max(0, 1 - z * z)) * cos(a), np.sqrt(max(0, 1 - z * z)) * sin(a), z]]); p, n = s.tela(d)
            if s.filo(craneo(d))[0] < .13: continue
            b = bola("lunar", crema, s.cabeza, 3, (.1, .1, .022), p[0] * 1.012); b.o.rotation_euler = Vector(n).to_track_quat("Z", "Y").to_euler(); s.lunares.append(b)
        s.nudo = [bola("nudo", rojo, s.cabeza, 5, (.2, .17, .17), (.93, .02, .82)), bola("pico", rojo, s.cabeza, 5, (.34, .09, .17), (1.28, .02, 1.02), (0, -.6, .1)), bola("pico", rojo, s.cabeza, 5, (.32, .09, .15), (1.3, .02, .7), (0, .35, -.1))]
        s.rizos = [bola("rizo", pelo, s.cabeza, 5, (.15, .17, .17), (e * x, y, z)) for e in (-1, 1) for x, y, z in ((.93, -.3, .52), (1.0, -.1, .36), (.98, .16, .45))]
        s.mono = bola("moño", pelo, s.cabeza, 5, (.5, .45, .45), (-.3, .95, .75))
        # brazos y manos
        s.mangas = [tubo("manga", s.jersey) for _ in range(2)]; s.punos = [tubo("puño", s.jersey, None, 40) for _ in range(2)]; s.brazos = [tubo("brazo", carne) for _ in range(2)]; s.palmas = [bola("palma", carne, None, 5, (.23, .13, .24)) for _ in range(2)]; s.dedos = [[tubo("dedo", carne, None, 22, 16) for _ in range(5)] for _ in range(2)]
        # sartén y tortilla
        hierro = material("hierro", C["sarten"], "#3a3a42", huellas=.35, rugoso=.34, piel=0, brillo=.5); s.sarten = vacio("sartén"); from barro import torno
        s.pan = torno("sartén", [(0, 0), (.4, 0), (.68, .01), (.76, .08), (.86, .27), (.9, .29), (.9, .25), (.8, .06), (.7, -.05), (.4, -.06), (0, -.06)], hierro); s.pan.o.parent = s.sarten
        s.mango = tubo("mango", material("mango", C["mango"], madera=True), s.sarten); churro(s.mango, [(.84, 0, .22), (1.1, 0, .27), (1.7, 0, .33)], [.075, .1, .115], aplasta=.75)
        tort = material("tortilla", C["tortilla"], C["tostado"], .85, piel=.1, brillo=.45, rugoso=.42); s.tort = Pella("tortilla", v7 * (.84, .84, .2), c7, tort)
        s.yema = [bola("patata", material("patata", "#ffdf8a", "#f0b850", .6, piel=.1, relieve=.15), s.tort.o, 4, blando=.1) for _ in range(9)]

    # La cara mira hacia -y. Cuánto cuenta cada punto como «frente».
    def cara_frente(s): return paso(-.15, -.45, s.v7[:, 1])
    def filo(s, p): return p[:, 2] - (.93 - .62 * (p[:, 1] + .45)) + .03 * np.cos(p[:, 0] * 3)
    def tela(s, d):
        p = craneo(d); f = s.filo(p); r = 1.055 + .05 * campana(f - .06, .05) + .02 * np.sin(p[:, 0] * 9 + p[:, 2] * 4) * paso(.1, .5, f); n = d[0] / np.linalg.norm(d[0]); return p * r[:, None], n

    def pon_cara(s, P, pose, crece):
        """Boca hundida en la masa, labios, rubor; y encima ojos, párpados, cejas, nariz y dientes."""
        x, z = s.cr[:, 0], s.cr[:, 2]; w = P["ancho"]; q = x / w; b = np.clip(1 - q * q, 0, 1); medio = MOUTH_Z + P["risa"] * (q * q - .35) * np.minimum(1, w / .4) + P["sesgo"] * q
        arr, aba = medio + P["arriba"] * b ** .55 - z, z - medio + P["abajo"] * b ** .55; sd = np.where(np.abs(q) < 1, np.minimum(arr, aba), -np.hypot(np.maximum(0, np.abs(x) - w), z - MOUTH_Z - P["risa"] * .65 * np.minimum(1, w / .4) - P["sesgo"] * np.sign(q))) ; sd = np.where(s.sube > 0, sd, -1)
        hondo = paso(-.012, .05, sd) * s.sube; labio = campana(sd + .055, .038) * s.sube; abierta = min(1, (P["arriba"] + P["abajo"]) * 5)
        p = s.cr * (1 + .016 * bultos(s.v7 * 2.1, pose))[:, None]; p[:, 1] += hondo * (.07 + .4 * abierta) - labio * .055; mof = campana(np.abs(x) - w - .1, .13) * campana(z - MOUTH_Z - P["risa"] * .6 - .05, .16) * s.sube * max(0, P["risa"]) * 3.2; p[:, 1] -= .1 * mof
        rub = np.clip(.75 * campana(np.abs(x) - .62, .17) * campana(z + .2, .15) * s.sube + .55 * labio, 0, 1); s.cara.forma(p, rubor=rub, boca=hondo * (.45 + .55 * abierta))
        # dientes: fila de arriba y de abajo, con uno que falta
        ver = P["dientes"] > .5
        for i, d in enumerate(s.dientes):
            alta = i < 7; n = 7 if alta else 5; k = i if alta else i - 7; dx = ((k + .5) / n * 2 - 1) * (.8 if alta else .62) * w; qq = dx / w; m = MOUTH_Z + P["risa"] * (qq * qq - .35) + P["sesgo"] * qq; bb = (1 - qq * qq) ** .55
            dz = m + P["arriba"] * bb - .085 if alta else m - P["abajo"] * bb + .06; e = en_cara(dx, dz, -.1); d.o.location = e; d.o.scale = (.8 * w / n * 1.2, .07, .135 if alta else .095); d.o.rotation_euler = (0, .06 * sin(i * 5), dx * .9); d.ver(ver and i != 4)
        l = P["lengua"]; s.lengua.ver(l > .3 or P["abajo"] > .1); e = en_cara(.12 * l, MOUTH_Z - P["abajo"] * .55 - .06 * l, -.17 + .24 * l); s.lengua.o.location = e; s.lengua.o.scale = (1 - .35 * l, 1, 1 + .1 * l)
        # nariz
        n = crece("nariz"); e = en_cara(0, -.02, .2); s.nariz.o.location = e; s.nariz.o.scale = (n * (1 + .02 * sin(pose)), n, n * (1 + .02 * cos(pose * 1.7))); s.nariz.o.rotation_euler = (.35, 0, .05 * sin(pose * .3))
        for a, i in zip(s.aletas, (-1, 1)): a.o.location = en_cara(i * .3, -.17, .1); a.o.scale = (n,) * 3
        # ojos
        for i, lado in enumerate("di"):
            e = -1 if i == 0 else 1; r = .275 * crece("ojos") * (1 + .16 * max(0, P["abre_" + lado] - 1)); base = en_cara(e * .36, .36, -.05); s.ojos[i].o.location = base; s.ojos[i].o.scale = (r, r, r * 1.06); a = P["abre_" + lado]
            gx, gz = P["mira_x"] * .62 - e * .06, P["mira_z"] * .72; g = np.array([sin(gx) * cos(gz), -cos(gx) * cos(gz), sin(gz)]); pp = base + g * r * .99; rot = Vector(-g).to_track_quat("Y", "Z").to_euler(); lat = np.cross(g, (0, 0, 1)); lat /= np.linalg.norm(lat); arriba = np.cross(lat, g)
            for o, fuera in ((s.pupilas[i], 0), (s.brillos[i], .035)): o.o.location = pp + g * fuera + (lat * -.055 + arriba * .068 if fuera else 0); o.o.rotation_euler = rot; o.o.scale = (r / .29,) * 3
            v = s.v6; ang = np.degrees(np.arctan2(v[:, 2], -v[:, 1])); alto, bajo = -14 + 74 * a + 12 * gz, -16 - 34 * min(1, a) + 8 * min(0, gz); tapa = np.maximum(paso(alto - 2, alto + 7, ang), paso(bajo + 2, bajo - 7, ang)); tapa = np.maximum(tapa, paso(.86, .95, np.abs(v[:, 0]))); rr = r * (.9 + .19 * tapa + .035 * campana(ang - alto - 9, 5) * (np.abs(v[:, 0]) < .9))
            s.parpados[i].forma(base + v * rr[:, None] * (1, 1, 1.06) * (1 + .01 * bultos(v * 2.5, pose))[:, None])
            # cejas enormes
            k = crece("cejas"); al, inc = P["alto_" + lado], P["inc_" + lado]; pts = []
            for f in np.linspace(0, 1, 5): cx = .1 + .74 * f; cz = .74 + al * .8 + .1 * sin(f * 2.6) - .2 * f ** 2 - inc * (.55 - f) * .75; pts.append(en_cara(cx * e, min(cz, s.tapa), .15))
            pts = np.array(pts); c = pts.mean(0); churro(s.cejas[i], c + (pts - c) * max(.02, k), np.array([.13, .19, .175, .14, .06]) * max(.02, k), pose, .85, blando=.13)

    def pon_mano(s, i, muneca, dir_, palma, cierra, abre, eje=None):
        """Mano: palma y cinco dedos que se doblan hacia donde mira la palma."""
        d = np.array(dir_, float); d /= np.linalg.norm(d); n = np.array(palma, float); n -= d * (n @ d); n /= np.linalg.norm(n); l = np.cross(d, n); c = np.array(muneca) + d * .2; m = Matrix((l, -n, d)).transposed().to_4x4(); m.translation = Vector(c); s.palmas[i].o.matrix_world = m
        e = -1 if i == 0 else 1
        for j in range(5):
            pulgar = j == 4; u = (j - 1.5) / 1.5; ang0 = u * .28 * abre; ini = c + (l * u * .16 + d * .12 if not pulgar else l * -e * .17 - d * .04); rumbo = d * cos(ang0) + l * sin(ang0) if not pulgar else (l * -e * .85 + d * .6); rumbo = rumbo / np.linalg.norm(rumbo); largo = (.36 if j in (1, 2) else .31) if not pulgar else .3; p = [ini]; tot = cierra * (3.7 if not pulgar else 2.2)
            for k in range(1, 6): a = tot * (k - .5) / 5; p.append(p[-1] + (rumbo * cos(a) + n * sin(a)) * largo / 5 * (1 + .35 * cierra))
            churro(s.dedos[i][j], p, [.075, .085, .08, .078], s.pose, frente=l, blando=.07, puntas=.2)

    def colocar(s, t, P, pose):
        """Coloca todo en el segundo t con la pose P."""
        s.pose = pose; s.tapa = .75 if t >= CAE else .97; nace = {"cabeza": NACE + .1, "nariz": NACE + .3, "ojos": NACE + .24, "cejas": NACE + .4, "gorro": NACE + .34, "brazos": NACE + .3, "mandil": NACE + .27, "sarten": NACE + .42}
        crece = lambda q: max(0.0, float(muelle(t, nace[q], *((15, 9) if q == "cabeza" else (24, 10)))))
        # De bola a cuerpo: se amasa, se aplasta para coger impulso y sube
        k = float(np.clip(muelle(t, NACE, 17, 8), 0, 1.25)); a = s.v6; amasa = t < NACE + .1; esf = a * .86 * (1 + .03 * bultos(a * 2, pose))[:, None]
        if amasa:
            for j in range(3): d = np.array([sin(pose * 1.9 + j * 2.1), -.75, cos(pose * 1.3 + j * 2.4) * .8]); d /= np.linalg.norm(d); g = campana(np.linalg.norm(a - d, axis=1), .24); esf -= a * (g * .2)[:, None]
            ap = 1 + .17 * sin(t * 27) if t < .36 else 1 - .42 * paso(.34, .5, t); esf *= (1 / ap ** .5 * (1 + .06 * sin(t * 19)), 1 / ap ** .5, ap)
        esf[:, 2] -= esf[:, 2].min(); esf[:, 2] = np.maximum(esf[:, 2] - .03, 0); cuerpo = esf + (s.tron - esf) * k; relieve = (1 + .017 * bultos(a * 2.3, pose))[:, None]; tuerce = lambda p: rota(p, pirueta(t, p[:, 2] / 2.2)); s.busto.forma(tuerce(cuerpo * relieve))
        for mat, a, b in ((s.jersey, .1, .42), (s.piel, .16, .4)): mat.node_tree.nodes["amasado"].outputs[0].default_value = 1 - float(paso(NACE + a, NACE + b, np.array(t)))
        est = P["cuerpo"]; s.cuerpo.scale = (est ** -.5, est ** -.5, est); s.cuerpo.rotation_euler = (0, P["inclina"], 0); s.cuerpo.location.z = -.05
        # delantal y bolsillo: la misma forma del cuerpo, un poco más gorda solo donde hay tela
        m = crece("mandil"); x, y, z = s.tron.T
        for pieza, dentro, gordo in ((s.mandil, np.minimum.reduce([.74 - .22 * paso(.9, 1.5, z) - np.abs(x), z - .1, 1.62 - z, -y * 9]), .055), (s.bolsillo, np.minimum.reduce([.36 - np.abs(x), z - .42, .86 - z - .03 * np.cos(x * 9), -y * 9]), .1)):
            f = paso(-.012, .03, dentro - .7 * (1 - min(1, m))); borde = campana(dentro - .05, .025) * .014; r = 1 + np.where(f > .02, f * (gordo * m + borde + .05) - .05, -.05); pp = s.tron * relieve; pieza.forma(tuerce(np.stack([pp[:, 0] * r, pp[:, 1] * r, pp[:, 2]], 1))); pieza.ver(m > .05)
        for c, e in zip(s.cinta, (-1, 1)): c.ver(m > .3); churro(c, tuerce(np.array([(e * .43, -.74, 1.56), (e * .42, -.66, 1.72), (e * .36, -.46, 1.93), (e * .3, -.2, 2.08)])), [.055, .06, .06, .05], pose, .6, puntas=0)
        # cabeza
        R = Euler((0, P["inclina"], 0)).to_matrix(); cuello = R @ Vector((0, -.02, 2.02 * est * min(1.2, k))); h = crece("cabeza"); es = P["estira"]; giro = Euler((P["asiente"], P["ladea"], P["gira"] + float(pirueta(t, 1.1)))).to_matrix().to_4x4(); eh = max(.01, h)
        s.cabeza.matrix_world = Matrix.Translation(cuello) @ giro @ Matrix.Diagonal((es ** -.6 * eh, es ** -.6 * eh, es * eh, 1)) @ Matrix.Translation((0, -.08, .93))
        s.pon_cara(P, pose, crece); g = crece("gorro"); p = craneo(s.v7); f = s.filo(p); r = np.where(f > -.02, 1, .9) * 1.0; r = .93 + (1.055 - .93) * paso(-.015, .025, f) + .05 * campana(f - .06, .05) + .016 * np.sin(p[:, 0] * 9 + p[:, 2] * 4) * paso(.1, .5, f); s.gorro.forma(p * (r * (1 + .008 * bultos(s.v7 * 3, pose)))[:, None] * (.9 + .1 * g) + (0, 0, .15 * (1 - min(1, g))))
        for b in (s.gorro, *s.lunares, *s.nudo): b.ver(g > .05)
        for b in (*s.lunares, *s.nudo): b.o.scale = (max(.01, g),) * 3
        oh = min(1.1, crece("ojos"))
        for b in (*s.orejas, *s.lobulos, *s.pend, *s.rizos): b.o.scale = (max(.01, oh),) * 3
        # sartén en una mano, la otra libre
        vm = float(pirueta(t, .6)); vh = float(pirueta(t, .75)); sa = rota(P["sarten"], vm); q = crece("sarten"); s.sarten.location = sa - (0, 0, .8 * (1 - min(1, q))); s.sarten.scale = (max(.01, q),) * 3; s.sarten.rotation_euler = (.12, P["vuelca"], -.12 + vm); bpy.context.view_layer.update(); M = s.sarten.matrix_world; agarre = np.array(M @ Vector((1.32, 0, .29))); al_mango = np.array((M.to_3x3() @ Vector((1, 0, .1))).normalized())
        br = crece("brazos"); hom = lambda e: np.array(s.cuerpo.matrix_world @ Vector(rota((e * .74, -.05, 1.66), vh)))
        for i, e in ((0, -1), (1, 1)):
            h0 = hom(e)
            if i == 0: mano = agarre + rota([.02, -.02, -.2], vm); rumbo = rota([-.2, -.35, 1.0], vm); palma = rota([0, -1, .2], vm)
            else: mano = rota(P["mano"], vm); u = P["palma"]; rumbo = (1 - u) * np.array([-.7, -.7, -.05]) + u * np.array([.35, -.25, 1.0]); palma = rota((1 - u) * np.array([-.2, 1, -.3]) + u * np.array([-.1, -1, .35]), vm); rumbo = rota(rumbo, vm)
            mano = h0 + (mano - h0) * max(.05, min(1.1, br)); codo = (h0 + mano) / 2 + rota([e * .42, .12, -.38] if i else [-.36, .34, -.62], vh); muneca = mano; c = [h0 + rota([-e * .12, 0, .02], vh), h0 + rota([e * .12, -.03, -.08], vh), codo, codo + (muneca - codo) * .45]; churro(s.mangas[i], c, [.27, .3, .27, .27], pose, blando=.07, puntas=.1)
            a0, a1 = codo + (muneca - codo) * .38, codo + (muneca - codo) * .56; churro(s.punos[i], [a0, (a0 + a1) / 2, a1], [.29, .335, .29], pose, blando=.05, puntas=.35); churro(s.brazos[i], [codo + (muneca - codo) * .3, codo + (muneca - codo) * .7, muneca + rumbo / np.linalg.norm(rumbo) * .1], [.19, .185, .15], pose, blando=.05)
            s.pon_mano(i, muneca, rumbo, palma, .95 if i == 0 else .75 - .62 * P["palma"], 0 if i == 0 else P["palma"])
            for o in (s.mangas[i], s.punos[i], s.brazos[i], s.palmas[i], *s.dedos[i]): o.ver(br > .08)
            s.palmas[i].o.scale = (1, 1, 1)
        for o in (s.cabeza, s.sarten):
            for hijo in o.children:
                if h <= .02 and o is s.cabeza or q <= .02 and o is s.sarten: hijo.hide_render = True
        if q > .02: s.pan.ver(True); s.mango.ver(True)
        if h > .02:
            for b in (s.cara, s.nariz, *s.aletas, *s.orejas, *s.lobulos, *s.pend, *s.ojos, *s.pupilas, *s.brillos, *s.parpados, *s.cejas, *s.rizos, s.mono): b.ver(True)
        s.pon_tortilla(t, P, pose, M, q)

    def pon_tortilla(s, t, P, pose, M, q):
        v = s.v7 * np.array([.84, .84, .2]); x, y, z = v.T; r = np.hypot(x, y); borde = 1 + .04 * np.sin(np.arctan2(y, x) * 5 + 1) + .02 * np.sin(np.arctan2(y, x) * 11); base = np.stack([x * borde, y * borde, np.sign(z) * np.abs(z) ** .75 * .3 + .018 * bultos(s.v7 * 3.5, 3)], 1)
        s.tort.ver(q > .3 or t > 1.2)
        if t < LANZA: p = base * (.86, .86, .8) * min(1, max(.05, q)) + (0, 0, .17); m = M
        elif t < CAE:
            s0 = t - LANZA; T = CAE - LANZA; f = s0 / T; g = 5.8; z0, z1 = 2.2, 4.42; vz = (z1 - z0 + .5 * g * T * T) / T; alto = z0 + vz * s0 - .5 * g * s0 * s0; vel = vz - g * s0
            comba = .3 * np.clip(vel / 6, -1, 1) - .12 * sin(t * 13); sx = 1 + .12 * np.clip(abs(vel) / 8, 0, 1); p = base.copy(); p[:, 2] -= comba * r ** 2 * .9; p[:, 2] += .07 * np.sin(np.arctan2(y, x) * 2 + t * 11) * r; m = Matrix.Translation((-1.4 + 1.42 * paso(0, 1, np.array(f)), -1.1 * (1 - f) - .12 * f, alto)) @ Euler((-f * 2 * pi * 2.0, .25 * sin(f * 9), f * 2.2)).to_matrix().to_4x4()
        else:   # se queda de boina, con un lado que resbala sobre la ceja
            s1 = t - CAE; cae = 1 - np.exp(-s1 * 9) * cos(s1 * 20); a = np.arctan2(y, x); R = .98; rr = r * 1.16; dob = rr / R * (.62 + .5 * cae); radio = R + base[:, 2] + .1; lado = 1 + .16 * np.cos(a - 2.9); p = np.stack([np.cos(a) * np.sin(dob * lado) * radio * 1.08, np.sin(a) * np.sin(dob * lado) * radio, np.cos(dob * lado) * radio * .98], 1); plana = base * (1.16, 1.16, 1) + (0, 0, R + .08); p = plana + (p - plana) * (.3 + .7 * cae); p[:, 2] += .03 * np.sin(a * 5 + 1) * r - .05 * np.sin(s1 * 24) * np.exp(-s1 * 6) * r
            m = s.cabeza.matrix_world @ Matrix.Translation((-.04, .08, .24)) @ Euler((-.36, -.12, 0)).to_matrix().to_4x4()
        s.tort.forma(p); s.tort.o.matrix_world = m
        for i, b in enumerate(s.yema):   # trocitos de patata que asoman
            a, d = i * 2.4, .25 + .07 * i; j = int(np.argmin((s.v7[:, 0] - cos(a) * d) ** 2 + (s.v7[:, 1] - sin(a) * d) ** 2 + (s.v7[:, 2] - np.sqrt(max(0, 1 - d * d))) ** 2)); b.o.location = p[j]; b.o.scale = (.1, .08, .035) if s.tort.o.hide_render is False else (.001,) * 3; b.ver(not s.tort.o.hide_render)
