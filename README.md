# Animación con código

**Diez estilos de animación hechos con código por Claude. Sin modelos de vídeo con IA, sin fotos y sin plantillas.** Cada fotograma sale de un programa que puedes leer, cambiar y volver a sacar.

<table>
<tr>
<td align="center" width="20%"><img src="docs/tinta_viva.gif" alt="Tinta viva" width="160"><br><b><a href="estilos/tinta_viva/RECETA.md">Tinta viva</a></b><br><sub>Una pincelada que despierta a un dragón</sub></td>
<td align="center" width="20%"><img src="docs/peluche.gif" alt="Peluche" width="160"><br><b><a href="estilos/peluche/RECETA.md">Peluche</a></b><br><sub>Un monstruo al que se le mueve cada pelo</sub></td>
<td align="center" width="20%"><img src="docs/dibujos.gif" alt="Dibujos animados" width="160"><br><b><a href="estilos/dibujos/RECETA.md">Dibujos animados</a></b><br><sub>Un personaje que te mira y te habla</sub></td>
<td align="center" width="20%"><img src="docs/despiece.gif" alt="Despiece de producto" width="160"><br><b><a href="estilos/despiece/RECETA.md">Despiece de producto</a></b><br><sub>Un reloj que se monta en el aire</sub></td>
<td align="center" width="20%"><img src="docs/bordado.gif" alt="Bordado" width="160"><br><b><a href="estilos/bordado/RECETA.md">Bordado</a></b><br><sub>Un tigre que ruge, puntada a puntada</sub></td>
</tr>
<tr>
<td align="center" width="20%"><img src="docs/plastilina.gif" alt="Plastilina" width="160"><br><b><a href="estilos/plastilina/RECETA.md">Plastilina</a></b><br><sub>Una cocinera amasada fotograma a fotograma</sub></td>
<td align="center" width="20%"><img src="docs/comic_vivo.gif" alt="Cómic" width="160"><br><b><a href="estilos/comic_vivo/RECETA.md">Cómic</a></b><br><sub>Una heroína que se salta las viñetas</sub></td>
<td align="center" width="20%"><img src="docs/videojuego.gif" alt="Videojuego" width="160"><br><b><a href="estilos/videojuego/RECETA.md">Videojuego</a></b><br><sub>El protagonista se escapa de la tele</sub></td>
<td align="center" width="20%"><img src="docs/neon.gif" alt="Neón" width="160"><br><b><a href="estilos/neon/RECETA.md">Neón</a></b><br><sub>Un flamenco que se suelta de la pared</sub></td>
<td align="center" width="20%"><img src="docs/hojalata.gif" alt="Hojalata" width="160"><br><b><a href="estilos/hojalata/RECETA.md">Hojalata</a></b><br><sub>Un robot al que solo hay que darle cuerda</sub></td>
</tr>
</table>

Lo comparto desde [Vive de lo Tuyo](https://www.vivedelotuyo.com). Si quieres hacer los tuyos acompañado, estamos en [la comunidad](https://ir.vivedelotuyo.com/comunidad-taller).

## Empezar
Necesitas [Claude Code](https://claude.com/claude-code). Pídeselo así, tal cual:

> Instala esta skill: https://github.com/Radusoyu/animacion-con-codigo. Comprueba qué me falta en el ordenador y dímelo antes de instalar nada.

Después, pide tu primer corto:

> Usa la skill taller-de-animacion. Hazme un corto de 5 segundos en vertical con el estilo «neón»: una medusa que se despega del muro y nada por un callejón con lluvia. Enséñame las hojas de fotogramas de cada ronda.

Si prefieres instalarla a mano:

```bash
git clone https://github.com/Radusoyu/animacion-con-codigo ~/.claude/skills/taller-de-animacion
cd ~/.claude/skills/taller-de-animacion && npm install
```

## Qué necesitas
- **Para los seis estilos de navegador:** Node 20 o superior, Google Chrome y ffmpeg.
- **Para los cuatro de Blender:** además, [Blender](https://www.blender.org/download/), que es gratuito. Tardan más y agradecen una buena tarjeta gráfica.

Está hecho y probado en un Mac con chip de Apple. En Windows y Linux debería funcionar, pero no lo he comprobado.

## Los diez estilos
| Estilo | Qué pasa | Se hace con |
|---|---|---|
| [Tinta viva](estilos/tinta_viva/) | Una pincelada que despierta a un dragón | Navegador |
| [Peluche](estilos/peluche/) | Un monstruo al que se le mueve cada pelo | Blender |
| [Dibujos animados](estilos/dibujos/) | Un personaje que te mira y te habla | Navegador |
| [Despiece de producto](estilos/despiece/) | Un reloj que se monta en el aire | Blender |
| [Bordado](estilos/bordado/) | Un tigre que ruge, puntada a puntada | Navegador |
| [Plastilina](estilos/plastilina/) | Una cocinera amasada fotograma a fotograma | Blender |
| [Cómic](estilos/comic_vivo/) | Una heroína que se salta las viñetas | Navegador |
| [Videojuego](estilos/videojuego/) | El protagonista se escapa de la tele | Navegador |
| [Neón](estilos/neon/) | Un flamenco que se suelta de la pared | Navegador |
| [Hojalata](estilos/hojalata/) | Un robot al que solo hay que darle cuerda | Blender |

En cada carpeta está el código completo y una `RECETA.md`: cómo está construido, los errores que salieron y qué tocar para hacer el tuyo.

## Sacar uno de los ejemplos
```bash
npm install
node motor/web.mjs tinta_viva --hoja=0,1,2,3,4,4.9
node motor/web.mjs tinta_viva --video
```
Con Blender:
```bash
blender -b --factory-startup -P motor/blender.py -- hojalata --video --seguir --escala 75 --muestras 24
node motor/montar.mjs hojalata
```
Los vídeos salen en `salida/`, en vertical, a 1080x1920 y 30 fotogramas por segundo, sin sonido.

## El truco
La primera versión casi nunca es buena. Lo que cambia el resultado es este bucle:

1. Claude saca una hoja con sus propios fotogramas y la mira.
2. Apunta los tres fallos más gordos.
3. Los arregla y vuelve a empezar.

Los ejemplos de aquí pasaron por entre cinco y nueve rondas. Está todo explicado en [SKILL.md](SKILL.md).

## Uso
El código tiene licencia [MIT](LICENSE): puedes usarlo, cambiarlo y cobrar por lo que hagas con él. Haz personajes tuyos; estos ejemplos están para aprender de ellos.

## Sigue por aquí
- **[Comunidad Vive de lo Tuyo](https://ir.vivedelotuyo.com/comunidad-taller):** para hacer tus animaciones con ayuda y enseñar lo que te salga.
- **[Newsletter](https://www.vivedelotuyo.com/?utm_source=github&utm_medium=readme&utm_campaign=reel_taller):** noticias, tutoriales más a fondo y animaciones nuevas.
