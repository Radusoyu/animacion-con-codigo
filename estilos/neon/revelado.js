// Revelado: suma de instantes (desenfoque de movimiento), halo por niveles, curva de película y grano.
import * as THREE from 'three';
const V = 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pase = (f, un) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: un, vertexShader: V, fragmentShader: 'precision highp float;in vec2 u;layout(location=0) out vec4 s;' + f, depthTest: false, depthWrite: false });
export class Revelado {
  constructor(ren, w, h) {
    this.ren = ren; const op = { type: THREE.HalfFloatType, depthBuffer: false }; const rt = (a, b, o = op) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), o);
    this.suma = rt(w, h, { ...op, type: THREE.FloatType }); this.luz = rt(w, h); this.niv = []; this.sub = [];
    for (let i = 1; i <= 7; i++) { this.niv.push(rt(w >> i, h >> i)); this.sub.push(rt(w >> i, h >> i)); }
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.esc = new THREE.Scene(); this.esc.add(this.q);
    this.mSuma = pase('uniform sampler2D a;uniform float k;void main(){vec3 c=min(texture(a,u).rgb,vec3(30.));s=vec4(c/(1.+max(c.r,max(c.g,c.b)))*k,1.);}', { a: { value: null }, k: { value: 1 } }); this.mSuma.blending = THREE.CustomBlending; this.mSuma.blendSrc = THREE.OneFactor; this.mSuma.blendDst = THREE.OneFactor; this.mSuma.transparent = true;
    this.mDesh = pase('uniform sampler2D a;void main(){vec3 c=texture(a,u).rgb;s=vec4(c/max(1.-max(c.r,max(c.g,c.b)),.02),1.);}', { a: { value: this.suma.texture } });   // deshace la compresión con la que se suma (bordes sin dientes)
    this.mBaja = pase('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float k=exp(-float(i*i+j*j)*.35);c+=k*texture(a,u+vec2(i,j)*p).rgb;w+=k;}s=vec4(c/w,1.);}', { a: { value: null }, p: { value: new THREE.Vector2() } });
    this.mSube = pase('uniform sampler2D a,b;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0);float w=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float g=(i==0?2.:1.)*(j==0?2.:1.);c+=g*texture(b,u+vec2(i,j)*p).rgb;w+=g;}s=vec4(texture(a,u).rgb+k*c/w,1.);}', { a: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.mFin = pase(/* glsl */`uniform sampler2D a,b;uniform float t,halo,expo;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 curva(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=(u-.5);vec3 c;for(int i=0;i<3;i++){vec2 q=.5+d*(1.+(float(i)-1.)*.0011);c[i]=texture(a,q)[i];}
 c=(c+halo*texture(b,u).rgb)*expo;c*=1.-.42*smoothstep(.35,.95,length(d*vec2(.9,1.05))*1.25);
 float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(m),smoothstep(3.,14.,m)*.45);c=curva(c*.62);c=pow(c,vec3(1./2.2));
 c=mix(c,c*c*(3.-2.*c),.18);c+=(h(gl_FragCoord.xy+floor(t*30.)*vec2(37.,17.))-.5)*.022;s=vec4(c,1.);}`, { a: { value: this.luz.texture }, b: { value: this.sub[0].texture }, t: { value: 0 }, halo: { value: .1 }, expo: { value: 1 } });
  }
  pasa(m, dest, limpia = true) { this.q.material = m; this.ren.setRenderTarget(dest); const ac = this.ren.autoClear; this.ren.autoClear = limpia; this.ren.render(this.esc, this.cam); this.ren.autoClear = ac; }
  vacia() { this.ren.setRenderTarget(this.suma); this.ren.clear(); }
  acumula(tex, k) { this.mSuma.uniforms.a.value = tex; this.mSuma.uniforms.k.value = k; this.pasa(this.mSuma, this.suma, false); }
  revela(t, halo, expo) {
    this.pasa(this.mDesh, this.luz); let a = this.luz; for (const n of this.niv) { this.mBaja.uniforms.a.value = a.texture; this.mBaja.uniforms.p.value.set(1 / a.width, 1 / a.height); this.pasa(this.mBaja, n); a = n; }
    let b = this.niv[6]; for (let i = 5; i >= 0; i--) { const m = this.mSube.uniforms; m.a.value = this.niv[i].texture; m.b.value = b.texture; m.p.value.set(1 / b.width, 1 / b.height); m.k.value = .82; this.pasa(this.mSube, this.sub[i]); b = this.sub[i]; }
    this.mFin.uniforms.b.value = this.sub[0].texture; this.mFin.uniforms.t.value = t; this.mFin.uniforms.halo.value = halo; this.mFin.uniforms.expo.value = expo; this.pasa(this.mFin, null);
  }
}
