// Los programas que corren en la gráfica.
import { OJO } from './patron.js';
import { TIGRE } from './ajustes.js';
const f = (x) => Number(x).toFixed(4);

// 1) Cada puntada es una cinta con sección de cilindro. Aquí se cose, se tensa y se mueve con el tigre.
export const HILO_V = `#version 300 es
precision highp float;
layout(location=0) in vec2 tira;              // x: a lo largo (0..1), y: a lo ancho (-1..1)
layout(location=1) in vec4 P;                 // principio y final
layout(location=2) in vec4 Q;                 // altura inicial y final, ancho, arco
layout(location=3) in vec4 K;                 // color y material
layout(location=4) in vec4 M;                 // cuándo se cose, semilla, grupo, curva
layout(location=5) in vec4 N;                 // pendiente del relleno, lo que tarda, cuándo se va
uniform mat4 camara; uniform vec3 ojoCam;
uniform float t, rugido, abierto, aire, temblor;
out vec3 vColor, vTang, vLado, vArriba; out vec2 vHilo; out float vAlto; flat out float vMat, vSem;
const vec2 C = vec2(${f(TIGRE.x)}, ${f(TIGRE.y)}); const float S = ${f(TIGRE.escala)};
float bulto(float x, float s) { return exp(-x*x/(2.*s*s)); }

vec3 mueve(vec2 p, float z, int g, float sem) {
  if (g == 0) return vec3(p, z);
  if (g == 9) { float b = sin(t*1.7 + p.x*.01) * 2.5; vec2 d = p - vec2(540., 1000.); return vec3(p + vec2(b, b*.4) + normalize(d) * 9. * temblor * sin(length(d)*.02 - t*26.), z + 5.*temblor*sin(length(d)*.03 - t*26.)); }
  vec2 c = (p - C) / S; float ax = abs(c.x), s = c.x < 0. ? -1. : 1.;
  if (g == 12) {   // hebras que estallan con el rugido: quedan vivas, ondeando
    float d = length(p - vec2(540., 740.)), k = smoothstep(300., 900., d); vec2 u = normalize(p - vec2(540., 740.));
    return vec3(p + vec2(-u.y, u.x)*k*(26.*sin(d*.011 - t*9. + u.x*5.) + 9.*sin(d*.03 - t*23.)), z + 30.*k*sin(d*.013 - t*8. + u.y*6.));
  }
  if (g == 8) { c.x *= 1. + .022*aire + .015*rugido; c.y += -5.*aire; return vec3(C + c*S, z * (1. + .35*aire)); }
  // párpado: se recoge hacia el borde de arriba y la línea de pestañas sube con él
  if (g == 3 || g == 11) {
    float k = cos(${f(OJO.giro)}), q = sin(${f(OJO.giro)}); vec2 d = vec2(ax - ${f(OJO.x)}, c.y - ${f(OJO.y)});
    vec2 e = vec2(d.x*k + d.y*q, -d.x*q + d.y*k); float b = max(0., 1. - pow(e.x/${f(OJO.ancho)}, 2.)), alto = -${f(OJO.arriba)}*b;
    if (g == 11) e.y -= .95*abierto*${f(OJO.arriba + OJO.abajo)}*b; else e.y = alto + (e.y - alto) * (1. - .97*abierto);
    c = vec2((${f(OJO.x)} + e.x*k - e.y*q)*s, ${f(OJO.y)} + e.x*q + e.y*k); if (g == 3) z -= 34.*smoothstep(.3, 1., abierto);
  }
  if (g == 7) c.y = 170. + (c.y - 170.)*(1. + .42*rugido);
  // quijada
  float w = pow(max(0., 1. - pow(ax/176., 2.)), .5);
  if (g == 2 || g == 6) { c.y += 268. * rugido * w * (g == 6 ? .97 : 1.); c.x *= 1. - .08*rugido; z += 26.*rugido; }
  if (g == 1 && ax < 176. && c.y > 316. - 70.*pow(ax/172., 2.)) { c.y += 262.*rugido*w*mix(1., .3, smoothstep(300., 500., c.y)); z += 10.*rugido; }   // la papada baja con la quijada
  // hocico que sube, ceño que baja, mejillas que empujan
  if (g != 2 && g != 6 && g != 7) {
    float m = bulto(ax - 55., 82.) * bulto(c.y - 170., 66.);
    c.y -= 46.*rugido*m; c.x += s*26.*rugido*m*smoothstep(0., 40., ax); z += 24.*rugido*m;
    c.y += 34.*rugido*bulto(ax - 46., 52.)*bulto(c.y + 74., 44.); c.y -= 16.*rugido*bulto(ax - 215., 60.)*bulto(c.y + 90., 60.); z += 7.*rugido*sin(c.y*.24 - ax*.07)*bulto(ax, 62.)*bulto(c.y - 52., 58.);
    float b = bulto(ax - 230., 95.) * bulto(c.y - 260., 120.); c += vec2(s*24., 26.) * rugido * b;
  }
  if (g == 10) { c.y += (-46.*rugido + 5.*sin(t*3. + c.x*.01) + 5.*rugido*sin(t*50. + ax*.012)) * smoothstep(120., 400., ax); }
  // toda la cabeza respira, toma aire y se echa encima
  float e = 1. + .012*aire + .05*rugido; c = c*e + vec2(0., -6.*aire - 16.*rugido);
  float a = .012*sin(t*1.6) + .02*rugido*sin(t*34.)*.4; c = mat2(cos(a), sin(a), -sin(a), cos(a)) * c;
  return vec3(C + c*S, z * (1. + .08*aire) + 190.*rugido);
}
void main() {
  float t0 = M.x, sem = M.y, dur = N.z; int g = int(M.z + .5);
  float punta = clamp((t - t0)/dur, 0., 1.), cola = clamp((t - N.w)/dur, 0., 1.);
  if (punta <= 0. || cola >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float u = mix(cola, punta, tira.x);
  vec3 a = mueve(P.xy, Q.x, g, sem), b = mueve(P.zw, Q.y, g, sem);
  // la hebra llega floja, hace un bucle y se tensa con un pequeño rebote
  float tensa = clamp((t - t0 - dur*.6)/.26, 0., 1.), flojo = (1. - tensa)*(1. - tensa)*cos(tensa*7.);
  float arco = Q.w + (Q.w > 0. ? 26.*flojo : 0.);
  // la onda del rugido recorre el pelaje: levanta puntas y las peina de lado
  vec2 cen = (P.xy - C)/S - vec2(0., 230.); float d = length(cen), lado = 0.;
  if ((g == 1 || g == 2 || g == 8) && Q.w > 2.) {
    float viento = sin(d*.034 - t*21. + sem*.9) * rugido * smoothstep(60., 200., d) + .22*sin(d*.018 - t*3.2 + sem) * aire;
    vec2 dir = normalize(b.xy - a.xy); lado = viento*13.; b.xy += vec2(-dir.y, dir.x)*lado; b.z += 15.*abs(viento) + 9.*viento; arco += 5.*max(0., viento);
  }
  vec2 dir = normalize(b.xy - a.xy + 1e-5), per = vec2(-dir.y, dir.x);
  float comba = M.w + lado*.35;
  vec3 p = mix(a, b, u); p.z += arco*4.*u*(1. - u); p.xy += per*comba*4.*u*(1. - u);
  vec3 T = b - a; T.z += arco*4.*(1. - 2.*u); T.xy += per*comba*4.*(1. - 2.*u); T = normalize(T);
  vec3 ver = normalize(vec3(ojoCam - p)), L = normalize(cross(ver, T));
  float ancho = Q.z*.5; if (K.w < 1.5 && Q.w > 2.) ancho *= mix(.55, 1., smoothstep(0., .18, u)*smoothstep(1., .8, u));
  if (K.w > 2.5) ancho *= smoothstep(0., .5, 1. - u)*.9 + .1;
  p += L*tira.y*ancho;
  vec2 cara = (P.xy - C)/S; float ceno = g == 1 ? rugido*bulto(cara.x, 66.)*bulto(cara.y - 52., 58.) : 0.;   // arrugas del hocico al gruñir
  vec3 arr = normalize(vec3(-N.xy - vec2(0., 1.7*ceno*cos(cara.y*.24 - abs(cara.x)*.07)), 1.)); arr = normalize(arr - T*dot(arr, T));
  vTang = T; vArriba = arr; vLado = normalize(cross(arr, T)); if (dot(vLado, L) < 0.) vLado = -vLado;
  vHilo = vec2(u*length(b - a), tira.y); vColor = K.rgb; vMat = K.w; vSem = sem; vAlto = p.z;
  gl_Position = camara * vec4(p, 1.);
}`;
export const HILO_F = `#version 300 es
precision highp float;
in vec3 vColor, vTang, vLado, vArriba; in vec2 vHilo; in float vAlto; flat in float vMat, vSem;
layout(location=0) out vec4 oColor; layout(location=1) out vec4 oTang; layout(location=2) out vec4 oNorm;
void main() {
  float v = clamp(vHilo.y, -1., 1.), h = sqrt(1. - v*v);
  vec3 n = normalize(vLado*v + vArriba*(h + .15)), T = normalize(vTang), B = cross(n, T);
  bool oro = vMat > 1.5 && vMat < 2.5;
  float paso = oro ? 5.2 : 10., giro = oro ? 1.5 : 1.1, fase = vHilo.x/paso*6.283 + asin(v)*giro*1.6 + vSem*6.283;
  float cabo = sin(fase), surco = pow(.5 + .5*cos(fase), oro ? 1. : 2.);     // cabos retorcidos: abomban y dejan surco
  float fibra = sin(vHilo.x*.9 + v*14. + vSem*50.)*.5 + sin(v*31. + vSem*90.)*.5;
  float a = (oro ? .62 : .26) + .1*fibra; if (vMat > 2.5) { a = 0.; surco = 1.; cabo = 0.; }
  T = normalize(T*cos(a) + B*sin(a)); n = normalize(n + vTang*cabo*(oro ? .5 : .2) + vLado*fibra*.1);
  oColor = vec4(vColor*(vMat > 2.5 ? 1. : mix(oro ? .3 : .62, 1.08, surco)*(1. + .1*fibra)), vMat);
  oTang = vec4(T, 1.); oNorm = vec4(n, vAlto + h*1.6);
}`;

export const PANTALLA_V = `#version 300 es
in vec2 tira; out vec2 uv; void main() { uv = tira*.5 + .5; gl_Position = vec4(tira, 0., 1.); }`;

// 2) Luz: seda que brilla de lado a su hebra, oro, terciopelo, sombra propia y huecos oscuros.
export const LUZ_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 sale;
uniform sampler2D gColor, gTang, gNorm; uniform mat4 camara, inversa; uniform vec3 ojoCam, luz, luzB, tela; uniform float t, rugido, semilla;
float azar(vec2 p) { vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float ruido(vec2 p) { vec2 i = floor(p), g = fract(p); g = g*g*(3. - 2.*g); return mix(mix(azar(i), azar(i + vec2(1,0)), g.x), mix(azar(i + vec2(0,1)), azar(i + 1.), g.x), g.y); }
float nubes(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a*ruido(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return s; }
vec3 lugar(float z) { vec4 q = inversa*vec4(uv*2. - 1., 1., 1.); vec3 d = q.xyz/q.w - ojoCam; return ojoCam + d*(z - ojoCam.z)/d.z; }
float altura(vec3 p) { vec4 q = camara*vec4(p, 1.); return textureLod(gNorm, q.xy/q.w*.5 + .5, 0.).w; }
float sombra(vec3 p, vec3 L, float r) {
  float s = 1.; float paso = 2.6;
  for (int i = 0; i < 20; i++) { float d = paso*(.6 + .8*r); vec3 q = p + L*d; float h = altura(q) - q.z; if (h > .6) s = min(s, 1. - smoothstep(0., 1., h/(1.2 + d*.1))); paso *= 1.25; if (s < .02) break; }
  return s;
}
float hueco(vec3 p, float r) { float s = 0.; for (int i = 0; i < 12; i++) { float a = (float(i) + r)*2.4, d = 2.5 + 30.*pow((float(i) + r)/12., 1.6); s += clamp((altura(p + vec3(cos(a), sin(a), 0.)*d) - p.z - .8)/d, 0., 1.4); } return exp(-s*.26); }
float hebra(vec3 T, vec3 H, float k) { float c = dot(T, H); return pow(max(0., 1. - c*c), k); }
vec3 estudio(vec3 r) {   // dos ventanas de luz para que el oro tenga qué reflejar
  float a = smoothstep(.35, .9, dot(r, normalize(vec3(-.5, -.75, .75)))), b = smoothstep(.8, .97, dot(r, normalize(vec3(.8, .25, .6))));
  return vec3(1.5, 1.2, .85)*a + vec3(.35, .6, .8)*b + vec3(.05, .045, .05);
}
void main() {
  vec4 c = texture(gColor, uv), tg = texture(gTang, uv), no = texture(gNorm, uv);
  float r = fract(azar(gl_FragCoord.xy) + semilla*.618);
  vec3 p = lugar(no.w), V = normalize(ojoCam - p), l = luz - p, L = normalize(l), LB = normalize(luzB - p), H = normalize(L + V), HB = normalize(LB + V);
  float foco = 1.25/(1. + pow(length(l.xy)/1050., 2.)*1.5), s = sombra(p + vec3(0,0,.8), L, r), ao = hueco(p, r);
  vec3 calida = vec3(1., .86, .68)*3.1*foco, fria = vec3(.42, .68, .9)*.85, col;
  if (c.a < .5) {   // terciopelo: el pelillo se tumba a rachas y brilla de canto
    vec2 q = p.xy; float racha = nubes(q*.0032 + 7.), peina = nubes(q*vec2(.012, .004) + 20.);
    vec3 pelo = normalize(vec3((racha - .47)*2.2, (peina - .5)*1.6, 1.) + .55*vec3(ruido(q*.62) - .5, ruido(q*.55 + 90.) - .5, 0.));
    float canto = pow(1. - abs(dot(pelo, V)), 1.6), mota = .55 + .9*ruido(q*.85)*ruido(q*.31 + 4.);
    float br = pow(max(0., 1. - pow(dot(pelo, H), 2.)), 1.1);
    col = tela*mota*(.12*max(0., dot(pelo, L))*calida*s + (canto*.9 + br*2.3)*(calida*.75*s + fria*.35) + .1)*mix(.3, 1., ao)*ao;
  } else {
    vec3 T = normalize(tg.xyz), n = normalize(no.xyz); bool oro = c.a > 1.5 && c.a < 2.5, acero = c.a > 2.5;
    float nl = max(0., dot(n, L)), nb = max(0., dot(n, LB)), seno = sqrt(max(0., 1. - pow(dot(T, L), 2.)));
    if (oro || acero) {
      vec3 base = acero ? vec3(.8, .82, .85) : c.rgb, R = reflect(-V, n);
      col = base*(nl*.35*calida*s + (hebra(T, H, 40.)*1.25*(.15 + nl)*calida*s) + (hebra(T, HB, 26.)*.6*nb*fria) + estudio(R)*.42*mix(.35, 1., s)*ao + .02);
    } else {
      float a = hebra(normalize(T + n*.07), H, 58.), b = hebra(normalize(T - n*.12), H, 13.);
      col = c.rgb*(nl*.62*seno + .1*seno)*calida*s;                                   // cuerpo de la seda
      col += (c.rgb*.75 + .055)*(a*1.25 + b*.42)*(.12 + nl)*calida*s;                 // brillo que corre por la hebra
      col += (c.rgb*.7 + .02)*(nb*.35 + hebra(T, HB, 22.)*.75*nb)*fria;               // contraluz frío
      col += c.rgb*vec3(.17, .15, .16)*(.5 + .5*n.z);
      col *= ao;
    }
  }
  sale = vec4(clamp(col, 0., 3.2), 1.);
}`;

// 3) Junta las muestras (desenfoque de lente, de movimiento y bordes limpios salen de aquí)
export const COPIA_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 sale; uniform sampler2D foto; uniform float parte;
void main() { sale = vec4(texture(foto, uv).rgb*parte, 1.); }`;
export const DIFUMINA_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 sale; uniform sampler2D foto; uniform vec2 paso; uniform float corte;
void main() { vec3 s = vec3(0.); float w = 0.; for (int i = -9; i <= 9; i++) { float g = exp(-float(i*i)/32.); s += max(vec3(0.), texture(foto, uv + paso*float(i)).rgb - corte)*g; w += g; } sale = vec4(s/w, 1.); }`;
// 4) Revelado
export const REVELADO_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 sale; uniform sampler2D foto, brilloA, brilloB; uniform float t;
float azar(vec2 p) { vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
void main() {
  vec3 c = texture(foto, uv).rgb + texture(brilloA, uv).rgb*.16 + texture(brilloB, uv).rgb*.13;
  vec2 d = uv - vec2(.5, .56); c *= mix(.28, 1., smoothstep(.72, .18, length(d*vec2(.86, 1.))));
  c *= 1.12; c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1./2.2)); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.08);
  c += (azar(gl_FragCoord.xy + floor(t*30.)*17.) - .5)*.018; sale = vec4(c, 1.);
}`;
