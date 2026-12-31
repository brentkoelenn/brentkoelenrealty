// Shared by both programs: noise, the sky colour and the camera.
const COMMON = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTravel, uDawn, uTime;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
const float HORIZON = 0.16;
float aspect(){ return uSize.x / uSize.y; }
// Sun sits right of centre, and lower than the horizon until the page is well scrolled.
vec2 sunPos(){ return vec2(min(aspect() * 0.6, 1.02), HORIZON - 0.13 + 0.30 * smoothstep(0.15, 1.0, uDawn)); }

vec3 skyColor(vec2 p){
  float up = max(0., p.y - HORIZON);
  vec2 s = sunPos();
  float d = length((p - s) * vec2(0.55 / max(1., aspect() * .75), 1.));
  float dawn = 0.72 + 0.28 * smoothstep(0.0, 1.0, uDawn);
  vec3 c = vec3(0.012, 0.013, 0.017);
  c += vec3(0.62, 0.10, 0.045) * exp(-up * mix(9., 3.6, uDawn)) * dawn * (0.45 + 0.75 * exp(-abs(p.x - s.x) * 1.15 / max(1., aspect())));
  c += vec3(1.0, 0.42, 0.16) * exp(-d * mix(8., 4.6, uDawn)) * dawn * 0.75;
  return c;
}
vec3 finish(vec3 c, vec2 px){
  c = c / (1. + c * 0.35);
  return c + (hash(px + fract(uTime)) - .5) * 0.014;
}
`;

export const SKY_VERT = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0, 1); }`;

export const SKY_FRAG = `${COMMON}
out vec4 o;
void main(){
  vec2 p = (gl_FragCoord.xy / uSize * 2. - 1.) * vec2(aspect(), 1.);
  vec3 c = skyColor(p);
  // Stars, fading as it gets light.
  vec2 g = p * 46.; vec2 id = floor(g);
  float r = hash(id);
  vec2 off = vec2(hash(id + 3.1), hash(id + 7.7)) * .7 + .15;
  float star = smoothstep(.09, .0, length(fract(g) - off)) * step(.90, r);
  star *= .55 + .45 * sin(uTime * 1.4 + r * 90.);
  c += star * smoothstep(HORIZON + .12, .85, p.y) * (1. - smoothstep(.25, .8, uDawn)) * .75;
  // The sun itself.
  float d = length(p - sunPos());
  c += vec3(1., .74, .48) * smoothstep(.092, .086, d) * smoothstep(.2, .5, uDawn);
  o = vec4(finish(c, gl_FragCoord.xy), 1.);
}`;

export const LAND_VERT = `${COMMON}
layout(location = 0) in vec2 aGrid;
out vec3 vWorld; out float vDepth; out vec3 vNormal;

float height(vec2 w){
  float h = noise(w * .028) * 7.5 + noise(w * .075 + 9.) * 1.7;
  float side = smoothstep(4., 60., abs(w.x));
  return h * (.34 + .9 * side) - 1.8;
}
void main(){
  float depth = 1.2 + aGrid.y * 190.;
  float spread = 9. + depth * max(1., aspect()) * 1.05;
  vec2 w = vec2(aGrid.x * spread, depth + uTravel + uTime * .35);
  float h = height(w), e = .6;
  vNormal = normalize(vec3(h - height(w + vec2(e, 0)), e, h - height(w + vec2(0, e))));
  float camY = 5.4 + .5 * sin(uTravel * .05);
  vWorld = vec3(w.x, h, w.y); vDepth = depth;
  float f = 1.35;
  // Look slightly down, with the horizon held at a fixed height on screen.
  gl_Position = vec4(w.x * f / aspect(), (h - camY) * f + HORIZON * depth, depth * (depth - 1.) / (depth + 1.), depth);
}`;

export const LAND_FRAG = `${COMMON}
in vec3 vWorld; in float vDepth; in vec3 vNormal;
out vec4 o;
void main(){
  vec2 w = vWorld.xz;
  // Patchwork of fields, each with its own row direction, spacing and tone.
  vec2 q = w + (vec2(noise(w * .02), noise(w * .02 + 5.)) - .5) * 7.;
  vec2 cell = vec2(26., 34.);
  q.x += step(.5, fract(floor(q.y / cell.y) * .5)) * 11.;
  vec2 id = floor(q / cell), f = fract(q / cell);
  float r1 = hash(id + .5), r2 = hash(id + 8.3);
  float along = r1 < .68 ? q.x : q.x * .55 + q.y * .55;
  float rows = along * mix(.75, 1.5, r2);
  float fw = fwidth(rows);
  float ridge = abs(fract(rows) - .5) * 2.;
  float line = smoothstep(.42 + fw, .42 - fw, ridge);
  line = mix(line, .42, smoothstep(.35, 1.1, fw));
  line *= .72 + .28 * noise(w * 1.7);

  // Hedgerows between fields stay black.
  vec2 edge = min(f, 1. - f) * cell;
  float border = min(edge.x, edge.y);
  float hedge = smoothstep(.25, 1.0, border);

  vec2 p = (gl_FragCoord.xy / uSize * 2. - 1.) * vec2(aspect(), 1.);
  vec2 s = sunPos();
  float dawn = .56 + .44 * smoothstep(0., 1., uDawn);
  vec3 n = normalize(vNormal);
  float slope = clamp(.55 - n.z * 1.6 + n.x * .5 * sign(s.x - p.x), .06, 1.5);
  float towardSun = exp(-abs(p.x - s.x) * .95 / max(1., aspect()));

  vec3 cold = vec3(.17, .165, .175), warm = vec3(1., .33, .12);
  vec3 lit = mix(cold, warm * (.35 + .95 * towardSun), dawn * (.35 + .65 * towardSun));
  vec3 c = vec3(.007, .007, .009);
  c += lit * line * hedge * slope * mix(.45, 1., r2) * (.55 + .75 * dawn);
  c += lit * hedge * .05;

  float fog = 1. - exp(-pow(max(0., vDepth - 14.) / 105., 1.5));
  c = mix(c, skyColor(vec2(p.x, HORIZON + .012)) * .82, clamp(fog, 0., 1.));
  // Fade to black at the viewer's feet so text stays readable.
  c *= smoothstep(-1.15, -.25, p.y);
  o = vec4(finish(c, gl_FragCoord.xy), 1.);
}`;
