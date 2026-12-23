# Bordado de seda y oro

Un tigre se borda solo sobre terciopelo verde oscuro y, cuando está terminado, abre los ojos y ruge.

**Aspecto.** Todo está hecho de puntadas de seda (casi 190.000). No hay ni un color plano: cada hebra brilla según hacia dónde va, y al mover la cámara la luz recorre el pelaje.
**Técnica.** WebGL2 a pelo, sin librerías. Unos 2 segundos por fotograma.

## Cómo se construye
1. `patron.js` pinta en un lienzo oculto un tigre sencillo de manchas: naranja, crema, rayas. Solo sirve de guía de color; nunca se ve.
2. Un segundo mapa dice hacia dónde va el pelo en cada punto (sale de la nariz y se abre hacia las mejillas).
3. Un tercero dice cuánto relieve hay: hocico y cejas suben, las cuencas de los ojos bajan.
4. Se reparten miles de puntadas que miran esos tres mapas. Cada una es una tira curva con su largo, su grosor, su tono y el segundo en que se cose.
5. Las flores van pétalo a pétalo, con la puntada del centro hacia fuera y un cordón de oro en el borde.
6. Las agujas siguen un camino y arrastran su hebra. Aguja e hilo comparten la misma distancia recorrida.

## Movimiento
- 0 a 2 s: la cara ya se reconoce y se va cerrando de dentro hacia fuera, mientras la cámara se aleja.
- 2 s: abre los ojos y coge aire. Ese encogerse antes es lo que da fuerza al rugido.
- 2,45 s: ruge. La cabeza se despega de la tela.
- 3,55 s: segundo rugido; detrás salta una melena de hebras de seda y oro que queda ondeando.
- El pelo va con retraso respecto a la cabeza. Sin eso parece una pegatina.

## Luz
Una luz cálida baja y de lado, para que cada hebra dé sombra a la de al lado, y otra fría de contra. El brillo se calcula a lo largo del hilo, como en el pelo, y la torsión lo parte en rayitas. Cada fotograma es la media de 56 tomas con la cámara, el tiempo y la luz un poco movidos: de ahí salen el desenfoque y las sombras blandas.

## Errores que tuvimos y su arreglo
- El tigre se reía: ceño más bajo y boca más alta que ancha.
- El oro parecía neón: menos reflejo y un tope de luz.
- Los párpados parecían ojos en blanco: la línea de pestañas va abajo y sube con el párpado.
- Las agujas iban sueltas de su hilo: el camino se mide por distancia, no por puntos.
- Entre rugidos parecía que sonreía: la boca apenas se cierra y el ceño se queda.

## Para hacer otra película así
- Colores, tiempos y calidad: `ajustes.js`.
- Otro animal: cambia en `patron.js` la guía de color, la dirección del pelo y el relieve. Lo demás sirve igual.
- Si va lento, baja `muestras` a 24 para probar y vuelve a 56 al final.
