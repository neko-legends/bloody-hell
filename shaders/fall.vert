out vec3 w;
out vec2 uv;
void main() { // a 12-sided curtain, 12 rows, from gl_VertexID alone
  int v = gl_VertexID % 6, cell = gl_VertexID / 6;
  ivec2 g = ivec2(cell % 12, cell / 12) + ivec2(v == 1 || v == 3 || v == 4, v == 2 || v == 4 || v == 5);
  float a = float(g.x) * 0.5235988, y = float(g.y) * 2.8;
  vec4 f = U[4 + gl_InstanceID % 3];
  float r = 0.62 + 0.9 * exp(-y * 0.9) + y * 0.014 + 0.16 * sin(y * 0.8 - TIME * 3.0 + a * 2.0);
  w = vec3(f.x + cos(a) * r, y - 0.2, f.y + sin(a) * r + U[1].w + 128.0 * float(gl_InstanceID / 3));
  uv = vec2(a, y);
  gl_Position = project(w);
}
