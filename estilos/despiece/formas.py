"""Taller: convierte dibujos planos en piezas de metal con todas las aristas biseladas."""
import bpy, bmesh
import numpy as np
from math import cos, pi, sin


# ---------- distancias en 2D para dibujar contornos (negativo = dentro) ----------
def circulo(X, Y, x, y, r): return np.hypot(X - x, Y - y) - r
def capsula(X, Y, a, b, ra, rb=None):
    rb = ra if rb is None else rb; dx, dy = b[0] - a[0], b[1] - a[1]; u = np.clip(((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy + 1e-12), 0, 1)
    return np.hypot(X - a[0] - u * dx, Y - a[1] - u * dy) - (ra + (rb - ra) * u)
def une(*d, k=.09):
    """Unión con acuerdo redondeado de radio k."""
    r = d[0]
    for e in d[1:]: h = np.maximum(k - np.abs(r - e), 0) / k; r = np.minimum(r, e) - h * h * k * .25
    return r
def corta(a, *b):
    for e in b: a = np.maximum(a, -e)
    return a


def contornos(f, lado=2.3, n=420):
    """Líneas de nivel cero de f(X, Y), por cuadrados andantes. Devuelve bucles cerrados de puntos."""
    e = np.linspace(-lado, lado, n); X, Y = np.meshgrid(e, e, indexing="ij"); D = f(X, Y) + 1e-9; h = e[1] - e[0]; sig = D < 0; tramos = {}
    def cruce(i, j, eje):
        a, b = D[i, j], D[i + (eje == 0), j + (eje == 1)]; u = a / (a - b); return (e[i] + (h * u if eje == 0 else 0), e[j] + (h * u if eje == 1 else 0))
    tabla = {1: "WS", 2: "SE", 3: "WE", 4: "EN", 6: "SN", 7: "WN", 8: "NW", 9: "NS", 11: "NE", 12: "EW", 13: "ES", 14: "SW"}
    c = sig[:-1, :-1] * 1 + sig[1:, :-1] * 2 + sig[1:, 1:] * 4 + sig[:-1, 1:] * 8
    for i, j in zip(*np.nonzero((c > 0) & (c < 15))):
        lados = {"S": (i, j, 0), "N": (i, j + 1, 0), "W": (i, j, 1), "E": (i + 1, j, 1)}; k = c[i, j]
        for par in {5: ("WS", "EN"), 10: ("SE", "NW")}.get(k, (tabla.get(k),)): tramos[lados[par[0]]] = lados[par[1]]
    bucles = []
    while tramos:
        ini, sig_ = tramos.popitem(); b = [ini]
        while sig_ != ini and sig_ in tramos: b.append(sig_); sig_ = tramos.pop(sig_)
        p = np.array([cruce(*q) for q in b])
        if len(p) < 8: continue
        for _ in range(2): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
        bucles.append(p)
    return bucles


def objeto(nombre, malla, mat):
    o = bpy.data.objects.new(nombre, malla); bpy.context.scene.collection.objects.link(o)
    for m in (mat if isinstance(mat, (list, tuple)) else [mat]): malla.materials.append(m)
    return o


def suaviza(malla, angulo=32):
    malla.shade_smooth(); malla.set_sharp_from_angle(angle=angulo * pi / 180)


def chapa(nombre, bucles, z, alto, mat, bisel=.012, pasos=2):
    """Extruye unos contornos (el de fuera y sus agujeros) entre z y z+alto, con bisel arriba y abajo."""
    c = bpy.data.curves.new(nombre, "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = max(alto / 2 - bisel, .0005); c.bevel_depth = bisel; c.bevel_resolution = pasos; c.offset = -bisel
    for b in bucles:
        s = c.splines.new("POLY"); s.points.add(len(b) - 1); s.points.foreach_set("co", np.c_[b, np.zeros(len(b)), np.ones(len(b))].ravel()); s.use_cyclic_u = True
    o = bpy.data.objects.new(nombre, c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get()
    m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.curves.remove(c); m.name = nombre
    v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get("co", v); v = v.reshape(-1, 3); v[:, 2] += z + alto / 2; m.vertices.foreach_set("co", v.ravel()); suaviza(m); return objeto(nombre, m, mat)


def anillo(r, n=160, x=0, y=0): a = np.linspace(0, 2 * pi, n, endpoint=False); return np.c_[x + r * np.cos(a), y + r * np.sin(a)]


def torno(nombre, perfil, mat, n=160, x=0, y=0, cerrado=True, bisel=.012):
    """Gira un perfil [(r, z), ...] alrededor del eje y bisela las esquinas."""
    p = np.array(perfil, float); q = []; m = len(p)
    for i in range(m):
        a, b, c = p[i - 1], p[i], p[(i + 1) % m]
        if not cerrado and i in (0, m - 1): q.append(b); continue
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); d = min(bisel, lu * .4, lv * .4)
        if abs(np.dot(u, v) / (lu * lv)) > .97: q.append(b); continue
        s, e = b + u / lu * d, b + v / lv * d; q += [s, (s + e) / 4 + b / 2, e]
    q = np.array(q); k = len(q); a = np.linspace(0, 2 * pi, n, endpoint=False)
    V = np.stack([x + q[None, :, 0] * np.cos(a)[:, None], y + q[None, :, 0] * np.sin(a)[:, None], np.repeat(q[None, :, 1], n, 0)], -1).reshape(-1, 3)
    F = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k if cerrado else k - 1)]
    me = bpy.data.meshes.new(nombre); me.from_pydata(V.tolist(), [], F); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    suaviza(me); return objeto(nombre, me, mat)


def dientes(N, m):
    """Contorno de una rueda de N dientes y módulo m. El diente 0 apunta hacia +X."""
    r = m * N / 2; p = []
    for i in range(N):
        for u, rr in ((-.5, -1.2), (-.33, -1.2), (-.255, -.55), (-.225, 0), (-.16, .5), (-.075, .85), (0, .95), (.075, .85), (.16, .5), (.225, 0), (.255, -.55), (.33, -1.2)):
            a = (i + u) * 2 * pi / N; p.append(((r + rr * m) * cos(a), (r + rr * m) * sin(a)))
    return np.array(p)


def rueda(nombre, N, m, z, alto, mat, brazos=5, eje=.05, llanta=.1, curva=.0, bisel=.006):
    """Rueda dentada con brazos calados."""
    r = m * N / 2; dentro = r - m * 1.3 - llanta
    def hueco(X, Y):
        R = np.hypot(X, Y); A = np.arctan2(Y, X) + curva * R / r; paso = 2 * pi / brazos; a = (A + paso / 2) % paso - paso / 2; brazo = np.abs(a * R) - (.03 + .02 * (1 - R / r))
        return np.maximum(np.maximum(R - dentro, eje + .055 - R), -brazo)
    return chapa(nombre, [dientes(N, m)] + (contornos(hueco, r, 300) if brazos else []), z, alto, mat, bisel)


def junta(nombre, objs):
    """Une varias piezas en una sola malla (conserva sus materiales)."""
    b = bmesh.new(); mats = []
    for o in objs:
        for m in o.data.materials:
            if m not in mats: mats.append(m)
    for o in objs:
        idx = [mats.index(m) for m in o.data.materials]; me = o.data.copy(); me.transform(o.matrix_basis)
        k = np.empty(len(me.polygons), int); me.polygons.foreach_get("material_index", k); me.polygons.foreach_set("material_index", np.array(idx)[k]); b.from_mesh(me); bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(nombre); b.to_mesh(me); b.free()
    for o in objs: bpy.data.objects.remove(o)
    return objeto(nombre, me, mats)


def tubo(nombre, pts, radio, mat, plano=1., lados=8, cerrado=False):
    """Hilo o fleje a lo largo de unos puntos; «plano» aplasta la sección."""
    p = np.asarray(pts, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); z = np.array([0, 0, 1.]); l = np.cross(t, z); l /= np.maximum(np.linalg.norm(l, axis=1, keepdims=True), 1e-6); n = np.cross(l, t)
    a = np.linspace(0, 2 * pi, lados, endpoint=False); r = np.broadcast_to(radio, (len(p),)); V = p[:, None] + (l[:, None] * (np.cos(a) * plano)[None, :, None] + n[:, None] * np.sin(a)[None, :, None]) * r[:, None, None]
    k = lados; F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(p) - 1) for j in range(k)] + [tuple(range(k))[::-1], tuple((len(p) - 1) * k + j for j in range(k))]
    me = bpy.data.meshes.new(nombre); me.from_pydata(V.reshape(-1, 3).tolist(), [], F); suaviza(me, 50); return objeto(nombre, me, mat)
