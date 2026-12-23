# Despiece

Anuncio de reloj de lujo. Las piezas flotan en capas, se montan en cascada y el reloj echa a andar. No lleva marca ni letras.

## Aspecto
- Cinco colores: acero, oro rosa, azul de tornillo templado, rojo rubí y piel coñac. El fondo es casi negro con un centro cálido.
- El lujo está en el contraste: las caras planas van cepilladas y los cantos biselados, pulidos como un espejo.

## Cómo se construye
1. `formas.py` es el taller. Dibuja cada pieza en plano con círculos y brazos que se funden, saca el contorno y lo convierte en chapa con bisel. Las piezas redondas salen de girar un perfil, como en un torno.
2. `materiales.py` da el acabado. Un mismo metal mira hacia dónde apunta cada cara: si es plana, la cepilla; si es un bisel, la pule.
3. `escena.py` coloca las ruedas. La distancia entre ejes sale del número de dientes, y el giro de cada rueda se calcula para que sus huecos reciban los dientes de la anterior. Por eso engranan de verdad.
4. Cada pieza guarda cuatro datos: su sitio, cuánto se separa al flotar, cuándo encaja y cuánto gira al entrar.

## Movimiento
- 0-1 s: la cámara está metida entre las ruedas y sale hacia atrás.
- 1-2,8 s: todo cae en su sitio, de dentro afuera. Las piezas aceleran, se pasan un pelo y asientan. Los tornillos entran girando.
- 3,45 s: la cámara se lanza al volante justo cuando arranca, las agujas corren hasta las 10:09 y una franja de luz cruza el metal.
- 4,7 s: plano de catálogo a tres cuartos.

## Luz
- Cinco paneles grandes con los bordes difuminados. En metal pulido no se ve la luz, se ve el reflejo del panel: si el borde es suave, el reflejo es limpio.
- Un sexto panel, estrecho y potente, viaja por encima al final. Es el barrido.

## Errores que tuvimos
- El cristal parecía un plato blanco. Su cara de abajo reflejaba como un espejo; ahora solo refleja la de fuera, y poco.
- El reloj abierto era una columna fina y lejana. Se juntaron las piezas y se acercó la cámara.
- En el plano del volante, media pantalla era caja negra. La cámara baja ahora casi desde arriba.
- Los puentes salían blancos y con manchas. Acero más oscuro, menos grano y rayas más hondas.
- La piel parecía barro seco. Se quitaron las escamas y se dejó un grano fino.
- El volante parecía saltar: giraba demasiado entre un fotograma y el siguiente. Se le dio menos recorrido.
- Cada fotograma tardaba 25 segundos. Menos muestras y no guardar datos entre fotogramas lo dejó por debajo de 10.
- Había piezas que se atravesaban (el tambor con una rueda, un puente con el volante). Se corrigió revisando alturas y radios, no a ojo.

## Para hacer otra película
- Colores, separación, momento del montaje, del arranque y hora final: arriba de `escena.py`.
- Otro producto: borra lo que hay en `construye_reloj` y crea tus piezas con `chapa`, `torno` y `tubo`. Cada una se añade con `pieza(objeto, desplazamiento, segundo en que encaja)`.
- La cámara son listas de pares segundo y valor en `posar`: giro, altura, distancia y punto mirado.
