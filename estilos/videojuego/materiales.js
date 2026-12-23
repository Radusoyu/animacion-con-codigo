// Materiales de la habitación y de la tele. Todas las texturas se dibujan aquí, con código.
import * as THREE from 'three';
import { azar } from './utiles.js';

const textura = (an, al, pinta, rep) => {
  const c = document.createElement('canvas'); c.width = an; c.height = al; pinta(c.getContext('2d'), an, al);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
};

// ---------- Pantalla de tubo ----------
export const uTubo = { juego: { value: null }, crt: { value: 0 }, golpe: { value: 99 }, centro: { value: new THREE.Vector2(.5, .5) }, sale: { value: 99 }, brillo: { value: 1 }, seg: { value: 0 } };
export const matTubo = () => new THREE.ShaderMaterial({
  uniforms: uTubo,
  vertexShader: `uniform float crt, golpe, sale; uniform vec2 centro; varying vec2 vU; varying vec3 vP;
  void main(){ vU=uv; vec3 p=position; vec2 q=uv*2.-1.;
    p.z = crt*(9.*(1.-q.x*q.x*.8)*(1.-q.y*q.y*.8)-5.);                                   // el vidrio abomba
    float d=distance(uv*vec2(256.,192.),centro*vec2(256.,192.));
    p.z += crt*9.*exp(-d*d/1500.)*exp(-sale*7.)*cos(sale*24.)*step(0.,sale);              // y se comba al salir el héroe
    vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform sampler2D juego; uniform float crt, golpe, sale, brillo, seg; uniform vec2 centro; varying vec2 vU; varying vec3 vP;
  const vec2 N=vec2(256.,192.);
  vec3 pixel(vec2 u){ vec2 t=u*N, s=floor(t+.5); return textureLod(juego,(s+clamp((t-s)/max(fwidth(t),vec2(1e-4)),-.5,.5))/N,0.).rgb; }  // cuadrado nítido sin dientes
  void main(){
    vec2 u=vU, c=(u-centro)*N; float d=length(c);
    float onda=0.; if(golpe>0.&&golpe<1.) onda+=3.2*sin(d*.22-golpe*46.)*exp(-golpe*8.)*smoothstep(golpe*420.+10.,golpe*420.-30.,d);
    if(sale>0.&&sale<1.5) onda+=6.*sin(d*.20-sale*34.)*exp(-sale*4.2)*smoothstep(sale*300.+14.,sale*300.-30.,d);
    u+=c/max(d,1.)*onda*crt/N;
    vec3 k=pixel(u);
    vec3 halo=textureLod(juego,u,2.5).rgb*.55+textureLod(juego,u,4.5).rgb*.45;                                    // resplandor dentro del vidrio
    float pie=fwidth(vU.y*N.y), li=.5+.5*cos((vU.y*N.y-.5)*6.28318); 
    float raya=mix(1.,mix(.50,1.22,li),smoothstep(.75,.3,pie));
    float px=vU.x*N.x*3.; vec3 tri=mix(vec3(1.),1.+.42*cos(6.28318*(px/3.-vec3(.17,.5,.83))),smoothstep(.16,.07,fwidth(vU.x*N.x)));
    vec3 t=k*raya*tri*1.06+halo*.17; t*=1.+.035*sin(vU.y*7.-seg*9.);
    vec2 q=abs(vU-.5)*N, r=q-(N*.5-vec2(20.)-3.5); float bor=length(max(r,0.))-20.; vec2 g=vU*2.-1.;
    t*=smoothstep(1.,-2.5,bor)*(1.-.34*dot(g*g,g*g)*.5-.10*dot(g,g));
    vec3 V=normalize(cameraPosition-vP); vec3 n=normalize(vec3(g*vec2(.16,.13),1.)); 
    t+=vec3(.05,.04,.06)*pow(1.-max(dot(V,n),0.),3.);
    t+=vec3(1.,.95,.8)*exp(-pow((d-sale*340.)/13.,2.))*exp(-sale*5.5)*.55*step(0.,sale)*step(sale,1.);
    gl_FragColor=vec4(mix(k,t,crt)*brillo,1.); }`,
});

// ---------- Cubitos del héroe ----------
export const uCubo = { plano: { value: 0 }, relleno: { value: 0 } };
export function matCubos() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uCubo);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tangente, planoColor; attribute float oclusion; varying vec3 vTa, vBi, vPl; varying vec2 vQ; varying float vOc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTa=normalize(normalMatrix*tangente); vBi=normalize(normalMatrix*cross(normal,tangente)); vBi*=sign(dot(cross(normal,tangente),vec3(1.))); vPl=planoColor; vQ=uv; vOc=oclusion;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float plano, relleno; varying vec3 vTa, vBi, vPl; varying vec2 vQ; varying float vOc;')
      .replace('#include <normal_fragment_maps>', `vec2 bq=vQ*2.-1.; vec2 bi=sign(bq)*smoothstep(.70,1.,abs(bq))*.75;                                         // canto redondeado de cada cubo
        normal=normalize(normal+vTa*bi.x+vBi*bi.y);`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat junta=smoothstep(.86,1.,max(abs(vQ.x*2.-1.),abs(vQ.y*2.-1.))); diffuseColor.rgb*=mix(1.,vOc*(1.-.30*junta),1.-plano)*(1.-plano);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vPl*plano+diffuseColor.rgb*relleno*(.55+.45*max(normal.z,0.));');
  };
  return m;
}

// ---------- Suelo, alfombra y pared ----------
export const uSuelo = { juego: uTubo.juego, crt: uTubo.crt };
export function matSuelo() {
  const t = textura(1024, 1024, (g, W) => {
    const tonos = ['#5a3130', '#4d2a2e', '#643832', '#472530', '#57302c'];
    for (let c = 0; c < 8; c++) { let y = -azar(c + 3) * 500; while (y < W) { const h = 420 + azar(c * 7 + y) * 260, id = Math.floor(azar(c * 31 + y) * 5), x = c * 128; g.fillStyle = tonos[id]; g.fillRect(x, y, 128, h);
      for (let i = 0; i < 46; i++) { const o = azar(i * 3.1 + c + y); g.strokeStyle = `rgba(${o > .5 ? '20,6,14' : '190,110,80'},${.05 + .10 * azar(i + y)})`; g.lineWidth = .6 + 2 * azar(i * 9 + c); g.beginPath(); const X = x + 128 * azar(i + c * 17 + y); g.moveTo(X, y); g.bezierCurveTo(X + 10 * (o - .5), y + h * .3, X - 14 * (o - .5), y + h * .6, X + 6 * (o - .5), y + h); g.stroke(); }
      g.fillStyle = 'rgba(12,4,12,.75)'; g.fillRect(x, y, 128, 4); g.fillRect(x, y, 4, h); g.fillStyle = 'rgba(255,180,130,.10)'; g.fillRect(x + 4, y, 2, h); y += h; } }
  }, [2.4, 2.4]);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .42 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uSuelo);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMu=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMu; uniform sampler2D juego; uniform float crt;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float lejos=1.-smoothstep(180.,420.,vMu.z); roughnessFactor=mix(1.,roughnessFactor,lejos); diffuseColor.rgb*=mix(.45,1.,lejos);')   // mate cerca de la cámara: sin brillo turquesa
      .replace('#include <emissivemap_fragment>', `{ vec3 R=reflect(normalize(vMu-cameraPosition),vec3(0.,1.,0.)); float s=-vMu.z/min(R.z,-.001); vec3 H=vMu+R*s; vec2 u=(H.xy+vec2(128.,96.))/vec2(256.,192.);   // el suelo encerado refleja la tele
        float bo=.05+s*.0006; float en=smoothstep(-bo,bo,u.x)*smoothstep(1.+bo,1.-bo,u.x)*smoothstep(-bo,bo,u.y)*smoothstep(1.+bo,1.-bo,u.y); float ve=.6+.8*diffuseColor.r*3.;
        totalEmissiveRadiance+=textureLod(juego,clamp(u,.02,.98),clamp(2.4+s*.012,0.,6.)).rgb*en*crt*ve*step(1.,vMu.z)*(1.-smoothstep(180.,330.,vMu.z))*(.02+.34*pow(1.-R.y,4.)); }`);
  };
  return m;
}
export const matAlfombra = () => new THREE.MeshStandardMaterial({ roughness: 1, map: textura(2048, 2048, (g, W) => {
  g.translate(W / 2, W / 2); const an = [[1, '#d9b487'], [.94, '#8e2348'], [.80, '#4a1f4e'], [.62, '#d9b487'], [.585, '#1f7480'], [.44, '#8e2348'], [.30, '#d9b487'], [.265, '#4a1f4e']];
  for (const [r, c] of an) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * W / 2, 0, 7); g.fill(); }
  const anillo = (n, r, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.2832); g.translate(0, -r * W / 2); f(); g.restore(); } };
  anillo(36, .87, () => { g.fillStyle = '#d9b487'; g.beginPath(); g.moveTo(0, -42); g.lineTo(34, 30); g.lineTo(-34, 30); g.fill(); });
  anillo(24, .71, () => { g.fillStyle = '#d5405a'; g.beginPath(); g.ellipse(0, 0, 26, 56, 0, 0, 7); g.fill(); g.fillStyle = '#d9b487'; g.beginPath(); g.ellipse(0, 0, 9, 30, 0, 0, 7); g.fill(); });
  anillo(18, .515, () => { g.fillStyle = '#d9b487'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.fillStyle = '#1f7480'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); });
  for (let r = 12; r < W / 2; r += 11) { const n = Math.round(r * .52); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r; g.strokeStyle = i % 2 ? 'rgba(255,230,200,.13)' : 'rgba(20,4,20,.30)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r, a, a + 5 / r * 1.1); g.stroke(); } }
}) });
export const matPared = () => new THREE.MeshStandardMaterial({ roughness: .92, map: textura(512, 512, (g, W) => {
  g.fillStyle = '#46295a'; g.fillRect(0, 0, W, W); g.fillStyle = '#523068'; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, W);
  const hoja = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#a0587a'; for (const a of [-1.1, -.55, 0, .55, 1.1]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-13, -32, 0, -66); g.quadraticCurveTo(13, -32, 0, 0); g.fill(); g.restore(); } g.fillStyle = '#eaa070'; g.beginPath(); g.arc(0, 8, 8, 0, 7); g.fill(); g.restore(); };
  for (const [x, y] of [[96, 130], [352, 130], [224, 386], [480, 386], [-32, 386]]) hoja(x, y, 1.05);
}, [5, 4]) });
export const matLoza = () => new THREE.MeshStandardMaterial({ roughness: .22, map: textura(1024, 256, (g, W, H) => {
  g.fillStyle = '#f3ecd6'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f8c94'; g.fillRect(0, 22, W, 14); g.fillRect(0, 214, W, 18);
  for (let i = 0; i < 8; i++) { g.save(); g.translate(64 + i * 128, 122); g.fillStyle = '#1f8c94'; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -28, 12, 20, 0, 0, 7); g.fill(); } g.fillStyle = '#e62f45'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.restore(); }
}) });
export const liso = (color, roughness = .5, mas = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...mas });
