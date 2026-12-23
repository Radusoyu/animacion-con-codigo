# Neón: un flamenco de tubos que se suelta de la pared

## Qué aspecto tiene
Un rótulo antiguo de cristal en un callejón mojado. El arco y las olas son turquesa; el flamenco, coral y ámbar. Pared de ladrillo, lluvia y un charco que lo refleja todo.

## Cómo se construye
- Usa three.js, pero casi todo está en los materiales, escritos a mano en `materiales.js`.
- `flamenco.js` convierte una postura (cuello, alas, patas) en una lista de curvas. `tubos.js` las vuelve cristal, con un núcleo encendido, sus capuchones y sus soportes.
- Cada tubo encendido es además una luz con forma de línea. El ladrillo, el metal y el agua reciben la luz de los tubos de verdad, no una mancha pintada.
- El charco dibuja la escena otra vez, boca abajo, y la deforma con las ondas.
- `revelado.js` junta doce instantes por fotograma para que lo rápido deje estela, añade el halo y ajusta el color final.

## Cómo se mueve
- Se enciende por tramos y con parpadeo, como un rótulo viejo.
- Aletea como los rótulos de verdad: hay tres alas de tubo fijas y se encienden por turnos.
- A los 2,2 s hay un cortocircuito y el ave se suelta. Vuela en curva hacia la cámara y deja cintas de luz.
- A los 3,5 s aterriza en el charco: columnas de neón líquido, gotas y ondas de color.

## La luz
No hay ninguna lámpara fuera de cuadro. Si apagas los tubos, casi todo queda negro. Por eso el ladrillo cambia de turquesa a rojo cuando se enciende el ave.

## Lo que falló y cómo se arregló
- Los tubos vistos de punta salían oscuros: el brillo se mide ahora cruzado al eje del tubo.
- El coral se quemaba hasta el blanco: núcleo más saturado y menos fuerza.
- Las ondas del charco parecían una diana: se rompieron en filamentos irregulares.
- El charco era corto y no reflejaba al ave: charco mayor y cámara más baja.
- Los bordes muy brillantes salían con dientes: se comprimen antes de sumar los doce instantes.

## Qué cambiar para hacer otra
- Los colores: `COLOR`, al principio de `escena.js`.
- Los momentos clave: `T` (`suelta` y `golpe`).
- El animal: reescribe `flamenco.js` para que devuelva otras curvas; el resto sirve igual.
- La cámara: la lista `CAMARA`.
- Si va lento, baja `INSTANTES` de doce a seis: habrá menos estela.
