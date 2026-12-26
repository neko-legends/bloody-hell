// Hell, generated. Every line here has a twin in blood/hell.blood; the meshes match bit for bit.
export const NX = 160, NY = 80, NZ = 256, S = 0.5, LEN = NZ * S; // the cave repeats every LEN metres
const W = NX + 1, H = NY + 1, D = NZ + 2, RAYS = 40;
export const FALLS = [[3.5, 22], [-4, 63], [2.5, 101]]; // lavafalls: offset from the river, z

export const hash = (i, j, k) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

// Value noise that wraps every `p` cells along z.
export function noise(x, y, z, p) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const k0 = ((k % p) + p) % p, k1 = (k0 + 1) % p;
  return mix(
    mix(mix(hash(i, j, k0), hash(i + 1, j, k0), u), mix(hash(i, j + 1, k0), hash(i + 1, j + 1, k0), u), v),
    mix(mix(hash(i, j, k1), hash(i + 1, j, k1), u), mix(hash(i, j + 1, k1), hash(i + 1, j + 1, k1), u), v), w);
}
const ridge = (x, y, z, p) => 1 - Math.abs(2 * noise(x, y, z, p) - 1);
export const river = z => (noise(0.5, 7.5, z / 32, 4) - 0.5) * 26;
export const flight = z => 4.6 + noise(3.5, 1.5, z / 16, 8) * 4.5;

// The tallest faceted spike over (x, z): one per 5 m lattice cell.
function spikes(x, z, seed) {
  const ci = Math.floor(x / 5), ck = Math.floor(z / 5.12), wrap = 25;
  let top = 0;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
    const i = ci + a, k = ((ck + b) % wrap + wrap) % wrap;
    const dx = Math.abs(x - (i + hash(i, seed, k)) * 5), dz = Math.abs(z - (ck + b + hash(i, seed + 1, k)) * 5.12);
    const r = 1.2 + 2.6 * hash(i, seed + 2, k), big = hash(i, seed + 3, k);
    const t = 1 - Math.max(dx, dz, 0.72 * (dx + dz)) / r;
    if (t > 0) top = Math.max(top, t * (5 + 24 * big * big * big));
  }
  return top;
}

export function build() {
  const rock = new Float32Array(W * H * D), at = (i, j, k) => i + W * (j + H * k);
  const falls = FALLS.map(([o, z]) => ({ x: river(z) + o, z }));
  for (let k = 0; k < D; k++) for (let i = 0; i < W; i++) {
    const x = (i - NX / 2) * S, z = (k % NZ) * S, rx = river(z), fy = flight(z);
    const away = Math.max(0, Math.abs(x - rx) - 7 - 9 * noise(9.5, 2.5, z / 16, 8));
    const crag = ridge(x / 9, 4.5, z / 8, 16);
    const floor = -2.6 + away * away * 0.09 + crag * 3 * Math.min(1, away / 3) + spikes(x, z, 11);
    const roof = 27 - away * away * 0.06 - crag * 7 - spikes(x + 2.5, z, 31) * 1.25;
    let fall = 99;
    for (let f = 0; f < 3; f++) { const p = falls[f]; fall = Math.min(fall, Math.sqrt((x - p.x) * (x - p.x) + (z - p.z) * (z - p.z)) - 1.7); }
    for (let j = 0; j < H; j++) {
      const y = j * S - 3;
      const cx = x - rx, cy = y - fy;
      let d = Math.min(Math.max(floor - y, y - roof), Math.sqrt(cx * cx + cy * cy * 0.6) - 5.2);
      if (d > -5 && d < 5) d += (ridge(x / 4, y / 9, z / 4, 32) - 0.55) * 5.5 + (ridge(x / 1.6, y / 3.5, z / 1.6, 80) - 0.5) * 2.6;
      if (y > 0) d = Math.min(d, fall);
      rock[at(i, j, k)] = i === 0 || i === NX || j === 0 || j === NY ? 9 : d;
    }
  }

  // Surface nets: one vertex per cell the surface crosses, one quad per crossed edge.
  const cell = new Int32Array(W * H * D).fill(-1), pos = [], index = [], slice = [0];
  const corner = new Float64Array(8);
  for (let k = 0; k <= NZ; k++) {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      let mask = 0;
      for (let c = 0; c < 8; c++) if ((corner[c] = rock[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]) > 0) mask |= 1 << c;
      if (mask === 0 || mask === 255) continue;
      let x = 0, y = 0, z = 0, n = 0;
      for (let c = 0; c < 8; c++) for (let b = 1; b < 8; b <<= 1) {
        if (c & b || (mask >> c & 1) === (mask >> (c | b) & 1)) continue;
        const t = corner[c] / (corner[c] - corner[c | b]);
        x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); n++;
      }
      cell[at(i, j, k)] = pos.length / 3;
      pos.push((i + x / n - NX / 2) * S, (j + y / n) * S - 3, (k + z / n) * S);
    }
    if (k > 0) for (let j = 1; j < NY; j++) for (let i = 1; i < NX; i++) {
      const o = at(i, j, k), inside = rock[o] > 0;
      const quad = (a, b, c, d, flip) => flip ? index.push(a, c, b, b, c, d) : index.push(a, b, c, b, d, c);
      if (inside !== rock[o + 1] > 0) quad(cell[o - W - W * H], cell[o - W * H], cell[o - W], cell[o], !inside);
      if (inside !== rock[o + W] > 0) quad(cell[o - 1 - W * H], cell[o - W * H], cell[o - 1], cell[o], inside);
      if (k < NZ + 1 && inside !== rock[o + W * H] > 0) quad(cell[o - 1 - W], cell[o - W], cell[o - 1], cell[o], !inside);
    }
    slice.push(index.length);
  }

  // Bake: walk rays out of every vertex. Rays that reach the lava bring back its light and direction.
  const dirs = [];
  for (let n = 0; dirs.length < RAYS; n++) {
    const x = hash(n, 1, 5) * 2 - 1, y = hash(n, 2, 5) * 2 - 1, z = hash(n, 3, 5) * 2 - 1, l = x * x + y * y + z * z;
    if (l > 0.05 && l < 1) dirs.push({ x: x / Math.sqrt(l), y: y / Math.sqrt(l), z: z / Math.sqrt(l) });
  }
  const count = pos.length / 3, verts = new Float32Array(count * 7);
  const solid = (x, y, z) => rock[at(Math.floor(x / S + NX / 2 + 0.5), Math.floor((y + 3) / S + 0.5), (Math.floor(z / S + 0.5) + NZ) % NZ)] > 0;
  for (let v = 0; v < count; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const i = Math.floor(x / S + NX / 2), j = Math.floor((y + 3) / S), k = Math.floor(z / S), o = at(i, j, k);
    let nx = rock[o] - rock[o + 1], ny = rock[o] - rock[o + W], nz = rock[o] - rock[o + W * H];
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6;
    nx /= l; ny /= l; nz /= l;
    let gx = 0, gy = 0, gz = 0, open = 0;
    for (let q = 0; q < RAYS; q++) {
      const dx = dirs[q].x, dy = dirs[q].y, dz = dirs[q].z;
      const facing = nx * dx + ny * dy + nz * dz;
      if (facing <= -0.2) continue;
      let t = 0.8, glow = 0;
      for (let step = 0; step < 22; step++, t += 0.45 + t * 0.09) {
        const px = x + nx * 0.3 + dx * t, py = y + ny * 0.3 + dy * t, pz = z + nz * 0.3 + dz * t;
        if (py < 0) { glow = 9 / (9 + t); break; }
        if (px < -39 || px > 39 || py > 36 || solid(px, py, pz)) break;
        for (let f = 0; f < 3; f++) if ((px - falls[f].x) * (px - falls[f].x) + (pz - falls[f].z) * (pz - falls[f].z) < 2) { glow = 14 / (9 + t); step = 99; break; }
        if (step === 21) open++;
      }
      gx += dx * glow; gy += dy * glow; gz += dz * glow;
    }
    const w = v * 7;
    verts[w] = x; verts[w + 1] = y; verts[w + 2] = z; 
    verts[w + 3] = gx * 4 / RAYS; verts[w + 4] = gy * 4 / RAYS; verts[w + 5] = gz * 4 / RAYS; verts[w + 6] = open / RAYS;
  }
  return { verts, index: new Uint32Array(index), slice, falls };
}

// Embers: x, y, z, life. Drift on noise, die, and rise again from the lava near the camera.
export function embers(e, dt, t, camZ, seed) {
  for (let n = 0; n < e.length; n += 4) {
    if ((e[n + 3] -= dt) <= 0) {
      const z = camZ + hash(n, seed, 1) * 70;
      e[n] = river(z) + (hash(n, seed, 2) - 0.5) * 24; e[n + 1] = 0; e[n + 2] = z; e[n + 3] = 2 + hash(n, seed, 3) * 6;
    }
    const x = e[n], y = e[n + 1], z = e[n + 2];
    e[n] = x + (noise(x * 0.4, y * 0.3 - t, z * 0.4, 65536) - 0.5) * 5 * dt;
    e[n + 1] = y + (0.4 + 3.2 * noise(x * 0.3 + 40, y * 0.2 - t, z * 0.3, 65536)) * dt;
    e[n + 2] = z + (noise(x * 0.4, y * 0.3 - t, z * 0.4 + 90, 65536) - 0.5) * 5 * dt;
  }
}

export function digest(...arrays) { // FNV-1a over 32-bit words
  let h = 0x811c9dc5;
  for (const a of arrays) for (const w of new Uint32Array(a.buffer, a.byteOffset, a.byteLength / 4)) h = Math.imul(h ^ w, 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

// The ride: camera basis at path position z, packed the way shaders/common.glsl wants it.
export function ride(u, z, t, yaw, pitch, aspect, height) {
  const x = river(z), y = flight(z), bend = river(z + 9) - x;
  let fx = river(z + 14) - x + yaw * 14, fy = flight(z + 14) - y - 1.8 + pitch * 14, fz = 14;
  let l = 1 / Math.sqrt(fx * fx + fy * fy + fz * fz); fx *= l; fy *= l; fz *= l;
  let ux = bend * 0.035, uy = 1; // bank into the turn
  let rx = -fz * uy, ry = fz * ux, rz = fx * uy - fy * ux;
  l = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz); rx *= l; ry *= l; rz *= l;
  ux = ry * fz - rz * fy; uy = rz * fx - rx * fz; const uz = rx * fy - ry * fx, zoom = 1.25;
  u.set([x, y, z, t, rx * zoom / aspect, ry * zoom / aspect, rz * zoom / aspect, Math.floor(z / LEN) * LEN,
    ux * zoom, uy * zoom, uz * zoom, zoom, fx, fy, fz, height * 0.09]);
}
