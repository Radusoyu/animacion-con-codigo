"""Metales, rubí, cuero y zafiro. El truco del acabado: las caras planas van cepilladas y los biseles, pulidos a espejo.
El propio sombreado los distingue por la dirección de la cara, sin materiales aparte."""
import bpy


class Nodos:
    """Atajo para escribir nodos en una línea."""
    def __init__(self, nombre):
        self.m = bpy.data.materials.new(nombre); self.m.use_nodes = True; self.t = self.m.node_tree; self.b = self.t.nodes["Principled BSDF"]; self.sal = self.t.nodes["Material Output"]
    def n(self, tipo, _en=None, **p):
        x = self.t.nodes.new(tipo)
        for k, v in p.items(): setattr(x, k, v)
        for k, v in (_en or {}).items(): self.pon(x.inputs[k], v)
        return x
    def pon(self, ent, v):
        if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, ent)
        else: ent.default_value = v
    def mat(self, op, a, b=0., c=0.): return self.n("ShaderNodeMath", {0: a, 1: b, 2: c}, operation=op).outputs[0]
    def rango(self, v, a, b, c=0., d=1.): return self.n("ShaderNodeMapRange", {"Value": v, "From Min": a, "From Max": b, "To Min": c, "To Max": d}).outputs[0]
    def base(self, **k):
        for a, v in k.items(): self.pon(self.b.inputs[a.replace("_", " ")], v)
    def cara_plana(self):
        g = self.n("ShaderNodeNewGeometry"); v = self.n("ShaderNodeVectorTransform", {"Vector": g.outputs["True Normal"]}, vector_type="NORMAL", convert_from="WORLD", convert_to="OBJECT")
        return self.rango(self.mat("ABSOLUTE", self.n("ShaderNodeSeparateXYZ", {0: v.outputs[0]}).outputs[2]), .985, .998)


def metal(nombre, color, acabado="pulido", bruto=.24, pulido=.07, fuerza=.12):
    """acabado: pulido, circular (vueltas de torno), rayas (côtes), perlado, sol o recto."""
    k = Nodos(nombre); k.base(Metallic=1., Base_Color=(*color, 1)); k.b.inputs["Roughness"].default_value = pulido
    if acabado == "pulido": return k.m
    o = k.n("ShaderNodeTexCoord").outputs["Object"]; s = k.n("ShaderNodeSeparateXYZ", {0: o}); x, y = s.outputs[0], s.outputs[1]; r = k.mat("SQRT", k.mat("ADD", k.mat("MULTIPLY", x, x), k.mat("MULTIPLY", y, y)))
    def grano(a, b, ea, eb): return k.n("ShaderNodeTexNoise", {"Vector": k.n("ShaderNodeCombineXYZ", {0: k.mat("MULTIPLY", a, ea), 1: k.mat("MULTIPLY", b, eb)}).outputs[0], "Scale": 1., "Detail": 4., "Roughness": .7}).outputs[0]
    ang = k.mat("ARCTAN2", y, x); alto = 0.; extra = None
    if acabado == "circular": alto = grano(r, ang, 130., 1.2)
    elif acabado == "sol": alto = grano(ang, r, 95., 1.)
    elif acabado == "recto": alto = grano(x, y, 150., 2.)
    elif acabado == "rayas":                                       # cada raya es un surco suave, rematado con pasadas curvas de muela
        u = k.mat("ADD", k.mat("MULTIPLY", x, .82), k.mat("MULTIPLY", y, .57)); v = k.mat("SUBTRACT", k.mat("MULTIPLY", y, .82), k.mat("MULTIPLY", x, .57)); f = k.mat("FRACT", k.mat("MULTIPLY", u, 6.2)); c = k.mat("SUBTRACT", f, .5); arco = k.mat("MULTIPLY", k.mat("MULTIPLY", c, c), .22)
        alto = grano(k.mat("ADD", v, arco), u, 120., 6.); extra = f
    elif acabado == "perlado":
        vo = k.n("ShaderNodeTexVoronoi", {"Vector": o, "Scale": 8.5, "Randomness": .0}); d = vo.outputs["Distance"]; alto = k.mat("ADD", k.mat("MULTIPLY", k.mat("SINE", k.mat("MULTIPLY", d, 75.)), .25), grano(x, y, 60., 60.)); extra = d
    plana = k.cara_plana(); h = alto
    if acabado == "rayas": h = k.mat("ADD", k.mat("MULTIPLY", alto, .12), k.mat("MULTIPLY", extra, 3.6))
    if acabado == "perlado": h = k.mat("ADD", alto, k.mat("MULTIPLY", extra, -2.))
    b = k.n("ShaderNodeBump", {"Height": h, "Strength": k.mat("MULTIPLY", plana, fuerza), "Distance": .02}); k.pon(k.b.inputs["Normal"], b.outputs[0])
    k.pon(k.b.inputs["Roughness"], k.n("ShaderNodeMix", {"Factor": plana, "A": pulido, "B": k.mat("ADD", bruto - .06, k.mat("MULTIPLY", alto, .12))}).outputs[0])
    return k.m


def rubi():
    k = Nodos("rubi"); k.base(Base_Color=(.75, .006, .045, 1), Roughness=.04, IOR=1.76, Transmission_Weight=.55, Coat_Weight=1., Emission_Color=(.8, .01, .05, 1), Emission_Strength=.05); return k.m


def zafiro():
    """Cristal barato de calcular: se ve a través y solo refleja por fuera; el canto brilla más. Con tratamiento azulado."""
    k = Nodos("zafiro"); f = k.n("ShaderNodeFresnel", {"IOR": 1.35}); g = k.n("ShaderNodeBsdfGlossy", {"Color": (.8, .88, 1, 1), "Roughness": .015}); t = k.n("ShaderNodeBsdfTransparent", {"Color": (.985, .99, 1, 1)})
    k.pon(k.sal.inputs[0], k.n("ShaderNodeMixShader", {0: k.mat("MULTIPLY", f.outputs[0], k.mat("MULTIPLY", k.rango(k.cara_plana(), 0., 1., 2.2, .14), k.rango(k.n("ShaderNodeNewGeometry").outputs["Backfacing"], 0., 1., 1., 0.))), 1: t.outputs[0], 2: g.outputs[0]}).outputs[0]); return k.m


def cuero(color=(.105, .035, .014)):
    """Becerro liso: grano muy fino, vetas suaves y algo de brillo encerado."""
    k = Nodos("cuero"); o = k.n("ShaderNodeTexCoord").outputs["Object"]; veta = k.n("ShaderNodeTexNoise", {"Vector": o, "Scale": 2.2, "Detail": 7., "Roughness": .62}).outputs[0]
    poro = k.n("ShaderNodeTexVoronoi", {"Vector": o, "Scale": 34.}, feature="F1").outputs["Distance"]; fino = k.n("ShaderNodeTexNoise", {"Vector": o, "Scale": 90., "Detail": 3.}).outputs[0]
    c = k.n("ShaderNodeMixRGB", {0: k.rango(veta, .32, .68), 1: (*[x * .45 for x in color], 1), 2: (*[min(1, x * 1.25) for x in color], 1)}); k.base(Base_Color=c.outputs[0], Roughness=k.rango(veta, .3, .7, .36, .5), Coat_Weight=.12, Coat_Roughness=.3)
    b = k.n("ShaderNodeBump", {"Height": k.mat("ADD", poro, k.mat("MULTIPLY", fino, .4)), "Strength": .28, "Distance": .02}); k.pon(k.b.inputs["Normal"], b.outputs[0]); return k.m


def mate(nombre, color, bruto=.5): k = Nodos(nombre); k.base(Base_Color=(*color, 1), Roughness=bruto); return k.m


def luminoso(nombre, color=(.75, .85, .7)): k = Nodos(nombre); k.base(Base_Color=(*color, 1), Roughness=.6); return k.m
