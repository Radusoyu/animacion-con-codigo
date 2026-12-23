# Hojalata: un robot de cuerda que despierta y descubre que tiene alas

## Qué aspecto tiene
Un juguete antiguo de chapa pintada, de unos quince centímetros, sobre la mesa de un taller. Rojo, crema, verde botella y mostaza, con latón en los ojos y la llave. La pintura ha saltado en los cantos y asoma el metal.

## Cómo se construye
- `litografia.py` dibuja con números las láminas impresas: relojes, dientes, rombos, cenefas y plumas. Cada tinta va un poco descuadrada, como en los juguetes de verdad.
- `chapa.py` es el taller: hace piezas por secciones, siluetas planas, engranajes, remaches y todos los materiales.
- `robot.py` monta el personaje. Cada pieza cuelga de una articulación con nombre (`torso`, `cabeza`, `codoD`…).
- El pecho tiene un hueco de verdad, con cinco engranajes que giran detrás del cristal.
- Los ojos son diafragmas de ocho láminas, como los de una cámara. Se cierran para parpadear.
- `escena.py` tiene el taller, las luces, la cámara y la actuación.

## Cómo se mueve
- La llave gira a golpes, con un clic cada 0,18 s. El cuerpo tiembla cada vez más hasta que despierta.
- Los movimientos llegan a golpe, se pasan y vuelven. Es lo que los hace mecánicos.
- En los pasos, el cuerpo se balancea hacia la pierna de apoyo y las piernas se alargan como un catalejo.
- Antes del salto se agacha y frunce el ceño. En el aire da una vuelta entera y se abren siete plumas por lado.
- Los tornillos de la mesa saltan con cada pisotón. Ese detalle es el que da el peso.

## La luz
Una ventana cálida a la izquierda, contraluz naranja y un poco de azul en la sombra. La ventana es un objeto que brilla: se refleja en la chapa y le da forma. Las bombillas del fondo se vuelven discos porque el objetivo está muy abierto.

## Lo que falló y cómo se arregló
- Los ojos estaban metidos en la cabeza y no se encendían: salieron cuatro centímetros de escena hacia delante.
- Las plumas salían grises, con toda la pintura saltada: en las piezas planas solo se gasta el filo.
- Al saludar, las alas parecían un tocado: ahora se abren hacia los lados y dejan libre la cabeza.
- El iris se quemaba a blanco: menos fuerza y un naranja más puro.
- Las manos se cortaban en el borde: la cámara se aleja antes de cada gesto amplio.

## Qué cambiar para hacer otra
- Los colores: la línea de tintas, al principio de `litografia.py`.
- Los momentos clave: `DESPIERTA`, `SALTO` y `CAE`, en `escena.py`.
- Los gestos: en `postura`, cada línea es una lista de segundos y valores.
- El desgaste: el número `gasto` de cada pieza. Con 0 queda casi nueva.
- Si tarda mucho, baja `MUESTRAS` o usa `--escala 75`.
