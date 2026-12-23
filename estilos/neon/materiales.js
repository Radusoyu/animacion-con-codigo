// Sombreadores: luz de tubos sobre ladrillo, chapa, vidrio y suelo mojado. Todo se ilumina con los tubos de verdad.
import * as THREE from 'three';

export const U = { tLuz: { value: null }, nLuz: { value: 0 }, camara: { value: new THREE.Vector3() }, VP: { value: new THREE.Matrix4() }, espejo: { value: 1 }, t: { value: 0 },
  golpe: { value: new THREE.Vector4() }, C1: { value: new THREE.Vector3() }, C2: { value: new THREE.Vector3() }, C3: { value: new THREE.Vector3() } };   // golpe: x, z, segundo del aterrizaje y pie en el agua

const RUIDO = /* glsl */`
float h1(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ruido(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 relieve(vec3 N,vec3 P,float h,float f){vec3 a=dFdx(P),b=dFdy(P);vec3 r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);
 vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-f*g);}`;

const LUZ = /* glsl */`
uniform sampler2D tLuz;uniform int nLuz;uniform vec3 camara;uniform float espejo,t;
// Difusa por integral de línea y brillo por punto representativo de cada segmento.
void luces(vec3 P,vec3 N,vec3 V,float ru,out vec3 dif,out vec3 esp){dif=vec3(0);esp=vec3(0);vec3 R=reflect(-V,N);float a=ru*ru,a2=a*a;
 for(int i=0;i<nLuz;i++){vec3 A=texelFetch(tLuz,ivec2(i,0),0).xyz-P,B=texelFetch(tLuz,ivec2(i,1),0).xyz-P,C=texelFetch(tLuz,ivec2(i,2),0).xyz;
  float la=length(A),lb=length(B);float nl=.5*(dot(N,A)/la+dot(N,B)/lb);dif+=C*max(nl,0.)*2./(la*lb+dot(A,B)+.012);
  vec3 D=B-A;float rd=dot(R,D),k=clamp((dot(R,A)*rd-dot(A,D))/(dot(D,D)-rd*rd+1e-5),0.,1.);vec3 L=A+D*k;float l2=dot(L,L),l=sqrt(l2);L/=l;
  float n1=dot(N,L);if(n1>0.){vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.;float an=clamp(a+.021/l,0.,1.);
   esp+=C*n1*a2/(d*d)*(a/an)/(l2+.004);}}
 dif*=.3183;esp*=.08;}
uniform vec4 golpe;uniform vec3 C1,C2,C3;
vec3 colorOnda(float k){k=mod(k,3.);vec3 c=k<1.?C1:k<2.?C2:C3;return c*c*1.6;}
// Onda expansiva: al aterrizar, anillos de luz de color suben por la pared y encienden la lluvia.
vec3 onda(vec3 P){float te=t-golpe.z;vec3 c=vec3(0);if(te<=0.)return c;float d=length(P-vec3(golpe.x,0.,golpe.y));
 for(int i=0;i<4;i++){float a=te-float(i)*.13;if(a<=0.)continue;float x=(d-8.*a)/(.10+.16*a);x*=x>0.?1.6:.8;c+=colorOnda(float(i))*exp(-x*x)*exp(-a*1.7);}return c;}
vec3 ojo(){return vec3(camara.x,camara.y*espejo,camara.z);}
const vec3 AMB=vec3(.010,.014,.015);`;

const VERT = /* glsl */`
uniform mat4 VP;uniform float espejo;in vec3 aCol,aTan;in vec4 aDat;in float aTono;out vec3 P,N,L,vCol,G;out vec4 vDat;out float tono;
void main(){vec4 w=vec4(position,1.);vec3 n=normal;L=position;tono=0.;
#ifdef USE_INSTANCING
 w=instanceMatrix*w;n=mat3(instanceMatrix)*n;tono=aTono;
#endif
 w=modelMatrix*w;n=mat3(modelMatrix)*n;P=w.xyz;N=normalize(n);vCol=aCol;vDat=aDat;G=aTan;gl_Position=VP*vec4(P.x,P.y*espejo,P.z,1.);}`;
const CAB = `precision highp float;precision highp sampler2D;in vec3 P,N,L,vCol,G;in vec4 vDat;in float tono;layout(location=0) out vec4 sale;${RUIDO}${LUZ}`;
const mat = (frag, op = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...(op.uniforms || {}) }, vertexShader: op.vert || VERT, fragmentShader: CAB + frag, side: THREE.DoubleSide, ...op.extra });

export const matTubo = () => mat(/* glsl */`
void main(){if(P.y<0.&&espejo<0.)discard;vec3 n=normalize(N),V=normalize(ojo()-P);if(dot(n,V)<0.)n=-n;float nv=max(dot(n,normalize(V-G*dot(V,G)+1e-5)),0.);vec3 d,s;   // nv se mide a lo ancho del tubo: así brilla igual visto de punta
 float tipo=vDat.w;float ru=tipo<.5?.16:tipo<1.5?.38:tipo<2.5?.12:.5;luces(P+n*.03,n,V,ru,d,s);
 float fr=.04+.96*pow(1.-nv,5.);vec3 c;
 if(tipo<.5){                                        // vidrio con gas: pared del tubo, funda lechosa y núcleo
  float pared=smoothstep(.50,.30,nv);float punta=max(smoothstep(.035,.02,min(vDat.x,1.-vDat.x)),vDat.z);
  vec3 apag=vec3(.23,.22,.205)*(1.-.55*pared)*(d+AMB*2.)+s*(fr*2.+.09);
  float nuc=smoothstep(.45,1.,nv);vec3 sat=vCol/max(max(vCol.r,vCol.g),vCol.b);
  vec3 em=mix(sat*mix(sat,vec3(1),.12)*1.7,mix(sat,vec3(1.,.86,.70),.10)*2.9,nuc*nuc)*(1.-.62*pared);
  c=mix(apag,em,clamp(vDat.y,0.,1.))+s*fr*.6;if(vDat.y>1.)c*=vDat.y;
  c=mix(c,vec3(.012)*(d+AMB)+s*(fr+.03),punta);
 }else if(tipo<1.5){float ox=fbm(P*9.);c=mix(vec3(.19,.18,.17),vec3(.20,.085,.04),smoothstep(.45,.62,ox))*(d+AMB)+s*mix(vec3(.35,.33,.30),vec3(.06),smoothstep(.45,.62,ox));}
 else if(tipo<2.5)c=vec3(.10)*(d+AMB)+s*(.2+fr);
 else c=vec3(.016)*(d+AMB)+s*(.03+fr*.4);
 sale=vec4(c,1.);}`);

// Estela: los mismos tubos, pero solo luz que se suma.
export const matEstela = () => mat(/* glsl */`
void main(){if(P.y<0.&&espejo<0.)discard;vec3 n=normalize(N),V=normalize(ojo()-P);float nv=abs(dot(n,V));vec3 sat=vCol/max(max(vCol.r,vCol.g),vCol.b);
 sale=vec4(sat*sat*vDat.y*pow(nv,1.5),1.);}`, { extra: { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } });

export const matLadrillo = () => mat(/* glsl */`
void main(){if(P.y<0.)discard;vec3 V=normalize(ojo()-P),n=normalize(N);
 float g=fbm(vec3(P.xy*26.,tono*40.)),m=fbm(vec3(P.xy*5.,tono*9.)),man=fbm(vec3(P.xy*.7,3.));
 float chorro=smoothstep(.50,.72,fbm(vec3(P.x*7.,P.y*.35+t*.10,2.)));
 n=relieve(n,P,g*.018+m*.02,1.);n=normalize(n+chorro*.18*vec3(sin(P.x*60.+sin(P.y*9.+t*5.)*1.5),.0,0.));
 vec3 col=mix(vec3(.30,.105,.060),vec3(.42,.20,.12),tono);col=mix(col,vec3(.13,.075,.06),smoothstep(.55,.95,h2(vec2(tono*91.,3.))));
 col*=.55+.75*g;col=mix(col,vec3(.42,.38,.33)*g,smoothstep(.60,.72,fbm(vec3(P.xy*2.2,9.)))*.55);     // salitre y restos de cal
 col*=mix(.45,1.,smoothstep(.0,.9,P.y+man*.6-.2));
 float ru=mix(.46,.24,chorro);ru+=.16*(g-.5);vec3 d,s;luces(P,n,V,ru,d,s);float nv=max(dot(n,V),0.);
 float hueco=smoothstep(-.045,.035,P.z);
 vec3 c=col*(d+AMB)*mix(.25,1.,hueco)+s*(.05+.5*pow(1.-nv,4.))*mix(.6,1.5,chorro)*hueco;c+=onda(P)*(.03+.16*g*g+.30*chorro+1.1*smoothstep(.25,.9,abs(n.y)+abs(n.x)))*mix(.15,1.,hueco);sale=vec4(c,1.);}`);

export const matMortero = () => mat(/* glsl */`
void main(){if(P.y<0.)discard;vec3 V=normalize(ojo()-P),n=normalize(N);float g=fbm(vec3(P.xy*34.,1.));n=relieve(n,P,g*.03,1.);
 vec3 d,s;luces(P,n,V,.6,d,s);sale=vec4(vec3(.17,.145,.12)*(.4+g)*(d+AMB)*.42+s*.02,1.);}`);

export const matChapa = () => mat(/* glsl */`
void main(){if(P.y<0.)discard;vec3 V=normalize(ojo()-P),n=normalize(N);float g=fbm(P*7.),f=fbm(P*40.);float ox=smoothstep(.52,.60,g+.10*f);n=relieve(n,P,f*.006+ox*.01,1.);
 vec3 d,s;luces(P,n,V,mix(.34,.6,ox),d,s);vec3 col=mix(vec3(.055,.105,.095),vec3(.20,.08,.035)*(.5+f),ox);sale=vec4(col*(d+AMB)+s*mix(.10,.03,ox),1.);}`);

export const matSuelo = () => mat(/* glsl */`
uniform sampler2D tRef;uniform mat4 VP;
// adoquines: altura redondeada con filas al tresbolillo
float adoq(vec2 p,out float id){p/=vec2(.36,.235);float f=floor(p.y);p.x+=.5*mod(f,2.)+.2*h2(vec2(f,1.));vec2 c=floor(p);id=h2(c);vec2 q=abs(fract(p)-.5+.05*vec2(h2(c+3.)-.5,h2(c+7.)-.5));
 vec2 e=max(q-vec2(.30,.27),0.);float d=length(e/vec2(.17,.19));return smoothstep(1.,.25,d)*(.8+.35*id);}
float altura(vec2 p){float id;return adoq(p+.02*vec2(ruido(vec3(p*9.,1.)),ruido(vec3(p*9.,5.))),id)*.055+.010*fbm(vec3(p*22.,2.));}
// ondas de las gotas: cada celda tiene una gota que cae una y otra vez a su ritmo
vec2 gotas(vec2 p){vec2 g=vec2(0);for(int k=0;k<3;k++){float e=k==0?.42:k==1?.27:.6;vec2 q=p/e+float(k)*17.3,c=floor(q);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 b=c+vec2(i,j);float per=.7+.7*h2(b+5.),f=t/per+h2(b+9.),n=floor(f),ed=(f-n)*per;vec2 o=b+vec2(h2(b+n*3.1),h2(b+n*7.7+2.));
   vec2 d=(q-o)*e;float r=length(d),x=(r-ed*.42)/.022;g+=d/(r+1e-3)*sin(x*2.2)*exp(-x*x*.55)*exp(-ed*4.5)*.34;}}return g;}
void main(){vec3 V=normalize(camara-P);vec2 p=P.xz;float dist=length(camara-P);
 float e=.004;float h=altura(p);vec3 n=normalize(vec3(h-altura(p+vec2(e,0)),e*1.4,h-altura(p+vec2(0,e))));
 vec2 cg=golpe.xy;float rc=length((p-cg-vec2(0.,1.9))*vec2(1.45,.80));float nivel=.075-.085*smoothstep(3.9,5.0,rc+1.7*(fbm(vec3(p*.9,4.))-.5))+.022*(fbm(vec3(p*1.6,8.))-.4)*smoothstep(1.5,3.,rc);
 float agua=smoothstep(-.004,.006,nivel-h);
 // agua: brisa, gotas y las ondas del golpe
 vec2 g=gotas(p)+.035*vec2(sin(p.x*9.+p.y*5.+t*3.)+sin(p.x*-6.+p.y*11.+t*2.3),sin(p.y*13.-p.x*4.+t*2.7));vec3 brillo=vec3(0);float te=t-golpe.z;
 vec2 dd=p-cg;float r=length(dd);vec2 dir=dd/(r+1e-3);
 if(te>0.){float des=.55*(ruido(vec3(dir*2.2,te*1.3))-.5)+.22*(ruido(vec3(dir*7.,te*2.))-.5);
  // filamentos: la luz de color se rompe en hilos, como en el fondo de una piscina
  vec2 w=p*2.6+1.1*vec2(ruido(vec3(p*2.1,t*.9)),ruido(vec3(p*2.1+9.,t*.9)));float hil=pow(1.-abs(2.*ruido(vec3(w*1.5,t*.8))-1.),5.)+.7*pow(1.-abs(2.*ruido(vec3(w*3.4,t*1.1+4.))-1.),6.);
  for(int i=0;i<13;i++){float a=te-float(i)*.115;if(a<=0.)continue;float R=5.6*(1.-exp(-a*.72))*(1.+des*.22),an=.045+.05*a,x=(r-R)/an;
   float am=exp(-a*.62)*(1.-.045*float(i))*smoothstep(0.,.05,a)*smoothstep(5.6,3.2,r);g+=dir*(-x)*exp(-x*x)*am*1.9;
   float cre=exp(-x*x*3.),cola=smoothstep(R,R-.05,r)*exp(-max(R-r,0.)*3.4);brillo+=colorOnda(float(i))*am*(cre*(.22+.95*hil)+cola*hil*.50);}
  g+=dir*sin(r*30.-te*24.)*.26*exp(-te*1.4)*exp(-r*.8);}
 g+=dir*sin(r*42.-t*14.)*.10*exp(-r*3.2)*golpe.w;
 vec3 na=normalize(vec3(-g.x*.20,1.,-g.y*.20));
 vec3 nn=normalize(mix(n,na,agua));vec3 d,s;luces(P+vec3(0,.01,0),nn,V,mix(.32+.1*h,.13,agua),d,s);
 vec3 R=reflect(-V,nn);R.y=abs(R.y)+.02;vec3 Q=P+R*mix(1.6,3.2,agua);vec4 c=VP*vec4(Q.x,-Q.y,Q.z,1.);vec2 uv=clamp(c.xy/c.w*.5+.5,.002,.998);
 float lod=mix(4.2,.6,agua);vec3 ref=textureLod(tRef,uv,lod).rgb*mix(1.,.95,agua)+textureLod(tRef,uv,lod+2.5).rgb*.2;
 float nv=max(dot(nn,V),0.);float F=mix(.05+.6*pow(1.-nv,4.),.42+.58*pow(1.-nv,3.),agua);
 float id;adoq(p,id);vec3 piedra=mix(vec3(.10,.085,.075),vec3(.17,.135,.11),id)*(.5+fbm(vec3(p*30.,1.)));
 vec3 col=piedra*(d+AMB)*mix(smoothstep(.0,.03,h)*.9+.1,.25,agua)+ref*F+s*mix(.09,.03,agua)+brillo*agua*1.5;
 sale=vec4(col,1.);}`, { uniforms: { tRef: { value: null } } });

// Lluvia y salpicaduras: tiras que miran a la cámara. a=punto de arriba, b=punto de abajo.
export const matTira = (iluminada) => mat(/* glsl */`
in vec2 q;in float fuerza;void main(){if(P.y<0.)discard;float a=exp(-q.x*q.x*4.)*smoothstep(1.,.6,abs(q.y));sale=vec4(vCol*a*fuerza,1.);}`, {
  vert: /* glsl */`precision highp float;precision highp sampler2D;uniform mat4 VP;in vec3 aA,aB,aCol;in float aAncho;out vec3 P,N,L,vCol,G;out vec4 vDat;out float tono;out vec2 q;out float fuerza;${LUZ}
void main(){vec3 A=aA,B=aB;A.y*=espejo;B.y*=espejo;vec3 D=normalize(B-A),V=normalize(camara-A),l=normalize(cross(D,V));q=position.xy;vec3 w=mix(A,B,position.y*.5+.5)+l*position.x*aAncho;
 P=vec3(w.x,w.y*espejo,w.z);N=V;L=P;G=vec3(0);tono=0.;vDat=vec4(0);fuerza=1.;vCol=aCol;
 ${iluminada ? 'vec3 d,s;vec3 M=.5*(aA+aB);d=vec3(0);for(int i=0;i<nLuz;i+=2){vec3 a=texelFetch(tLuz,ivec2(i,0),0).xyz-M;d+=2.*texelFetch(tLuz,ivec2(i,2),0).xyz/(dot(a,a)+.05);}vCol=aCol*(d*.20+vec3(.010,.011,.011)+onda(M)*2.2);' : ''}
 gl_Position=VP*vec4(w,1.);}`,
  extra: { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } });
