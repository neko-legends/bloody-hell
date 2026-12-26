precision highp float;
precision highp int;
uniform vec4 U[8]; // 0 eye, time | 1 right / aspect zoom, tile z | 2 up, zoom | 3 forward, ember size | 4-6 falls | 7 pixel size, fade
#define TIME U[0].w

vec4 project(vec3 w) {
  vec3 v = w - U[0].xyz, q = vec3(dot(v, U[1].xyz), dot(v, U[2].xyz), dot(v, U[3].xyz));
  return vec4(q.xy, q.z * 1.0004 - 0.2, q.z);
}
float hash(ivec3 p) {
  uvec3 q = uvec3(p) * uvec3(374761393u, 668265263u, 1274126177u);
  uint h = q.x + q.y + q.z;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return float(h ^ (h >> 16u)) / 4294967296.0;
}
float noise(vec3 p) {
  ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  const ivec2 e = ivec2(0, 1);
  return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
             mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
}
// 0 = cold crust, 1 = white-hot. Values above 1 feed the bloom.
vec3 heat(float t) { return vec3(5.5, 1.15, 0.12) * vec3(t * t, t * t * t, t * t * t * t * t) * 2.0; }
// Smoke: glows red near the lava, swallows everything far away.
vec3 smoke(vec3 c, vec3 w) {
  float d = length(w - U[0].xyz), low = exp(-max(w.y, 0.0) * 0.13);
  return mix(vec3(0.17, 0.021, 0.004) * low + vec3(0.006, 0.002, 0.002), c, exp(-d * (0.013 + 0.012 * low))) * smoothstep(96.0, 70.0, d);
}
// Distance to the nearest crack between drifting plates: crust on the lava, fractures in the rock.
float plates(vec2 p, float s) {
  ivec2 c = ivec2(floor(p)); float a = 9.0, b = 9.0;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
    ivec2 q = c + ivec2(i, j);
    vec2 o = vec2(hash(ivec3(q, 1)), hash(ivec3(q, 2)));
    vec2 r = vec2(q) + 0.5 + 0.42 * sin(TIME * s + 6.28 * o) - p;
    float d = dot(r, r);
    if (d < a) { b = a; a = d; } else b = min(b, d);
  }
  return sqrt(b) - sqrt(a);
}
