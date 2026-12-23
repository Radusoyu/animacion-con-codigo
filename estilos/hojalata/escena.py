"""HOJALATA: un robot de cuerda despierta en la mesa del taller, da dos pasos torpes, salta, le brotan alas y saluda."""
import bpy, random
import numpy as np
from math import pi, sin, cos, exp, radians as R
from mathutils import Matrix as M, Vector as V, noise
import robot
from robot import piezas, control
from chapa import *

# ---------- Lo fácil de cambiar ----------
DESPIERTA, SALTO, CAE = .95, 3.58, 4.22                       # segundos clave
MUESTRAS = 24
SOL, RELLENO = (1.0, .62, .30), (.42, .62, 1.0)                 # luz de la ventana y luz fría de sombra

def tramo(t, a, b): k = min(1, max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k)
def golpe(t, a, f=7, d=6): e = t - a; return 0 if e <= 0 else 1 - exp(-d * e) * cos(2 * pi * f / 2.4 * e)      # llega, se pasa y vuelve
def claves(t, ks):                                             # curva por puntos; "g" = llega a golpe, con rebote
    v = ks[0][1]
    for (a, x, *_), (b, y, *m) in zip(ks, ks[1:]):
        if t >= a: v = x + (y - x) * (tramo(t, a, b) if not m else min(golpe(t, a, 7, 9), 9)) if (t < b or m) else y
    return v
def temblor(t, s, f=17): return noise.noise(V((t * f, s * 7.3, 2.1)))

def cosa(nombre, o, x, y, z, rz=0, giro=None): o.matrix_world = M.Translation((x, y, z)) @ M.Rotation(rz, 4, "Z") @ (giro or M()); return o

def taller():
    rnd = random.Random(8); mesa = madera("mesa", (.40, .20, .085, 1), (.13, .052, .020, 1)); est = madera("estante", (.22, .10, .045, 1), (.07, .028, .012, 1)); lat, hoj, ac = control["laton"], control["hoja"], control["acero"]
    for i in range(-4, 9): o = pieza("tablon", redondea([(-.12, 4.2, .245), (0, 4.2, .245)], .010, 2), mesa, 14, 64); cosa("t", o, rnd.uniform(-.6, .6), -1.75 + i * .497, rnd.uniform(-.006, 0))
    pared = simple("pared", (.060, .034, .026), .9); objeto("pared", [(-6, 5.2, -3), (6, 5.2, -3), (6, 5.2, 7), (-6, 5.2, 7)], [(0, 1, 2, 3)], pared)
    tonos = [(.50, .05, .025), (.03, .22, .20), (.66, .36, .05), (.62, .48, .28), (.05, .09, .16)]; vid = [cristal(f"tarro{i}", c, .8) for i, c in enumerate(((.75, .95, .85), (1, .72, .35), (.85, .9, 1)))]
    for z in (.55, 1.95, 3.35):
        cosa("e", pieza("estante", redondea([(-.10, 4.5, .42), (0, 4.5, .42)], .01, 2), est, 14, 48), 0, 4.45, z); x = -3.3
        while x < 3.3:
            r, h, q = rnd.uniform(.13, .26), rnd.uniform(.35, .95), rnd.random(); c = rnd.choice(tonos)
            if q < .34: cosa("b", pieza("bote", redondea([(0, r, r), (h * .8, r, r)], .02), pintada("bote", color=(*c, 1), gasto=1, semilla=x), 2, 32), x, 4.4, z)
            elif q < .62: cosa("v", pieza("tarro", rejilla([(0, r, r), (h * .7, r, r), (h * .85, r * .7, r * .7), (h, r * .72, r * .72)], 3), rnd.choice(vid), 2, 32), x, 4.4, z); cosa("c", pieza("dentro", [(.01, r * .9, r * .9), (h * .5, r * .9, r * .9)], simple("polvo", c, .8), 2, 24), x, 4.4, z); cosa("d", pieza("tapa", [(h, r * .8, r * .8), (h + .07, r * .8, r * .8)], lat, 2, 24), x, 4.4, z)
            elif q < .84: cosa("l", pieza("caja", redondea([(0, r * 1.2, r), (h * .7, r * 1.2, r)], .015), pintada("caja", color=(*c, 1), gasto=1, semilla=x), 12, 32), x, 4.4, z, rnd.uniform(-.3, .3))
            else: cosa("g", engranaje(h * .42, 14, .08, rnd.choice((lat, ac))), x, 4.35, z + h * .42)
            x += r * 2 + rnd.uniform(.06, .22)
    fm = luz("guirnalda", (1, .55, .20), 26)[0]                 # bombillas pequeñas: se vuelven discos de luz al desenfocarse
    for i in range(15): x = -2.7 + i * .39; cosa("f", pieza("luz", rejilla([(-.035, .01, .01), (0, .036, .036), (.035, .01, .01)], 4), fm, 2, 16), x, 3.7, 3.05 - .42 * cos((x + .3) * 1.35) ** 2 - .05 * (i % 2))
    # la mesa: bote de pinceles, destornillador, engranajes, tornillos y virutas
    cosa("b", pieza("lata", redondea([(0, .20, .20), (.40, .20, .20)], .014), pintada("lata", color=(.03, .20, .19, 1), gasto=1.1, semilla=31), 2, 64, abolla=.02), 1.02, 1.05, 0)
    for i in range(6): a = i * 1.05; cosa("p", pieza("mango", rejilla([(0, .018, .018), (.45, .024, .024), (.72, .016, .016), (.86, .034, .020), (.95, .006, .006)], 3), (est, mesa, lat)[i % 3], 2, 16), 1.02 + .07 * cos(a), 1.05 + .07 * sin(a), .05, a, M.Rotation(R(13), 4, "Y"))
    cosa("g", engranaje(.23, 18, .05, lat), -.98, .55, .028, .4, M.Rotation(R(90), 4, "X")); cosa("g", engranaje(.14, 12, .05, ac), -.80, .20, .028, 1.1, M.Rotation(R(90), 4, "X"))
    h = M.Rotation(R(90), 4, "Y"); cosa("d", pieza("mango_d", redondea(rejilla([(0, .050, .050), (.06, .062, .062), (.28, .052, .052), (.34, .034, .034)], 4), .01), pintada("mango_d", color=(.50, .04, .02, 1), gasto=.9, semilla=40), 5, 48), .98, -.62, .062, -1.75, h); cosa("d", pieza("varilla", [(.33, .016, .016), (.74, .016, .016), (.80, .024, .006)], ac, 2, 20), .98, -.62, .062, -1.75, h)
    control["tornillos"] = []
    for i in range(26):
        x, y = rnd.uniform(-1.0, 1.0), rnd.uniform(-1.25, .6)
        if abs(x) < .60 and y > -.95: x = (.62 + rnd.random() * .3) * (1 if x > 0 else -1)
        o = pieza("tornillo", [(0, .014, .014), (.085, .014, .014), (.088, .032, .032), (.10, .030, .030), (.108, .018, .018)], (lat, ac, hoj)[i % 3], 2, 20) if i % 3 else engranaje(.045 + .02 * rnd.random(), 9, .014, (lat, ac)[i % 2]); control["tornillos"].append((o, x, y, rnd.uniform(0, 6), rnd.random(), i % 3 == 0))
    # luz: ventana con cuatro cristales (se refleja en la chapa), cielo frío de relleno y contraluz
    bulto = luz("ventana", SOL, 9)[0]
    for i in (0, 1):
        for j in (0, 1): o = objeto("cristalera", [(-.48, 0, -.62), (.48, 0, -.62), (.48, 0, .62), (-.48, 0, .62)], [(0, 1, 2, 3)], bulto); o.matrix_world = M.Translation((-3.1, -1.7, 2.5)) @ M.Rotation(R(-62), 4, "Z") @ M.Translation((-.52 + i * 1.04, 0, -.66 + j * 1.32)); o.visible_camera = False
    def area(x, y, z, w, tam, col, a): d = bpy.data.lights.new("luz", "AREA"); d.energy, d.size, d.color = w, tam, col; o = bpy.data.objects.new("luz", d); o.location = (x, y, z); o.rotation_euler = (V(a) - o.location).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); o.visible_camera = False
    area(-2.6, -.6, 3.6, 105, .35, SOL, (0, 0, .9)); area(2.6, 2.2, 2.6, 130, .9, (1, .50, .20), (0, 0, 1.3)); area(2.6, -3.2, 1.8, 34, 2.4, RELLENO, (0, 0, 1)); area(-1.8, 2.6, 3.4, 90, .8, (1, .74, .46), (0, 0, 1.4)); area(0, 2.6, 3.9, 60, 3, (1, .5, .22), (0, 4.6, 1.8))
    for n, z in (("pecho", 0), ("cara", 0)): d = bpy.data.lights.new(n, "POINT"); d.color = (1, .55, .2); d.shadow_soft_size = .03; o = bpy.data.objects.new(n, d); bpy.context.collection.objects.link(o); control[n] = o

def construir():
    s = bpy.context.scene; s.cycles.samples = MUESTRAS; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 10; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 5; s.cycles.adaptive_threshold = .03
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Punchy"; s.view_settings.exposure = .75
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.13, .11, .11, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    robot.construye(); taller(); c = bpy.data.cameras.new("cam"); c.lens = 62; c.sensor_fit = "VERTICAL"; c.sensor_height = 36; c.dof.use_dof = True; c.dof.aperture_fstop = .55; c.dof.aperture_blades = 7
    o = bpy.data.objects.new("cam", c); bpy.context.collection.objects.link(o); s.camera = o; control["cam"] = o

# ---------- Actuación ----------
def paso(t, a, b): k = tramo(t, a, b); return k, sin(pi * min(1, max(0, (t - a) / (b - a))))
def salto(t): k = (t - SALTO) / (CAE - SALTO); return 0 if k <= 0 or k >= 1 else k

def postura(t):
    viva = tramo(t, .55, DESPIERTA) * (1 - tramo(t, 1.25, 1.6)); tb = viva * .9 + .9 * exp(-abs(t - 3.45) * 9) + .9 * (exp(-(t - CAE) * 7) if t > CAE else 0); k = salto(t); vuelo = .78 * 4 * k * (1 - k) if k else 0
    izq, aI = paso(t, 1.92, 2.26); der, aD = paso(t, 2.40, 2.74); der0, a0 = 0, 0; yaw0 = claves(t, [(0, 40), (1.0, 40), (1.05, 34, "g"), (1.92, 34), (2.74, 6), (3.3, 6), (3.55, 0)]); giro = 360 * tramo(k, .04, .90) if k else (360 if t >= CAE else 0)
    ade = claves(t, [(0, 0), (1.92, 0), (2.26, .17), (2.40, .17), (2.74, .34), (5, .34)]); bam = 13 * aI - 13 * aD + 7 * exp(-max(0, t - 2.26) * 8) * sin((t - 2.26) * 34) * (t > 2.26) - 6 * exp(-max(0, t - 2.74) * 8) * sin((t - 2.74) * 34) * (t > 2.74)
    baja = claves(t, [(0, .085), (.9, .080), (DESPIERTA, .0, "g"), (3.18, 0), (3.50, .135), (SALTO, .135), (SALTO + .05, -.05), (CAE - .04, -.02), (CAE + .07, .14), (CAE + .22, 0, "g")]) - .02 * (aI + aD)
    p = dict(t=t, x=.05 * aI - .05 * aD, y=-ade + .12, z=vuelo, yaw=yaw0 + giro + tb * 2.5 * temblor(t, 1), baja=baja, roll=bam + tb * 2 * temblor(t, 2), vuelo=vuelo)
    p["incl"] = claves(t, [(0, 17), (.9, 16), (DESPIERTA, 0, "g"), (1.9, 0), (2.1, -4), (2.26, 7), (2.5, -3), (2.74, 8), (2.95, 0), (3.2, 0), (3.5, 15), (SALTO + .06, -9), (4.1, -3), (CAE + .06, 12), (CAE + .22, 0, "g")]) + tb * 1.5 * temblor(t, 3)
    p["cab"] = [claves(t, [(0, 27), (.72, 27), (.9, 30), (DESPIERTA + .06, -6, "g"), (1.75, 0), (2.26, -5), (2.40, 5), (2.74, -6), (2.95, 14), (3.25, 14), (3.5, -4), (SALTO + .1, -16), (CAE, 8), (CAE + .22, 0, "g")]) + tb * 3 * temblor(t, 4),
        claves(t, [(0, -9), (DESPIERTA, -9), (1.05, 0, "g"), (1.42, 0), (1.44, 13, "g"), (1.68, -11, "g"), (1.9, 0, "g"), (2.95, 0), (3.0, 10, "g"), (3.3, 0, "g"), (4.42, 0), (4.46, -14, "g")]) + tb * 2 * temblor(t, 5),
        claves(t, [(0, 8), (1.38, 0), (1.42, -38, "g"), (1.66, 14, "g"), (1.88, -20, "g"), (2.6, -6), (2.95, -6), (3.2, 0), (4.3, 0), (4.45, 5)])]
    p["ojo"] = claves(t, [(0, .04), (.93, .04), (.97, .62), (1.02, .16), (1.10, .16), (1.16, 1.0), (1.52, .95), (1.56, .05), (1.63, .95), (2.2, .95), (2.26, .55), (2.4, .95), (2.74, .5), (2.9, .95), (3.02, .95), (3.06, .05), (3.13, .9), (3.45, .42), (SALTO, .42), (SALTO + .05, 1), (CAE, 1), (CAE + .05, .15), (CAE + .2, .95), (4.62, .95), (4.67, .06), (4.75, .92), (5, .92)]); p["luz"] = claves(t, [(0, 0), (.90, 0), (.95, 1), (1.0, .2), (1.08, .35), (1.14, 1.25), (1.3, 1), (3.5, .8), (3.62, 2.0), (4.3, 1.1), (5, 1.1)])
    p["ceja"] = claves(t, [(0, -14), (DESPIERTA, -14), (1.0, 14, "g"), (1.6, 4, "g"), (2.9, 4), (3.1, 16, "g"), (3.4, -17, "g"), (SALTO + .02, 20, "g"), (4.4, 12, "g")]); p["cejaz"] = claves(t, [(0, -.03), (DESPIERTA, .03, "g"), (1.6, .005, "g"), (3.4, -.015, "g"), (SALTO, .045, "g"), (4.4, .018, "g")])
    clics = sum(min(1, golpe(t, a, 5, 26)) for a in (-.05, .13, .31, .49, .67, .85, 1.05)); p["llave"] = 45 * clics + 210 * max(0, min(t, SALTO) - 1.15) + 1500 * max(0, min(t, CAE) - SALTO) + 160 * max(0, t - CAE); p["maquina"] = 25 * clics + 190 * max(0, t - 1) + 900 * max(0, min(t, 4.3) - 3.3)
    col = 5 * sin(t * 6) * (1 - tramo(t, 0, 1.2))               # (adelante, afuera, codo) en grados
    p["brazoI"] = [claves(t, [(0, 18 + 0), (DESPIERTA, -8, "g"), (1.9, 0), (2.26, -34), (2.74, 34), (3.0, 10), (3.5, 42), (SALTO + .1, -20), (CAE, -10), (CAE + .2, 6, "g")]) + col, claves(t, [(0, 5), (DESPIERTA, 26, "g"), (1.4, 14), (2.26, 24), (2.5, 14), (2.74, 26), (3.1, 12), (3.5, 14), (SALTO + .12, 82), (CAE, 70), (CAE + .12, 30), (4.5, 24)]), claves(t, [(0, -8), (DESPIERTA, -62, "g"), (1.6, -38), (3.0, -40), (3.5, -20), (SALTO + .12, -18), (CAE, -30), (4.5, -52)])]
    ola = 24 * sin((t - 4.42) * 21) * tramo(t, 4.40, 4.52); p["brazoD"] = [claves(t, [(0, 14), (DESPIERTA, -8, "g"), (1.9, 0), (2.26, 34), (2.74, -34), (3.0, 10), (3.5, 42), (SALTO + .1, -20), (CAE, -10), (4.4, -8)]) - col, claves(t, [(0, 4), (DESPIERTA, 26, "g"), (1.4, 14), (2.26, 24), (2.5, 14), (2.74, 26), (3.1, 12), (3.5, 14), (SALTO + .12, 82), (CAE, 70), (CAE + .10, 40), (4.42, 66)]), claves(t, [(0, -8), (DESPIERTA, -62, "g"), (1.6, -38), (3.0, -40), (3.5, -20), (SALTO + .12, -18), (CAE, -30), (4.42, 0)])]; p["ola"] = 96 * tramo(t, CAE + .04, 4.44) + ola
    p["pinza"] = claves(t, [(0, 0), (DESPIERTA, 24, "g"), (1.4, 8), (3.5, -8), (SALTO, 30, "g"), (4.4, 20)]) + 6 * sin(t * 19) * (1.0 < t < 1.7)
    p["alas"] = min(1.12, golpe(t, SALTO, 6, 8)); p["uve"] = tramo(t, CAE, CAE + .28); p["aleteo"] = (24 * sin((t - SALTO) * 40) * tramo(t, SALTO + .12, SALTO + .2) * (1 - tramo(t, CAE - .02, CAE + .15)) + 5 * sin((t - CAE) * 30) * exp(-max(0, t - CAE) * 4) * (t > CAE)); p["pies"] = ((izq, aI), (der, aD))
    return p

def posar(t):
    p = postura(t); A = {}; Y = M.Rotation(R(-p["yaw"]), 4, "Z"); raiz = M.Translation((p["x"], p["y"], p["z"])) @ Y; alto = .43 - p["baja"]
    A["torso"] = raiz @ M.Translation((0, 0, alto)) @ M.Rotation(R(p["roll"]), 4, "Y") @ M.Rotation(R(p["incl"]), 4, "X"); T = A["torso"]; cx, cz, cy = p["cab"]
    A["cabeza"] = T @ M.Translation((0, 0, robot.TORSO + .055)) @ M.Rotation(R(-cy), 4, "Z") @ M.Rotation(R(cz), 4, "Y") @ M.Rotation(R(cx), 4, "X"); C = A["cabeza"]; A["ojos"] = C @ M.Translation((.016 * sin(R(-cy * 1.6)), 0, .010 * sin(t * 2)))
    for l in (-1, 1): A[f"ceja{l}"] = C @ M.Translation((l * .150, -.352, .488 + p["cejaz"])) @ M.Rotation(R(-14), 4, "X") @ M.Rotation(R(p["ceja"] * l), 4, "Y")
    for l, a in ((-1, "I"), (1, "D")):
        f, ab, co = p["brazo" + a]; h = T @ M.Translation((l * robot.HOMBRO[0], 0, robot.HOMBRO[2])) @ M.Rotation(R(-ab * l), 4, "Y") @ M.Rotation(R(f), 4, "X"); A["hombro" + a] = h
        A["codo" + a] = h @ M.Translation((0, 0, -robot.BRAZO - .02)) @ M.Rotation(R(co), 4, "X") @ (M.Rotation(R(-p["ola"]), 4, "Y") if l > 0 else M()); m = A["mano" + a] = A["codo" + a] @ M.Translation((0, 0, -robot.ANTE - .03))
        for k in range(3): A[f"dedo{a}{k}"] = m @ M.Rotation(R(120 * k + 30), 4, "Z") @ M.Translation((.03, 0, 0)) @ M.Rotation(R(-p["pinza"]), 4, "Y") @ M.Translation((-.03, 0, 0))
        k, al = p["pies"][0 if l < 0 else 1]; yaw_pie = p["yaw"] if p["vuelo"] or t > SALTO else 34 + 0 * k if t < 1.92 else 34 + (6 - 34) * k if t < 3.3 else p["yaw"]
        if t < 1.05: yaw_pie = 40 - 6 * min(1, max(0, (t - .97) / .08))
        yp = M.Rotation(R(-yaw_pie), 4, "Z"); base = V((0, .12 - .34 * k, 0)); q = base + yp @ V((l * .205, 0, 0)); q.z = .15 * al + p["z"] * 1.0 + (-.0 if not p["vuelo"] else -.04 * min(1, p["vuelo"] * 5) + .04)
        b = A["bota" + a] = M.Translation(q) @ yp @ M.Rotation(R(-20 * al + (22 * min(1, p["vuelo"] * 4))), 4, "X"); cad = T @ V((l * .19, 0, .03)); tob = b @ V((0, .03, .17)); d = (tob - cad); g = V((0, 0, -1)).rotation_difference(d.normalized()).to_matrix().to_4x4(); A["cadera" + a] = M.Translation(cad) @ g; A["canilla" + a] = M.Translation(tob) @ g
        z = p["alas"]; bi = T @ M.Translation((l * .17, .275, .69)); A["bisagra" + a] = bi
        for j in range(7): cerrado, abierto = 176 - j * .8, (98 - 18 * p["uve"]) - j * (13.5 - 5 * p["uve"]) + p["aleteo"] * (.35 + .11 * j); an = cerrado + (abierto - cerrado) * z; A[f"pluma{a}{j}"] = bi @ M.Translation((0, .055 + .014 * j, 0)) @ M.Rotation(R(12 * z), 4, "X") @ M.Rotation(R(l * an), 4, "Y") @ M.Translation((0, 0, .02))
    A["llave"] = T @ M.Translation((0, .30, .36)) @ M.Rotation(R(p["llave"]), 4, "Y")
    for o, a, loc in piezas: o.matrix_world = A[a] @ loc
    for o, loc, v in control["ruedas"]: o.matrix_world = T @ loc @ M.Rotation(R(p["maquina"] * v), 4, "Y")
    for o in control["diafragma"]: robot.diafragma(o, p["ojo"])
    control["ojo"].default_value = 1.2 * p["luz"]; control["borde"].default_value = .9 * p["luz"]; control["filamento"].default_value = 60 * p["luz"] + .3; control["pecho"].data.energy = .5 + 1.6 * p["luz"]; control["pecho"].matrix_world = T @ M.Translation((.02, -.17, .60)); control["cara"].data.energy = 1.1 * p["luz"]; control["cara"].matrix_world = C @ M.Translation((0, 0, .72))
    for o, x, y, g, s, rueda in control["tornillos"]:          # los tornillos de la mesa saltan con cada pisotón
        z = giro = 0
        for a, f in ((2.26, .35), (2.74, .45), (CAE, 1.25)):
            e = t - a - .02 * s; v = f * (1.0 + .8 * s)
            if 0 < e < 2 * v / 9.8: z = v * e - 4.9 * e * e; giro = e * 14
            if e > 0: x += .02 * f * (s - .5) * min(1, e * 9.8 / 2 / v)
        o.matrix_world = M.Translation((x, y, z + (.008 if rueda else .031))) @ M.Rotation(g + giro * .4, 4, "Z") @ M.Rotation(giro, 4, "Y") @ M.Rotation(R(90), 4, "X" if rueda else "Y")
    # cámara: se acerca al despertar, retrocede con el salto y termina de frente
    c = control["cam"]; az = claves(t, [(0, -9), (1.2, -5), (2.8, 5), (3.6, 7), (5, -2)]); dist = claves(t, [(0, 5.6), (1.2, 5.3), (1.9, 5.45), (2.9, 5.6), (3.55, 5.3), (3.72, 6.8), (4.4, 6.75), (5, 6.45)]); al = claves(t, [(0, 1.25), (1.2, 1.55), (2.9, 1.15), (3.6, .85), (4.0, .95), (5, 1.25)]); mz = claves(t, [(0, 1.02), (1.2, 1.22), (2.0, 1.10), (3.5, 1.02), (3.85, 1.58), (4.35, 1.22), (5, 1.22)])
    sac = sum(f * exp(-(t - a) * 9) * sin((t - a) * 70) for a, f in ((2.26, .012), (2.74, .016), (CAE, .035)) if t > a); mira = V((.07 * tramo(t, 4.2, 4.6), p["y"] * .7, mz + sac)); pos = mira + V((sin(R(az)) * dist, -cos(R(az)) * dist, al - mz + .25)); c.matrix_world = M.Translation(pos) @ (mira - pos).to_track_quat("-Z", "Y").to_matrix().to_4x4(); c.data.dof.focus_distance = (C @ V((0, -.28, .3)) - pos).length
