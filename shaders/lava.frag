in vec3 w;
out vec4 color;
void main() {
  vec2 p = w.xz * 0.22 + vec2(0, TIME * 0.11);
  float n = noise(vec3(p * 1.7, TIME * 0.12)), m = noise(vec3(p * 5.0 + n * 2.0, TIME * 0.3));
  p += vec2(n, m) * 0.7;
  float big = plates(p, 0.35), small = plates(p * 3.1 + n, 0.6);
  float t = exp(-big * 8.0) + 0.42 * exp(-small * 9.0) * (0.4 + n) + 0.22 * smoothstep(0.55, 0.9, n) + 0.12 * m;
  vec3 c = heat(clamp(t, 0.0, 1.15)) + vec3(0.05, 0.012, 0.006) * m;
  color = vec4(smoke(c, w), 1.0);
}
