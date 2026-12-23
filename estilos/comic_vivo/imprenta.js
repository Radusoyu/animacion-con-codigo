// La gráfica: 1) dibuja la gata y la capa en búferes (normal, tinta plana, profundidad); 2) las entinta y las imprime con tramas.
import { CU, CV } from './gata.js';

const CABECERA = `#version 300 es
precision highp float; precision highp int;
`;
const VERT = CABECERA + `void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

// ------------------------------------------------------------------ la gata, con campos de distancia
const GATA = CABECERA + `
uniform vec4 uA[32], uB[32]; uniform mat3 uR, uH; uniform vec3 uCab; uniform vec4 uRayo; uniform mat3 uPag; uniform float uD, uCeno, uOido; uniform vec3 uLuz; uniform vec2 uPupila; uniform vec3 uBroche;
const float CAB=1.24;                                  // tamaño de la cabeza
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float cono(vec3 p, vec4 A, vec4 B){                      // cono de puntas redondas (I. Quilez)
  vec3 ba=B.xyz-A.xyz; float l2=dot(ba,ba), rr=A.w-B.w, a2=l2-rr*rr, il2=1./l2; vec3 pa=p-A.xyz; float y=dot(pa,ba), z=y-l2;
  vec3 xx=pa*l2-ba*y; float x2=dot(xx,xx), y2=y*y*l2, z2=z*z*l2, k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k) return sqrt(x2+z2)*il2-B.w; if(sign(y)*a2*y2<k) return sqrt(x2+y2)*il2-A.w;
  return (sqrt(x2*a2*il2)+y*rr)*il2-A.w; }
float elip(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float oreja(vec3 q){                                     // q ya reflejada: z siempre hacia fuera
  q-=vec3(-.03,.115,.108); float a=uOido; q.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xy;
  vec3 e=vec3(q.x*1.45,q.y,q.z); float d=cono(e,vec4(0,0,0,.088),vec4(-.02,.235,.075,.008))*.62;
  float h=cono(vec3(q.x*1.5-.085,q.y,q.z),vec4(0,.02,.0,.06),vec4(-.01,.2,.066,.004))*.7; return max(d,-h); }
float testa(vec3 q){ vec3 s=vec3(q.x,q.y,abs(q.z));
  float d=elip(q-vec3(0,.02,0),vec3(.185,.165,.185));
  d=smin(d,length(s-vec3(.055,-.055,.095))-.092,.07);
  d=smin(d,cono(q,vec4(.1,.045,0,.075),vec4(.192,-.03,0,.04)),.06);
  d=smin(d,length(s-vec3(.168,-.064,.04))-.058,.03);
  d=smin(d,length(q-vec3(.14,-.118,0))-.044,.03);
  d=smin(d,cono(s,vec4(.0,-.05,.15,.05),vec4(-.05,-.125,.245,.004)),.03);  // mechones de la mejilla
  d=smin(d,cono(s,vec4(-.01,-.0,.16,.045),vec4(-.07,-.03,.262,.004)),.03);
  d=smin(d,oreja(s),.025);
  d=min(d,elip(q-vec3(.226,-.024,0),vec3(.02,.019,.03)));
  vec3 e=s-vec3(.143,.035,.086); d=smin(d,length(e)-.055,.02);
  return d; }
int gI; float gH;
float mapa(vec3 p, bool marca){
  float c=1e9, m=1e9; int I=0; float H=0.;
  for(int i=0;i<4;i++){ float d=cono(p,uA[i],uB[i]); if(marca&&d<m){m=d;I=i;} c=smin(c,d,.12); }
  float r=c;
  for(int j=0;j<4;j++){ float l=1e9; for(int i=4+j*5;i<9+j*5;i++){ float d=cono(p,uA[i],uB[i]); if(marca&&d<m){m=d;I=i;} l=smin(l,d,.028); } r=min(r,smin(c,l,.09)); }
  float q=1e9; for(int i=24;i<32;i++){ float d=cono(p,uA[i],uB[i]); if(marca&&d<m){m=d;I=i;} q=smin(q,d,.03); } r=min(r,smin(c,q,.05));
  float h=testa(uH*(p-uCab)/CAB)*CAB; if(marca&&h<m){m=h;I=99;} r=smin(r,h,.045);
  float b=elip(p-uBroche,vec3(.03,.075,.075)); if(marca&&b<r+.001) I=98; r=min(r,b);          // broche de la capa
  if(marca) gI=I; return r; }
float n1(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); 
  #define H3(v) fract(sin(dot(v,vec3(127.1,311.7,74.7)))*43758.5453)
  return mix(mix(mix(H3(i),H3(i+vec3(1,0,0)),f.x),mix(H3(i+vec3(0,1,0)),H3(i+vec3(1,1,0)),f.x),f.y),mix(mix(H3(i+vec3(0,0,1)),H3(i+vec3(1,0,1)),f.x),mix(H3(i+vec3(0,1,1)),H3(i+vec3(1,1,1)),f.x),f.y),f.z); }
const vec3 BLANCO=vec3(0.), NARANJA=vec3(0.,.46,1.), NEGRO=vec3(1.,.8,.25), OJO=vec3(.0,.02,.95), ROSA=vec3(0.,.62,.3);
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRayo.w*2.-gl_FragCoord.y)*.5; vec3 pg=uPag*vec3(px,1.);
  vec2 v=(pg.xy-uRayo.xy)/uRayo.z*vec2(1.,-1.);
  vec3 ro=vec3(0,0,uD), rd=normalize(vec3(v,-uD)); vec3 RO=ro*uR, RD=rd*uR;    // vector*matriz = traspuesta
  float b=dot(RO,RD), cc=dot(RO,RO)-3.4, di=b*b-cc; if(di<0.) discard; di=sqrt(di); float s=max(-b-di,.02), fin=-b+di, d=0.;
  bool ok=false; for(int i=0;i<110;i++){ d=mapa(RO+RD*s,false); if(d<.0007){ok=true;break;} s+=d*.92; if(s>fin) break; }
  if(!ok) discard;
  vec3 p=RO+RD*s; mapa(p,true); int I=gI; vec2 e=vec2(.0012,-.0012);
  vec3 n=normalize(e.xyy*mapa(p+e.xyy,false)+e.yyx*mapa(p+e.yyx,false)+e.yxy*mapa(p+e.yxy,false)+e.xxx*mapa(p+e.xxx,false));
  float ao=1.; for(int i=1;i<4;i++){ float h=.05*float(i); ao-=max(0.,h-mapa(p+n*h,false))*1.6/float(i); }
  vec3 L=uLuz*uR; float so=1., q=.05; for(int i=0;i<22;i++){ float h=mapa(p+n*.02+L*q,false); so=min(so,10.*h/q); q+=clamp(h,.02,.12); if(so<.0||q>1.6)break; }
  vec3 tin=BLANCO; float tinta=0., id=1., al=0.;
  if(I==98){ vec3 k=(p-uBroche)/.075; tin=vec3(0.,.28,1.); id=3.; vec2 c=k.zy; if(length(c)<.68&&length(c-vec2(.28,.12))>.52) tinta=1.; al=0.; }
  else if(I==99){                                            // cabeza: marcas en coordenadas propias
    vec3 k=uH*(p-uCab)/CAB; float sg=sign(k.z); vec3 a=vec3(k.x,k.y,abs(k.z)); al=atan(k.y,a.z)*.35+k.x*.6;
    float w=(n1(k*vec3(16,16,16))-.5)*.05;
    if(k.y>.055+w && k.x<.15) tin= sg>0.?NARANJA:NEGRO;                      // mitad naranja, mitad negra
    if(a.z<.028+w*.5-.03*(k.x-.05) && k.y>.02 && k.x>.02) tin=BLANCO;        // raya blanca de la frente
    if(k.y<-.03 || k.x>.17) tin=BLANCO;
    vec3 ce=vec3(.158,.032,.088), ne=normalize(vec3(.80,.10,.58)), ue=normalize(vec3(-.60,.36,.74)), ve=normalize(cross(ue,ne)); ve*=sign(ve.y); ue=normalize(cross(ne,ve))*1.; if(ue.z<0.) ue=-ue;
    float u=dot(a-ce,ue), vv=dot(a-ce,ve), x=u/.074;
    float ar=.05*(1.-x*x)*(1.-uCeno*(.62-.35*x)), ab=-.034*(1.-x*x);          // párpado de arriba (con ceño) y de abajo
    if(k.x>.02){ float an=max(length(vec2((u-.004)/.112,(vv-.004)/.074)),0.); if(an<1.+w*3.) tin=NEGRO, tinta=max(tinta,.0);   // antifaz natural
      float g=.0085; if(vv<ar+g*2.1&&vv>ab-g&&abs(x)<1.18) tinta=1.;
      if(vv<ar&&vv>ab&&abs(x)<1.){ id=2.; tin=OJO; tinta=0.; float pu=(u+uPupila.x*sg)/.0145, pv=(vv-.002-uPupila.y)/.046; if(pu*pu+pv*pv<1.) tinta=1.; if(length(vec2(u+.02*sg,vv-.012))<.0085) {tinta=0.; tin=BLANCO;} if(vv>ar-.007) tin=vec3(0.,.5,1.); } }
    if(k.x>.198&&k.y>-.046&&k.y<-.004&&a.z<mix(.006,.031,smoothstep(-.046,-.022,k.y))){ tin=vec3(0.,.7,.55); id=3.; if(length(vec2(a.z-.015,k.y+.031))<.005) tinta=1.; }
    if(k.x>.13&&k.y<-.04){ float y0=-.083+.0-.022*sin(clamp(a.z/.062,0.,1.)*3.0); if(a.z<.0035&&k.y>-.085) tinta=1.; if(abs(k.y-y0)<.0042+.002*sin(a.z*50.)&&a.z<.072) tinta=1.;
      vec2 b2=vec2(a.z-.045,k.y+.056); for(int i=0;i<3;i++){ if(length(b2-vec2(float(i)*.013-.008,mod(float(i),2.)*.012-.008))<.0032) tinta=1.; } }
    vec3 o=a-vec3(-.03,.115,.108); if(o.y>.02 && dot(n*0.+(uH*n),vec3(1,0,0))>.25 && k.x>-.075 && oreja(a)<.004 && o.y<.19){ tin=ROSA; id=4.; }
  } else {
    vec4 A=uA[I],B=uB[I]; vec3 ba=B.xyz-A.xyz; float h=clamp(dot(p-A.xyz,ba)/dot(ba,ba),0.,1.); vec3 rr=p-A.xyz-ba*h; al=h*length(ba)+float(I)*.31;
    if(I<4){ float S=float(I)+h, up=rr.y/.18; float w=(n1(vec3(S*3.2,up*1.4,rr.z*7.+9.))-.5)*1.1; al=dot(p,vec3(1,0,0))*.9;
      if(up>.15+w&&S<1.25) tin=NARANJA; if(up>.0+w&&S>1.1&&S<2.2) tin=NEGRO; if(I==3||I==2) tin= up>.45+w*.5?NARANJA:BLANCO; }
    else if(I<24){ int j=(I-4)/5, m=(I-4)-j*5; if(j<2&&m>2&&abs(rr.z)<.0036||j>1&&m==4&&abs(abs(rr.z)-.018)<.0036) tinta=1.;   // rayas entre los dedos
      float w=(n1(p*9.+3.)-.5)*.5;
      if(j==0&&m==0&&h<.55+w) tin=NARANJA; if(j==1&&(m==0&&h>.35+w||m==1&&h<.45+w)) tin=NEGRO; if(j==2&&m==0&&h<.7+w) tin=NEGRO; if(j==3&&m==0&&h<.8+w) tin=NARANJA; }
    else { float S=float(I-24)+h; float w=sin(S*3.1); tin= S>6.3?BLANCO:(w>-.1?NARANJA:NEGRO); al=S*.13; }
  }
  o0=vec4(normalize(uR*n),1.); o1=vec4(tin,tinta); vec3 q3=uR*p; if(I==99) so=max(so,.55), ao=max(ao,.8); o2=vec4(q3.z,id,al,min(ao,mix(.35,1.,clamp(so,0.,1.))));
  gl_FragDepth=clamp((uD-q3.z)/20.,0.,1.);
}`;

const CAPA_V = CABECERA + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU;
uniform mat3 uR, uPagI; uniform vec4 uRayo; uniform float uD; out vec3 vN; out vec2 vU; out float vZ;
void main(){ vec3 q=uR*aP; float w=max(uD-q.z,.02); vec2 e=q.xy*uD/w*vec2(1.,-1.)*uRayo.z+uRayo.xy; vec2 s=(uPagI*vec3(e,1.)).xy;
  gl_Position=vec4((s/vec2(1080.,1920.)*2.-1.)*vec2(1.,-1.)*w,(clamp(w/20.,0.,1.)*2.-1.)*w,w); vN=uR*aN; vU=aU; vZ=q.z; }`;
const CAPA_F = CABECERA + `in vec3 vN; in vec2 vU; in float vZ; uniform float uSolapa; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main(){ vec3 n=normalize(vN); float cara=n.z>0.?1.:-1.; n*=cara; bool forro=cara*uSolapa>0.;
  vec3 c=forro?vec3(.12,1.,.5):vec3(0.,1.,.92); float t=0.; float bo=min(1.-vU.y,min(vU.x,1.-vU.x)*1.6); if(bo<.05&&bo>.024) c=vec3(0.,.42,1.);
  o0=vec4(n,1.); o1=vec4(c,t); o2=vec4(vZ,forro?6.:5.,vU.x*2.2+vU.y*.12,1.); gl_FragDepth=gl_FragCoord.z; }`;

// ------------------------------------------------------------------ entintado e impresión
const PRENSA = CABECERA + `
uniform sampler2D uN,uT,uZ,uFC,uFT,uDC,uDT; uniform mat3 uPag; uniform vec3 uLuz, uContra; uniform vec2 uSombra; uniform float uGrano,uLinea,uPaso,uHalo; uniform vec2 uDesv[3]; out vec4 sal;
const vec3 PAPEL=vec3(.975,.94,.855), TC=vec3(.0,.60,.80), TM=vec3(.90,.09,.33), TY=vec3(1.,.83,.10), TK=vec3(.075,.06,.095);
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec4 leeZ(vec2 p){ return texelFetch(uZ,ivec2(clamp(vec2(p.x,1920.-p.y)*2.,vec2(0.),vec2(2159.,3839.))),0); }
vec4 leeN(vec2 p){ return texelFetch(uN,ivec2(clamp(vec2(p.x,1920.-p.y)*2.,vec2(0.),vec2(2159.,3839.))),0); }
vec4 leeT(vec2 p){ return texelFetch(uT,ivec2(clamp(vec2(p.x,1920.-p.y)*2.,vec2(0.),vec2(2159.,3839.))),0); }
vec4 lien(sampler2D s, vec2 p){ return texture(s,vec2(p.x,p.y)/vec2(1080.,1920.)); }
// plancha de color en p: rgb = cantidad de cian, magenta y amarillo
vec3 plancha(vec2 p){
  vec4 z=leeZ(p); vec3 c;
  if(z.y<.5){ c=1.-lien(uFC,p).rgb; if(uSombra.y>1.&&leeZ(p-uSombra).y>.5) c=min(vec3(1.),c*.6+vec3(.62,.5,.12)); }   // sombra de la gata sobre el papel
  else { vec3 n=leeN(p).xyz; vec4 t=leeT(p); c=t.rgb; float l=dot(n,uLuz)*min(1.,z.w+.15);
    float som=smoothstep(.62,-.12,l); bool capa=z.y>4.5;
    if(z.y>1.5&&z.y<2.5) som=0.;
    if(capa) c+=som*vec3(.55,.0,.0); else if(c.r>.9) c=mix(vec3(.5,.12,.0),vec3(1.,.6,.1),smoothstep(.95,.6,l)); else c+=som*vec3(.55,.34,.02);
    if(capa&&l>.86) c*=vec3(1.,.72,.75);
    float bor=1.-abs(n.z); if(dot(n,uContra)>.35&&bor>.62) c=mix(c,capa?vec3(0.,.55,.95):vec3(.55,.0,.1),.9*step(l,.25)); }
  vec4 d=lien(uDC,p); return mix(c,1.-d.rgb/max(d.a,.001),d.a); }
float trama(vec2 pg, float a, float ang, float paso){
  if(a<=.03) return 0.; if(a>=.97) return 1.; float s=sin(ang),c=cos(ang); vec2 q=mat2(c,-s,s,c)*pg/paso, f=fract(q)-.5; float aa=.75/paso*1.2;
  if(a<.55){ float r=sqrt(a/3.1416); return smoothstep(r+aa,r-aa,length(f)); }
  vec2 g=fract(q+.5)-.5; float r=sqrt((1.-a)/3.1416); return smoothstep(r-aa,r+aa,length(g)); }
float tinta(vec2 p, vec2 pg){
  p+=(vec2(ns(pg*.09),ns(pg*.09+40.))-.5)*2.2;
  vec4 z=leeZ(p); float k; 
  if(z.y<.5) k=lien(uFT,p).a>.5?1.:0.;
  else { vec3 n=leeN(p).xyz; vec4 t=leeT(p); k=t.a>.5?1.:0.; float l=dot(n,uLuz); bool capa=z.y>4.5; bool ojo=z.y>1.5&&z.y<2.5;
    if(!ojo&&z.y!=3.){ float fr=capa?13.:22., x=fract(z.z*fr+.22*ns(pg*.03)); float pu=1.-abs(x*2.-1.); pu=pow(pu,1.6);
      float largo=.5+.9*ns(vec2(floor(z.z*fr)*7.3,2.)); float um=(capa?-.30:-.22)+pu*.46*largo; float osc=l*mix(.55,1.,smoothstep(.3,.95,z.w))-(1.-z.w)*.42;
      float bor=1.-abs(n.z); bool contra=dot(n,uContra)>.35&&bor>.62; if(osc<um&&!contra) k=1.; 
      if(t.r>.9&&!capa) k=(l<.70+pu*.22*largo&&!(contra))?1.:k; } }
  // contorno: grueso por el lado de la sombra, fino por el de la luz
  float W=uLinea*(.75+.5*ns(pg*.012)); vec2 L2=normalize(uLuz.xy*vec2(1.,-1.)); float mio=z.y<.5?-99.:z.x; float gr=z.y>4.5?6.:0.;
  vec3 nn=leeN(p).xyz;
  for(int i=0;i<18;i++){ float a=float(i)*.34907; vec2 d=vec2(cos(a),sin(a)); float r=W*mix(.32,1.55,smoothstep(-.7,.9,dot(d,L2)));
    for(int j=1;j<3;j++){ vec4 q=leeZ(p+d*r*float(j)*.5); if(q.y>.5&&q.x>mio+(z.y<.5?0.:.075)) k=1.; }
    if(z.y>.5&&i%3==0){ vec2 u=p+d*W*.22; vec4 q=leeZ(u); if(q.y>.5&&dot(leeN(u).xyz,nn)<.45) k=1.; } }
  vec4 dt=lien(uDT,p), dc=lien(uDC,p); if(dc.a>.5) k=0.; if(dt.a>.5) k=1.; return k; }
float halo(vec2 p){ if(uHalo<=0.||leeZ(p).y>.5) return 0.; float W=uLinea*1.35+uHalo; for(int i=0;i<16;i++){ float a=float(i)*.3927; if(leeZ(p+vec2(cos(a),sin(a))*W).y>.5) return 1.; } return 0.; }
void main(){
  vec2 px=vec2(gl_FragCoord.x,1920.-gl_FragCoord.y); vec3 s=vec3(0.);
  vec2 pg0=(uPag*vec3(px,1.)).xy; float fib=ns(pg0*vec2(.5,.06))*.5+ns(pg0*vec2(.05,.45))*.5, gra=h2(floor(pg0*.9));
  for(int i=0;i<4;i++){ vec2 q=px+vec2(i&1,i>>1)*.5-.25, pg=(uPag*vec3(q,1.)).xy;
    float ha=halo(q); vec3 a=vec3(plancha(q+uDesv[0]).r,plancha(q+uDesv[1]).g,plancha(q+uDesv[2]).b); a=mix(a,vec3(0.),ha);
    float falta=.94+.06*ns(pg*.35);                                    // la tinta no cubre perfecta
    vec3 c=PAPEL*(1.-.045*fib-.03*gra);
    c*=mix(vec3(1.),TY,trama(pg,a.b,0.,uPaso)*falta); c*=mix(vec3(1.),TM,trama(pg,a.g,1.309,uPaso)*falta); c*=mix(vec3(1.),TC,trama(pg,a.r,.2618,uPaso)*falta);
    float k=tinta(q,pg)*(1.-ha*0.); c=mix(c,TK*(1.+.5*fib),k*(.955+.045*ns(pg*.6))); s+=c; }
  sal=vec4(s*.25,1.); }`;

export function crearImprenta(lienzo) {
  const gl = lienzo.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
  gl.getExtension('EXT_color_buffer_float');
  const programa = (v, f) => {
    const p = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const pGata = programa(VERT, GATA), pCapa = programa(CAPA_V, CAPA_F), pPrensa = programa(VERT, PRENSA);
  const vacio = gl.createVertexArray();
  const A = 2160, H = 3840, texs = [0, 1, 2].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, A, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; });
  const fb = gl.createFramebuffer(), zb = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
  gl.bindRenderbuffer(gl.RENDERBUFFER, zb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, A, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, zb);
  gl.drawBuffers([0, 1, 2].map((i) => gl.COLOR_ATTACHMENT0 + i));
  const capas = [0, 1, 2, 3].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
  // malla de la capa
  const va = gl.createVertexArray(), bP = gl.createBuffer(), bN = gl.createBuffer(), bU = gl.createBuffer(), bI = gl.createBuffer(), W = CU + 1;
  const uv = [], idx = []; for (let j = 0; j <= CV; j++) for (let i = 0; i <= CU; i++) { uv.push(i / CU, j / CV); if (i < CU && j < CV) { const o = j * W + i; idx.push(o, o + 1, o + W, o + 1, o + W + 1, o + W); } }
  gl.bindVertexArray(va); [[bP, 3], [bN, 3], [bU, 2]].forEach(([b, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
  const normales = (p) => { const n = new Float32Array(p.length); const at = (i, j) => 3 * (Math.min(CV, Math.max(0, j)) * W + Math.min(CU, Math.max(0, i)));
    for (let j = 0; j <= CV; j++) for (let i = 0; i <= CU; i++) { const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), x = [0, 1, 2].map((k) => p[b + k] - p[a + k]), y = [0, 1, 2].map((k) => p[d + k] - p[c + k]);
      const m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...m) || 1; for (let k = 0; k < 3; k++) n[at(i, j) + k] = m[k] / l; }
    return n; };

  // f = todo lo que hace falta para un fotograma (lo prepara escena.js)
  return function imprimir(f) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, A, H); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    for (let i = 0; i < 3; i++) gl.clearBufferfv(gl.COLOR, i, [0, 0, 0, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]);
    if (f.gata) { const g = f.gata, { p, u } = pGata; gl.useProgram(p); gl.bindVertexArray(vacio);
      const e = g.esq, cA = [], cB = []; for (const c of e.conos) { cA.push(...c.slice(0, 4)); cB.push(...c.slice(4)); }
      gl.uniform4fv(u.uA, cA); gl.uniform4fv(u.uB, cB); gl.uniformMatrix3fv(u.uR, true, g.R.flat()); gl.uniformMatrix3fv(u.uH, true, e.ejes.flat()); gl.uniform3fv(u.uCab, e.cabeza);
      gl.uniform4f(u.uRayo, g.x, g.y, g.esc, H / 2); gl.uniformMatrix3fv(u.uPag, false, f.aPagina); gl.uniform3fv(u.uBroche, [e.nuca[0] + .1, e.nuca[1] - .235, 0]); gl.uniform1f(u.uD, g.dist); gl.uniform1f(u.uCeno, g.ceno); gl.uniform1f(u.uOido, g.oido); gl.uniform3fv(u.uLuz, f.luz); gl.uniform2fv(u.uPupila, g.pupila ?? [0, 0]);
      gl.depthFunc(gl.LESS); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    for (const c of f.telas) { const { p, u } = pCapa; gl.useProgram(p); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, c.malla, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferData(gl.ARRAY_BUFFER, normales(c.malla), gl.DYNAMIC_DRAW);
      gl.uniformMatrix3fv(u.uR, true, c.R.flat()); gl.uniformMatrix3fv(u.uPagI, false, f.aPantalla); gl.uniform4f(u.uRayo, c.x, c.y, c.esc, 0); gl.uniform1f(u.uD, c.dist); gl.uniform1f(u.uSolapa, c.solapa ?? 1); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, 1080, 1920); gl.disable(gl.DEPTH_TEST);
    const { p, u } = pPrensa; gl.useProgram(p); gl.bindVertexArray(vacio);
    [['uN', texs[0]], ['uT', texs[1]], ['uZ', texs[2]]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); });
    [['uFC', f.fondoColor], ['uFT', f.fondoTinta], ['uDC', f.delanteColor], ['uDT', f.delanteTinta]].forEach(([n, c], i) => { gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, capas[i]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.uniform1i(u[n], 3 + i); });
    gl.uniformMatrix3fv(u.uPag, false, f.aPagina); gl.uniform3fv(u.uLuz, f.luz); gl.uniform3fv(u.uContra, f.contra); gl.uniform1f(u.uLinea, f.linea); gl.uniform1f(u.uPaso, f.paso); gl.uniform2fv(u.uSombra, f.sombra); gl.uniform1f(u.uHalo, f.halo); gl.uniform2fv(u.uDesv, f.desvio.flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
