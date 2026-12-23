# Plastilina en stop-motion

Una bola de plastilina se amasa sola y se convierte en una cocinera. Lanza la tortilla, se luce con una pirueta y le cae en la cabeza.

**Aspecto.** Muñeca hecha a mano en una cocina de miniatura: huellas dactilares, bordes blandos, colores mal mezclados y el fondo desenfocado, como en una foto muy de cerca.
**Técnica.** Blender (Cycles). Todas las formas salen de fórmulas; no hay modelos ni fotos.

## Cómo se construye
1. `barro.py` tiene las tres piezas básicas: la bola, el churro y el cacharro girado. Todo sale de ahí, como en la mesa de plastilina.
2. El material suma capas de relieve: anillos torcidos (las huellas), rayas finas (la herramienta) y bultos blandos (los dedos). La piel deja pasar un poco de luz.
3. `cocinera.py` monta el personaje. La boca es un hueco que se hunde en la cara; las cejas son dos churros que siempre van pegados a la frente.
4. `decorado.py` pone la cocina, con un material más sencillo porque va desenfocada.

## Movimiento
- Va a doses: cada pose dura dos fotogramas. Solo se calculan 75 poses y la otra mitad son copias.
- En cada pose la superficie cambia un pelo, como si alguien hubiera vuelto a tocar la figura.
- 0 a 1 s: la bola se aplasta para coger impulso, crece y va cogiendo sus colores.
- 1,7 s: se agacha y lanza la tortilla.
- 2,1 s: la cabeza empieza a girar y el cuerpo la sigue tarde, así que se retuerce como un trapo.
- 3,6 s: le cae la tortilla, se aplasta, se queda seria y acaba con una sonrisa enorme.
- Toda la actuación está en una tabla de `ajustes.py`: en cada momento se escribe solo lo que cambia.

## Luz
Una ventana cálida a la izquierda, una luz fría de contra que separa el pelo del fondo y una lamparita sobre la balda.

## Errores que tuvimos y su arreglo
- Las cejas flotaban al subir: ahora se apoyan siempre en la cabeza y tienen un tope.
- La tortilla se atravesaba con las cejas y la sartén: cae plana, inclinada hacia atrás, y luego se dobla.
- La manga asomaba dentro de la sartén: codo más bajo y sartén más adelante.
- Los dientes parecían guisantes: más cuadrados y casi sin relieve.
- Tardaba casi medio minuto por pose: fondo sencillo y luz por dentro solo en la piel.

## Para hacer otra película así
- Colores, tiempos y gestos: `ajustes.py`.
- Otro personaje: cambia nariz, cejas, pañuelo y ropa en `cocinera.py`; la boca y los ojos sirven igual.
- Si va lento, baja `MUESTRAS` y usa `--escala 75`.
