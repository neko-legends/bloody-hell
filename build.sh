#!/bin/sh
# Builds both hells: dist/ (three.js) and build/hell (Blood).
set -e
cd "$(dirname "$0")"
{ echo "// Generated from shaders/ by build.sh. Do not edit."; echo "namespace hell.glsl"
  for f in shaders/*; do n=$(basename "$f" | tr '.a-z' '_A-Z'); printf 'pub const %s: str = r#"' "$n"; cat "$f"; echo '"#'; done
} > blood/shaders.blood
mkdir -p build
[ "$1" = blood ] || npm run --silent build
cd blood && PATH="$HOME/.blood/bin:$PATH" && blood build hell.main --opt 3 -o ../build/hell && blood build hell.cpu.main --opt 3 -o ../build/cpu
