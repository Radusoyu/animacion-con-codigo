# Peluche

**Qué se ve.** Un monstruo de pelo encogido espía con un ojo, se sacude y el pelo estalla en volumen. Descubre la cámara, se asusta, se acerca a olfatearla, estornuda y acaba con un guiño y una sonrisa.

## Cómo se construye
- Blender con Cycles y nada descargado: el cuerpo, los ojos y el pelo salen de fórmulas.
- `actuacion.py` es el guion: listas de (segundo, valor) para altura, giro, párpados, boca, orejas, viento y cámara. Aquí se dirige al personaje sin tocar nada más.
- `cuerpo.py` es la forma: una pera con hocico, una línea de boca que se separa y arrastra la piel, y brazos, orejas y cuernos hechos con tubos.
- `escena.py` pone materiales, pelo, ojos y luz.
- El pelo son unos 125.000 pelos en dos longitudes. Solo se peinan unos 5.600 mechones guía; los demás siguen al suyo y se juntan en la punta.
- El ojo tiene tres piezas: globo, iris hundido con fibras y una córnea que solo refleja. La ventana que se ve en él es la luz principal, partida en cuatro cristales.

## Movimiento
- Los ojos van antes que la cabeza, y cada salto lleva antes un encogimiento.
- El pelo persigue al cuerpo con un muelle: llega tarde y se pasa. El muelle se calcula entero al empezar, así cada fotograma sale igual aunque se haga suelto.
- En el estornudo el viento se abre alrededor de la cara; si solo empuja hacia atrás, el pelo se aplasta y no se nota.

## Luz
- Ventana cálida y suave delante, dos contras fuertes detrás (naranja y rosa) que encienden el borde del pelo, y fondo verde azulado que hace saltar el naranja. Poca profundidad de campo, con el foco siempre en los ojos.

## Errores reales y su arreglo
- Párpados pelados que parecían bolas: llevan pelo corto y se deforman igual que el ojo.
- Sonrisa inquietante con muchos dientes: dos paletas separadas y dos colmillos.
- La piel atravesaba el ojo: el cuerpo se hunde detrás de cada ojo.
- Hilos de pelo cruzando la boca, que de lejos parecían cristales: el pelo de un labio ya no se agrupa con el del otro.
- El ojo asomaba por el centro del párpado cerrado: la córnea sobresale menos que el grosor del párpado.
- Las orejas se cruzaban en el susto por el rebote del muelle: tienen un tope de giro.

## Para hacer otra película del mismo estilo
- Colores: las constantes de arriba de `escena.py`. Dos para el pelo, uno para cara y tripa, uno de acento y el fondo contrario.
- Largo y cantidad de pelo: `LARGO_PELO`, `PELOS` y `MECHONES`. Menos pelos, menos espera.
- Otra mascota: cambia `ancho`, `hocico`, `oreja` y `cuerno` en `cuerpo.py`.
- Otra historia: cambia solo `actuacion.py`. Prueba primero `ALTO`, `ABRE_I`, `ABRE_D` y `BOCA`.

Probar: `blender -b --factory-startup -P motor/blender.py -- peluche --hoja 0,1,3.6,4.9 --escala 35 --muestras 20`.
