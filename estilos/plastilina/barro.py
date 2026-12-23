"""La plastilina: formas que se aplastan y el material (huellas, vetas, marcas de herramienta)."""
import bpy, numpy as np
from mathutils import Matrix, Vector

def lineal(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def paso(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def campana(x, s): return np.exp(-np.square(x / s) / 2)

_rng = np.random.default_rng(11); _K = _rng.normal(size=(14, 3)); _K *= (np.linspace(1.3, 5.5, 14) / np.linalg.norm(_K, axis=1))[:, None]; _F = _rng.uniform(0, 6.28, 14)
def bultos(p, pose=0, escala=1.0):
    """Relieve blando de amasar con los dedos. Con cada pose cambia un poco, como cuando el animador vuelve a tocar la figura."""
    s = np.zeros(len(p)); vivo = np.random.default_rng(1000 + pose).normal(size=14) * .28
    for k, f, v in zip(_K, _F, vivo): s += np.sin((p * escala) @ k + f + v) / 14 ** .5
    return s

class Pella:
    """Una pieza de plastilina: malla cerrada cuyos puntos se recolocan en cada pose."""
    def __init__(self, nombre, reposo, caras, material, padre=None, sellos=()):
        self.r = np.asarray(reposo, float); m = bpy.data.meshes.new(nombre); m.from_pydata(self.r.tolist(), [], caras.tolist() if hasattr(caras, "tolist") else caras); m.shade_smooth()
        m.attributes.new("reposo", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", self.r.astype(np.float32).ravel())
        for s in ("rubor", "boca", *sellos): m.attributes.new(s, "FLOAT", "POINT")
        m.materials.append(material); self.o = bpy.data.objects.new(nombre, m); bpy.context.collection.objects.link(self.o); self.o.parent = padre
    def forma(self, p, **sellos):
        m = self.o.data; m.vertices.foreach_set("co", np.asarray(p, np.float32).ravel())
        for k, v in sellos.items(): m.attributes[k].data.foreach_set("value", np.asarray(v, np.float32))
        m.update()
    def ver(self, si): self.o.hide_render = not si

_esferas = {}
def esfera(n):
    if n not in _esferas:
        import bmesh
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=1); b.verts.ensure_lookup_table()
        _esferas[n] = (np.array([v.co[:] for v in b.verts]), np.array([[v.index for v in f.verts] for f in b.faces])); b.free()
    return _esferas[n]
def bola(nombre, material, padre=None, detalle=5, escala=(1, 1, 1), sitio=(0, 0, 0), giro=(0, 0, 0), blando=.03, cuadra=1.0):
    v, c = esfera(detalle); v = np.sign(v) * np.abs(v) ** cuadra; p = v * (1 + blando * bultos(v * 1.7 + np.array(sitio) * 3))[:, None]; b = Pella(nombre, p * escala, c, material, padre); b.forma(p * escala); b.o.location = sitio; b.o.rotation_euler = giro; return b

def tubo(nombre, material, padre=None, largo=36, vuelta=22):
    """Churro de plastilina. Se le da forma con `churro`."""
    s, a = np.meshgrid(np.linspace(0, 1, largo), np.arange(vuelta) / vuelta * 2 * np.pi, indexing="ij"); r = np.stack([np.cos(a) * .2, np.sin(a) * .2, s * 1.6], -1).reshape(-1, 3)
    i = np.arange(largo * vuelta).reshape(largo, vuelta); q = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)
    p = Pella(nombre, r, [*q.tolist(), i[0][::-1].tolist(), i[-1].tolist()], material, padre); p.largo, p.vuelta = largo, vuelta; return p
def camino(puntos, n):
    p = np.asarray(puntos, float); m = len(p) - 1; s = np.linspace(0, m, n); i = np.minimum(m - 1, s.astype(int)); f = (s - i)[:, None]; e = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); a, b, c, d = e[i], e[i + 1], e[i + 2], e[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def churro(t, puntos, radios, pose=0, aplasta=1.0, frente=(0, -1, 0), blando=.05, puntas=.12):
    c = camino(puntos, t.largo); s = np.linspace(0, 1, t.largo); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
    l = np.cross(d, frente); l /= np.linalg.norm(l, axis=1)[:, None] + 1e-6; n = np.cross(l, d); r = np.interp(s, np.linspace(0, 1, len(radios)), radios)
    if puntas: r = r * np.sqrt(np.clip(1 - np.clip(1 - np.minimum(s, 1 - s) / puntas, 0, 1) ** 2, .003, 1))
    a = np.arange(t.vuelta) / t.vuelta * 2 * np.pi; p = c[:, None] + r[:, None, None] * (l[:, None] * np.cos(a)[None, :, None] + n[:, None] * np.sin(a)[None, :, None] * aplasta); q = p.reshape(-1, 3)
    centro = np.repeat(c, t.vuelta, 0); t.forma(centro + (q - centro) * (1 + blando * bultos(t.r * 3.2, pose))[:, None])

def torno(nombre, perfil, material, sitio=(0, 0, 0), n=56, blando=.012, giro=(0, 0, 0)):
    """Cacharro girado: perfil de (radio, altura)."""
    q = camino([(r, 0, z) for r, z in perfil], len(perfil) * 6); a = np.arange(n) / n * 2 * np.pi; p = np.stack([q[:, :1] * np.cos(a), q[:, :1] * np.sin(a), np.repeat(q[:, 2:], n, 1)], -1).reshape(-1, 3); p *= (1 + blando * bultos(p * 2.2 + np.array(sitio)))[:, None]
    i = np.arange(len(q) * n).reshape(len(q), n); c = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4); b = Pella(nombre, p, c, material); b.forma(p); b.o.location = sitio; b.o.rotation_euler = giro; return b
def tabla(nombre, medidas, material, sitio, giro=(0, 0, 0), canto=.04, blando=.012, cortes=14):
    """Tabla o azulejo cortado a mano: caja de cantos blandos y algo torcida."""
    v, c = esfera(4); s = np.sign(v) * np.abs(v) ** .001; k = np.max(np.abs(v), 1)[:, None]; u = v / k; m = np.array(medidas) / 2; p = np.clip(u * m, -(m - canto), m - canto); f = u * m - p; f = v * canto; p = p + f
    p = p + bultos(p * 1.6 + np.array(sitio))[:, None] * blando * np.sign(p); b = Pella(nombre, p, c, material); b.forma(p); b.o.location = sitio; b.o.rotation_euler = giro; return b

# ───────── Material ─────────
def material(nombre, color, otro=None, vetas=.35, huellas=1.0, rugoso=.5, piel=.16, surcos=0.0, madera=False, marmol=None, tintes=False, brillo=.18, relieve=1.0, fondo=False):
    """Plastilina: color mal mezclado, huellas dactilares, marcas de herramienta y algo de luz por dentro."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]
    def nodo(t, ent=None, **v):
        n = N.new(t)
        for k, x in v.items():
            if k in n.inputs: n.inputs[k].default_value = x
            else: setattr(n, k, x)
        if ent: L.new(ent, n.inputs["Vector"] if "Vector" in n.inputs else n.inputs[0])
        return n
    def cuenta(op, a, c, d=None):
        n = nodo("ShaderNodeMath", operation=op)
        for i, x in enumerate((a, c, d)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L.new(x, n.inputs[i])
        return n.outputs[0]
    def rango(x, a, c, d=0.0, e=1.0):
        n = nodo("ShaderNodeMapRange"); L.new(x, n.inputs[0]); n.interpolation_type = "SMOOTHSTEP"
        for i, v in enumerate((a, c, d, e)): n.inputs[i + 1].default_value = v
        return n.outputs[0]
    def mezcla(f, a, c):
        n = nodo("ShaderNodeMix", data_type="RGBA")
        if isinstance(f, (int, float)): n.inputs[0].default_value = f
        else: L.new(f, n.inputs[0])
        for i, x in ((6, a), (7, c)):
            if isinstance(x, (tuple, list, np.ndarray)): n.inputs[i].default_value = (*x[:3], 1)
            else: L.new(x, n.inputs[i])
        return n.outputs[2]
    rep = nodo("ShaderNodeAttribute", attribute_name="reposo"); sitio = nodo("ShaderNodeObjectInfo"); mueve = nodo("ShaderNodeVectorMath", rep.outputs["Vector"], operation="ADD"); lejos = nodo("ShaderNodeVectorMath", operation="SCALE"); lejos.inputs[0].default_value = (17, 31, 23); L.new(sitio.outputs["Random"], lejos.inputs["Scale"]); L.new(lejos.outputs[0], mueve.inputs[1]); v = mueve.outputs[0]
    hervor = nodo("ShaderNodeValue"); hervor.name = "hervor"; w = hervor.outputs[0]
    def ruido(escala, detalle=2.0, vec=v, estira=None, torcido=0.0):
        if estira: mp = nodo("ShaderNodeMapping", vec); mp.inputs["Scale"].default_value = estira; vec = mp.outputs[0]
        n = nodo("ShaderNodeTexNoise", vec, noise_dimensions="3D" if fondo else "4D", Scale=escala, Detail=detalle, Distortion=torcido)
        if not fondo: L.new(w, n.inputs["W"])
        return n.outputs[0]
    c1 = lineal(color); c2 = lineal(otro) if otro else c1 * np.array([.72, .66, .7])
    if madera:
        veta = ruido(1.6, 5, estira=(.35, 5.5, 5.5), torcido=.6); fina = ruido(5, 3, estira=(.3, 22, 22)); col = mezcla(rango(veta, .35, .68), c1, c1 * .5); col = mezcla(rango(fina, .45, .75, 0, .5), col, c1 * .3); alto = cuenta("ADD", cuenta("MULTIPLY", fina, .5), cuenta("MULTIPLY", veta, .5)); fuerza, dist = .5, .03
    elif fondo:   # decorado desenfocado: versión barata, sin huellas
        col = mezcla(cuenta("MULTIPLY", rango(ruido(1.1, 2, torcido=1.5), .45, .7), vetas), c1, c2); alto = cuenta("ADD", ruido(2.4, 2), cuenta("MULTIPLY", ruido(16, 1), .16)); fuerza, dist = .85, .1
    else:
        # vetas de otro color sin acabar de amasar
        col = mezcla(cuenta("MULTIPLY", rango(ruido(1.1, 3, estira=(1, 1, 2.6), torcido=2.2), .5, .68), vetas), c1, c2); col = mezcla(cuenta("MULTIPLY", rango(ruido(2.3, 4, torcido=.8), .55, .8), .28), col, np.minimum(1, c1 * 1.35 + .02))
        if marmol:   # la bola del principio: todos los colores juntos
            giro = ruido(.95, 2.5, estira=(1, 1, 1.8), torcido=3.0); ramp = nodo("ShaderNodeValToRGB", giro); e = ramp.color_ramp.elements
            while len(e) < len(marmol): e.new(.5)
            for i, h in enumerate(marmol): e[i].position = .28 + .46 * i / (len(marmol) - 1); e[i].color = (*lineal(h), 1)
            am = nodo("ShaderNodeValue"); am.name = "amasado"; col = mezcla(am.outputs[0], col, ramp.outputs[0])
        if tintes:
            from ajustes import COLORES as C
            for s in ("rubor", "boca"): at = nodo("ShaderNodeAttribute", attribute_name=s); col = mezcla(at.outputs["Fac"], col, lineal(C[s]))
        # huellas dactilares: anillos torcidos alrededor de puntos sueltos
        curvo = nodo("ShaderNodeTexNoise", v, Scale=1.6, Detail=0.0); tuerce = nodo("ShaderNodeVectorMath", curvo.outputs["Color"], operation="MULTIPLY_ADD"); tuerce.inputs[1].default_value = (.55,) * 3; L.new(v, tuerce.inputs[2])
        vo = nodo("ShaderNodeTexVoronoi", tuerce.outputs[0], voronoi_dimensions="4D", Scale=2.1, Randomness=.9); L.new(w, vo.inputs["W"]); azar = nodo("ShaderNodeSeparateColor", vo.outputs["Color"])
        anillo = cuenta("SINE", cuenta("MULTIPLY", vo.outputs["Distance"], 118.0), 0.0); donde = cuenta("MULTIPLY", rango(vo.outputs["Distance"], .36, .2), rango(azar.outputs[0], .3, .36)); yema = cuenta("MULTIPLY", rango(vo.outputs["Distance"], .42, .0), rango(azar.outputs[0], .3, .36))
        raya = rango(ruido(2.0, 1, estira=(9, .5, 1.2)), .67, .73); grano = ruido(26, 2); masa = ruido(2.4, 3)
        alto = cuenta("MULTIPLY", cuenta("MULTIPLY", anillo, donde), .12 * huellas); alto = cuenta("ADD", alto, cuenta("MULTIPLY", yema, -.55 * huellas)); alto = cuenta("ADD", alto, cuenta("MULTIPLY", raya, -.13 * huellas)); alto = cuenta("ADD", alto, cuenta("MULTIPLY", grano, .13)); alto = cuenta("ADD", alto, cuenta("MULTIPLY", masa, 1.1))
        if surcos: alto = cuenta("ADD", alto, cuenta("MULTIPLY", rango(ruido(3.2, 2, estira=(6, 6, .7)), .4, .6), surcos))
        fuerza, dist = .85, .085 * relieve
        if piel > .16: b.inputs["Subsurface Weight"].default_value = piel; b.inputs["Subsurface Radius"].default_value = (1, .38, .2); b.inputs["Subsurface Scale"].default_value = .11
    bulto = nodo("ShaderNodeBump", Strength=fuerza, Distance=dist); L.new(alto, bulto.inputs["Height"]); L.new(bulto.outputs[0], b.inputs["Normal"]); L.new(col, b.inputs["Base Color"])
    L.new(rango(ruido(4, 3), .3, .7, rugoso - .1, rugoso + .14), b.inputs["Roughness"]); b.inputs["Coat Weight"].default_value = brillo; b.inputs["Coat Roughness"].default_value = .32; return m
def hervir(pose):
    """Microcambio de superficie: en cada pose las huellas se corren un poco."""
    for m in bpy.data.materials:
        if m.node_tree and "hervor" in m.node_tree.nodes: m.node_tree.nodes["hervor"].outputs[0].default_value = .035 * pose + .02 * np.sin(pose * 2.4)
