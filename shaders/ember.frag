in float hot;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  color = vec4(heat(0.95) * hot * max(0.0, 1.0 - dot(p, p)), 1.0);
}
