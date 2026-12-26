in vec3 w;
in vec4 l; // xyz: where the lava light comes from and how much, w: open air
out vec4 color;
void main() {
  vec3 flat_n = normalize(cross(dFdx(w), dFdy(w))), v = U[0].xyz - w;
  float d = length(v), near = exp(-d * 0.05);
  v /= d;
  // Chip the flat facets with two scales of noise.
  float a = noise(w * vec3(2.3, 1.1, 2.3)), b = noise(w * vec3(8.0, 4.0, 8.0));
  vec3 n = normalize(flat_n + (vec3(a, b, 1.0 - a) - 0.5) * vec3(1.0, 0.7, 1.0) * (0.25 + near));
  float flicker = 0.85 + 0.3 * noise(vec3(w.xz * 0.12, TIME * 1.7)), power = length(l.xyz);
  vec3 stone = mix(vec3(0.035, 0.03, 0.032), vec3(0.17, 0.125, 0.11), abs(2.0 * a - 1.0) * (0.4 + b)), lava = vec3(3.4, 0.66, 0.085);
  vec3 c = stone * lava * (max(dot(n, l.xyz), 0.0) * 7.0 + power * 0.25) * (0.05 + power) * flicker;
  c += lava * power * power * pow(max(dot(n, normalize(v + l.xyz / (power + 0.01))), 0.0), 30.0) * 0.8 * flicker; // wet glint
  c += stone * vec3(0.20, 0.14, 0.26) * l.w * (0.6 + 0.4 * n.y);                                          // cold air
  // Fractures that still carry lava, hottest near the river.
  float hot = smoothstep(0.42, 0.8, noise(w * 0.17 + 3.0)) * (0.2 + 0.8 * exp(-max(w.y, 0.0) * 0.14));
  if (hot > 0.02 && d < 60.0) {
    vec3 m = abs(flat_n);
    vec2 p = (m.x > m.y && m.x > m.z ? w.zy : m.y > m.z ? w.xz : w.xy) * 0.55 + (a - 0.5) * 0.35 + (b - 0.5) * 0.12;
    float e = plates(p, 0.0);
    c += heat(hot * (exp(-e * 38.0) + 0.3 * exp(-e * 7.0)) * (0.85 + 0.15 * sin(TIME * 1.3 + w.z)));
  }
  c += heat(0.8 * exp(-max(w.y, 0.0) * 4.0 - b)) * 0.5;                                                    // scorched shoreline
  color = vec4(smoke(c, w), 1.0);
}
