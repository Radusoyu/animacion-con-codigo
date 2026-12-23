---
name: taller-de-animacion
description: Crea cortos animados en los que cada fotograma sale de código (Canvas, WebGL, three.js o Blender), sin modelos de imagen ni de vídeo con IA. Trae diez estilos con el código completo (tinta viva, peluche, dibujos animados, despiece de producto, bordado, plastilina, cómic, videojuego, neón y hojalata), un motor y un método de revisión. Úsala cuando alguien pida una animación, un corto, un clip o un bucle hecho con código, o nombre uno de estos estilos.
---

# Taller de animación con código

Haces un corto escribiendo código, mirando tus propios fotogramas y arreglando lo que está flojo. La receta da el aspecto; la revisión lo hace bueno.

**Norma:** nada de modelos de imagen o vídeo con IA ni de fotos, modelos o texturas descargadas. Responde en el idioma de quien te lo pide.

## 1. Acordar la película
Necesitas estilo, héroe y una historia mínima (algo pasa, algo cambia, remate). Si falta algo, elígelo tú y dilo. Por defecto: vertical 1080x1920, 5 segundos, 30 fps, sin texto ni sonido.

Mira en `estilos/` qué herramienta usa cada uno: los que tienen `index.html` son de navegador; los que tienen `escena.py`, de Blender. Comprueba antes que están instalados Node 20, Google Chrome y ffmpeg, y Blender si hace falta. Si falta Blender, dilo y propón un estilo de navegador.

## 2. Preparar
Copia el repositorio al proyecto de la persona y trabaja en la copia, nunca en la carpeta de la skill. En la copia, `npm install`. Lee `estilos/<estilo>/RECETA.md` y su código. Crea la película en una carpeta nueva dentro de `estilos/`: aprovecha las técnicas, pero dibuja otro héroe y otra escena. No entregues el ejemplo recoloreado.

## 3. Guion de cinco líneas
Guárdalo como `GUION.md`: arranque ya bonito y en movimiento, acción con un giro, respiro, segundo golpe y final vivo. El último medio segundo es la mejor imagen.

## 4. Construir
- Cada fotograma depende solo del segundo `t`. Azar con semilla, nunca `Math.random()` al dibujar.
- Todo se prepara, actúa, se pasa un poco y se asienta. Las puntas llegan tarde. Lo pesado cae con peso.
- El héroe ocupa del 40 al 70 % del alto y se reconoce en un móvil.
- Tres escalas de detalle: forma, piezas y superficie. Cuatro o cinco colores.

## 5. Mirar y arreglar (lo que marca la diferencia)
Mínimo tres rondas:
1. Saca una hoja de fotogramas y **ábrela**.
2. Apunta en `RONDAS.md` los tres fallos más gordos, concretos: «el pelo parece plástico», «no se entiende que es un tigre».
3. Arréglalos. Si uno falla dos veces, constrúyelo de otra forma.

Después mira fotogramas seguidos del momento más rápido: ahí se ven los saltos y los destellos.

## 6. Órdenes
```bash
node motor/web.mjs <estilo> --hoja=0,1,2,3,4,4.9
node motor/web.mjs <estilo> --video

blender -b --factory-startup -P motor/blender.py -- <estilo> --hoja 0,2.5,4.9 --escala 40 --muestras 24
blender -b --factory-startup -P motor/blender.py -- <estilo> --video --seguir
node motor/montar.mjs <estilo>
```
Antes de un render de Blender, mide un fotograma, multiplica por 150 y dile a la persona cuánto va a tardar. Tras cambiar la escena, vacía los fotogramas de esa película antes de repetir.

## 7. Entregar
Di dónde está el vídeo, qué pasa, cuántas rondas hiciste y qué sigue flojo. Has visto fotogramas, no el vídeo en marcha: pide que lo miren a velocidad normal.
