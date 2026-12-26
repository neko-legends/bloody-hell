uniform sampler2D src;
in vec2 uv;
out vec4 color;
void main() { // ...and back up, added onto the level above
  vec2 p = 0.5 / vec2(textureSize(src, 0));
  vec3 c = texture(src, uv + vec2(p.x * 2.0, 0)).rgb + texture(src, uv - vec2(p.x * 2.0, 0)).rgb
         + texture(src, uv + vec2(0, p.y * 2.0)).rgb + texture(src, uv - vec2(0, p.y * 2.0)).rgb
         + (texture(src, uv + p).rgb + texture(src, uv - p).rgb
         +  texture(src, uv + vec2(p.x, -p.y)).rgb + texture(src, uv + vec2(-p.x, p.y)).rgb) * 2.0;
  color = vec4(c / 12.0, 1.0);
}
