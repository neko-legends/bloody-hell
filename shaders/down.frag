uniform sampler2D src;
in vec2 uv;
out vec4 color;
void main() { // dual-filter blur, going down
  vec2 p = 0.5 / vec2(textureSize(src, 0)) * 1.5;
  vec3 c = texture(src, uv).rgb * 4.0 + texture(src, uv + p).rgb + texture(src, uv - p).rgb
         + texture(src, uv + vec2(p.x, -p.y)).rgb + texture(src, uv + vec2(-p.x, p.y)).rgb;
  color = vec4(c / 8.0, 1.0);
}
