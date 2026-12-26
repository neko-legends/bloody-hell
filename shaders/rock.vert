in vec3 position;
in vec4 light;
uniform float tile;
out vec3 w;
out vec4 l;
void main() { w = position + vec3(0, 0, tile); l = light; gl_Position = project(w); }
