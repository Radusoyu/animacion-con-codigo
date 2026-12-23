"""Cocina en miniatura: encimera de listones, pared con azulejos, balda con cacharros y cosas por medio."""
import numpy as np
from ajustes import COLORES as C
from functools import partial
import barro
from barro import bola, churro, tabla, torno, tubo
material = partial(barro.material, fondo=True)

def montar():
    r = np.random.default_rng(5); madera = material("madera", C["madera"], madera=True, rugoso=.55, brillo=.1); oscura = material("madera oscura", "#7a4a2a", madera=True, rugoso=.6, brillo=.1)
    pared = material("pared", C["pared"], "#1f635f", .6, huellas=.9, rugoso=.7, piel=0, brillo=.03); loza = [material(f"loza{i}", c, vetas=.3, huellas=.6, rugoso=.3, brillo=.6, piel=.05) for i, c in enumerate((C["azulejo"], "#dfd0ac", "#5fa39a"))]
    for i in range(7): tabla("listón", (14, .92, .5), madera, (r.uniform(-.8, .8), -3.6 + i * .95, -.26), (r.uniform(-.006, .006), 0, r.uniform(-.004, .004)), .035, .012)
    tabla("pared", (16, .4, 14), pared, (0, 3.75, 6), canto=.05, blando=.05)
    for f in range(4):
        for c in range(-5, 6): tabla("azulejo", (.93, .16, .93), loza[2 if (f + c) % 5 == 0 else int(r.integers(0, 2))], (c * .98 + r.uniform(-.015, .015), 3.5, .5 + f * .98), (r.uniform(-.02, .02), r.uniform(-.025, .025), r.uniform(-.02, .02)), .06, .015)
    tabla("balda", (9, 1.0, .2), oscura, (0, 3.0, 5.35), (0, .012, 0), .04, .02)
    mat = {k: material("bote " + k, C[k], huellas=.9, brillo=.35) for k in ("mostaza", "tomate", "verde", "azulejo", "jersey")}; barro = material("barro cocido", "#b5562f", "#8c3c20", .6, rugoso=.6)
    bote = [(0, 0), (.34, 0), (.4, .08), (.4, .7), (.33, .84), (.33, .92), (.38, .95), (.36, 1.05), (.1, 1.08), (.1, 1.18), (0, 1.2)]
    for x, k, e in ((-2.25, "tomate", 1.0), (-1.4, "mostaza", .82), (1.25, "azulejo", .95), (2.35, "verde", 1.08)): b = torno("bote", bote, mat[k], (x, 2.95, 5.45)); b.o.scale = (e, e, e)
    torno("olla", [(0, 0), (.5, .02), (.62, .25), (.58, .55), (.48, .66), (.55, .74), (.5, .7), (.42, .6), (0, .2)], barro, (.1, 2.95, 5.45))
    # ristra de ajos y guindillas colgadas de la balda
    ajo = material("ajo", "#efe3cf", "#b98fa3", .8, surcos=.8, piel=.3); guindilla = material("guindilla", C["tomate"], brillo=.6)
    for i in range(6): bola("ajo", ajo, None, 4, (.2, .18, .2), (-2.05 + .17 * (-1) ** i, 2.75 - .05 * i, 4.95 - i * .27), blando=.08)
    for i in range(9): t = tubo("guindilla", guindilla, None, 20, 14); x, z = 2.0 + .13 * (-1) ** i, 4.95 - i * .2; churro(t, [(x, 2.7, z), (x + .1 * (-1) ** i, 2.6, z - .22), (x + .22 * (-1) ** i, 2.6, z - .42)], [.075, .07, .02])
    cuerda = material("cuerda", "#c9a46a", rugoso=.8)
    for x, y, largo in ((-2.05, 2.78, 1.75), (2.0, 2.72, 1.9)): churro(tubo("cuerda", cuerda, None, 24, 10), [(x, y, 5.3), (x + .04, y, 5.3 - largo / 2), (x, y, 5.3 - largo)], [.035, .04, .03], puntas=0)
    # en la encimera
    huevo = material("huevo", "#e9b98e", "#d79a6c", .5, huellas=.5, piel=.25, rugoso=.4); papa = material("patata cruda", "#b98a52", "#8a6236", .8)
    for x, y, g in ((2.0, -.55, .3), (2.32, -.15, 1.4)): bola("huevo", huevo, None, 5, (.21, .21, .27), (x, y, .2), (1.45, .2, g), .015)
    for x, y, e in ((-2.35, .75, 1.15), (-1.75, 1.15, .95), (-2.6, 1.35, 1.0)): bola("patata", papa, None, 5, (.4 * e, .3 * e, .28 * e), (x, y, .26 * e), (0, .1, x), .09)
    torno("cuenco", [(0, .02), (.3, .02), (.34, .1), (.62, .42), (.66, .5), (.6, .48), (.36, .16), (0, .12)], mat["azulejo"], (2.05, .95, 0)); bola("batido", material("huevo batido", C["mostaza"], brillo=.8, huellas=.1, rugoso=.2), None, 5, (.52, .52, .05), (2.05, .95, .4))
    torno("salero", [(0, 0), (.17, 0), (.2, .05), (.15, .34), (.17, .38), (.12, .47), (0, .5)], mat["verde"], (-1.95, -.75, 0))
    for i in range(16): a = r.uniform(0, 6.3); bola("miga", madera if i % 3 else ajo, None, 2, (.03,) * 3, (r.uniform(-2.4, 2.4), r.uniform(-2.4, -.9), .02))
