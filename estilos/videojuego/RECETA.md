# Videojuego

Un jerbo explorador corre por un desierto hecho de vajilla, pisa una tetera con patas y sale disparado contra el cristal de la tele. Atraviesa la pantalla y cae en la alfombra convertido en cubos.

## Aspecto
- Juego de 256 x 192 píxeles, ampliado diez veces justas y sin suavizar.
- Paleta corta: verdes agua al fondo; ocre, crema y carmesí para el héroe; magenta para el enemigo.
- Cada material es una rampa de cinco tonos: luz, base, sombra, oscuro y línea. El contorno se aclara donde da la luz y desaparece por dentro si no hay salto de fondo.

## Cómo se construye
1. `jerbo.js` y `cangrejo.js` describen a los personajes con bolas y barras que se doblan por posturas.
2. `escultor.js` los convierte en una rejilla de cubos. Mirada de frente da el dibujo plano; cara a cara da la malla con volumen. Es el mismo personaje, por eso cuadra al salir.
3. `mundo.js` dibuja siete capas de fondo una sola vez. Las tazas salen de una función de torno.
4. `juego.js` es el guion de lo que pasa dentro de la pantalla.
5. `habitacion.js` y `materiales.js` montan la tele, el cristal de tubo, la alfombra y las luces.
6. `escena.js` lleva la cámara y la salida; `revelado.js`, el enfoque y el resplandor.

## Movimiento
- Dentro del juego, quince dibujos por segundo y posiciones enteras. Las capas avanzan píxeles completos.
- La carrera son ocho dibujos. Bufanda y orejas van con retraso.
- Al salir, el héroe es una lámina de cubos con los colores del dibujo. En tres fotogramas coge fondo y luz propia.
- En el aire da medio tirabuzón, de frente a perfil y vuelta. Siempre se ven la cara o el perfil y las orejas.
- Ese vuelo se calcula en doce instantes por fotograma, con un barrido corto para no perder la silueta.

## Luz
- La pantalla ilumina de verdad: panel verde agua hacia la habitación y reflejo en la madera.
- Una lámpara cálida, fuera de cuadro, modela los cubos. Cada cubo tiene el canto redondeado en el sombreador.

## Errores que tuvimos y su arreglo
- La caja de la tele tapaba el cristal y todo salía negro: se retrasó, con un fondo negro detrás del vidrio.
- El marco recortaba el arranque con dos franjas: el hueco se hizo mayor que la imagen.
- La voltereta hacia delante era una masa naranja y enseñaba el trasero: se cambió por el medio tirabuzón.
- Brazo y patas quedaban negros en el aire: luz de relleno solo en el héroe (`relleno`) y solo mientras vuela.
- Ojos y mofletes se confundían en volumen: llevan un cerco marrón.
- Un brillo turquesa asomaba bajo la alfombra: la madera se vuelve mate cerca de la cámara.
- La mano que saluda se perdía tras la mejilla: codo más abierto y brazo cuatro cubos más largo por tramo.

## Para hacer otra película con este estilo
- Tiempos: `T` en `juego.js`. Tamaño, caída y distancia de cámara: arriba de `escena.js`.
- Colores: `TINTAS` en `escultor.js` y las listas de cada capa en `mundo.js`.
- Otro héroe: cambia las piezas de `jerbo()`; el dibujo plano y los cubos salen solos.
- Otra postura: copia una de `POSES` y ajusta los grados.
