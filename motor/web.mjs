// Genera una película web (Canvas 2D, WebGL o three.js) fotograma a fotograma.
//   node motor/web.mjs <estilo> --hoja=0,1,2.5      hoja de contacto en salida/<estilo>/hoja.jpg
//   node motor/web.mjs <estilo> --hoja=1.2-1.8      todos los fotogramas entre dos segundos
//   node motor/web.mjs <estilo> --video             salida/<estilo>.mp4
//   opciones: --q=.3 (borrador), --desde=0 --hasta=75 (tramo, sin montar), --seguir (conserva lo ya hecho)
// Contrato: estilos/<estilo>/index.html tiene <canvas id="c"> de 1080x1920 y define
//   window.listo (promesa) y window.pinta(t, q), que dibuja el segundo t sin depender del anterior.
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { montar, hoja } from './montar.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const estilo = process.argv[2];
const op = Object.fromEntries(process.argv.slice(3).map((x) => { const [k, v] = x.replace(/^--/, '').split('='); return [k, v ?? true]; }));
if (!estilo || !fs.existsSync(path.join(raiz, 'estilos', estilo, 'index.html')) || !(op.hoja || op.video)) {
  console.error('uso: node motor/web.mjs <estilo> --hoja=0,1,2 | --video'); process.exit(2);
}
const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!chrome) { console.error('No encuentro Google Chrome. Indica su ruta en CHROME_PATH.'); process.exit(2); }

const FPS = 30, total = Math.round(+(op.dur || 5) * FPS), q = +(op.q || 1);
const dir = path.join(raiz, 'salida', estilo), fr = path.join(dir, 'fotogramas');
fs.mkdirSync(fr, { recursive: true });
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glsl': 'text/plain' };
const srv = http.createServer((rq, rs) => {   // solo sirve esta carpeta, solo en este ordenador
  const u = decodeURIComponent(new URL(rq.url, 'http://x').pathname);
  const f = path.resolve(raiz, '.' + (u.endsWith('/') ? u + 'index.html' : u));
  if (!f.startsWith(raiz + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rs.statusCode = u === '/favicon.ico' ? 204 : 404; return rs.end(); }
  rs.setHeader('content-type', tipos[path.extname(f)] || 'application/octet-stream'); rs.end(fs.readFileSync(f));
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const nav = await puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 600000,
  args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
let fallos = 0;
try {
  const pg = await nav.newPage();
  await pg.setViewport({ width: 1080, height: 1920 });
  pg.on('pageerror', (e) => { fallos++; console.error('ERROR', e.message); });
  pg.on('console', (m) => console.log('[película]', m.text().slice(0, 1200)));
  pg.on('response', (r) => { if (r.status() >= 400) { fallos++; console.error(r.status(), r.url()); } });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/estilos/${estilo}/`, { waitUntil: 'load' });
  await pg.waitForFunction('window.pinta', { timeout: 60000 });
  await pg.evaluate(() => window.listo);
  const foto = async (t, f) => {
    const b = await pg.evaluate(async (t, q) => { await window.pinta(t, q); return document.getElementById('c').toDataURL('image/png').slice(22); }, t, q);
    fs.writeFileSync(f, Buffer.from(b, 'base64'));
  };
  const t0 = Date.now();
  if (op.hoja) {
    const ts = String(op.hoja).split(',').flatMap((x) => {
      const m = x.match(/^([\d.]+)-([\d.]+)(?:\/(\d+))?$/); if (!m) return [+x];
      const r = []; for (let i = Math.round(m[1] * FPS); i <= Math.round(m[2] * FPS); i += +(m[3] || 1)) r.push(i / FPS); return r;
    });
    const fs_ = []; for (const t of ts) { const f = path.join(dir, `t_${t.toFixed(3)}.png`); await foto(t, f); fs_.push(f); }
    hoja(fs_, path.join(dir, 'hoja.jpg'));
  } else {
    const a = +(op.desde || 0), b = Math.min(+(op.hasta || total), total);
    for (let i = a; i < b; i++) {
      const f = path.join(fr, `f_${String(i).padStart(4, '0')}.png`);
      if (op.seguir && fs.existsSync(f)) continue; await foto(i / FPS, f);
    }
    if (!op.desde && !op.hasta) montar(raiz, estilo, total, FPS);
  }
  console.log('hecho en', ((Date.now() - t0) / 1000).toFixed(0), 's');
} finally { await nav.close(); srv.close(); }
process.exit(fallos ? 1 : 0);
