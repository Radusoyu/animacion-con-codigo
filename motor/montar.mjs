// Une los fotogramas en un mp4 y saca una hoja de comprobación del archivo final.
//   node motor/montar.mjs <estilo> [--dur=5]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
export function hoja(fotos, destino, col = 6) {
  const n = fotos.length, c = Math.min(col, n);
  ff(...fotos.flatMap((f) => ['-i', f]), '-filter_complex',
    fotos.map((_, i) => `[${i}]scale=320:-2,setsar=1[s${i}]`).join(';') + ';' + fotos.map((_, i) => `[s${i}]`).join('') + `concat=n=${n}:v=1:a=0,tile=${c}x${Math.ceil(n / c)}`,
    '-frames:v', '1', '-q:v', '3', destino);
}
export function montar(raiz, estilo, total = 150, fps = 30) {
  const fr = path.join(raiz, 'salida', estilo, 'fotogramas'), mp4 = path.join(raiz, 'salida', estilo + '.mp4');
  for (let i = 0; i < total; i++) if (!fs.existsSync(path.join(fr, `f_${String(i).padStart(4, '0')}.png`))) throw Error('falta el fotograma ' + i);
  ff('-framerate', String(fps), '-i', path.join(fr, 'f_%04d.png'), '-frames:v', String(total), '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
    '-vf', 'scale=1080:1920:flags=lanczos:out_color_matrix=bt709:out_range=tv', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', mp4);
  const p = Math.max(1, Math.floor((total - 1) / 17));
  ff('-i', mp4, '-vf', `select='not(mod(n,${p}))',scale=300:-2,tile=6x3`, '-fps_mode', 'passthrough', '-frames:v', '1', '-q:v', '3', path.join(raiz, 'salida', estilo + '_hoja.jpg'));
  console.log('->', mp4);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = process.argv.find((x) => x.startsWith('--dur=')); const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  montar(raiz, process.argv[2], Math.round(+(d ? d.slice(6) : 5) * 30));
}
