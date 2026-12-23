# Tinta viva

**Qué se ve.** Una pincelada negra cruza un papel de arroz, revienta y de ella sale un dragón que sube por todo el vertical. Un sol bermellón se sella de golpe y una ola de pan de oro le recorre las escamas.

## Cómo se construye
- WebGL2 y nada más: ni imágenes, ni modelos, ni fuentes. Tres archivos: `escena.js` (guion, cámara y agua), `dragon.js` (el dibujo) y `sombreadores.js` (papel, tinta y luz).
- El dragón es una cinta que avanza por un camino de puntos. Sobre ella se pintan escamas, aletas, melena, patas y cabeza, todo con trazos de anchura variable.
- Cada trazo guarda cuánta tinta, cuánto rojo y cuánto oro lleva. El color final sale de cuánta luz se come cada pigmento, por eso los cruces oscurecen como en la acuarela.
- Debajo corre una simulación de agua: el agua avanza según lo que resiste el papel y arrastra el pigmento. De ahí salen las plumas y el borde oscuro.

## Movimiento
- 0-0,8 s: pincelada y pausa. 0,84 s: estallido. Hasta 3,1 s: el cuerpo sube en S y rueda. 3,1-3,5 s: respiro. 3,57 s: sol y rugido. Hasta 4,6 s: ola de oro.
- La cabeza mira un poco por delante del camino, y la melena y los bigotes llegan tarde: ese retraso es lo que da peso.
- El agua da 12 pasos fijos por fotograma y empieza de cero si se retrocede. Así cada fotograma sale siempre igual.

## Luz
- Papel cálido con fibra y una arruga que se levanta en el estallido. El único brillo fuerte es el oro, y se reserva para el final.

## Errores reales y su arreglo
- El dragón dejaba un rastro gris que ensuciaba el papel: ahora solo mancha entre un 3 y un 5 %.
- La tinta parecía desenfocada en vez de abrirse: se cambió el desenfoque por un frente de agua que empuja el pigmento.
- La cara parecía una careta recortada: se añadieron aguadas y mechones encima de la mejilla.
- Los bigotes dejaban un abanico de fantasmas: los trazos finos ya no mojan el papel.
- El hocico se salía del cuerpo en las curvas: la cabeza se orienta con el camino que tiene delante.
- El sol tardaba y salía lavado: ahora se sella en dos fotogramas.

## Para hacer otra película del mismo estilo
- Colores: `COLOR`, arriba de `escena.js`. Con tres basta: negro, un rojo y un metal.
- Tiempos y sitio de los golpes: `PINCELADA`, `ESTALLIDO`, `SALTO` y `SOL`.
- Otro recorrido: cambia los puntos de `PASOS` en `dragon.js`; el cuerpo los sigue solo.
- Otro animal: conserva la cinta y la clase `Pintura`, y rehaz cabeza, patas y aletas. Una carpa o una grulla salen con el mismo método.
- Más o menos sangrado: `PASOS_AGUA`. Más pasos, tinta más abierta y render más lento.

Probar: `node motor/web.mjs tinta_viva --hoja=0,0.9,2,3.6,4.9`. Vídeo: `node motor/web.mjs tinta_viva --video`.
