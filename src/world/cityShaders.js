// Shaders de la ciudad: perspectiva por altura (los edificios se abren desde el centro de la pantalla),
// ventanas que se prenden de noche, asfalto mojado y luces que se suman.
export const vertexShader = `
precision highp float;
attribute vec3 aPos;
attribute vec4 aCol;
attribute vec3 aTex;
uniform vec2 uEye;
uniform vec4 uRot;
uniform vec2 uShift;
uniform vec2 uRes;
uniform vec2 uSun;
uniform float uMode;
uniform float uTime;
uniform float uZoom;
uniform float uXray;
varying vec4 vCol;
varying vec3 vTex;
varying vec2 vWorld;
varying float vFade;
float leanOf(float h) { float m = h * 0.125; return m * 0.0098 / (1.0 + m * 0.0085); }
void main() {
  vec2 d = aPos.xy - uEye;
  float h = aPos.z;
  if (aTex.z > 7.5 && aTex.z < 8.5) d += vec2(sin(uTime * 1.3 + aPos.x * 0.07), cos(uTime * 1.1 + aPos.y * 0.06)) * h * 0.016;
  float depth = 0.9 - h * 0.0016;
  float k = leanOf(h);
  // puente con rayos X: casi no se inclina, así no tapa ni deforma lo que pasa por abajo
  if (aTex.z > 9.5 && aTex.z < 10.5) k *= 1.0 - 0.8 * uXray;
  if (uMode > 0.5 && uMode < 1.5) { d += uSun * h; k = 0.0; depth = 0.0; }
  vFade = smoothstep(0.7, 2.2, length(d) * 0.0265 * uZoom);
  vec2 q = d * (1.0 + k);
  vec2 s = vec2(uRot.x * q.x + uRot.z * q.y, uRot.y * q.x + uRot.w * q.y) + uShift;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, depth, 1.0);
  vCol = aCol;
  vTex = aTex;
  vWorld = aPos.xy;
}`;

export const fragmentShader = `
precision highp float;
varying vec4 vCol;
varying vec3 vTex;
varying vec2 vWorld;
varying float vFade;
uniform float uMode;
uniform float uTime;
uniform float uNight;
uniform float uWet;
uniform float uLit;
uniform float uGlow;
uniform vec4 uVeil;
uniform vec4 uShadow;
uniform float uXray;
uniform vec3 uLens;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  if (uMode > 0.5 && uMode < 1.5) { gl_FragColor = vec4(uShadow.rgb * uShadow.a, uShadow.a); return; }
  if (uMode > 1.5) { float g = vCol.a * uGlow; gl_FragColor = vec4(vCol.rgb * g, g); return; }
  vec3 c = vCol.rgb;
  vec3 emit = vec3(0.0);
  float k = floor(vTex.z + 0.5);
  if (k == 1.0 || k == 9.0) {
    vec2 id = floor(vTex.xy);
    vec2 f = fract(vTex.xy);
    float front = k == 9.0 ? 1.0 - step(1.0, vTex.y) : 0.0;
    vec2 lo = mix(vec2(0.24, 0.28), vec2(0.07, 0.10), front);
    vec2 hi = mix(vec2(0.76, 0.82), vec2(0.93, 0.80), front);
    float win = step(lo.x, f.x) * step(f.x, hi.x) * step(lo.y, f.y) * step(f.y, hi.y) * vFade;
    float r = hash(id + 7.0);
    vec3 glass = mix(vec3(0.22, 0.28, 0.40), vec3(0.50, 0.62, 0.76), step(0.70, r) * 0.7);
    c = mix(c, glass, win * 0.88);
    float on = max(front, step(1.0 - uLit, hash(id * 1.7 + 3.1)));
    vec3 lamp = mix(vec3(1.0, 0.80, 0.46), vec3(0.72, 0.85, 1.0), step(0.88, r));
    emit = lamp * win * on * uNight * 0.95;
  } else if (k == 2.0) {
    c *= 0.94 + 0.06 * step(0.45, fract(vTex.x * 0.2)) - 0.05 * step(0.82, fract(vTex.y * 0.22));
  } else if (k == 3.0) {
    c *= 0.94 + 0.06 * step(0.5, fract(vTex.x * 0.15));
  } else if (k == 4.0) {
    c *= 0.975 + 0.04 * noise(vWorld * 0.35);
    if (uWet > 0.01) {
      float q = noise(vWorld * 0.021) + 0.5 * noise(vWorld * 0.055 + 9.0);
      float pud = smoothstep(0.82, 1.0, q) * uWet;
      c = mix(c * (1.0 - 0.24 * uWet), vec3(0.50, 0.58, 0.70), pud * 0.42);
      c += vec3(0.10) * pud * step(0.93, noise(vWorld * 0.18 + uTime * 0.9));
    }
  } else if (k == 5.0) {
    c *= 0.95 + 0.09 * noise(vWorld * 0.04 + vec2(uTime * 0.25, uTime * 0.18));
    c += vec3(0.10) * step(0.80, noise(vWorld * vec2(0.03, 0.12) + uTime * 0.35));
  } else if (k == 6.0) {
    c *= 0.94 + 0.10 * noise(vWorld * 0.05) + 0.03 * step(0.75, noise(vWorld * 0.4));
  } else if (k == 7.0) {
    vec2 t = abs(fract(vTex.xy / 11.0) - 0.5);
    c *= (1.0 - 0.055 * step(0.455, max(t.x, t.y))) * (0.985 + 0.03 * hash(floor(vTex.xy / 11.0)));
    c *= 1.0 - 0.10 * uWet;
  }
  float a = vCol.a;
  if (k == 10.0 && uXray > 0.01) {
    // rayos X: el puente se vuelve vidrio celeste y alrededor del colectivo queda un círculo casi transparente
    float d = length(vWorld - uLens.xy);
    float inside = 1.0 - smoothstep(uLens.z - 5.0, uLens.z, d);
    float rim = smoothstep(uLens.z - 6.0, uLens.z - 2.5, d) * (1.0 - smoothstep(uLens.z - 0.5, uLens.z + 2.5, d));
    float scan = step(0.5, fract(gl_FragCoord.y * 0.25 + uTime * 0.6));
    c = mix(c, vec3(0.52, 0.86, 1.0), uXray * (0.3 + 0.3 * inside * scan));
    a *= 1.0 - uXray * (0.42 + 0.46 * inside);
    c = mix(c, vec3(0.72, 0.96, 1.0), rim * uXray);
    a = max(a, rim * uXray * 0.9);
  }
  c = mix(c, uVeil.rgb, uVeil.a) + emit;
  gl_FragColor = vec4(c * a, a);
}`;

// La misma inclinación por altura del shader, para carteles y objetos sueltos.
export function leanOf(h) {
  const m = h / 8;
  return (m * 0.0098) / (1 + m * 0.0085);
}
