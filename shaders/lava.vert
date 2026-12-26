out vec3 w;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  w = vec3(p.x * 80.0 - 40.0, 0.0, U[0].z - 4.0 + p.y * 104.0);
  gl_Position = project(w);
}
