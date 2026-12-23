"""PELUCHE. Un monstruo de pelo tiembla, se sacude, descubre la cámara, la olfatea, estornuda y sonríe."""
import bpy, numpy as np
from mathutils import Vector, Matrix, kdtree
from actuacion import pose, Muelle
from cuerpo import *

# ---------- Para tocar ----------
def hexa(h): c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055)**2.4)
PELO_RAIZ, PELO_PUNTA, CREMA, CREMA_PUNTA = hexa("E2342F"), hexa("FF7C2A"), hexa("FFC98C"), hexa("FFE9C4")
FUCSIA, PIEL, FONDO, IRIS = hexa("D81E6A"), hexa("5A1F4E"), hexa("0B5B66"), (hexa("0E8F86"), hexa("B7F06A"))
PELOS, MECHONES, SEMILLA = 125000, 5600, 4      # menos pelos = más rápido
LARGO_PELO, GRUESO = .33, .0024
NP = 9                                           # puntos por pelo

rng = np.random.default_rng(SEMILLA)
G = type("G", (), {})()
def c4(c): return (*[float(v) for v in c], 1)
def enlaza(o): bpy.context.collection.objects.link(o); return o
def malla(nombre, V, F, mat):
    m = bpy.data.meshes.new(nombre); m.from_pydata(np.asarray(V).tolist(), [], F); m.materials.append(mat); m.polygons.foreach_set("use_smooth", np.ones(len(m.polygons), bool)); return enlaza(bpy.data.objects.new(nombre, m))
def pon(o, V): o.data.vertices.foreach_set("co", V.astype("f4").ravel()); o.data.update()
def rejilla(nu, nv, cierra=False): return [(i * nv + j, i * nv + (j + 1) % nv, (i + 1) * nv + (j + 1) % nv, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv if cierra else nv - 1)]

# ---------- Materiales ----------
def principal(nombre, color, **e):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = c4(color)
    for k, v in e.items(): b.inputs[k.replace("_", " ")].default_value = v
    return m, m.node_tree, b
def grano(t, b, esc, fuerza, dist=.01):
    n, u, g = t.nodes.new("ShaderNodeTexNoise"), t.nodes.new("ShaderNodeBump"), t.nodes.new("ShaderNodeTexCoord"); n.inputs["Scale"].default_value = esc; n.inputs["Detail"].default_value = 5; u.inputs["Strength"].default_value = fuerza; u.inputs["Distance"].default_value = dist; t.links.new(g.outputs["Object"], n.inputs[0]); t.links.new(n.outputs[0], u.inputs["Height"]); t.links.new(u.outputs[0], b.inputs["Normal"])
def mat_pelo():
    m = bpy.data.materials.new("pelo"); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; o, h, i, a, b, x, r = N("ShaderNodeOutputMaterial"), N("ShaderNodeBsdfHairPrincipled"), N("ShaderNodeHairInfo"), N("ShaderNodeAttribute"), N("ShaderNodeAttribute"), N("ShaderNodeMix"), N("ShaderNodeMapRange")
    a.attribute_name, b.attribute_name = "raiz", "punta"; x.data_type = "RGBA"; r.inputs[1].default_value, r.inputs[2].default_value = .25, 1.; h.inputs["Roughness"].default_value = .32; h.inputs["Radial Roughness"].default_value = .42; h.inputs["Coat"].default_value = .1; h.inputs["Random Roughness"].default_value = .15
    L = t.links.new; L(i.outputs["Intercept"], r.inputs[0]); L(r.outputs[0], x.inputs[0]); L(a.outputs["Color"], x.inputs[6]); L(b.outputs["Color"], x.inputs[7]); L(x.outputs[2], h.inputs["Color"]); L(i.outputs["Random"], h.inputs["Random"]); L(h.outputs[0], o.inputs[0]); return m
def mat_piel_cuerpo():   # bajo el pelo, y rojo oscuro dentro de la boca
    m, t, b = principal("piel_cuerpo", PELO_RAIZ * .35, Roughness=.6); a, x = t.nodes.new("ShaderNodeAttribute"), t.nodes.new("ShaderNodeMix"); a.attribute_name = "boca"; x.data_type = "RGBA"; cr, y = t.nodes.new("ShaderNodeAttribute"), t.nodes.new("ShaderNodeMix"); cr.attribute_name = "crema"; y.data_type = "RGBA"; y.inputs[6].default_value = c4(PELO_RAIZ * .30); y.inputs[7].default_value = c4(CREMA * .62); t.links.new(cr.outputs["Fac"], y.inputs[0]); t.links.new(y.outputs[2], x.inputs[6]); x.inputs[7].default_value = c4(hexa("5E0F22")); t.links.new(a.outputs["Fac"], x.inputs[0]); t.links.new(x.outputs[2], b.inputs["Base Color"]); return m
def mat_iris():
    m, t, b = principal("iris", IRIS[0], Roughness=.35); N, L = t.nodes.new, t.links.new; g, s = N("ShaderNodeTexCoord"), N("ShaderNodeSeparateXYZ"); L(g.outputs["Object"], s.inputs[0])
    def mt(op, a, c=0.):
        n = N("ShaderNodeMath"); n.operation = op
        for q, v in enumerate((a, c)):
            if isinstance(v, bpy.types.NodeSocket): L(v, n.inputs[q])
            else: n.inputs[q].default_value = v
        return n.outputs[0]
    x, z = s.outputs[0], s.outputs[2]; r = mt("DIVIDE", mt("SQRT", mt("ADD", mt("MULTIPLY", x, x), mt("MULTIPLY", z, z))), R_IRIS); ang = mt("ARCTAN2", z, x); v = N("ShaderNodeCombineXYZ"); L(mt("SINE", ang), v.inputs[0]); L(mt("COSINE", ang), v.inputs[1]); L(mt("MULTIPLY", r, .35), v.inputs[2]); n = N("ShaderNodeTexNoise"); L(v.outputs[0], n.inputs[0]); n.inputs["Scale"].default_value = 11; n.inputs["Detail"].default_value = 6
    G.pupila = N("ShaderNodeValue"); p = G.pupila.outputs[0]; k = mt("DIVIDE", mt("SUBTRACT", r, p), mt("SUBTRACT", 1., p)); rampa = N("ShaderNodeValToRGB"); L(mt("ADD", k, mt("MULTIPLY", mt("SUBTRACT", n.outputs[0], .5), .75)), rampa.inputs[0]); e = rampa.color_ramp.elements; e[0].position, e[0].color = .0, c4(hexa("FFC247")); e[1].position, e[1].color = 1., c4(IRIS[0] * .10); e.new(.22).color = c4(IRIS[1]); e.new(.62).color = c4(IRIS[0])
    q = N("ShaderNodeMix"); q.data_type = "RGBA"; f = N("ShaderNodeMapRange"); L(mt("SUBTRACT", r, p), f.inputs[0]); f.inputs[1].default_value, f.inputs[2].default_value = -.03, .03; L(f.outputs[0], q.inputs[0]); q.inputs[6].default_value = (.002, .002, .003, 1); L(rampa.outputs[0], q.inputs[7]); L(q.outputs[2], b.inputs["Base Color"]); L(q.outputs[2], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .22; return m
def mat_cornea():   # brillo sin refracción: deja pasar la luz al iris y no mete ruido
    m = bpy.data.materials.new("cornea"); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes.new, t.links.new; o, x, a, b, f = N("ShaderNodeOutputMaterial"), N("ShaderNodeMixShader"), N("ShaderNodeBsdfTransparent"), N("ShaderNodeBsdfGlossy"), N("ShaderNodeFresnel"); b.inputs["Roughness"].default_value = .015; f.inputs[0].default_value = 1.55; L(f.outputs[0], x.inputs[0]); L(a.outputs[0], x.inputs[1]); L(b.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs[0]); return m

# ---------- Construcción ----------
R_IRIS = .240
def torno(perfil, n=64):   # superficie de revolución alrededor del eje de la mirada (-y)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.vstack([np.stack([r * np.cos(a), np.full(n, y), r * np.sin(a)], -1) for r, y in perfil]), rejilla(len(perfil), n, True)
def construir():
    s = bpy.context.scene; G.lento, G.rapido = Muelle(2.5, .24), Muelle(4.2, .34)
    G.mpelo = mat_pelo(); G.mcuerpo = mat_piel_cuerpo(); G.mpiel, t, b = principal("piel", PIEL, Roughness=.42, Subsurface_Weight=.25, Subsurface_Scale=.05, Coat_Weight=.25, Coat_Roughness=.25); grano(t, b, 60, .25); mnariz, t, b = principal("nariz", hexa("3A0F33"), Roughness=.22, Coat_Weight=1., Coat_Roughness=.07); grano(t, b, 90, .55, .006)
    mdiente, _, _ = principal("diente", hexa("FFF1D2"), Roughness=.18, Subsurface_Weight=.4, Subsurface_Scale=.04, Coat_Weight=.6); mlengua, t, b = principal("lengua", hexa("E0476A"), Roughness=.3, Subsurface_Weight=.4, Subsurface_Scale=.06, Coat_Weight=.5); grano(t, b, 45, .4)
    # cuerpo
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1); G.cuerpo = bpy.context.object; me = G.cuerpo.data; u = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", u); G.u = norm(u.reshape(-1, 3).astype(float)); G.C0 = cuenca(superficie(G.u)); me.materials.append(G.mcuerpo); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.attributes.new("boca", "FLOAT", "POINT"); me.attributes.new("crema", "FLOAT", "POINT").data.foreach_set("value", mancha_crema(G.C0).astype("f4"))
    G.labio = malla("labio", np.zeros((90 * 10, 3)), rejilla(90, 10, True), G.mpiel); G.lengua = malla("lengua", *esfera(), mlengua); G.nariz = malla("nariz", *esfera(), mnariz); G.nariz0 = nariz()
    G.dientes = [malla("diente", *esfera(20, 12), mdiente) for _ in range(4)]
    # ojos
    k = np.linspace(np.pi * .98, np.arcsin(R_IRIS / R_OJO), 26); blanco, t, b = principal("blanco", hexa("FBF4EA"), Roughness=.25, Subsurface_Weight=.3, Subsurface_Scale=.05); esc = [(R_OJO * np.sin(a), -R_OJO * np.cos(a)) for a in k]; y0 = esc[-1][1]; ir = [(R_IRIS * (1 - x), y0 + .055 * np.sin(np.pi / 2 * x)) for x in np.linspace(0, .999, 14)]; kc = np.linspace(1.35, .001, 30); cor = [((R_OJO + .004) * np.sin(a), -(R_OJO + .004 + .018 * np.exp(-(a / .52)**4)) * np.cos(a)) for a in kc]
    mparpado, t, b = principal('parpado', PELO_RAIZ * .55 + FUCSIA * .2, Roughness=.5, Subsurface_Weight=.2, Subsurface_Scale=.04); grano(t, b, 60, .25); mi, mc = mat_iris(), mat_cornea(); G.ojos = []
    for lado in (-1, 1): G.ojos.append((lado, [malla("ojo", *torno(p), m) for p, m in ((esc, blanco), (ir, mi), (cor, mc))], [malla("parpado", np.zeros((41 * 14 * 2, 3)), rejilla(28, 41), mparpado) for _ in range(2)]))
    # miembros con piel: orejas, brazos, pies, dedos
    G.miem = [malla("miembro", np.zeros((24 * 20, 3)), rejilla(24, 20, True), G.mpiel if i in (0, 1) else G.mcuerpo) for i in range(6)]; G.dedos = [malla("dedo", np.zeros((16 * 16, 3)), rejilla(16, 16, True), G.mpiel) for _ in range(14)]
    hueso, t, b = principal('cuerno', hexa('F3DDB4'), Roughness=.35, Subsurface_Weight=.3, Subsurface_Scale=.04, Coat_Weight=.4); grano(t, b, 25, .3); G.cuernos = [malla('cuerno', np.zeros((40 * 20, 3)), rejilla(40, 20, True), hueso) for _ in range(2)]; mgota, _, _ = principal('gota', (.85, .95, 1), Roughness=.0, Transmission_Weight=1., IOR=1.33); G.gotas = malla('gotas', np.zeros((70 * 60, 3)), [tuple(60 * 0 + k * 60 + i for i in f) for k in range(70) for f in rejilla(6, 10, True)], mgota); g = np.random.default_rng(9); G.gd = np.column_stack([g.normal(0, .42, 70), g.uniform(-1.6, -.7, 70), g.normal(.10, .34, 70)]); G.gr = .012 + .034 * g.random(70)**2.5; siembra(); mechones(); luces(s)
    c = bpy.data.cameras.new("cam"); G.cam = enlaza(bpy.data.objects.new("cam", c)); s.camera = G.cam; c.sensor_fit = "VERTICAL"; c.sensor_height = 36; c.lens = 44; c.dof.use_dof = True; c.dof.aperture_fstop = .42; c.dof.aperture_blades = 0
    y = s.cycles; y.samples = 20; y.max_bounces = 8; y.diffuse_bounces, y.glossy_bounces, y.transmission_bounces, y.transparent_max_bounces = 2, 3, 6, 8; y.sample_clamp_indirect = 5; y.use_adaptive_sampling = True; y.adaptive_threshold = .04; s.cycles_curves.shape = "RIBBONS"; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .1
def esfera(nu=32, nv=24):
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, nu, endpoint=False), np.linspace(.001, np.pi - .001, nv)); V = np.stack([np.cos(a) * np.sin(b), np.sin(a) * np.sin(b), np.cos(b)], -1).reshape(-1, 3); return V, rejilla(nv, nu, True)
def nariz():
    V, _ = esfera(); x, y, z = V.T; r = np.sign(z) * np.abs(z)**.9; w = 1 + .22 * np.clip(z, -1, 1); P = np.stack([x * .165 * w, y * .115, r * .105 - .03 * x**2 + .012 * np.exp(-(x / .3)**2) * (z > 0)], -1)
    for l in (-1, 1): h = np.exp(-(((x - l * .46) / .20)**2 + ((z + .30) / .20)**2)) * (y < 0); P[:, 1] += .075 * h
    return P

# ---------- Pelo: raíces, mechones y colores (se calcula una vez) ----------
def siembra():
    def cuerpo_(n): return norm(rng.normal(size=(n, 3)))
    def zonas(n):   # reparte raíces: 0 cuerpo, 1-2 orejas, 3-4 brazos, 5-6 pies, 7-8 cejas, 9-12 párpados
        q = (np.array([.55, .07, .07, .05, .05, .034, .034, .010, .010, .054, .054, .021, .021]) * n).astype(int); Z = np.repeat(np.arange(13), q); u = np.zeros((len(Z), 3)); m = Z == 0; u[m] = cuerpo_(m.sum()); m = Z > 0; u[m, 0] = rng.random(m.sum()); u[m, 1] = rng.uniform(-np.pi, np.pi, m.sum()); return Z, u
    M, H = zonas(MECHONES), zonas(PELOS); r0 = pose(1.7); G.m0 = miembros(r0, r0); quieta = {**r0, "boca": np.array([.22, 0, 0, 0.])}
    def limpia(Z, u): P, N, T = raices(Z, u, quieta, G.m0); d = np.min([np.linalg.norm(P - OJO * [l, 1, 1], axis=1) for l in (-1, 1)], 0); nz = np.linalg.norm((P - [0, frente(np.array([0.]), np.array([.02]))[0], .02]) / [.19, .3, .125], axis=1); w = (Z > 0) | ((d > R_OJO * .99) & (nz > .8) & (P[:, 2] > -1.05)); return Z[w], u[w], P[w], N[w], T[w]
    def separa(P): q = P.copy(); q[:, 2] += .6 * np.sign(P[:, 2] - linea(P[:, 0], (.45, 0, 0, .1))) * (P[:, 1] < -.3) * (np.abs(P[:, 0]) < .62); return q     # el pelo de un labio nunca se agrupa con el del otro
    G.mz, G.mu, mp, mn, _ = limpia(*M); G.hz, G.hu, hp, hn, _ = limpia(*H); G.mech = np.zeros(len(hp), int)
    for z in range(13):
        i = np.flatnonzero(G.mz == z); j = np.flatnonzero(G.hz == z)
        if len(j) == 0: continue
        kd = kdtree.KDTree(len(i))
        ms, hs = separa(mp), separa(hp)
        for a, b in enumerate(i): kd.insert(ms[b], a)
        kd.balance(); G.mech[j] = [i[kd.find(p)[1]] for p in hs[j]]
    G.ml, G.mraiz, G.mpunta, G.mlacio = caracter(G.mz, G.mu, mp, mn); G.maz = rng.random((len(mp), 6)); n = len(hp); G.haz = rng.random((n, 6)); sub = G.haz[:, 0] < .42; G.hl = np.where(sub, .45 + .2 * G.haz[:, 1], .82 + .34 * G.haz[:, 1]); G.junta = np.where(sub, .35, .62 + .25 * G.haz[:, 2]); G.riza = rng.normal(size=(n, 2, 3)) * np.where(sub, .034, .015)[:, None, None]
    l, raiz, punta, _ = caracter(G.hz, G.hu, hp, hn); G.hl *= l / np.maximum(.01, G.ml[G.mech]); v = (.82 + .36 * G.haz[:, 3:4]) * (.88 + .24 * G.maz[G.mech, :1])
    c = bpy.data.hair_curves.new("pelo"); c.add_curves([NP] * n); c.materials.append(G.mpelo); G.pelo = enlaza(bpy.data.objects.new("pelo", c)); u = np.linspace(0, 1, NP); fino = np.minimum(1, l / .16)[:, None]**.35; c.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", (GRUESO * fino * (1 - .78 * u**1.6)[None] * (.75 + .5 * G.haz[:, 4:5])).astype("f4").ravel())
    for nombre, col in (("raiz", raiz * v), ("punta", punta * v)): c.attributes.new(nombre, "FLOAT_COLOR", "CURVE").data.foreach_set("color", np.column_stack([np.clip(col, 0, 1), np.ones(n)]).astype("f4").ravel())
def mancha_crema(P): x, y, z = P.T; f = suave(-.15, -.55, y); return np.clip(f * suave(1.05, .80, np.hypot(x / .68, (z - .06) / .56) + .10 * np.sin(np.arctan2(z, x) * 7)) + f * suave(1.05, .8, np.hypot(x / .52, (z + .85) / .50) + .06 * np.sin(x * 30)), 0, 1)
def caracter(Z, u, P, N):   # largo, colores y lo tieso que es cada pelo según dónde nace
    n = len(P); x, y, z = P.T; L = np.full(n, LARGO_PELO); R, T = np.tile(PELO_RAIZ, (n, 1)), np.tile(PELO_PUNTA, (n, 1)); lacio = np.ones(n); b = Z == 0; f = suave(-.15, -.55, y) * b; dojo = np.min([np.linalg.norm(P - OJO * [l, 1, 1], axis=1) for l in (-1, 1)], 0); cara = f * suave(1.12, .72, np.hypot(x / .74, (z - .10) / .60)); L = L * (1 - .74 * cara); L = np.where(b, np.minimum(L, .055 + np.maximum(0, dojo - R_OJO) * .62), L); hoc = f * np.exp(-((x / .34)**2 + ((z + .08) / .24)**2)); L = np.where(b, np.minimum(L, .33 - .275 * np.clip(hoc * 1.35, 0, 1)), L)
    db = np.abs(z - linea(x, (.45, 0, 0, .3))); L = np.where(b & (y < -.3) & (np.abs(x) < .5), np.minimum(L, .035 + .75 * db), L)
    L += b * .20 * np.exp(-((np.abs(x) - .78) / .20)**2 - ((z + .02) / .22)**2) + b * .34 * np.exp(-(np.hypot(x, y + .12) / .26)**2) * (z > .8)          # patillas y flequillo
    crema = (mancha_crema(P) * b)[:, None]; R, T = R * (1 - crema) + CREMA * crema, T * (1 - crema) + CREMA_PUNTA * crema
    o = (Z == 1) | (Z == 2); de = np.cos(u[:, 1]); punta = suave(.50, .85, u[:, 0])[:, None]; L = np.where(o, np.where(de > .35, .07, .20 + .14 * u[:, 0]), L); w = o[:, None]; R = np.where(w, R * (1 - punta) + FUCSIA * .55 * punta, R); T = np.where(w, T * (1 - punta) + FUCSIA * punta, T); d = (o & (de > .35))[:, None]; R, T = np.where(d, FUCSIA * .45, R), np.where(d, FUCSIA * .9, T)
    a = (Z >= 3) & (Z <= 6); L = np.where(a, .22 - .10 * suave(.75, 1, u[:, 0]), L); k = (suave(.60, .85, u[:, 0]) * a)[:, None]; R, T = R * (1 - k) + FUCSIA * .5 * k, T * (1 - k) + FUCSIA * k
    c = (Z == 7) | (Z == 8); L = np.where(c, .15, L); R, T = np.where(c[:, None], hexa("7A1030"), R), np.where(c[:, None], FUCSIA * .8, T); q = Z >= 9; L = np.where(q, .075, L); R, T = np.where(q[:, None], PELO_RAIZ, R), np.where(q[:, None], PELO_PUNTA, T); return L, R, T, lacio

# ---------- Mechones que se sueltan en la sacudida y en el estornudo ----------
NM, HM = 46, 16
def mechones():
    g = np.random.default_rng(21); c = bpy.data.hair_curves.new("sueltos"); c.add_curves([6] * (NM * HM)); c.materials.append(G.mpelo); G.sueltos = enlaza(bpy.data.objects.new("sueltos", c)); a = g.uniform(0, 2 * np.pi, NM); G.s0 = np.arange(NM) % 5 == 0; e = g.uniform(-.2, 1., NM); G.sp = np.stack([np.cos(a) * .95, .15 + np.abs(np.sin(a)) * .5, e * .8], -1); G.sv = np.stack([np.cos(a) * g.uniform(1.6, 3.6, NM), np.abs(np.sin(a)) * .8 - .5, g.uniform(.6, 2.6, NM)], -1); G.sg = g.uniform(-1, 1, (NM, 6)); G.sh = g.normal(size=(NM * HM, 3)); G.st = np.where(np.arange(NM) < 30, .99 + .30 * g.random(NM), 3.60 + .10 * g.random(NM)); tar = np.arange(NM) >= 30; G.sv[tar] = np.stack([G.sg[tar, 0] * 3.4, 1. + np.abs(G.sg[tar, 1]) * 2, .4 + 2.2 * np.abs(G.sg[tar, 2])], -1)
    c.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", np.tile(np.array([.4, 1, 1, .9, .6, .2]) * GRUESO, NM * HM).astype("f4")); col = np.where((np.arange(NM) % 4 == 0)[:, None], FUCSIA, PELO_PUNTA); col = np.repeat(np.column_stack([col, np.ones(NM)]), HM, 0).astype("f4").ravel()
    for n in ("raiz", "punta"): c.attributes.new(n, "FLOAT_COLOR", "CURVE").data.foreach_set("color", col)
def vuela(t):
    x = np.clip(t - G.st, 0, None); vivo = (x > 0) & (x < 1.1); G.sueltos.hide_render = not vivo.any(); f = (1 - np.exp(-3.2 * x)) / 3.2; c = G.sp + G.sv * f[:, None] + np.array([0, 0, -.42]) * (x * x)[:, None]; c[:, 0] += .10 * np.sin(x * 5 + G.sg[:, 3] * 6) * np.minimum(1, x); c[:, 2] = np.maximum(c[:, 2], BASE + .02); an = G.sg[:, 4] * 9 * f * 3 + G.sg[:, 5] * 3; d = np.stack([np.cos(an), .3 * G.sg[:, 0], np.sin(an)], -1); q = np.stack([-np.sin(an), .2 * G.sg[:, 1], np.cos(an)], -1); u = np.linspace(-1, 1, 6)[None, :, None]; tam = (.15 * vivo * np.minimum(1, x / .05) * suave(1.1, .75, x))[:, None, None]
    P = c[:, None, None] + (tam * (d[:, None] * u + q[:, None] * .45 * u**2))[:, None] + (G.sh.reshape(NM, HM, 1, 3) * .020 * (1 + 1.4 * np.abs(u[None])) * (tam[:, None] > 0)); k = G.sueltos.data; k.position_data.foreach_set("vector", P.astype("f4").ravel()); k.update_tag()

# ---------- Postura ----------
def matriz(p):   # de coordenadas propias a la escena, con estirar y encoger desde los pies
    c, s = np.cos, np.sin; g, l, k = p["guinada"], p["ladeo"], p["cabeceo"]; Z = np.array([[c(g), -s(g), 0], [s(g), c(g), 0], [0, 0, 1]]); Y = np.array([[c(l), 0, s(l)], [0, 1, 0], [-s(l), 0, c(l)]]); X = np.array([[1, 0, 0], [0, c(k), -s(k)], [0, s(k), c(k)]]); h = p["alto"]; E = np.diag([h**-.5, h**-.5, h]); return Z @ Y @ X @ E, np.asarray(p["lugar"]) + [0, 0, BASE]
def cuenca(V):   # hunde la piel detrás de cada ojo para que nunca lo atraviese
    for l in (-1, 1): d = np.hypot(V[:, 0] - OJO[0] * l, V[:, 2] - OJO[2]); k = suave(1.16, .96, d / R_OJO) * (V[:, 1] < -.2); V[:, 1] += k * np.maximum(0, OJO[1] + .16 - V[:, 1])
    return V
def base_ojo(p, m): h = p["alto"]; return m[0] @ np.diag([h**.5, h**.5, 1 / h]) @ np.diag([1, 1, 1 + .5 * (h - 1)])   # el ojo se aplasta la mitad que el cuerpo
def a_escena(P, m): return (P - [0, 0, BASE]) @ m[0].T + m[1]
def miembros(p, q):   # p: pose; q: la misma con muelle
    d = lambda n: float(q[n] - p[n]); lag = (np.clip(d("ladeo") * 1.6 + d("guinada") * .5, -1.2, 1.2), np.clip(d("cabeceo") * 1.6 + (q["lugar"][1] - p["lugar"][1]) * .9, -1., 1.)); v = .75 * float(suave(.95, .55, p["alto"])); r = [None]
    for l in (-1, 1): r.append(oreja(l, max(.24, float(q["orejas"]) + l * d("guinada") * .5), lag, v))
    for l in (-1, 1): r.append(brazo(l, p["manos"]))
    for l in (-1, 1): r.append(pie(l))
    for l in (-1, 1): r.append(ceja(l, *p["cejas"]))
    return r
def bordes(a, mej): return 1.02 - (1.02 + .30) * (1 - np.clip(a, 0, 1.4) / 1.) if a < 1 else 1.02 + .25 * (a - 1) / .35, -.98 + .68 * max(mej * .62, 1 - min(1, a * 3.))
def raices(Z, u, p, mm):
    P, N, T = np.zeros((len(Z), 3)), np.zeros((len(Z), 3)), np.zeros((len(Z), 3)); m = Z == 0; c = superficie(u[m]); n = normal(c); c = abre(c, p["boca"]); P[m], N[m] = c, n; x, y, z = c.T; f = suave(-.1, -.5, y)[:, None]; fuera = np.stack([x, y * 0, z - .12], -1); fuera = norm(fuera); T[m] = (1 - f) * np.array([0, 0, -1.]) + f * (fuera * .8 + [0, 0, -.35]); t = np.exp(-(np.hypot(x, y + .1) / .34)**2)[:, None] * (z > .75)[:, None]; T[m] = T[m] * (1 - t) + t * np.array([.12, -.55, .9])
    for i in range(1, 9):
        m = Z == i
        if m.any(): P[m], N[m], T[m] = mm[i].punto(u[m, 0], u[m, 1])
    for i in range(9, 13):
        m = Z == i
        if m.any(): l = -1 if i % 2 else 1; ar = i < 11; e = bordes(p["abre_i"] if l < 0 else p["abre_d"], p["mejilla"])[0 if ar else 1]; q = parpado(u[m, 1] / np.pi * 1.25, .02 + .74 * u[m, 0], e, ar, R_OJO + .030); P[m] = q @ np.diag([1, 1, (1 + .5 * (p['alto'] - 1)) / p['alto']]) + OJO * [l, 1, 1]; N[m] = norm(q); T[m] = [0, 0, 1. if ar else -1.]
    return P, N, T
def peina(t, p, m):
    mm = miembros(p, G.rapido(t)); Pm, Nm, Tm = raices(G.mz, G.mu, p, mm); Pr, _, _ = raices(G.hz, G.hu, p, mm); Ph = Pr; I = np.linalg.inv(m[0]); q = {**p, **G.lento(t)}; ml = matriz(q); r2 = matriz({**p, **G.rapido(t)}); W = a_escena(Pm, m); retraso = .55 * (a_escena(Pm, ml) - W) + .45 * (a_escena(Pm, r2) - W); lr = np.linalg.norm(retraso, axis=1, keepdims=True); retraso *= np.minimum(1, .9 / (lr + 1e-6))
    N, T = norm(Nm @ I), norm(Tm @ m[0].T); T = norm(T - N * (T * N).sum(1, keepdims=True) + 1e-6); v = float(p["volumen"]); a = G.maz; cu = (G.mz == 0)[:, None]; pel = G.mz >= 7; peso = np.minimum(1, G.ml / .2)[:, None]; D0 = norm(N * (.62 + .75 * v * cu + .3 * v) + T * (.85 - .40 * v) + (a[:, :3] - .5) * .55); L = G.ml * (1 + .34 * v * (~pel)); L = L * np.where((G.mz == 0) & (v < 0), 1.25, 1) * (1 + .09 * min(4, float(p['viento'])) * (~pel))
    vi = float(p["viento"]); onda = np.sin(t * 23 + W[:, 0] * 5 + W[:, 2] * 7)[:, None]; de_frente = np.clip(-Nm[:, 1:2], 0, 1); abre_ = norm(np.stack([Pm[:, 0], np.zeros(len(Pm)), Pm[:, 2] + .30], -1)); aire = vi * (np.array([0, 1., .22]) * (1 - .55 * de_frente) + 1.05 * abre_ * de_frente) * (1 + .22 * onda) + .10 * np.stack([np.sin(t * 2.1 + W[:, 2] * 2), np.zeros(len(W)), np.cos(t * 1.7 + W[:, 0] * 2)], -1); C = np.empty((len(W), NP, 3)); C[:, 0] = W
    for k in range(1, NP):
        x = (k - .5) / (NP - 1); D = D0 + peso * x**.9 * (np.array([0, 0, -.62]) * (1 - .75 * max(0, v)) + retraso * 6.5 + aire); D += x * np.stack([np.sin(a[:, 3] * 6.28 + x * 5), np.cos(a[:, 4] * 6.28 + x * 4), np.sin(a[:, 5] * 6.28 + x * 5)], -1) * .22; dn = (D * N).sum(1, keepdims=True); D = D - np.minimum(0, dn - .10) * N; C[:, k] = C[:, k - 1] + norm(D) * (L / (NP - 1))[:, None]
    H = a_escena(Ph, m); u = np.linspace(0, 1, NP)[None, :, None]; j = G.mech; tallo = C[j] - C[j][:, :1]; d = (H - W[j])[:, None]; lado = lambda z, u, Q: np.where((z == 0) & (Q[:, 1] < -.3) & (np.abs(Q[:, 0]) < .62), np.sign(superficie(u)[:, 2] - linea(Q[:, 0], p['boca'])), 0); junta = G.junta * (lado(G.hz, G.hu, Pr) * lado(G.mz, G.mu, Pm)[j] >= 0)     # si la boca los separa, no se juntan
    P = H[:, None] + tallo * G.hl[:, None, None] - d * (junta[:, None, None] * u**1.1) * np.minimum(1, G.hl)[:, None, None]; riz = (G.riza[:, None, 0] * np.sin(u * 5 + 6.28 * G.haz[:, 5:6, None]) + G.riza[:, None, 1] * u) * np.minimum(1, (G.ml[j] / .25))[:, None, None] * 1.3; P += riz * u; return P, mm
def tubo(M, nu, nv): a, f = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-np.pi, np.pi, nv, endpoint=False), indexing="ij"); return M.punto(a.ravel(), f.ravel())[0]

def posar(t):
    vuela(t); p = pose(t); m = matriz(p); P, mm = peina(t, p, m); c = G.pelo.data; c.position_data.foreach_set("vector", P.astype("f4").ravel()); c.update_tag(); b = p["boca"]
    # cuerpo y hueco de la boca
    V = G.C0.copy(); f = V[:, 1] < -.3; x, z = V[f, 0], V[f, 2]; q = linea(x, b); a, d = hueco(x, b); den = np.minimum(q + a - z, z - q + d); den = np.where(np.abs(x) < b[0], den, -1); k = suave(0, .035, den); V[f, 1] += .50 * k * (1 - .35 * (x / b[0])**2); n = np.zeros(len(V)); n[f] = k; G.cuerpo.data.attributes["boca"].data.foreach_set("value", n.astype("f4")); pon(G.cuerpo, a_escena(V, m))
    s = np.linspace(0, 2 * np.pi, 90); x = b[0] * np.cos(s) * .995; a, d = hueco(x, b); z = linea(x, b) + np.where(np.sin(s) > 0, a, -d); L = np.stack([x, frente(x, z) - .004, z], -1); r = np.full(90, .017 + .008 * (np.sin(s) < 0)); T = norm(np.roll(L, -1, 0) - np.roll(L, 1, 0)); T[0] = T[-1] = [0, 0, 1]; F = norm(np.cross(T, [0, -1., 0])); B = np.array([0, -1., 0]); g = np.linspace(0, 2 * np.pi, 10, endpoint=False); pon(G.labio, a_escena((L[:, None] + r[:, None, None] * (F[:, None] * np.cos(g)[None, :, None] + B * np.sin(g)[None, :, None])).reshape(-1, 3), m))
    E, _ = esfera(); lz = linea(np.array([0.]), b)[0] - b[2]; pon(G.lengua, a_escena(E * [b[0] * .62, .26, .075] + [0, -.56, lz + .045 - .1 * (b[2] < .03)], m)); y = frente(np.array([0.]), np.array([.0]))[0]; o = p["olfateo"]; e = 1 + .10 * o * np.sin(t * 34 + 1); pon(G.nariz, a_escena(G.nariz0 * [e, 1, 1 + .06 * o * np.sin(t * 34)] + [0, y - .035, .02 + .018 * o * np.sin(t * 34)], m))
    E, _ = esfera(20, 12); E = np.sign(E) * np.abs(E)**[.8, .9, .85]
    for i, D in enumerate(G.dientes):
        if i < 2: x = (.125 if i else -.135) * (b[0] / .30)**.6; z = float(linea(np.array([x]), b)[0] - hueco(np.array([x]), b)[1][0]); h = .078 if i else .066; V = E * [.040, .034, h]; V[:, :2] *= (1 - .38 * np.clip(V[:, 2:] / h, 0, 1)); V += [x, frente(np.array([x]), np.array([z]))[0] + .012, z + .066]     # dos colmillos de abajo, siempre asoman
        else: x = (.075 if i == 2 else -.085) * (b[0] / .5)**.5; z = float(linea(np.array([x]), b)[0] + hueco(np.array([x]), b)[0][0]); ab = float(suave(.0, .10, b[2])); h = .092 * min(1, b[2] / .16); V = E * [.066 * ab, .036 * ab, h] * [1, 1, 1 if i == 2 else .88]; V += [x, frente(np.array([x]), np.array([z]))[0] + .055, z - h * .45]     # dos paletas separadas
        pon(D, a_escena(V, m))
    # ojos: mirada, pupila y párpados
    G.pupila.outputs[0].default_value = float(p["pupila"])
    for l, partes, par in G.ojos:
        gx, gz = p["mira"] * .62; gx -= l * p["bizco"] * .62; gz -= .22 * p["bizco"]; cx, sx, cz, sz = np.cos(gz), np.sin(gz), np.cos(gx), np.sin(gx); R = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cx, sx], [0, -sx, cx]]); c0 = OJO * [l, 1, 1]; B0 = base_ojo(p, m); M = B0 @ R; w = a_escena(c0[None], m)[0]
        for o in partes: o.matrix_world = Matrix([[*M[i], w[i]] for i in range(3)] + [[0, 0, 0, 1]])
        e = bordes(p["abre_i"] if l < 0 else p["abre_d"], p["mejilla"]); v, psi = np.meshgrid(np.linspace(0, 1, 14), np.linspace(-1.5, 1.5, 41), indexing="ij")
        for o, ar, eb in zip(par, (True, False), e): A = parpado(psi.ravel(), v.ravel(), eb, ar, R_OJO + .034); B = parpado(psi.ravel(), v.ravel(), eb, ar, R_OJO + .010).reshape(14, 41, 3)[::-1].reshape(-1, 3); pon(o, np.vstack([B, A]) @ B0.T + w)
    for o, M in zip(G.miem, mm[1:7]): pon(o, a_escena(tubo(M, 24, 20), m))
    for o, l in zip(G.cuernos, (-1, 1)): pon(o, a_escena(tubo(cuerno(l), 40, 20), m))
    ds = dedos(mm[3], -1, .5) + dedos(mm[4], 1, .5)
    for i, l in ((5, -1), (6, 1)):
        for g in (-1, 0, 1): e = mm[i].P[-1] + [g * .135, .10 + .05 * abs(g), .0]; r = capsula(8, .085, 0, .4); ds.append(Miembro(bezier(e, e + [0, -.07, .03], e + [0, -.17, -.02], 8), r, r, (0, 0, 1)))
    for o, M in zip(G.dedos, ds): pon(o, a_escena(tubo(M, 16, 16), m))
    x = max(0, t - 3.575); a, f = np.meshgrid(np.linspace(.01, np.pi - .01, 6), np.linspace(0, 2 * np.pi, 10, endpoint=False), indexing='ij'); e = np.stack([np.sin(a) * np.cos(f), np.cos(a), np.sin(a) * np.sin(f)], -1).reshape(-1, 3); b0 = a_escena(np.array([[0, -.95, -.35]]), matriz(pose(3.575)))[0]; q = b0 + G.gd * 3.4 * (1 - np.exp(-3. * x)) / 1.6 + np.array([0, 0, -1.3]) * x * x; G.gotas.hide_render = not 0 < x < .42; pon(G.gotas, (q[:, None] + e[None] * G.gr[:, None, None] * min(1, x / .10) * float(suave(.42, .26, x)) * [1, 1 + 2.2 * np.exp(-7 * x), 1]).reshape(-1, 3))
    ojo = a_escena((OJO * [0, 1, 1])[None], m)[0]; g = max(0, t - 3.57); tem = (t > 3.57) * .05 * np.exp(-7 * g); C = p["camara"] + np.array([.02 * np.sin(t * 1.7) + tem * np.sin(g * 55), 0, .015 * np.sin(t * 2.3) + tem * np.cos(g * 47)]); G.cam.location = C; d = Vector(p["objetivo"] - C); G.cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); G.cam.data.dof.focus_distance = max(.5, float(np.dot(ojo - C, np.array(d.normalized()))) - .24)

# ---------- Luz y decorado ----------
def luces(s):
    def foco(nombre, pos, a, e, col, w, h, brillo=True): l = bpy.data.lights.new(nombre, "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y, l.energy, l.color = w, h, e, col; o = enlaza(bpy.data.objects.new(nombre, l)); o.location = pos; o.rotation_euler = (Vector(pos) - Vector(a)).to_track_quat("Z", "Y").to_euler(); o.visible_glossy = brillo; return o
    v = foco("ventana", (-2.7, -5.0, 3.0), (0, -.6, 0), 1, (1, 1, 1), .1, .1); R = v.rotation_euler.to_matrix(); bpy.data.objects.remove(v)
    for i in (-1, 1):   # la luz principal es una ventana de cuatro cristales: se ve entera en los ojos
        for j in (-1, 1): q = Vector((-2.7, -5.0, 3.0)) + R @ Vector((i * .62, j * .82, 0)); foco("ventana", q, q - R @ Vector((0, 0, 1)), 95, (1., .93, .84), 1.08, 1.46)
    foco("relleno", (4.2, -4.2, .3), (0, 0, 0), 70, (.55, .80, 1.), 3, 3, False); foco("contra_izq", (-2.6, 3.0, 2.6), (0, -.2, .2), 480, (1., .62, .34), 1.2, 2.6, False); foco("contra_der", (2.9, 2.6, 1.9), (0, -.2, .1), 420, (1., .34, .62), 1.2, 2.6, False)
    V, F = [], []; n = 40   # fondo sin esquina
    for i in range(n): k = i / (n - 1); y, z = (-8 + 14 * k / .6, 0) if k < .6 else (6 + 3 * np.sin((k - .6) / .4 * np.pi / 2), 3 * (1 - np.cos((k - .6) / .4 * np.pi / 2)) + (14 if i == n - 1 else 0)); V += [(-14, y, z + BASE - .06), (14, y, z + BASE - .06)]
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]; m, t, b = principal("fondo", FONDO, Roughness=.55); malla("fondo", V, F, m); foco("halo", (0, 4.2, -.4), (0, 9, 1.4), 900, (.35, .95, 1.), 2.5, 2.5, False)
    g = np.random.default_rng(12)
    for i in range(26):   # bombillas desenfocadas
        u = i / 25; q = (-4.6 + 9.2 * u, 5.4 + g.uniform(-.5, .5), 2.3 + 1.0 * np.cos(u * 9.4) + g.uniform(-.15, .15)); bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.055, location=q); m, _, b = principal("luz", (0, 0, 0)); b.inputs["Emission Color"].default_value = c4(hexa(["FFB347", "FF7A59", "FFD27A"][i % 3])); b.inputs["Emission Strength"].default_value = 60; bpy.context.object.data.materials.append(m)
    w = bpy.data.worlds.new("aire"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.03, .10, .13, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .5
