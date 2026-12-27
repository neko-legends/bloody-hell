#!/bin/sh
# Builds both hells: dist/ (three.js) and build/hell (Blood).
set -e
cd "$(dirname "$0")"
{ echo "// Generated from shaders/ by build.sh. Do not edit."; echo "namespace hell.glsl"
  for f in shaders/*; do n=$(basename "$f" | tr '.a-z' '_A-Z'); printf 'pub const %s: str = r#"' "$n"; cat "$f"; echo '"#'; done
} > blood/shaders.blood
mkdir -p build
[ "$1" = blood ] || npm run --silent build
cd blood
PATH="$HOME/.blood/bin:$PATH"
blood build hell.main --opt 3 -o ../build/hell
blood build hell.cpu.main --opt 3 -o ../build/cpu
[ "$1" = langs ] || exit 0

# ./build.sh langs: the generator alone, in Blood and Rust, native and WebAssembly. Needs rustc with the
# wasm32-unknown-unknown target, and wasm-ld (set BLOOD_WASM_LD to rustup's gcc-ld/wasm-ld if you have no LLVM one).
blood build hell.wasm.main --opt 3 -o ../build/blood-cpu
blood build hell.wasm.root --emit cdylib --target wasm32-unknown-unknown --opt 3 -o ../build/blood.wasm
cd ..
RUST="${RUSTC:-rustc} --edition 2021 -A dead_code -C opt-level=3 -C codegen-units=1 -C panic=abort -C strip=symbols"
$RUST -C target-cpu=x86-64-v3 rust/hell.rs -o build/rust-cpu   # the CPU Blood targets by default
$RUST -C target-feature=+simd128 --crate-type cdylib --target wasm32-unknown-unknown rust/hell.rs -o build/rust.wasm
