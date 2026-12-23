"""Taller de mallas y materiales: piezas por secciones, remaches, engranajes y chapa pintada que se desgasta por los cantos."""
import bpy, bmesh, random
import numpy as np
from math import pi, sin, cos, hypot
from mathutils import Vector, noise

def objeto(nombre, v, f, mat, uv=None, liso=34, mats=None):
    m = bpy.data.meshes.new(nombre); m.from_pydata([tuple(p) for p in v], [], f)
    if uv:
        c = m.uv_layers.new(name="UVMap").data
        for p, u in zip(m.polygons, uv):
            for l, q in zip(p.loop_indices, u): c[l].uv = q
    for x in ([mat] if not isinstance(mat, list) else mat): m.materials.append(x)
    if mats: m.polygons.foreach_set("material_index", mats)
    m.update(); o = bpy.data.objects.new(nombre, m); bpy.context.collection.objects.link(o); acaba(o, liso); return o

def acaba(o, liso=34):                          # suaviza por ángulo y anota qué vértices son canto (ahí salta la pintura)
    m = o.data; b = bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces); g = np.zeros(len(b.verts), np.float32)
    for e in b.edges:
        a = e.calc_face_angle(0) if len(e.link_faces) == 2 else .9; e.smooth = a < liso * pi / 180
        for v in e.verts: g[v.index] = max(g[v.index], min(a / .8, 1))
    for f in b.faces: f.smooth = True
    b.to_mesh(m); b.free(); at = m.attributes.get("canto") or m.attributes.new("canto", "FLOAT", "POINT"); at.data.foreach_set("value", g)

def anillo(n, e):                               # superelipse repartida por longitud; u=.5 es el frente (-Y)
    a = np.linspace(-pi, pi, 2001); q = lambda s: np.sign(s) * np.abs(s) ** (2 / e); x, y = q(np.sin(a)), -q(np.cos(a)); d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))]); u = np.linspace(0, d[-1], n + 1)
    return np.interp(u, d, x), np.interp(u, d, y)

def pieza(nombre, secs, mat, e=2, n=96, tapas=True, abolla=0, vuv=None):
    """secs: (z, rx, ry[, cx, cy]) de abajo arriba. Las secciones muy juntas hacen de bisel."""
    x, y = anillo(n, e); V, F, U = [], [], []; zs = [s[0] for s in secs]; L = np.concatenate([[0], np.cumsum([max(1e-5, hypot(secs[i + 1][0] - secs[i][0], secs[i + 1][1] - secs[i][1])) for i in range(len(secs) - 1)])]); L = L / L[-1]
    if vuv: L = np.array([(z - vuv[0]) / (vuv[1] - vuv[0]) for z in zs])
    for s in secs:
        z, rx, ry = s[:3]; cx, cy = s[3:5] if len(s) > 3 else (0, 0)
        for i in range(n):
            p = Vector((cx + x[i] * rx, cy + y[i] * ry, z))
            if abolla: k = noise.noise(p * 5 + Vector((len(nombre), 3, 1))) * abolla; p.x *= 1 + k; p.y *= 1 + k
            V.append(p)
    for j in range(len(secs) - 1):
        for i in range(n): k = (i + 1) % n; F.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i)); U.append(((i / n, L[j]), ((i + 1) / n, L[j]), ((i + 1) / n, L[j + 1]), (i / n, L[j + 1])))
    if tapas:
        for j in (0, len(secs) - 1): F.append(tuple(range(j * n, j * n + n))[::-1 if j == 0 else 1]); U.append(tuple((.01, .99 if j else .01) for _ in range(n)))
    return objeto(nombre, V, F, mat, U)

def redondea(secs, r=.02, k=3):                 # bisela la primera y la última sección
    def esquina(s, d): return [(s[0] + d * (r - r * cos(a)), s[1] - r + r * sin(a), s[2] - r + r * sin(a), *s[3:]) for a in np.linspace(0, pi / 2, k + 2)]
    return esquina(secs[0], 1) + list(secs[1:-1]) + esquina(secs[-1], -1)[::-1]

def rejilla(secs, pasos=6):                     # interpola secciones con curva suave
    P = np.array([list(s) + [0, 0][: 5 - len(s)] for s in secs], float); out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for q in range(pasos): t = q / pasos; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(P[-1])]

def lamina(nombre, puntos, grosor, mat, w=None, h=None):   # silueta plana (x, z) con grosor en y y canto biselado
    n = len(puntos); b = min(grosor * .4, .006); c = np.mean(puntos, 0); V = []
    for y, k in ((-grosor / 2, b), (-grosor / 2 + b, 0), (grosor / 2 - b, 0), (grosor / 2, b)):
        for p in puntos: d = np.array(p) - c; q = np.array(p) - d / max(np.linalg.norm(d), 1e-6) * k; V.append((q[0], y, q[1]))
    F = [tuple(range(n)), tuple(range(3 * n, 4 * n))[::-1]] + [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(3) for i in range(n)]
    P = np.array(puntos); w = w or np.ptp(P[:, 0]); h = h or P[:, 1].max(); U = [tuple((V[i][0] / w + .5, V[i][2] / h) for i in f) for f in F]; o = objeto(nombre, V, F, mat, U); c = np.zeros(4 * n, np.float32); c[n:3 * n] = .5; o.data.attributes["canto"].data.foreach_set("value", c); return o     # solo se gasta el filo

def engranaje(r, dientes, g, mat, radios=5):
    out = []
    for i in range(dientes):
        for k, q in ((-.30, .86), (-.18, 1), (.18, 1), (.30, .86)): a = (i + k) / dientes * 2 * pi; out.append((r * q * cos(a), r * q * sin(a)))
    n = len(out); V, F = [], []; inn = [(r * .66 * cos(i / n * 2 * pi - .3 / dientes * 2 * pi), r * .66 * sin(i / n * 2 * pi - .3 / dientes * 2 * pi)) for i in range(n)]
    for y in (-g / 2, g / 2): V += [(x, y, z) for x, z in out] + [(x, y, z) for x, z in inn]
    for i in range(n): k = (i + 1) % n; F += [(i, k, n + k, n + i), (2 * n + i, 3 * n + i, 3 * n + k, 2 * n + k), (i, 2 * n + i, 2 * n + k, k), (n + i, n + k, 3 * n + k, 3 * n + i)]
    for j in range(radios):
        a = j / radios * 2 * pi; u, w = (cos(a), sin(a)), (-sin(a) * r * .09, cos(a) * r * .09); b = len(V)
        for y in (-g * .35, g * .35): V += [(w[0], y, w[1]), (u[0] * r * .7 + w[0], y, u[1] * r * .7 + w[1]), (u[0] * r * .7 - w[0], y, u[1] * r * .7 - w[1]), (-w[0], y, -w[1])]
        F += [(b, b + 1, b + 2, b + 3), (b + 7, b + 6, b + 5, b + 4), (b, b + 4, b + 5, b + 1), (b + 3, b + 2, b + 6, b + 7)]
    b = len(V); m = 24
    for y in (-g * .8, g * .8): V += [(r * .2 * cos(i / m * 2 * pi), y, r * .2 * sin(i / m * 2 * pi)) for i in range(m)]
    F += [tuple(range(b, b + m)), tuple(range(b + m, b + 2 * m))[::-1]] + [(b + i, b + m + i, b + m + (i + 1) % m, b + (i + 1) % m) for i in range(m)]
    return objeto("engranaje", V, F, mat)

def remaches(nombre, puntos, r, mat):           # puntos: (posición, normal)
    V, F = [], []
    for p, n in puntos:
        q = Vector((0, 0, 1)).rotation_difference(Vector(n)); b = len(V)
        for a, h in ((1, -.2), (1, .15), (.86, .42), (.5, .62)): V += [Vector(p) + q @ Vector((r * a * cos(i / 12 * 2 * pi), r * a * sin(i / 12 * 2 * pi), r * h)) for i in range(12)]
        V.append(Vector(p) + q @ Vector((0, 0, r * .68))); F += [(b + j * 12 + i, b + j * 12 + (i + 1) % 12, b + (j + 1) * 12 + (i + 1) % 12, b + (j + 1) * 12 + i) for j in range(3) for i in range(12)] + [(b + 36 + i, b + 36 + (i + 1) % 12, b + 48) for i in range(12)]
    return objeto(nombre, V, F, mat)

def toro(nombre, R, r, mat, n=64, m=14):        # aro mirando a -Y
    V = [((R + r * cos(b)) * cos(a), r * sin(b), (R + r * cos(b)) * sin(a)) for a in (i / n * 2 * pi for i in range(n)) for b in (j / m * 2 * pi for j in range(m))]
    return objeto(nombre, V, [(i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n) for j in range(m)], mat)

# ---------- Materiales ----------
class Nodos:
    def __init__(s, nombre):
        s.m = bpy.data.materials.new(nombre); s.m.use_nodes = True; s.t = s.m.node_tree; s.p = s.t.nodes["Principled BSDF"]
    def n(s, tipo, ent=None, **k):
        o = s.t.nodes.new("ShaderNode" + tipo)
        for a, b in k.items(): setattr(o, a, b)
        for a, b in (ent or {}).items(): s.une(b, o.inputs[a])
        return o
    def une(s, a, b):
        if isinstance(a, bpy.types.Node): a = a.outputs[0]
        if isinstance(a, bpy.types.NodeSocket): s.t.links.new(a, b)
        else: b.default_value = a
    def mat(s, op, a, b=0, c=0): return s.n("Math", {0: a, 1: b, 2: c}, operation=op).outputs[0]
    def rampa(s, x, a, b): return s.n("MapRange", {"Value": x, "From Min": a, "From Max": b}, interpolation_type="SMOOTHSTEP").outputs[0]
    def mezcla(s, k, a, b): q = s.n("Mix", data_type="RGBA"); s.une(k, q.inputs[0]); s.une(a, q.inputs[6]); s.une(b, q.inputs[7]); return q.outputs[2]
    def ruido(s, coord, esc, det=6, rug=.6): return s.n("TexNoise", {"Vector": coord, "Scale": esc, "Detail": det, "Roughness": rug}).outputs[0]
    def fija(s, **k):
        for a, b in k.items(): s.une(b, s.p.inputs[a.replace("_", " ")])

def pintada(nombre, imagen=None, color=(.5, .5, .5, 1), gasto=.5, semilla=0):
    """Chapa litografiada: tinta satinada + barniz; en cantos y roces asoma el metal, y alrededor un halo de óxido."""
    s = Nodos(nombre); co = s.n("TexCoord").outputs["Object"]; co = s.n("Mapping", {"Vector": co, "Location": (semilla * 3.1, semilla, 0)}).outputs[0]
    col = s.n("TexImage", image=imagen).outputs[0] if imagen else color; canto = s.n("Attribute", attribute_name="canto").outputs["Fac"]
    a = s.ruido(co, 7, 8, .68); b = s.ruido(s.n("Mapping", {"Vector": co, "Scale": (60, 60, 5)}).outputs[0], 1, 3); mapa = s.mat("ADD", s.mat("MULTIPLY_ADD", canto, .23, a), s.mat("MULTIPLY", b, .10)); u = .80 - .11 * gasto
    pelado = s.rampa(mapa, u, u + .012); halo = s.rampa(mapa, u - .055, u + .01); mugre = s.rampa(s.ruido(co, 3.3, 5), .35, .75)
    base = s.mezcla(s.mat("MULTIPLY", mugre, .32), col, (.16, .075, .03, 1)); base = s.mezcla(s.mat("MULTIPLY", halo, .75), base, (.12, .035, .012, 1)); metal = s.mezcla(s.ruido(co, 24, 4), (.62, .57, .50, 1), (.20, .10, .05, 1)); base = s.mezcla(pelado, base, metal)
    s.fija(Base_Color=base, Metallic=s.mat("MULTIPLY_ADD", pelado, .82, .14), Roughness=s.mat("MULTIPLY_ADD", s.ruido(co, 13, 5), .30, .17), Coat_Weight=s.mat("SUBTRACT", .55, s.mat("MULTIPLY", halo, .5)), Coat_Roughness=.12)
    s.une(s.n("Bump", {"Height": s.mat("ADD", s.mat("MULTIPLY", pelado, -1), s.mat("MULTIPLY", s.ruido(co, 45, 3), .22)), "Strength": .35, "Distance": .004}).outputs[0], s.p.inputs["Normal"]); return s.m

def metal(nombre, claro, oscuro, rug=.28):
    s = Nodos(nombre); co = s.n("TexCoord").outputs["Object"]; a = s.ruido(co, 9, 7, .65); canto = s.n("Attribute", attribute_name="canto").outputs["Fac"]; k = s.mat("ADD", s.rampa(a, .36, .68), s.mat("MULTIPLY", canto, -.6), 0)
    s.fija(Base_Color=s.mezcla(s.rampa(k, 0, 1), claro, oscuro), Metallic=1, Roughness=s.mat("MULTIPLY_ADD", a, .5, rug - .18)); s.une(s.n("Bump", {"Height": s.ruido(co, 60, 4), "Strength": .12, "Distance": .003}).outputs[0], s.p.inputs["Normal"]); return s.m

def simple(nombre, color, rug=.5, **k):
    s = Nodos(nombre); s.fija(Base_Color=(*color, 1), Roughness=rug, **k); return s.m

def luz(nombre, color, fuerza):                 # emisión que se puede animar: devuelve material y enchufe de fuerza
    s = Nodos(nombre); s.fija(Base_Color=(.02, .02, .02, 1), Emission_Color=(*color, 1), Emission_Strength=fuerza); return s.m, s.p.inputs["Emission Strength"]

def cristal(nombre, tinte=(1, 1, 1), brillo=.9):       # cristal barato: transparente con reflejo de canto
    s = Nodos(nombre); f = s.n("Fresnel", {"IOR": 1.5}).outputs[0]; g = s.n("BsdfGlossy", {"Color": (brillo, brillo, brillo, 1), "Roughness": .02}); tr = s.n("BsdfTransparent", {"Color": (*tinte, 1)}); x = s.n("MixShader", {0: f}); s.t.links.new(tr.outputs[0], x.inputs[1]); s.t.links.new(g.outputs[0], x.inputs[2]); s.t.links.new(x.outputs[0], s.t.nodes["Material Output"].inputs[0]); return s.m

def madera(nombre, claro, oscuro, esc=1):
    s = Nodos(nombre); co = s.n("TexCoord").outputs["Object"]; az = s.n("ObjectInfo").outputs["Random"]; p = s.n("VectorMath", {0: s.n("Mapping", {"Vector": co, "Scale": (1.1 * esc, 14 * esc, 14 * esc)}).outputs[0], 1: s.n("CombineXYZ", {0: s.mat("MULTIPLY", az, 40), 1: s.mat("MULTIPLY", az, 17)}).outputs[0]}, operation="ADD").outputs[0]
    v = s.ruido(p, 1.0, 8, .62); f = s.ruido(p, 5.0, 4, .7); c = s.mezcla(s.rampa(v, .30, .72), oscuro, claro); c = s.mezcla(s.mat("MULTIPLY", s.rampa(f, .50, .72), .55), c, (oscuro[0] * .4, oscuro[1] * .4, oscuro[2] * .4, 1)); c = s.mezcla(s.mat("MULTIPLY", az, .35), c, oscuro)
    s.fija(Base_Color=c, Roughness=s.mat("MULTIPLY_ADD", f, .35, .32)); s.une(s.n("Bump", {"Height": s.mat("ADD", v, f), "Strength": .35, "Distance": .006}).outputs[0], s.p.inputs["Normal"]); return s.m
