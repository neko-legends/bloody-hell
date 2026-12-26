in vec3 w;
in vec2 uv;
out vec4 color;
void main() {
  float y = uv.y + TIME * 7.0, s = sin(uv.x), c = cos(uv.x);
  float n = noise(vec3(s * 2.6, y * 0.35, c * 2.6)), m = noise(vec3(s * 7.0, y * 0.9, c * 7.0));
  float t = 0.62 + 0.5 * n - 0.35 * m + 0.3 * exp(-uv.y);
  color = vec4(smoke(heat(clamp(t, 0.15, 1.1)), w), 1.0);
}
