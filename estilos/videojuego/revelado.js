// REVELADO: enfoque por distancia, resplandor y curva de color. Mientras estamos «dentro» del juego no toca nada.
import * as THREE from 'three';
const V = `varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export class Revelado {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.malla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.esc = new THREE.Scene(); this.esc.add(this.malla);
    const m = (un, f) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });
    this.lente = m({ c: { value: null }, z: { value: null }, foco: { value: 500 }, abre: { value: 0 }, paso: { value: new THREE.Vector2() }, cerca: { value: 1 }, lejos: { value: 1 } }, `uniform sampler2D c, z; uniform vec2 paso; uniform float foco, abre, cerca, lejos;
      float dist(vec2 q){ float d=texture2D(z,q).r*2.-1.; return 2.*cerca*lejos/(lejos+cerca-d*(lejos-cerca)); }
      float cir(float d){ return clamp(abs(1.-foco/d)*abre,0.,abre*.8); }
      void main(){ float d0=dist(u), r0=cir(d0); vec3 s=texture2D(c,u).rgb; float w=1.; if(abre>.01) for(int i=1;i<44;i++){ float a=float(i)*2.39996, r=sqrt(float(i)/44.)*abre*.8; vec2 q=u+vec2(cos(a),sin(a))*r*paso; float d=dist(q), k=cir(d); if(d>d0+8.) k=min(k,r0); float p=smoothstep(r-1.,r+1.,k); s+=min(texture2D(c,q).rgb,vec3(4.))*p; w+=p; } gl_FragColor=vec4(s/w,1.); }`);
    this.baja = m({ c: { value: null }, paso: { value: new THREE.Vector2() }, corte: { value: 0 } }, `uniform sampler2D c; uniform vec2 paso; uniform float corte; void main(){ vec3 s=vec3(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) s+=texture2D(c,u+vec2(i,j)*paso).rgb*(i==0?2.:1.)*(j==0?2.:1.); s/=16.; gl_FragColor=vec4(max(s-corte,0.),1.); }`);
    this.suma = m({ c: { value: null }, peso: { value: 1 } }, `uniform sampler2D c; uniform float peso; void main(){ gl_FragColor=vec4(texture2D(c,u).rgb*peso,1.); }`); Object.assign(this.suma, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.fin = m({ c: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, fuera: { value: 0 }, seg: { value: 0 } }, `uniform sampler2D c,b0,b1,b2,b3; uniform float fuera, seg;
      float az(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seg)*43758.5453); }
      void main(){ vec3 k=texture2D(c,u).rgb; vec3 h=texture2D(b0,u).rgb*.22+texture2D(b1,u).rgb*.24+texture2D(b2,u).rgb*.26+texture2D(b3,u).rgb*.28; vec3 f=k+h*.42;
        f=mix(f,1.-exp(-(f-.62)/.38*.95)*.38,step(.62,f)); vec2 q=u-.5; f*=1.-.55*smoothstep(.30,.80,length(q*vec2(.92,.80))); f=mix(k,f,fuera);
        f=mix(12.92*f,1.055*pow(max(f,0.),vec3(1./2.4))-.055,step(.0031308,f)); f+=(az(gl_FragCoord.xy)-.5)*.018*fuera; gl_FragColor=vec4(f,1.); }`);
  }
  talla(w, h) { if (this.w === w) return; this.w = w; this.h = h; const t = (a, b, o = {}) => new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, ...o });
    this.a = t(w, h, { samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) }); this.b = t(w, h); this.s = t(w, h); this.n = [4, 8, 16, 32, 64].map((k) => t(Math.ceil(w / k), Math.ceil(h / k))); }
  pasa(m, d) { this.malla.material = m; this.r.setRenderTarget(d); this.r.render(this.esc, this.cam); }
  // instantes: funciones que colocan la escena; si hay varias, se promedian y sale el barrido del movimiento
  pinta(esc, cam, { fuera, foco, abre, seg, instantes }) {
    const n = instantes.length; if (n > 1) { this.r.setRenderTarget(this.s); this.r.clear(); }
    for (const pon of instantes) { pon(); this.r.setRenderTarget(this.a); this.r.render(esc, cam); if (n > 1) { this.suma.uniforms.c.value = this.a.texture; this.suma.uniforms.peso.value = 1 / n; this.r.autoClear = false; this.pasa(this.suma, this.s); this.r.autoClear = true; } }
    const nitida = n > 1 ? this.s : this.a;
    const L = this.lente.uniforms, B = this.baja.uniforms, F = this.fin.uniforms;
    L.c.value = nitida.texture; L.z.value = this.a.depthTexture; L.foco.value = foco; L.abre.value = abre * this.h / 1920; L.paso.value.set(1 / this.w, 1 / this.h); L.cerca.value = cam.near; L.lejos.value = cam.far; this.pasa(this.lente, this.b);
    let o = this.b; this.n.forEach((d, i) => { B.c.value = o.texture; B.paso.value.set(1.3 / o.width, 1.3 / o.height); B.corte.value = i ? 0 : .30; this.pasa(this.baja, d); o = d; });
    F.c.value = this.b.texture; [1, 2, 3, 4].forEach((i) => { F['b' + (i - 1)].value = this.n[i].texture; }); F.fuera.value = fuera; F.seg.value = seg % 7; this.pasa(this.fin, null);
  }
}
