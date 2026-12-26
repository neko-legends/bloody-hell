in vec4 ember; // xyz, life
out float hot;
void main() {
  gl_Position = project(ember.xyz);
  float d = max(gl_Position.w, 0.1);
  hot = min(ember.w, 1.0) * (0.6 + 0.4 * sin(TIME * 9.0 + ember.w * 40.0)) * smoothstep(75.0, 20.0, d) * smoothstep(0.5, 3.0, d);
  gl_PointSize = clamp(U[3].w * (0.2 + 0.4 * fract(float(gl_VertexID) * 0.618)) / d, 1.0, 9.0);
}
