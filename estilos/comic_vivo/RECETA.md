# Cómic vivo

Una gata con capa cruza la página de un cómic impreso, rompe las viñetas al saltar y acaba posando delante de la luna.

## Aspecto
- Papel crema, tinta negra y tres planchas de color (cian, magenta y amarillo) un poco desajustadas.
- Los colores no se eligen en RGB: se piden como cantidad de cada plancha, `cmy(1, .82, .08)`. La trama los convierte en puntos.
- Negro rotundo en la sombra, con el borde peinado a plumilla. Contorno grueso por abajo y fino por donde da la luz.

## Cómo se construye
1. `gata.js` guarda el esqueleto y las poses clave, en grados. De ahí salen 32 huesos con forma de cono redondeado.
2. `imprenta.js` funde esos huesos en una sola piel con campos de distancia: cada píxel busca dónde toca el cuerpo. La gata es 3D de verdad, por eso puede girar y venirse encima.
3. La capa es una malla que nace en el cuello, ondula y choca con el cuerpo.
4. `ciudad.js` dibuja el decorado en dos lienzos: uno de color y otro de tinta.
5. La prensa lo junta todo: contorno, sombras negras, puntos, desajuste y fibra del papel.
6. `escena.js` es el montaje: tiempos, cámara, saltos y cortes.

## Movimiento
- Galope de cuatro patas con las delanteras y las traseras a contratiempo; el lomo se arquea y se estira.
- Antes de cada salto se agacha. Al caer se aplasta y luego recupera.
- En el aire crece y proyecta sombra sobre la página: así parece que sale del papel.
- El corte a la última página va escondido detrás de la capa.

## Luz
- Una luz principal arriba a la izquierda y un filo de contraluz al otro lado.
- Los puntos crecen donde cae la luz, así que la trama también modela el volumen.

## Errores que tuvimos y su arreglo
- El forro naranja con sombra cian salía verde sucio: ahora el forro es carmesí.
- Los trozos del borde le tapaban la cara: casi todos pasan por detrás.
- El muslo atravesaba la capa al correr: la tela se empuja fuera de cada hueso.
- En los saltos se le salía la cabeza de cuadro: gira antes hacia el lector.
- En la portada las patas pisaban el aire: la cornisa se rehízo a la medida de la pose.

## Para hacer otra película con este estilo
- Tiempos, trama, grosor de línea y desajuste: arriba de `escena.js`.
- Otra pose: copia una de `POSES` en `gata.js` y cambia los ángulos.
- Otro pelaje: las manchas están en el bloque de color del programa `GATA`, en `imprenta.js`.
- Otro animal: cambia largos y radios en `esqueleto()` y la función `testa()` de la cabeza.
- Otro lugar: `calle()` y `tejado()` son independientes de la gata; la prensa imprime lo que le dibujes.
