// Sombreadores. Canales de la capa de trazos: R tinta, G bermellón, B oro, A cuánto tapa lo de debajo.
// Canales del papel mojado: R agua, G tinta que aún se mueve, B tinta ya fijada, A bermellón.
const CAB = `#version 300 es
precision highp float; precision highp int;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ruido(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
`;
export const VERT = `#version 300 es
out vec2 vUv; void main(){ vUv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(vUv*2.-1.,0,1); }`;

export const VERT_TRAZO = `#version 300 es
layout(location=0) in vec2 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aA; layout(location=3) in vec4 aB; layout(location=4) in vec2 aC;
uniform vec3 uCam; out vec2 vUv,vP; out vec4 vA,vB; out vec2 vC;
void main(){ vUv=aUv; vP=aPos; vA=aA; vB=aB; vC=aC; vec2 q=(aPos-uCam.xy)*uCam.z/vec2(540.,960.); gl_Position=vec4(q.x,-q.y,0,1); }`;

// ---------- Todos los trazos: pincel seco, aguada, cuerpo con escamas, mancha, gota y sol ----------
export const TRAZO = CAB + `
in vec2 vUv,vP; in vec4 vA,vB; in vec2 vC; uniform sampler2D uPapel; uniform float uMancha,uOro; out vec4 o;
const float PI=3.14159265;
vec4 cuerpo(float u,float v,float hw,float giro,float vida,float grano,float sem){
  float borde=1.+.09*(ruido(vec2(u*.03,sem+sign(v)*9.))-.5)+.05*(grano-.5);
  float av=abs(v)/borde; if(av>1.13) return vec4(0);
  float vv=clamp(v/borde,-1.,1.), th=asin(vv), a=th-giro, aa=abs(a);
  // escamas: filas alternas de abanicos; cada fila tapa a la siguiente
  float es=clamp(hw*.40,9.,27.); vec2 q=vec2(u/es,a*hw/es); float esc=0.,linea=0.,tono=.5;
  for(int k=1;k>=-1;k--){ float f=floor(q.x)-float(k); float r=q.y+.5*mod(f,2.); vec2 id=vec2(f,floor(r)); vec2 d=vec2(q.x-f,(fract(r)-.5)*1.42); float dist=length(d*vec2(.62,1.));
    if(dist<.78){ float x=dist/.78; float j=h21(id+sem); tono=j; linea=smoothstep(.74,.92,x+.05*(grano-.5)); esc=mix(.75,.08,smoothstep(.05,.75,x))*(.55+.9*j); break; } }
  float lomo=1.-smoothstep(.12,1.05,aa), panza=smoothstep(1.45,1.62,aa);
  float agu=.45+1.15*fbm(vec2(u*.0052+3.,a*.9+sem));                                  // aguadas largas
  float t=lomo*1.15*agu + esc*(.42+.75*agu)*(1.-panza) + linea*(.95+.5*tono)*(1.-panza)*smoothstep(1.6,.9,aa);
  float b=fract(u/34.+.10*cos(a)*1.), banda=smoothstep(.80,.95,b)*.85+.32*smoothstep(.25,1.,b);
  t=mix(t,banda*(.7+.5*agu),panza*.9)+.95*smoothstep(.13,.03,abs(aa-1.52))*(.6+.6*grano);
  t*=mix(1.,.45,smoothstep(.55,.0,abs(vv-.34*sign(giro)))*smoothstep(.15,.6,aa));                        // reserva de luz
  t+=.55*smoothstep(.62,1.,abs(vv))*(vv*giro<0.?1.:.5);                                 // volumen: se oscurece por abajo
  t+=1.5*smoothstep(.86+.07*ruido(vec2(u*.03,sem+4.)),.97,av);                          // contorno
  float cerda=ruido(vec2(a*11.+sem,u*.010))*.6+ruido(vec2(a*31.,u*.02))*.4;
  t+=lomo*.9*smoothstep(.45,.7,cerda+.4*(grano-.5))*agu;                                // pincel seco por el lomo
  t*=mix(.40,1.12,smoothstep(.34,.60,fbm(vec2(u*.0040+sem*2.7,a*.55))));                  // tramos que se pierden en la niebla
  float dentro=1.-smoothstep(.97,1.05,av+.10*(grano-.5));
  // pincelada sin transformar: tinta cargada con cerdas secas al final
  float cer=ruido(vec2(v*17.+sem,u*.006))*.6+ruido(vec2(v*46.,u*.013))*.4;
  float punta=1.-smoothstep(40.,520.,u); float hueco=fbm(vec2(vP.x*.0035+1.,v*2.2)); float br=(.22+2.0*fbm(vec2(vP.x*.0042,v*1.9+4.))*mix(1.,.8,punta))*smoothstep(.0,.30,cer+.42*(1.-av)+.55*(grano-.5)-.55*smoothstep(.45,.70,hueco)+.12-.42*punta)*smoothstep(0.,26.,u-120.*ruido(vec2(v*15.+3.,1.))-40.*av*av)*(1.-smoothstep(.90,1.04,av+.22*(cer-.5)));
  float ink=mix(br,t*dentro,vida), tapa=mix(max(min(1.,br*1.5),.80*smoothstep(60.,200.,u))*(1.-smoothstep(.86,1.02,av)),(1.-smoothstep(1.0,1.10,av)),vida);
  // pan de oro: una ola que baja de la cabeza a la cola y deja doradas las juntas de las escamas
  float oro=0.; if(uOro>0.&&vida>.5&&vB.x>900.){ float x=uOro-u; oro=dentro*(exp(-x*x/22000.)*(.25+.95*linea+.5*esc)+.85*smoothstep(0.,140.,x)*linea*smoothstep(.48,.62,fbm(vec2(u*.011,a*2.+7.)))*step(aa,1.5)); ink*=1.-.75*min(1.,oro); }
  return vec4(ink,0,oro,clamp(tapa,0.,1.));
}
void main(){
  vec4 pa=texture(uPapel,vec2(vP.x/1080.,1.-vP.y/1920.)); float grano=pa.r; int tipo=int(vA.x+.5); float tinta=vA.y,seco=vA.z,sem=vA.w,k=vUv.x/max(vB.x,1.),v=vUv.y,av=abs(v),d=0.,al=0.;
  if(tipo==2){ o=cuerpo(vUv.x,v,vB.y,vB.z,vB.w,grano,sem); if(vC.y<.95) o*=smoothstep(.04,.46,k+.10*(grano-.5)); if(uMancha>.5) o.r*=mix(.85,.032,vB.w); if(o.a<=0.) discard; return; }
  if(tipo==0){ float cer=ruido(vec2(v*mix(3.,7.,min(1.,vB.y/12.))+sem*7.1,vUv.x*.03+sem))*.65+ruido(vec2(v*13.+sem,vUv.x*.05))*.35;
    float borde=1.-smoothstep(.78,1.04,av+.24*(cer-.5)); float falta=smoothstep(seco*(.35+1.0*k)-.22,seco*(.35+1.0*k)+.12,cer+.45*(grano-.35)+.12);
    d=tinta*borde*mix(1.,falta,min(1.,seco*1.9))*(.85+.3*smoothstep(.4,.9,av)); al=borde; }
  else if(tipo==1){ float b=1.-smoothstep(.25,1.05,av+.35*(ruido(vP*.05+sem)-.5)); float e=1.-smoothstep(.9,1.04,av);
    float solido=step(.5,vC.x)+step(.95,vC.y); b=mix(b,e*(.72+.5*smoothstep(.5,.95,av)),min(1.,solido)); d=tinta*b*(.75+.5*fbm(vP*.03+sem)); al=mix(b,e,min(1.,solido)); }
  else if(tipo==3){ d=tinta*(.6+.8*fbm(vP*.02+sem)); al=1.; }
  else if(tipo==4){ float r=length(vUv)*1.3+.16*(ruido(vUv*3.+sem*3.7)-.5); al=1.-smoothstep(.94,1.02,r); d=tinta*al*(.72+.45*smoothstep(.55,.95,r)); }
  else { vec2 q=vUv*1.12; float r=length(q), an=atan(q.y,q.x); r+=.022*(fbm(vec2(an*3.,1.))-.5)+.010*(ruido(vec2(an*40.,3.))-.5); al=1.-smoothstep(.985,1.,r);
    float pasta=fbm(q*5.+3.), pica=smoothstep(.20,.34,grano*.55+fbm(q*26.)*.62+.10*smoothstep(1.,.5,r)-.04); d=tinta*al*(.80+.42*pasta)*mix(.38,1.,pica)*(1.+.30*smoothstep(.93,.985,r)); al*=.92; }
  float col=vC.x; al*=vC.y; if(uMancha>.5&&tipo!=5&&!(tipo==4&&vC.y<.5)) discard;   // los trazos finos no mojan: si no, dejan un abanico de fantasmas
  o=vec4(col<.5?d:0.,abs(col-1.)<.5?d:0.,abs(col-2.)<.5?d:0.,clamp(al,0.,1.)); if(o.a+o.r+o.g+o.b<=.001) discard;
}`;

// ---------- Papel de arroz: R grano, G fibras largas, B nube, A resistencia al agua ----------
export const PAPEL = CAB + `in vec2 vUv; out vec4 o;
float fibras(vec2 p,float ce,float an){ vec2 c=floor(p/ce); float m=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 q=c+vec2(i,j); float a=h21(q+3.1)*6.283,l=ce*(.35+.6*h21(q+8.)); vec2 r=p-(q+vec2(h21(q),h21(q+5.7)))*ce;
  float x=dot(r,vec2(cos(a),sin(a))),y=dot(r,vec2(-sin(a),cos(a)))+(h21(q+2.)-.5)*x*x*.012; m=max(m,(1.-smoothstep(an*.4,an,abs(y)))*(1.-smoothstep(l*.7,l,abs(x)))*h21(q+11.)); } return m; }
void main(){ vec2 p=vec2(vUv.x,1.-vUv.y)*vec2(1080,1920);
  float g=.55*fbm(p*.33)+.45*ruido(p*.85), f=0.; for(int i=0;i<5;i++) f=max(f,fibras(p+float(i)*371.3,62.+float(i)*21.,1.25+.35*float(i%2)));
  float n=fbm(p*.0045+2.), res=clamp(.15+2.6*(fbm(p*.030+9.)-.28)+1.1*(ruido(p*.21+4.)-.5)-.7*f,.08,2.); o=vec4(g,f,n,res); }`;

// ---------- Estado inicial: montañas lejanas en aguada muy clara ----------
export const INICIO = CAB + `in vec2 vUv; out vec4 o; uniform sampler2D uPapel;
void main(){ vec2 p=vec2(vUv.x,1.-vUv.y)*vec2(1080,1920); vec4 pa=texture(uPapel,vUv); float d=0.;
  for(int i=0;i<3;i++){ float k=float(i),x=p.x*(.0026+.0008*k)+k*5.7+1.2; float al=pow(fbm(vec2(x,k*3.)),1.6)*(620.-120.*k)+60.*abs(fbm(vec2(x*5.,k))-.5)+16.*ruido(vec2(p.x*.07,k)); float y0=1700.+k*105.-al; float z=p.y-y0+5.*(pa.r-.5);
    float m=smoothstep(-1.5,2.5,z); float rug=fbm(vec2(p.x*.018+z*.012,p.y*.006+k*4.)); float t=(.10+.06*k)*exp(-z/(105.+25.*k))*(.62+.7*smoothstep(.3,.75,rug))+.05*exp(-abs(z-2.)/5.); d=mix(d*(1.-.5*m*exp(-z/300.)),d,1.-m)+m*t*(.7+.7*pa.r); }
  o=vec4(0,0,d,0); }`;

// ---------- Agua y pigmento: el frente avanza por las fibras, arrastra la tinta hacia fuera y la deja al secarse ----------
export const AGUA = CAB + `in vec2 vUv; out vec4 o; uniform sampler2D uAgua,uCapa,uPapel;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy),mx=textureSize(uAgua,0)-1; vec4 s=texelFetch(uAgua,c,0),pa=texelFetch(uPapel,c,0),in_=texelFetch(uCapa,c,0);
  float w=s.r,frente=w,mi=smoothstep(0.,.22,w); vec2 pig=vec2(0); float dif=.10;
  for(int i=0;i<8;i++){ ivec2 q=ivec2(i==0||i==4||i==5?1:i==1||i==6||i==7?-1:0, i==2||i==4||i==6?1:i==3||i==5||i==7?-1:0); vec4 n=texelFetch(uAgua,clamp(c+q,ivec2(0),mx),0); float dg=i<4?1.:1.41421;
    frente=max(frente,n.r-dg*(.0030+.0135*pa.a*pa.a));
    if(i<4){ float mj=min(mi,smoothstep(0.,.22,n.r)), ar=.9*(n.r-w); pig+=mj*(dif*(n.ga-s.ga)+ clamp(ar*11.*mix(1.4,.5,min(1.,pa.a)),-.15,.15)*(ar>0.?n.ga:s.ga)); } }
  w=mix(w,frente,.85); w=max(0.,w*.9985-.0006); vec2 mov=max(vec2(0),s.ga+pig);
  float cae=mov.x*clamp(.0010+.012*(1.-smoothstep(0.,.16,w))+.003*(1.-pa.r),0.,1.); float fijo=s.b+cae; mov.x-=cae;
  float falta=max(0.,min(in_.r,1.1)-(mov.x+fijo)); mov.x+=falta*.12; mov.y+=max(0.,in_.g*.75-mov.y)*.05; float moja=clamp(in_.r*1.1+in_.g,0.,1.); w=max(w,moja*.92*step(.02,moja));
  fijo-=fijo*.0011*smoothstep(.12,.5,fijo); mov.x-=mov.x*.0016; o=vec4(w,mov.x,fijo,mov.y); }`;

export const DESENFOQUE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir;
void main(){ vec4 s=vec4(0); float p=0.; for(int i=-7;i<=7;i++){ float g=exp(-float(i*i)/22.); s+=g*texture(uTex,vUv+uDir*float(i)); p+=g; } o=s/p; }`;

// ---------- Revelado: papel, pigmentos, bordes oscuros, relieve y brillo de lo mojado ----------
export const FINAL = CAB + `in vec2 vUv; out vec4 o; uniform sampler2D uCapa,uBorroso,uAgua,uPapel; uniform vec3 uCam,uOnda,uOnda2,uColPapel,uColTinta,uColRojo,uColOro; uniform float uT;
float alto(vec2 u){ vec4 p=texture(uPapel,u); vec4 a=texture(uAgua,u); return p.r*.5+p.g*.13+a.r*.55*(1.-.35*p.r)+.25*min(1.,a.g); }
void main(){ vec2 e=vUv*2.-1.; vec2 p=uCam.xy+vec2(e.x,-e.y)*vec2(540,960)/uCam.z;
  float cresta=0.; for(int i=0;i<2;i++){ vec3 w=i==0?uOnda:uOnda2; if(w.z<0.) continue; vec2 dl=p-w.xy; float L=length(dl),f=L-60.-w.z*2100.,am=exp(-w.z*3.2)*exp(-f*f/14000.); p-=dl/max(L,1.)*am*30.; cresta+=am*sign(dl.x*-.45+dl.y*-.6)*f/-90.; }   // el golpe arruga el papel
  vec2 up=vec2(p.x/1080.,1.-p.y/1920.); vec4 pa=texture(uPapel,up);
  vec2 q=(p-uCam.xy)*uCam.z/vec2(540,960)*.5+.5; q.y=1.-q.y;
  vec2 t1=vec2(ruido(p*.19),ruido(p*.19+31.))-.5, t2=vec2(ruido(p*.6),ruido(p*.6+17.))-.5; vec2 uc=q+(t1*1.5+t2*1.7)*uCam.z/vec2(1080,1920);
  vec4 c=texture(uCapa,uc), b=texture(uBorroso,uc+t1*10./vec2(1080,1920)); vec4 a=texture(uAgua,up);
  float granula=mix(1.,.62+.95*(1.-pa.r)*1.05,.75);
  float borde=clamp(c.r-b.r,0.,1.);                                       // el pigmento se acumula en el canto
  float tinta=c.r*(.86+.42*borde)*mix(1.,granula,.55*exp(-c.r*.9)) + .13*b.r*(1.-c.a)*(1.-c.a*.5);
  float mancha=(a.g*.95+a.b)*granula; float frente=0.; { vec2 px=1.6/vec2(1080,1920); float mm=(texture(uAgua,up+vec2(px.x,0)).g+texture(uAgua,up-vec2(px.x,0)).g+texture(uAgua,up+vec2(0,px.y)).g+texture(uAgua,up-vec2(0,px.y)).g)*.25; frente=clamp((a.g-mm)*3.,0.,.5); }
  tinta+=(mancha+frente)*(1.-c.a*.93);
  float rojo=c.g+a.a*.62*granula*(1.-c.a*.93)*step(c.g,.25);
  vec2 ep=1.5/vec2(1080,1920); float h0=alto(up); vec2 gr=vec2(alto(up+vec2(ep.x,0))-h0,alto(up+vec2(0,ep.y))-h0);
  vec3 col=uColPapel*(.965+.07*pa.b)*(1.-.05*pa.g); col*=1.+(gr.x*-.55+gr.y*.55)+.20*clamp(cresta,-1.2,1.2);
  col*=exp(-uColTinta*min(tinta,3.2)*1.55)*exp(-uColRojo*rojo*.98);
  float oro=smoothstep(.15,.7,c.b); vec3 co=uColOro*(.62+.9*ruido(p*.35+uT*.6)+.5*gr.x*8.); col=mix(col,co,oro);
  float moj=smoothstep(.25,.9,a.r)*smoothstep(.12,.8,c.r+a.g+c.g*.6); vec3 n=normalize(vec3(-gr*vec2(5.5),1.)); float br=pow(max(0.,dot(n,normalize(vec3(-.42,.52,1.05)))),42.);
  col+=vec3(1.,.95,.86)*br*moj*.055;
  float luz=1.05-.15*pow(length(e*vec2(.62,.72)+vec2(.10,-.12)),2.4); col*=luz; col+=(h21(gl_FragCoord.xy+fract(uT)*91.)-.5)*.014;
  o=vec4(pow(clamp(col,0.,1.),vec3(1.)),1); }`;
