"""Láminas impresas: cada chapa lleva un dibujo hecho aquí con distancias (sin archivos), con tintas algo descuadradas."""
import bpy
import numpy as np

def lin(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
ROJO, CREMA, VERDE, MOSTAZA, TINTA, CORAL = "#b3241a", "#f1deb4", "#156a66", "#e3a01f", "#1b1a26", "#dc5a34"

class Lamina:
    """Lienzo de ancho x alto en unidades de escena; y crece hacia arriba y x=0 es el centro (el frente de la pieza)."""
    def __init__(s, ancho, alto, fondo, ppu=900):
        s.w, s.h = int(ancho * ppu), int(alto * ppu); s.X, s.Y = np.meshgrid((np.arange(s.w) + .5) / ppu - ancho / 2, (np.arange(s.h) + .5) / ppu); s.ppu = ppu
        s.a = np.empty((s.h, s.w, 3), np.float32); s.a[:] = lin(fondo); s.r = np.random.default_rng(3)
    def pon(s, d, color, k=1.0):
        c = lin(color)[None, None]; m = np.clip(.5 - d * s.ppu, 0, 1)[..., None] * k; s.a = (s.a * (1 - m) + c * m).astype(np.float32)
    # Distancias. dx, dy: descuadre de la tinta.
    def caja(s, x, y, w, h, r=0, dx=0, dy=0):
        qx, qy = np.abs(s.X - x - dx) - w / 2 + r, np.abs(s.Y - y - dy) - h / 2 + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    def disco(s, x, y, r): return np.hypot(s.X - x, s.Y - y) - r
    def raya(s, x0, y0, x1, y1, g):
        dx, dy = x1 - x0, y1 - y0; k = np.clip(((s.X - x0) * dx + (s.Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(s.X - x0 - k * dx, s.Y - y0 - k * dy) - g / 2
    def estrella(s, x, y, r, n=5, f=.45, giro=0):
        a = np.arctan2(s.X - x, s.Y - y) + giro; p = np.hypot(s.X - x, s.Y - y); t = np.pi / n; q = np.abs((a % (2 * t)) - t)
        ax, ay = r * f * np.cos(0), 0; px, py = p * np.cos(q), p * np.sin(q); bx, by = r * np.cos(t), r * np.sin(t); ex, ey = bx - ax, by - ay; return ((px - ax) * ey - (py - ay) * ex) / np.hypot(ex, ey)
    def marco(s, d, g): return np.abs(d) - g / 2
    def panel(s, x, y, w, h, r, color, filo=.007):   # panel con sombra de trama, tinta descuadrada y contorno
        d = s.caja(x, y, w, h, r, .004, -.003); s.pon(d, color); s.trama(np.maximum(d, -(s.caja(x - .035, y + .035, w, h, r))), TINTA, .5); s.pon(s.marco(s.caja(x, y, w, h, r), filo), TINTA); s.pon(s.marco(s.caja(x, y, w - .03, h - .03, max(r - .015, 0)), .004), TINTA)
    def trama(s, d, color, k=.6, paso=.0115):        # puntos de imprenta
        u, v = (s.X + s.Y) / paso, (s.X - s.Y) / paso; p = np.hypot(u % 1 - .5, v % 1 - .5) * paso - paso * .34; s.pon(np.maximum(d, p), color, k)
    def remaches(s, xs, ys, r=.011):
        for x in xs:
            for y in ys: s.pon(s.disco(x + .002, y - .002, r), TINTA); s.pon(s.disco(x, y, r * .72), MOSTAZA); s.pon(s.disco(x - r * .2, y + r * .25, r * .25), CREMA)
    def esfera(s, x, y, r, ang, color=CREMA):        # reloj de aguja sin cifras
        s.pon(s.disco(x + .004, y - .003, r * 1.14), MOSTAZA); s.pon(s.marco(s.disco(x, y, r * 1.14), .007), TINTA); s.pon(s.disco(x, y, r), color); s.pon(s.marco(s.disco(x, y, r), .005), TINTA)
        for i in range(9):
            a = -2.1 + i * .525; s.pon(s.raya(x + np.sin(a) * r * .72, y + np.cos(a) * r * .72, x + np.sin(a) * r * .88, y + np.cos(a) * r * .88, .006), TINTA if i < 7 else ROJO)
        s.pon(s.raya(x - np.sin(ang) * r * .2, y - np.cos(ang) * r * .2, x + np.sin(ang) * r * .7, y + np.cos(ang) * r * .7, .010), ROJO); s.pon(s.disco(x, y, r * .13), TINTA)
    def imagen(s, nombre):
        s.a *= (1 + .05 * (s.r.random((s.h, s.w, 1)) - .5)); im = bpy.data.images.new(nombre, s.w, s.h, float_buffer=True); im.colorspace_settings.name = "Linear Rec.709"
        im.pixels.foreach_set(np.concatenate([s.a, np.ones((s.h, s.w, 1), np.float32)], 2).astype(np.float32).ravel()); im.update(); return im

def torso(w, h):
    s = Lamina(w, h, ROJO); f = w / 2
    s.pon(s.caja(0, h * .5, .66, h * .93, .05, .004, -.003), CORAL); s.trama(np.maximum(s.caja(0, h * .5, .66, h * .93, .05), s.Y - h * .42), ROJO, .8); s.pon(s.marco(s.caja(0, h * .5, .66, h * .93, .05), .007), TINTA)
    s.panel(0, h * .60, .56, .44, .06, CREMA); s.panel(0, h * .17, .56, .16, .03, VERDE)
    for x, a in ((-.19, -.9), (0, .5), (.19, 1.4)): s.esfera(x, h * .17, .052, a)
    s.remaches((-.245, .245), (h * .60 - .185, h * .60 + .185)); s.remaches(np.arange(-7, 8) * .043, (h * .335,), .008)
    for lado in (-1, 1):
        x = lado * f * .5; s.panel(x, h * .5, .34, h * .74, .04, VERDE); s.pon(s.estrella(x, h * .55, .125, 8, .5), MOSTAZA); s.pon(s.marco(s.estrella(x, h * .55, .125, 8, .5), .006), TINTA); s.pon(s.disco(x, h * .55, .046), CREMA); s.pon(s.marco(s.disco(x, h * .55, .046), .006), TINTA)
        for i in range(4): s.pon(s.raya(x - .11, h * .22 + i * .028, x + .11, h * .22 + i * .028, .010), CREMA)
        s.remaches((x - .145, x + .145), (h * .17, h * .83))
    s.pon(np.abs(np.abs(s.X) - f) - .13, VERDE)
    for y0, c in ((.022, 0), (h - .022, 1)):                    # cenefa de cuadros
        s.pon(np.abs(s.Y - y0) - .022, CREMA); k = ((np.floor(s.X / .022) + np.floor(s.Y / .022)) % 2) * 2 - 1; s.pon(np.where(k > 0, np.abs(s.Y - y0) - .022, 1), TINTA); s.pon(np.abs(np.abs(s.Y - y0) - .025) - .003, TINTA)
    return s.imagen("torso")

def cabeza(w, h):
    s = Lamina(w, h, VERDE); s.pon(s.caja(0, h * .48, .62, h * .86, .09, .004, -.003), CREMA); s.trama(np.maximum(s.caja(0, h * .48, .62, h * .86, .09), s.Y - h * .22), CORAL, .7); s.pon(s.marco(s.caja(0, h * .48, .62, h * .86, .09), .008), TINTA)
    for l in (-1, 1):
        s.pon(s.disco(l * .225 + .004, h * .30, .046), CORAL); s.pon(s.disco(l * .225 - .012, h * .30 + .014, .012), CREMA)                    # mofletes
        x = l * w * .27; s.panel(x, h * .5, .22, h * .66, .05, ROJO)
        for i in range(5): s.pon(s.raya(x - .065, h * .32 + i * .042, x + .065, h * .32 + i * .042, .014), TINTA)
    yb = h * .285; boca = lambda dx=0, dy=0: np.maximum(np.hypot((s.X - dx) / 1.25, s.Y - yb - dy) - .100, s.Y - yb - dy + .012 - s.X ** 2 * 1.6); a = boca()          # sonrisa de media luna con dientes de chapa
    s.pon(boca(.004, -.003), CREMA); s.trama(np.maximum(a, s.Y - yb + .062), ROJO, .8)
    for i in range(-2, 3): s.pon(np.maximum(a, np.abs(s.X - i * .044) - .003), TINTA)
    s.pon(np.maximum(a, np.abs(s.Y - yb + .050 - s.X ** 2 * 1.2) - .003), TINTA); s.pon(s.marco(a, .010), TINTA)
    s.pon(s.estrella(0, h * .82, .045, 5, .45, 0), ROJO); s.pon(np.abs(s.Y - .014) - .014, MOSTAZA); s.pon(np.abs(s.Y - .030) - .003, TINTA); s.remaches(np.arange(-12, 13) * w / 25, (.0145,), .006)
    return s.imagen("cabeza")

def faja(nombre, w, h, base, a, b, n=5):              # tubos de brazos y piernas: rayas, rombos y cenefas
    s = Lamina(w, h, base)
    s.pon(np.abs(s.Y - h * .5) - h * .20, a); s.pon(np.abs(np.abs(s.Y - h * .5) - h * .20) - .003, TINTA); p = w / n; u = (s.X + w) % p - p / 2
    d = (np.abs(u) / (p * .40) + np.abs(s.Y - h * .5) / (h * .16) - 1) * .03; s.pon(d, b); s.pon(np.abs(d) - .003, TINTA)
    for y in (h * .10, h * .90): s.pon(np.abs(s.Y - y) - .012, b); s.pon(np.abs(np.abs(s.Y - y) - .014) - .0025, TINTA)
    return s.imagen(nombre)

def pluma(w, h, i):
    s = Lamina(w, h, (VERDE, CREMA, CORAL)[i % 3]); c2 = (MOSTAZA, ROJO, CREMA)[i % 3]
    for k in range(9): y = h * (.16 + k * .095); s.pon(np.abs(s.Y - y - np.abs(s.X) * -.55) - .013, c2); s.pon(np.abs(np.abs(s.Y - y + np.abs(s.X) * .55) - .015) - .002, TINTA)
    s.pon(np.abs(s.X) - .007, TINTA); s.pon(np.abs(s.X) - .003, MOSTAZA); s.pon(s.estrella(0, h * .90, w * .22, 8, .5), MOSTAZA); return s.imagen(f"pluma{i}")

def bota(w, h):
    s = Lamina(w, h, ROJO); s.pon(np.abs(s.Y - h * .18) - h * .16, MOSTAZA); s.pon(np.abs(s.Y - h * .35) - .004, TINTA)
    for i in range(-14, 15): s.pon(np.maximum(np.abs(s.X - i * w / 28) - .003, s.Y - h * .33), TINTA)
    for i in range(3): s.pon(s.raya(-.06, h * (.55 + i * .13), .06, h * (.60 + i * .13), .011), CREMA); s.pon(s.raya(.06, h * (.55 + i * .13), -.06, h * (.60 + i * .13), .011), CREMA)
    return s.imagen("bota")
