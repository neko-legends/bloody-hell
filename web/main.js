import * as THREE from 'three';
import { build, embers, ride, digest, LEN, S, NZ } from './hell.js';
import common from '../shaders/common.glsl';
import rockV from '../shaders/rock.vert'; import rockF from '../shaders/rock.frag';
import lavaV from '../shaders/lava.vert'; import lavaF from '../shaders/lava.frag';
import fallV from '../shaders/fall.vert'; import fallF from '../shaders/fall.frag';
import emberV from '../shaders/ember.vert'; import emberF from '../shaders/ember.frag';
import postV from '../shaders/post.vert'; import downF from '../shaders/down.frag';
import upF from '../shaders/up.frag'; import finalF from '../shaders/final.frag';

const EMBERS = 3000, LEVELS = 6, SPEED = 6, VIEW = 96;
const born = performance.now(), world = build(), worldMs = performance.now() - born;
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
document.body.append(renderer.domElement);

const u = new Float32Array(32);
world.falls.forEach((f, i) => u.set([f.x, f.z], 16 + i * 4));
u[30] = 1;
const U = { value: u };
const material = (v, f, uniforms = {}, options = {}) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader: common + v, fragmentShader: common + f, uniforms: { U, ...uniforms }, ...options });
const bare = n => { const g = new THREE.BufferGeometry(); g.setDrawRange(0, n); return g; };
const add = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

// The world, drawn front to back.
const scene = new THREE.Scene(), camera = new THREE.Camera();
const put = (Kind, geometry, mat, order) => {
  const o = new Kind(geometry, mat); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; scene.add(o); return o;
};
const data = new THREE.InterleavedBuffer(world.verts, 7), index = new THREE.BufferAttribute(world.index, 1);
const rocks = [0, 1].map(i => {
  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0));
  g.setAttribute('light', new THREE.InterleavedBufferAttribute(data, 4, 3));
  return put(THREE.Mesh, g, material(rockV, rockF, { tile: { value: 0 } }), i);
});
const falls = new THREE.InstancedBufferGeometry(); falls.setDrawRange(0, 864); falls.instanceCount = 6;
put(THREE.Mesh, falls, material(fallV, fallF, {}, { side: THREE.DoubleSide }), 2);
const lava = put(THREE.Mesh, bare(4), material(lavaV, lavaF, {}, { side: THREE.DoubleSide }), 3);
lava.geometry.setIndex([0, 1, 2, 2, 1, 3]);
lava.geometry.setDrawRange(0, 6);
const sparks = new Float32Array(EMBERS * 4), sparkGeometry = new THREE.BufferGeometry();
const sparkData = new THREE.BufferAttribute(sparks, 4).setUsage(THREE.StreamDrawUsage);
sparkGeometry.setAttribute('ember', sparkData);
sparkGeometry.setDrawRange(0, EMBERS);
put(THREE.Points, sparkGeometry, material(emberV, emberF, {}, { ...add, depthTest: true }), 4);

// Bloom: down six levels, back up, one composite.
const quad = new THREE.Mesh(bare(3)); quad.frustumCulled = false;
const target = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
const src = { value: null }, glow = { value: null };
const down = material(postV, downF, { src }, { depthTest: false, depthWrite: false });
const up = material(postV, upF, { src }, add);
const final = material(postV, finalF, { src, glow }, { depthTest: false, depthWrite: false });
let hdr, levels = [], width = 0, height = 0;
function resize(w, h) {
  [hdr, ...levels].forEach(t => t?.dispose());
  width = w; height = h;
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  hdr = target(w, h, { samples: 4, depthBuffer: true });
  levels = Array.from({ length: LEVELS }, (_, i) => target(w >> i + 1, h >> i + 1));
}
const pass = (mat, from, to) => { src.value = from.texture; quad.material = mat; renderer.setRenderTarget(to); renderer.render(quad, camera); };

const look = [0, 0];
let tick = 0;
function frame(t, dt) {
  const z = t * SPEED;
  ride(u, z, t, look[0], look[1], width / height, height);
  embers(sparks, dt, t, z, tick++);
  sparkData.needsUpdate = true;
  // Only the slices of the cave ahead of us.
  for (let i = 0; i < 2; i++) {
    const from = Math.min(NZ, Math.max(0, Math.floor((z - u[7] - i * LEN - 2) / S))), to = Math.max(0, Math.min(NZ + 1, Math.ceil((z - u[7] - i * LEN + VIEW) / S)));
    rocks[i].visible = to > from;
    rocks[i].geometry.setDrawRange(world.slice[from], world.slice[to] - world.slice[from]);
    rocks[i].material.uniforms.tile.value = u[7] + i * LEN;
  }
  renderer.setRenderTarget(hdr); renderer.clear(); renderer.render(scene, camera);
  levels.forEach((to, i) => pass(down, i ? levels[i - 1] : hdr, to));
  for (let i = LEVELS - 1; i > 0; i--) pass(up, levels[i], levels[i - 1]);
  glow.value = levels[0].texture;
  pass(final, hdr, null);
}

window.hell = { frame, resize, world, worldMs, renderer, digest, look, sparks };
if (!location.hash.includes('bench')) {
  const fit = () => resize(Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio));
  fit(); addEventListener('resize', fit);
  addEventListener('pointermove', e => { look[0] = (0.5 - e.clientX / innerWidth) * 1.2; look[1] = (0.5 - e.clientY / innerHeight) * 0.8; });
  const hud = document.querySelector('b');
  let last = performance.now(), start = last, count = 0, since = last;
  renderer.setAnimationLoop(now => {
    frame((now - start) / 1000, Math.min(0.05, Math.max(0, now - last) / 1000)); last = now; count++;
    if (now - since > 500) { hud.textContent = `three.js · ${Math.round(count * 1000 / (now - since))} fps`; count = 0; since = now; }
  });
}
