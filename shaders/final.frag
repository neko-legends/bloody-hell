uniform sampler2D src;
uniform sampler2D glow;
in vec2 uv;
out vec4 color;
void main() {
  vec2 q = uv - 0.5;
  float n = noise(vec3(uv * vec2(26, 16) - vec2(0, TIME * 3.0), TIME));
  vec2 p = uv + (n - 0.5) * vec2(0.0035, 0.0018) * smoothstep(0.75, 0.1, uv.y); // heat shimmer
  vec3 c = texture(src, p).rgb + texture(glow, p).rgb * 0.16;
  c *= 1.0 - dot(q, q) * 1.1;
  c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);                    // ACES
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  c += (hash(ivec3(gl_FragCoord.xy, int(TIME * 60.0))) - 0.5) * 0.022;           // grain
  color = vec4(c * U[7].z, 1.0);
}
