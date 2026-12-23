# Dibujos: una presentadora que habla y cambia el mundo de un chasquido

## Qué aspecto tiene
Dibujo animado moderno en dos dimensiones: contorno oscuro que engorda y adelgaza, colores planos, una sola sombra de borde limpio y un filo de luz. La chica es pelirroja, con pecas, cazadora corta y mucho pelo. Vive en dos mundos con colores opuestos: un estudio amarillo y una isla de noche con un sol enorme.

## Cómo se construye
- Todo se dibuja en un lienzo normal del navegador. No hay imágenes ni librerías.
- `trazo.js` tiene la herramienta principal, `forma`: rellena, repite la silueta desplazada para sacar la sombra y el filo de luz, y pone encima el contorno de grosor variable.
- `personaje.js` guarda la cara como puntos en tres dimensiones. Al girar la cabeza se giran los puntos, y la nariz se adelanta a los ojos. Por eso el giro convence aunque sea un dibujo.
- `mano.js` dobla cada dedo por sus tres falanges. Los gestos (abierta, señalar, pinza, chasquido, puño, victoria) son una tabla de números.
- `mundos.js` pinta los dos escenarios por capas y los seis iconos. `escena.js` lleva la actuación.

## Cómo se mueve
- La entrada: sale estirada desde detrás de la mesa, se pasa de altura, se aplasta al caer y se asienta.
- El habla: doce formas de boca encadenadas en `HABLA`. Cada boca se forma justo antes de su sonido.
- El pelo y los pendientes recuerdan dónde estaba la cabeza hace unas centésimas; así llegan tarde.
- El chasquido: la escena se dibuja dos veces, una por mundo, y la segunda se recorta con una mancha que crece desde los dedos.

## La luz
En el estudio la sombra es del mismo tono, más tostada. En la isla, el filo de luz es naranja, como el sol de detrás. Ese cambio de filo es lo que hace creíble el nuevo escenario.

## Lo que falló y cómo se arregló
- Los codos se doblaban hacia la cara: ahora salen siempre hacia fuera.
- La manga se cruzaba consigo misma en el codo: se pinta en dos piezas con la unión fundida.
- Las manos tapaban la boca y los ojos: todas las posturas pasan por fuera del pelo.
- Los iconos le cruzaban la cara al ir y volver de la mano: giran a la altura del pecho.
- Las palmeras a medio brotar parecían pulpos: ahora suben ya formadas.

## Qué cambiar para hacer otra
- Colores de piel, pelo y ropa: `DIA` y `NOCHE`, al principio de `escena.js`.
- Lo que dice: la lista `HABLA`, con el segundo y la letra de cada boca.
- Los gestos: `mI` y `mD` (dónde va cada mano) y `GI` y `GD` (qué forma tiene).
- El momento del cambio: `CHASQUIDO`. Si lo mueves, mueve también las posturas de alrededor.
- El segundo mundo: la función `isla`. Escribe otra igual y cámbiala en `mundo(...)`.
