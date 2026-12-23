// Convierte una lista de tubos en una sola malla y en luces (un segmento luminoso por cada trozo de tubo).
// Tubo: { pts:[[x,y,z]...], r, color:[r,g,b], brillo, hasta (0..1: cuánto se ha encendido), negro:[a,b], tipo }
import * as THREE from 'three';
export const TIPO = { neon: 0, metal: 1, vidrio: 2, goma: 3 };
const LADOS = 10;

export class Tubos {
  constructor(material, maxPuntos) {
    this.max = maxPuntos * LADOS; const g = this.geo = new THREE.BufferGeometry();
    this.a = {};
    for (const [n, k] of [['position', 3], ['normal', 3], ['aCol', 3], ['aDat', 4], ['aTan', 3]]) { const b = new THREE.BufferAttribute(new Float32Array(this.max * k), k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); this.a[n] = b; }
    this.idx = new THREE.BufferAttribute(new Uint32Array(this.max * 6), 1); g.setIndex(this.idx);
    this.malla = new THREE.Mesh(g, material); this.malla.frustumCulled = false;
  }
  pon(tubos) {
    const P = this.a.position.array, N = this.a.normal.array, C = this.a.aCol.array, D = this.a.aDat.array, G = this.a.aTan.array, I = this.idx.array;
    let v = 0, q = 0;
    for (const t of tubos) {
      const p = t.pts, n = p.length; if ((v + n * LADOS) > this.max) throw Error('faltan puntos en la malla de tubos');
      let nx = 0, ny = 0, nz = 1;                       // marco que se arrastra a lo largo del tubo, sin retorcerse
      for (let i = 0; i < n; i++) {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
        let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        let e = nx * tx + ny * ty + nz * tz; nx -= e * tx; ny -= e * ty; nz -= e * tz;
        let m = Math.hypot(nx, ny, nz); if (m < .05) { nx = ty; ny = -tx; nz = .01; m = Math.hypot(nx, ny, nz) || 1; } nx /= m; ny /= m; nz /= m;
        const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, u = i / (n - 1);
        const enc = (t.brillo ?? 0) * Math.min(1, Math.max(0, ((t.hasta ?? 1) * 1.04 - u) / .04));
        const neg = t.negro && u > t.negro[0] && u < t.negro[1] ? 1 : 0;
        for (let k = 0; k < LADOS; k++) {
          const w = k / LADOS * 6.28318, c = Math.cos(w), s = Math.sin(w), o = v * 3, x = nx * c + bx * s, y = ny * c + by * s, z = nz * c + bz * s;
          P[o] = p[i][0] + x * t.r; P[o + 1] = p[i][1] + y * t.r; P[o + 2] = p[i][2] + z * t.r; N[o] = x; N[o + 1] = y; N[o + 2] = z; G[o] = tx; G[o + 1] = ty; G[o + 2] = tz;
          C[o] = t.color[0]; C[o + 1] = t.color[1]; C[o + 2] = t.color[2];
          D[v * 4] = u; D[v * 4 + 1] = enc; D[v * 4 + 2] = neg; D[v * 4 + 3] = t.tipo ?? 0;
          if (i < n - 1) { const k2 = (k + 1) % LADOS - k; I[q++] = v; I[q++] = v + k2; I[q++] = v + LADOS; I[q++] = v + k2; I[q++] = v + LADOS + k2; I[q++] = v + LADOS; }
          v++;
        }
      }
    }
    for (const b of Object.values(this.a)) { b.clearUpdateRanges(); b.addUpdateRange(0, v * b.itemSize); b.needsUpdate = true; }
    this.idx.clearUpdateRanges(); this.idx.addUpdateRange(0, q); this.idx.needsUpdate = true; this.geo.setDrawRange(0, q);
  }
}

export class Luces {      // textura de 3 filas: extremo A, extremo B y color
  constructor(max) { this.max = max; this.d = new Float32Array(max * 3 * 4); this.tex = new THREE.DataTexture(this.d, max, 3, THREE.RGBAFormat, THREE.FloatType); this.n = 0; }
  vacia() { this.n = 0; }
  segmento(a, b, c) { if (this.n >= this.max) throw Error('faltan luces'); const i = this.n++ * 4, f = this.max * 4; this.d.set([...a, 0], i); this.d.set([...b, 0], i + f); this.d.set([...c, 0], i + 2 * f); }
  deTubos(tubos, paso = .24) {
    for (const t of tubos) {
      if (!(t.brillo > .01) || t.tipo) continue;
      const p = t.pts, n = p.length; let L = 0; for (let i = 1; i < n; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]);
      const k = Math.max(1, Math.round(L / paso));
      for (let i = 0; i < k; i++) {
        const u = (i + .5) / k; if (t.negro && u > t.negro[0] && u < t.negro[1]) continue;
        const e = t.brillo * Math.min(1, Math.max(0, ((t.hasta ?? 1) * 1.04 - u) / .04)); if (e < .01) continue;
        const f = e * L / k * t.r / .021;
        this.segmento(p[Math.round(i / k * (n - 1))], p[Math.round((i + 1) / k * (n - 1))], t.color.map((x) => x * f));
      }
    }
  }
  sube() { this.tex.needsUpdate = true; return this.n; }
}
