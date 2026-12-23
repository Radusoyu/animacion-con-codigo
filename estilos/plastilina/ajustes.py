"""Todo lo que apetece cambiar está aquí: colores, tiempos y actuación."""
COLORES = {
    "piel": "#e8a57c", "rubor": "#d9604c", "nariz": "#dd7a5c", "boca": "#4a0f14", "lengua": "#cf5560", "diente": "#f4ead0",
    "ceja": "#241714", "pelo": "#a99bb5", "panuelo": "#c8321f", "lunar": "#f6e8c8", "jersey": "#6a3463", "delantal": "#efdfbd",
    "tortilla": "#f5ab22", "tostado": "#b8560f", "sarten": "#26262b", "mango": "#8a4a26",
    "pared": "#2b8079", "azulejo": "#e7dcc0", "madera": "#b9814c", "mostaza": "#dca02f", "verde": "#5c8f4a", "tomate": "#cf3d26",
}
# Momentos clave, en segundos
NACE, LANZA, CAE = 0.5, 1.68, 3.6
GIRO = (2.08, 0.62, 0.34)   # pirueta: cuándo empieza la cabeza, cuánto dura y cuánto tarda en seguirla la base
MUESTRAS = 20

# Actuación. Cada línea cambia solo lo que nombra; entre dos líneas se pasa con suavidad.
# boca: ancho, arriba, abajo (apertura), risa (curva), sesgo, dientes, lengua · cejas: altura (d/i) e inclinación (d/i)
# ojos: apertura (d/i), miran (x, z) · cabeza: ladea, asiente, gira, estira · cuerpo: estira, inclina · sartén y mano libre: posición
INICIO = dict(ancho=.34, arriba=.02, abajo=.02, risa=.1, sesgo=0, dientes=0, lengua=0, alto_d=0, alto_i=0, inc_d=0, inc_i=0, abre_d=1, abre_i=1, mira_x=0, mira_z=0,
              ladea=0, asiente=0, gira=0, estira=1, cuerpo=1, inclina=0, sarten=(-1.22, -1.55, 1.2), vuelca=0, mano=(1.25, -.95, .95), palma=0)
ACTUACION = [
    (0.95, dict(abre_d=.1, abre_i=.1, ancho=.2)),
    (1.10, dict(abre_d=1.1, abre_i=1.1, alto_d=.16, alto_i=.16, ancho=.42, risa=.2)),
    (1.22, dict(mira_x=-.7, mira_z=-.55, asiente=.16, gira=-.28, alto_d=.02, alto_i=.02, ancho=.5, risa=.24)),
    (1.45, dict(cuerpo=.86, estira=.93, sarten=(-1.22, -1.55, .8), vuelca=.18, alto_d=-.13, alto_i=-.13, inc_d=.3, inc_i=.3, abre_d=.6, abre_i=.6, ancho=.3, risa=-.12, sesgo=.05, lengua=1, inclina=-.06)),
    (1.58, dict(cuerpo=.83, estira=.92, sarten=(-1.22, -1.55, .72))),
    (1.72, dict(cuerpo=1.14, estira=1.1, sarten=(-1.4, -1.55, 1.72), vuelca=-.24, alto_d=.3, alto_i=.3, inc_d=-.12, inc_i=-.12, abre_d=1.25, abre_i=1.25, ancho=.26, arriba=.15, abajo=.24, risa=0, sesgo=0, lengua=0, mira_x=-.35, mira_z=.8, asiente=-.22, gira=-.12, inclina=.02, mano=(1.55, -.7, 1.9), palma=1)),
    (1.95, dict(cuerpo=1.0, estira=1.02, sarten=(-1.25, -1.55, 1.35), vuelca=0, mira_x=-.2, mira_z=1, asiente=-.34)),
    (2.10, dict(cuerpo=.9, estira=.95, mira_z=.5, asiente=-.1, inclina=-.04)),
    (2.35, dict(cuerpo=1.12, estira=1.1, ancho=.5, arriba=.1, abajo=.22, risa=.22, alto_d=.3, alto_i=.3, mira_x=0, mira_z=.2, inclina=0, sarten=(-1.3, -1.55, 1.75), mano=(1.75, -.4, 2.0))),
    (2.80, dict(cuerpo=1.04, asiente=0)),
    (3.02, dict(mira_x=0, mira_z=0, asiente=.04, ladea=-.13, gira=0, abre_d=.62, abre_i=.62, alto_d=.22, alto_i=-.06, inc_d=-.1, inc_i=.16, ancho=.52, arriba=.03, abajo=.05, risa=.26, sesgo=.07, mano=(1.3, -.95, 1.0), palma=0, sarten=(-1.2, -1.55, 1.3))),
    (3.40, dict(ladea=-.16, abre_d=.12, alto_d=.26, cuerpo=1.03)),
    (3.58, dict(ladea=-.08, cuerpo=1.05, estira=1.06)),
    (3.67, dict(cuerpo=.74, estira=.62, ladea=0, abre_d=1.5, abre_i=1.5, alto_d=-.05, alto_i=-.05, inc_d=0, inc_i=0, ancho=.5, arriba=.05, abajo=.05, risa=-.1, sesgo=0, sarten=(-1.25, -1.55, .75), mano=(1.6, -.7, .8))),
    (3.80, dict(cuerpo=1.08, estira=1.14, sarten=(-1.15, -1.55, 1.15))),
    (3.92, dict(cuerpo=.96, estira=.95, ancho=.4, arriba=.02, abajo=.02, risa=-.03)),
    (4.02, dict(cuerpo=1.0, estira=1.0, abre_d=1.0, abre_i=1.0, mira_z=1.0, alto_d=.05, alto_i=.05)),
    (4.22, dict(mira_z=1.0)),
    (4.34, dict(mira_z=0, abre_d=.72, abre_i=.72, ancho=.34)),
    (4.50, dict(ancho=.3, ladea=.02, mano=(1.4, -.95, 1.2))),
    (4.64, dict(ancho=.76, arriba=.15, abajo=.17, risa=.26, sesgo=.08, dientes=1, alto_d=.34, alto_i=-.08, inc_d=-.2, inc_i=.3, abre_d=1.18, abre_i=.5, ladea=.17, asiente=-.03, cuerpo=1.05, estira=1.05, mano=(1.08, -1.3, 1.9), palma=1)),
    (4.78, dict(cuerpo=.99, estira=.99)), (5.0, dict(cuerpo=1, estira=1, ladea=.19)),
]
