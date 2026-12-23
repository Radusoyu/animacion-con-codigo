"""Genera una película de Blender por fotogramas (Cycles). Respeta un turno: solo una película usa la gráfica a la vez.
  blender -b --factory-startup -P motor/blender.py -- <estilo> --hoja 0,1,2.5 [--escala 40] [--muestras 24]
  blender -b --factory-startup -P motor/blender.py -- <estilo> --video [--desde 0 --hasta 150] [--seguir]
Contrato: estilos/<estilo>/escena.py define  construir()  (crea la escena)  y  posar(t)  (la coloca en el segundo t).
Después: node motor/montar.mjs <estilo>"""
import argparse, importlib.util, os, sys, tempfile, time
import bpy
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = argparse.ArgumentParser(); p.add_argument("estilo"); p.add_argument("--hoja"); p.add_argument("--video", action="store_true")
p.add_argument("--escala", type=int, default=100); p.add_argument("--muestras", type=int, default=0)
p.add_argument("--desde", type=int, default=0); p.add_argument("--hasta", type=int, default=150); p.add_argument("--seguir", action="store_true")
a = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
carpeta = os.path.join(RAIZ, "estilos", a.estilo); sys.path.insert(0, carpeta)
spec = importlib.util.spec_from_file_location("escena", os.path.join(carpeta, "escena.py")); esc = importlib.util.module_from_spec(spec); spec.loader.exec_module(esc)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene; s.render.engine = "CYCLES"; s.render.resolution_x, s.render.resolution_y = 1080, 1920; s.render.fps = 30
s.render.use_persistent_data = False; s.cycles.use_denoising = True; s.cycles.samples = 96  # con datos guardados, cada fotograma tardaba el triple
pr = bpy.context.preferences.addons["cycles"].preferences
for tipo in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
    try: pr.compute_device_type = tipo
    except TypeError: continue
    pr.get_devices(); g = [d for d in pr.devices if d.type == tipo]
    if g:
        for d in pr.devices: d.use = d.type == tipo
        s.cycles.device = "GPU"; break
esc.construir()
s.render.resolution_percentage = a.escala
if a.muestras: s.cycles.samples = a.muestras
s.render.image_settings.file_format = "PNG"
class Turno:
    """Cede la gráfica entre fotogramas para que varias películas avancen sin saturar el equipo."""
    def __enter__(self):
        self.f = open(os.path.join(tempfile.gettempdir(), "turno_grafica.lock"), "w")
        try:
            import fcntl; fcntl.flock(self.f, fcntl.LOCK_EX)
        except ImportError: pass
    def __exit__(self, *_): self.f.close()
def foto(t, ruta):
    esc.posar(t); s.render.filepath = ruta
    with Turno():
        t0 = time.time(); bpy.ops.render.render(write_still=True)
    print(f"FOTO {t:.3f}s en {time.time() - t0:.1f}s -> {ruta}", flush=True)
sal = os.path.join(RAIZ, "salida", a.estilo)
if a.hoja:
    for t in [float(x) for x in a.hoja.split(",")]: foto(t, os.path.join(sal, f"t_{t:.3f}.png"))
elif a.video:
    for i in range(a.desde, a.hasta):
        f = os.path.join(sal, "fotogramas", f"f_{i:04d}.png")
        if not (a.seguir and os.path.exists(f)): foto(i / 30, f)
