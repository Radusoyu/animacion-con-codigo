"""El robot de cuerda. construye() crea las piezas y las apunta en una lista: cada una cuelga de una articulación por su nombre."""
import bpy
import numpy as np
from math import pi, sin, cos, radians as R
from mathutils import Matrix as M, Vector as V
import litografia as lito
from chapa import *

TORSO, CABEZA, HOMBRO, BRAZO, ANTE = .80, .56, (.475, 0, .63), .27, .25     # medidas principales
piezas, control = [], {}

def pon(o, art, x=0, y=0, z=0, giro=None):       # cuelga una pieza de una articulación
    piezas.append((o, art, M.Translation((x, y, z)) @ (giro or M()))); return o

def construye():
    lat = metal("laton", (.80, .47, .14, 1), (.24, .10, .03, 1), .26); hoj = metal("hojalata", (.66, .62, .56, 1), (.20, .14, .10, 1), .30); osc = simple("hueco", (.012, .010, .010), .7); acero = metal("acero", (.42, .42, .43, 1), (.10, .09, .09, 1), .24)
    control["laton"], control["hoja"], control["acero"] = lat, hoj, acero
    # ---- Torso: caja redondeada, con un hueco redondo de verdad para la maquinaria
    per = 2.62; mt = pintada("torso", lito.torso(per, TORSO), gasto=.55)
    s = redondea(rejilla([(0, .375, .245), (.10, .405, .270), (.40, .415, .285), (.68, .385, .262), (TORSO, .315, .215)], 5), .035, 4); t = pieza("torso", s, [mt, osc], 4.2, 144, abolla=.010, vuv=(0, TORSO))
    corte = pieza("corte", [(-.30, .168, .168), (.02, .168, .168)], osc, 2, 64); corte.matrix_world = M.Translation((0, -.12, .48)) @ M.Rotation(R(90), 4, "X") @ M.Translation((0, 0, .15)); b = t.modifiers.new("hueco", "BOOLEAN"); b.object = corte; b.solver = "EXACT"; b.operation = "DIFFERENCE"
    bpy.context.view_layer.update(); nuevo = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); t.modifiers.clear(); t.data = nuevo; bpy.data.objects.remove(corte); acaba(t); pon(t, "torso")
    pon(toro("aro", .178, .024, lat), "torso", 0, -.288, .48); pon(toro("aro2", .150, .008, hoj), "torso", 0, -.300, .48)
    pon(remaches("clavos_aro", [((.178 * cos(i * pi / 5), -.311, .48 + .178 * sin(i * pi / 5)), (0, -1, 0)) for i in range(10)], .011, hoj), "torso")
    vid = pieza("vidrio", [(0, .150, .150), (.012, .135, .135), (.022, .09, .09), (.026, .03, .03)], cristal("cristal"), 2, 48); pon(vid, "torso", 0, -.300, .48, M.Rotation(R(90), 4, "X"))
    control["ruedas"] = []
    for x, z, r, n, y, v, m in ((-.055, .44, .092, 16, -.225, 1, lat), (.068, .50, .062, 11, -.235, -16 / 11, hoj), (.0, .585, .050, 9, -.215, 16 / 9, lat), (.085, .395, .045, 8, -.200, -2, acero), (-.09, .56, .048, 9, -.19, -1.6, acero)):
        o = engranaje(r, n, .022, m); control["ruedas"].append((o, M.Translation((x, y, z)), v))
    # pestañas dobladas en la costura de los lados y remaches de las esquinas
    pes = []
    for l in (-1, 1):
        for z in (.12, .28, .44, .60, .72):
            o = lamina("pestaña", [(-.026, -.022), (.026, -.022), (.026, .014), (.016, .024), (-.016, .024), (-.026, .014)], .010, hoj); rx = np.interp(z, [0, .1, .4, .68, .8], [.375, .405, .415, .385, .315]); pon(o, "torso", l * (rx + .003), -.05, z, M.Rotation(R(90) * l, 4, "Z") @ M.Rotation(R(90 + z * 20), 4, "Y") @ M.Rotation(R(7), 4, "X"))
    pon(pieza("cuello", rejilla([(0, .15, .13), (.03, .12, .11), (.05, .15, .13), (.07, .12, .11), (.10, .14, .12)], 4), acero, 2, 48), "torso", 0, 0, TORSO - .02)
    # ---- Cabeza
    mc = pintada("cabeza", lito.cabeza(2.30, CABEZA), gasto=.5, semilla=2); s = redondea(rejilla([(0, .300, .235), (.12, .352, .270), (.34, .362, .275), (.46, .325, .250), (CABEZA, .215, .170)], 5), .035, 4); pon(pieza("cabeza", s, mc, 3.4, 144, abolla=.010, vuv=(0, CABEZA)), "cabeza")
    pon(pieza("base_bombilla", redondea([(0, .080, .080), (.05, .070, .070)], .012), lat, 2, 48), "cabeza", 0, 0, CABEZA - .006); fil, control["filamento"] = luz("filamento", (1, .45, .12), 0)
    pon(pieza("bombilla", rejilla([(0, .040, .040), (.05, .052, .052), (.11, .076, .076), (.16, .060, .060), (.185, .012, .012)], 5), cristal("vidrio_bombilla", (1, .86, .62)), 2, 40), "cabeza", 0, 0, CABEZA + .04)
    pon(pieza("hilo", rejilla([(0, .010, .010), (.03, .020, .020), (.06, .026, .026), (.09, .012, .012)], 4), fil, 2, 16), "cabeza", 0, 0, CABEZA + .075)
    for l in (-1, 1):
        g = M.Rotation(R(90) * l, 4, "Y"); pon(pieza("oreja", redondea([(0, .095, .095), (.045, .085, .085)], .014), pintada(f"oreja{l}", color=(.45, .022, .012, 1), gasto=.8, semilla=l + 5), 2, 48), "cabeza", l * .338, .02, .27, g); pon(pieza("trompa", rejilla([(0, .030, .030), (.05, .026, .026), (.09, .045, .045), (.115, .078, .078)], 5), lat, 2, 40, tapas=False), "cabeza", l * .378, .02, .27, g); pon(pieza("fondo_trompa", [(0, .03, .03), (.01, .028, .028)], osc, 2, 24), "cabeza", l * .43, .02, .27, g)
    # ojos: tubo de latón, hueco negro, iris encendido y diafragma de ocho láminas
    irm, control["ojo"] = luz("iris", (1.0, .46, .07), 0); bor, control["borde"] = luz("borde_iris", (1.0, .19, .010), 0); hojas = metal("laminas", (.46, .40, .33, 1), (.12, .08, .06, 1), .22); control["diafragma"] = []; frente = M.Rotation(R(90), 4, "X")
    for l in (-1, 1):
        x, z = l * .142, .325; f = M.Translation((x, -.286, z)) @ frente
        pon(pieza("tubo_ojo", [(-.03, .134, .134), (.045, .130, .130), (.052, .138, .138), (.066, .140, .140), (.074, .134, .134), (.074, .116, .116), (.066, .110, .110), (.0, .108, .108)], lat, 2, 72, tapas=False), "cabeza", giro=f)
        pon(pieza("fondo_ojo", [(.0, .110, .110), (.002, .109, .109)], osc, 2, 48), "cabeza", giro=f); pon(pieza("borde_iris", [(.003, .096, .096), (.009, .090, .090), (.010, .070, .070)], bor, 2, 48), "cabeza", giro=f); pon(pieza("iris", [(.006, .070, .070), (.015, .064, .064), (.016, .05, .05), (.008, .042, .042)], irm, 2, 48), "cabeza", giro=f)
        pon(remaches("puntos_iris", [((.080 * cos(i * pi / 9), .080 * sin(i * pi / 9), .009), (0, 0, 1)) for i in range(18)], .0055, osc), "cabeza", giro=f)
        pon(pieza("pupila", [(.012, .036, .036), (.020, .030, .030), (.023, .012, .012)], osc, 2, 32), "ojos", giro=f); pon(pieza("brillo", [(.024, .012, .012), (.026, .010, .010)], luz("brillo", (1, .95, .85), 3)[0], 2, 16), "ojos", giro=f @ M.Translation((-.030, .036, 0)))
        n = 8; o = objeto("diafragma", [(0, 0, 0)] * (n * 9), [tuple(range(i * 9, i * 9 + 9)) for i in range(n)], hojas, liso=1); control["diafragma"].append(pon(o, "cabeza", giro=f @ M.Translation((0, 0, .040))))
        pon(pieza("lente", [(0, .110, .110), (.014, .094, .094), (.024, .06, .06), (.028, .02, .02)], cristal("lente", brillo=.45), 2, 48), "cabeza", giro=f @ M.Translation((0, 0, .056))); pon(remaches("clavos_ojo", [((.127 * cos(i * pi / 4), .127 * sin(i * pi / 4), .068), (0, 0, 1)) for i in range(8)], .008, hoj), "cabeza", giro=f)
        pon(lamina("ceja", [(-.125, -.012), (-.07, .016), (0, .026), (.07, .016), (.125, -.012), (.12, .022), (.07, .050), (0, .062), (-.07, .050), (-.12, .022)], .018, pintada(f"ceja{l}", color=(.45, .022, .012, 1), gasto=1, semilla=l + 8)), f"ceja{l}"); pon(pieza("varilla_ceja", [(-.16, .011, .011), (0, .011, .011)], lat, 2, 16), f"ceja{l}", 0, 0, .030, frente)
    # ---- Brazos y manos de pinza
    br = pintada("brazo", lito.faja("brazo", .5, .27, lito.CREMA, lito.ROJO, lito.MOSTAZA), gasto=.7, semilla=3); an = pintada("antebrazo", lito.faja("antebrazo", .6, .25, lito.VERDE, lito.CREMA, lito.ROJO), gasto=.7, semilla=4); hom = pintada("hombro", color=(.55, .28, .03, 1), gasto=.9, semilla=6)
    for l, a in ((-1, "I"), (1, "D")):
        pon(pieza("hombro", rejilla([(-.075, .055, .055), (-.05, .092, .092), (0, .108, .108), (.05, .092, .092), (.075, .055, .055)], 5), hom, 2, 48), "hombro" + a, giro=M.Rotation(R(90), 4, "Y")); pon(remaches("clavo", [((l * .076, 0, 0), (l, 0, 0))], .03, lat), "hombro" + a)
        pon(pieza("brazo", redondea([(-BRAZO, .062, .062), (-.02, .076, .076)], .012), br, 2, 48, abolla=.02), "hombro" + a); pon(pieza("codo", rejilla([(-.055, .03, .03), (-.03, .062, .062), (0, .070, .070), (.03, .062, .062), (.055, .03, .03)], 4), acero, 2, 40), "codo" + a, giro=M.Rotation(R(90), 4, "Y"))
        pon(pieza("antebrazo", redondea([(-ANTE, .098, .098), (-ANTE * .5, .086, .086), (-.03, .064, .064)], .012), an, 2, 56, abolla=.02), "codo" + a); pon(pieza("puño", redondea([(-.03, .072, .072), (.012, .072, .072)], .010), lat, 2, 48), "mano" + a)
        for k in range(3):                          # tres dedos curvos de chapa
            u = np.linspace(0, 1, 12); c = [(.052 + .062 * sin(q * 2.5), -.02 - .150 * q) for q in u]; ex = [(x + .017 * (1 - q * .4), z) for (x, z), q in zip(c, u)]; inn = [(x - .017 * (1 - q * .4), z) for (x, z), q in zip(c, u)][::-1]; pon(lamina("dedo", ex + inn, .042, hoj), f"dedo{a}{k}")
    # ---- Piernas telescópicas y botas
    pi_ = pintada("pierna", lito.faja("pierna", .6, .30, lito.MOSTAZA, lito.ROJO, lito.CREMA, 6), gasto=.7, semilla=7); bo = pintada("bota", lito.bota(1.15, .20), gasto=.9, semilla=9)
    for l, a in ((-1, "I"), (1, "D")):
        pon(pieza("pierna", redondea([(-.25, .105, .105), (.03, .098, .098)], .014), pi_, 2, 56, abolla=.015), "cadera" + a); pon(pieza("caña", [(-.02, .080, .080), (.26, .080, .080)], acero, 2, 48), "canilla" + a)
        pon(pieza("bota", redondea(rejilla([(0, .170, .235, 0, -.055), (.06, .172, .236, 0, -.055), (.11, .150, .190, 0, -.03), (.16, .112, .118, 0, .02), (.19, .100, .100, 0, .03)], 4), .016), bo, 2.6, 72, abolla=.02), "bota" + a); pon(remaches("clavos_bota", [((.150 * cos(q), -.055 + .212 * sin(q), .095), (cos(q) * .7, sin(q) * .7, .6)) for q in (-2.5, -2.0, -1.57, -1.1, -.6)], .013, lat), "bota" + a)
    # ---- Llave de cuerda
    pon(pieza("eje_llave", redondea([(0, .034, .034), (.24, .034, .034)], .006), acero, 2, 32), "llave", giro=M.Rotation(R(-90), 4, "X")); pon(pieza("tuerca", redondea([(0, .075, .075), (.05, .070, .070)], .012), lat, 2, 6), "torso", 0, .255, .36, M.Rotation(R(-90), 4, "X"))
    q = [(.06 + .15 * (1 + cos(a)) * .92, .145 * sin(a)) for a in np.linspace(-2.75, 2.75, 28)]; r = [(.215 + .068 * cos(a), .068 * sin(a)) for a in np.linspace(-pi, pi, 28)]
    for l in (-1, 1):                               # ala de mariposa con agujero
        vs, fs, n = [], [], 28
        for y in (-.017, .017): vs += [(l * x, y, z) for x, z in q] + [(l * x, y, z) for x, z in r]
        for i in range(n - 1): fs += [(i, i + 1, n + i + 1, n + i), (2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1), (i, 2 * n + i, 2 * n + i + 1, i + 1), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i)]
        fs += [(0, n, 3 * n, 2 * n), (n - 1, 3 * n - 1, 4 * n - 1, 2 * n - 1), (0, n - 1, 2 * n - 1, n), (2 * n, 3 * n, 4 * n - 1, 3 * n - 1)]; o = objeto("mariposa", vs, fs, lat); d = o.modifiers.new("bisel", "BEVEL"); d.width = .006; d.segments = 2; d.limit_method = "ANGLE"; pon(o, "llave", 0, .27, 0)
    pon(pieza("maza", redondea([(-.075, .052, .052), (.075, .052, .052)], .012), lat, 2, 32), "llave", 0, .27, 0)
    # ---- Alas: siete plumas de chapa por lado
    ims = [lito.pluma(.20, .80, i) for i in range(3)]; ms = [pintada(f"pluma{i}", ims[i], gasto=.5, semilla=i + 11) for i in range(3)]
    for l, a in ((-1, "I"), (1, "D")):
        for k in range(7):
            L = .70 + .045 * k; w = .082 + .003 * k; c = [(-.022, 0), (.022, 0)] + [(w * sin(min(1, q * 1.25) * pi * .5) * (1 if q < .8 else cos((q - .8) / .2 * pi / 2) ** .6), L * q) for q in np.linspace(.1, 1, 14)]; pts = c + [(-x, z) for x, z in c[2:-1][::-1]]; pon(lamina("pluma", pts, .012, ms[k % 3], .20, .80), f"pluma{a}{k}")
        pon(pieza("bisagra", redondea([(-.05, .058, .058), (.05, .058, .058)], .012), lat, 2, 40), f"bisagra{a}", giro=M.Rotation(R(90), 4, "X"))

def diafragma(o, abre, giro=0):                    # abre: 0 cerrado, 1 abierto. Ocho láminas que dejan un octógono.
    n, RA = 8, .108; r = max(.0035, .100 * abre); g = giro + (1 - abre) * 1.5; esq = [V((cos(g + i * 2 * pi / n), sin(g + i * 2 * pi / n))) * r / cos(pi / n) for i in range(n)]; vs = []; c = [min(1, RA / e.length * .999) for e in esq]; esq = [e * k for e, k in zip(esq, c)]
    def corta(i):
        p = esq[(i + 1) % n]; d = (p - esq[i]).normalized(); b = p.dot(d); return p + d * (-b + max(0, b * b - p.length_squared + RA * RA) ** .5)
    for i in range(n):
        h0, h1 = corta(i - 1), corta(i); a0 = np.arctan2(h0.y, h0.x); a1 = np.arctan2(h1.y, h1.x)
        while a1 < a0: a1 += 2 * pi
        arco = [V((cos(a), sin(a))) * RA for a in np.linspace(a1, a0, 7)]; pts = [esq[i], esq[(i + 1) % n]] + arco
        vs += [(p.x, p.y, .010 - .009 * j) for p, j in zip(pts, (1, 0, 0, .15, .3, .5, .7, .85, 1))]
    o.data.vertices.foreach_set("co", np.array(vs, np.float32).ravel()); o.data.update()
