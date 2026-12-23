"""Una cocinera de plastilina que se amasa sola, lanza la tortilla y la recoge... con la cabeza.
ajustes.py: colores, tiempos y actuación · barro.py: la plastilina · cocinera.py: el personaje · decorado.py: la cocina."""
import bpy, numpy as np, os, shutil
from math import sin
from mathutils import Vector
import ajustes as A
import barro, cocinera, decorado

LENTE = 78
def luz(nombre, sitio, mira, potencia, tam, color):
    l = bpy.data.lights.new(nombre, "AREA"); l.energy, l.size, l.color = potencia, tam, color; o = bpy.data.objects.new(nombre, l); o.location = sitio; o.rotation_euler = (Vector(mira) - Vector(sitio)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); return o

def construir():
    global ella, camara
    s = bpy.context.scene; decorado.montar(); ella = cocinera.Cocinera()
    luz("ventana", (-5.5, -5.5, 8), (0, 0, 2.6), 900, 2.4, (1, .86, .68)); luz("contra", (4.6, 1.6, 6.6), (0, 0, 2.8), 520, 1.4, (.62, .82, 1)); luz("relleno", (5, -7, 3), (0, 0, 2.4), 130, 5, (1, .78, .7)); luz("lámpara", (-1.2, 1.9, 8.6), (.3, 3.6, 4.6), 170, .8, (1, .7, .4))
    w = bpy.data.worlds.new("ambiente"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.16, .2, .27, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
    d = bpy.data.cameras.new("cámara"); d.sensor_fit, d.sensor_height, d.lens = "VERTICAL", 36, LENTE; d.dof.use_dof = True; d.dof.aperture_fstop = LENTE / 1000 / (2 * .15); camara = bpy.data.objects.new("cámara", d); bpy.context.collection.objects.link(camara); s.camera = camara
    c = s.cycles; c.samples = A.MUESTRAS; c.adaptive_threshold = .04; c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 4, 2, 2; c.sample_clamp_indirect = 5; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .1
    bpy.app.handlers.render_write.append(repetir)

def repetir(escena, *_):
    """Animación a doses: el fotograma impar es una copia del par. Con --seguir, el motor se lo salta."""
    f = escena.render.filepath; nombre = os.path.basename(f)
    if nombre.startswith("f_") and int(nombre[2:6]) % 2 == 0: shutil.copy(f, os.path.join(os.path.dirname(f), f"f_{int(nombre[2:6]) + 1:04d}.png"))

def actuacion(t):
    """Pose en el segundo t, mezclando las dos líneas de la tabla que lo rodean."""
    P = dict(A.INICIO); antes = 0.0
    for t1, cambios in A.ACTUACION:
        k = float(barro.paso(antes, t1, np.array(t)))
        for n, v in cambios.items(): P[n] = tuple(np.array(P[n]) + (np.array(v) - np.array(P[n])) * k) if isinstance(v, tuple) else P[n] + (v - P[n]) * k
        if t < t1: break
        antes = t1
    P["dientes"] = float(t > 4.55); return P

def posar(t):
    pose = int(t * 15 + 1e-4); t = pose / 15; barro.hervir(pose); ella.colocar(t, actuacion(t), pose)
    # Encuadre: cerca de la bola, se abre para seguir la tortilla y vuelve a la cara
    marcas = [0, .45, .72, 1.05, 1.5, 2.2, 3.1, 3.6, 4.2, 5]; k = [barro.paso(a, b, np.array(t)) for a, b in zip(marcas, marcas[1:])]
    alto, centro = (v[0] + sum((b - a) * q for a, b, q in zip(v, v[1:], k)) for v in ([3.9, 4.0, 5.6, 5.9, 6.4, 7.8, 7.7, 6.9, 6.0, 5.85], [1.2, 1.3, 2.2, 2.45, 2.65, 3.35, 3.3, 2.85, 2.7, 2.75]))
    golpe = np.exp(-max(0, t - A.CAE) * 9) * (t >= A.CAE); lejos = alto * LENTE / 36; mira = Vector((.05 * sin(t * 1.7), 0, centro + .16 * golpe * sin(pose * 2.6))); camara.location = mira + Vector((-.9 + .5 * t, -lejos, .95 + .1 * sin(t))); camara.rotation_euler = (mira - camara.location).to_track_quat("-Z", "Y").to_euler(); camara.data.dof.focus_distance = (mira - camara.location).length - .85
