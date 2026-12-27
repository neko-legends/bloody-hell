// The Rust twin of blood/world.blood, line for line. Benchmark only: it generates Hell, it doesn't draw it.
// Built twice by build.sh: as a native program and as WebAssembly.
const NX: i64 = 160;
const NY: i64 = 80;
const NZ: i64 = 256;
const S: f64 = 0.5;
const W: i64 = NX + 1;
const H: i64 = NY + 1;
const D: i64 = NZ + 2;
const RAYS: usize = 40;
const LAYER: i64 = W * H;

#[derive(Clone, Copy)]
struct V2 { x: f64, z: f64 }
#[derive(Clone, Copy)]
struct V3 { x: f64, y: f64, z: f64 }
struct World { verts: Vec<f32>, index: Vec<u32> }

#[inline]
fn hash(i: i64, j: i64, k: i64) -> f64 {
    let h = (i as u32).wrapping_mul(374761393).wrapping_add((j as u32).wrapping_mul(668265263)).wrapping_add((k as u32).wrapping_mul(1274126177));
    let h = (h ^ (h >> 13)).wrapping_mul(1274126177);
    (h ^ (h >> 16)) as f64 / 4294967296.0
}
#[inline] fn mix(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
#[inline] fn ease(t: f64) -> f64 { t * t * (3.0 - 2.0 * t) }
#[inline] fn floor_i(x: f64) -> i64 { x.floor() as i64 }
#[inline] fn max(a: f64, b: f64) -> f64 { if a > b { a } else { b } }
#[inline] fn min(a: f64, b: f64) -> f64 { if a < b { a } else { b } }
#[inline] fn at(i: i64, j: i64, k: i64) -> usize { (i + W * (j + H * k)) as usize }

#[inline]
fn noise(x: f64, y: f64, z: f64, p: i64) -> f64 {
    let (i, j, k) = (floor_i(x), floor_i(y), floor_i(z));
    let (u, v, w) = (ease(x - i as f64), ease(y - j as f64), ease(z - k as f64));
    let k0 = ((k % p) + p) % p;
    let k1 = (k0 + 1) % p;
    mix(
        mix(mix(hash(i, j, k0), hash(i + 1, j, k0), u), mix(hash(i, j + 1, k0), hash(i + 1, j + 1, k0), u), v),
        mix(mix(hash(i, j, k1), hash(i + 1, j, k1), u), mix(hash(i, j + 1, k1), hash(i + 1, j + 1, k1), u), v), w)
}
#[inline] fn ridge(x: f64, y: f64, z: f64, p: i64) -> f64 { 1.0 - (2.0 * noise(x, y, z, p) - 1.0).abs() }
fn river(z: f64) -> f64 { (noise(0.5, 7.5, z / 32.0, 4) - 0.5) * 26.0 }
fn flight(z: f64) -> f64 { 4.6 + noise(3.5, 1.5, z / 16.0, 8) * 4.5 }

fn spikes(x: f64, z: f64, seed: i64) -> f64 {
    let (ci, ck) = (floor_i(x / 5.0), floor_i(z / 5.12));
    let mut top = 0.0;
    for a in 0..3 { for b in 0..3 {
        let (i, kk) = (ci + a - 1, ck + b - 1);
        let k = ((kk % 25) + 25) % 25;
        let dx = (x - (i as f64 + hash(i, seed, k)) * 5.0).abs();
        let dz = (z - (kk as f64 + hash(i, seed + 1, k)) * 5.12).abs();
        let r = 1.2 + 2.6 * hash(i, seed + 2, k);
        let big = hash(i, seed + 3, k);
        let t = 1.0 - max(max(dx, dz), 0.72 * (dx + dz)) / r;
        if t > 0.0 { top = max(top, t * (5.0 + 24.0 * big * big * big)); }
    } }
    top
}
#[inline]
fn index_at(p: V3) -> usize { at(floor_i(p.x / S + 80.5), floor_i((p.y + 3.0) / S + 0.5), (floor_i(p.z / S + 0.5) + NZ) % NZ) }

fn density(falls: &[V2; 3]) -> Vec<f32> {
    let mut rock = vec![0f32; (LAYER * D) as usize];
    for k in 0..D { for i in 0..W {
        let x = (i - 80) as f64 * S;
        let z = (k % NZ) as f64 * S;
        let (rx, fy) = (river(z), flight(z));
        let away = max(0.0, (x - rx).abs() - 7.0 - 9.0 * noise(9.5, 2.5, z / 16.0, 8));
        let crag = ridge(x / 9.0, 4.5, z / 8.0, 16);
        let ground = -2.6 + away * away * 0.09 + crag * 3.0 * min(1.0, away / 3.0) + spikes(x, z, 11);
        let roof = 27.0 - away * away * 0.06 - crag * 7.0 - spikes(x + 2.5, z, 31) * 1.25;
        let mut fall = 99.0;
        for f in falls { fall = min(fall, ((x - f.x) * (x - f.x) + (z - f.z) * (z - f.z)).sqrt() - 1.7); }
        for j in 0..H {
            let y = j as f64 * S - 3.0;
            let (cx, cy) = (x - rx, y - fy);
            let mut d = min(max(ground - y, y - roof), (cx * cx + cy * cy * 0.6).sqrt() - 5.2);
            if d > -5.0 && d < 5.0 {
                d += (ridge(x / 4.0, y / 9.0, z / 4.0, 32) - 0.55) * 5.5 + (ridge(x / 1.6, y / 3.5, z / 1.6, 80) - 0.5) * 2.6;
            }
            if y > 0.0 { d = min(d, fall); }
            rock[at(i, j, k)] = if i == 0 || i == NX || j == 0 || j == NY { 9.0 } else { d as f32 };
        }
    } }
    rock
}

fn surface(rock: &[f32], pos: &mut Vec<V3>, index: &mut Vec<u32>, slice: &mut Vec<u32>) {
    let mut cell = vec![-1i32; (LAYER * D) as usize];
    let mut corner = [0f64; 8];
    let (w, l) = (W as usize, LAYER as usize);
    let quad = |index: &mut Vec<u32>, a: i32, b: i32, c: i32, d: i32, flip: bool| {
        let q = if flip { [a, c, b, b, c, d] } else { [a, b, c, b, d, c] };
        for v in q { index.push(v as u32); }
    };
    slice.push(0);
    for k in 0..=NZ {
        for j in 0..NY { for i in 0..NX {
            let o = at(i, j, k);
            let mut mask = 0usize;
            for c in 0..8 {
                let r = rock[o + (c & 1) + w * ((c >> 1) & 1) + l * (c >> 2)];
                corner[c] = r as f64;
                if r > 0.0 { mask |= 1 << c; }
            }
            if mask == 0 || mask == 255 { continue; }
            let (mut p, mut n) = (V3 { x: 0.0, y: 0.0, z: 0.0 }, 0.0);
            for c in 0..8usize { for a in 0..3 {
                let b = 1usize << a;
                if (c & b) != 0 || ((mask >> c) & 1) == ((mask >> (c | b)) & 1) { continue; }
                let t = corner[c] / (corner[c] - corner[c | b]);
                p.x += (c & 1) as f64 + if a == 0 { t } else { 0.0 };
                p.y += ((c >> 1) & 1) as f64 + if a == 1 { t } else { 0.0 };
                p.z += (c >> 2) as f64 + if a == 2 { t } else { 0.0 };
                n += 1.0;
            } }
            cell[o] = pos.len() as i32;
            pos.push(V3 { x: (i as f64 + p.x / n - 80.0) * S, y: (j as f64 + p.y / n) * S - 3.0, z: (k as f64 + p.z / n) * S });
        } }
        if k > 0 { for j in 1..NY { for i in 1..NX {
            let o = at(i, j, k);
            let solid = rock[o] > 0.0;
            if solid != (rock[o + 1] > 0.0) { quad(index, cell[o - w - l], cell[o - l], cell[o - w], cell[o], !solid); }
            if solid != (rock[o + w] > 0.0) { quad(index, cell[o - 1 - l], cell[o - l], cell[o - 1], cell[o], solid); }
            if solid != (rock[o + l] > 0.0) { quad(index, cell[o - 1 - w], cell[o - w], cell[o - 1], cell[o], !solid); }
        } } }
        slice.push(index.len() as u32);
    }
}

fn ray_dirs() -> Vec<V3> {
    let (mut dirs, mut n) = (Vec::new(), 0);
    while dirs.len() < RAYS {
        let (x, y, z) = (hash(n, 1, 5) * 2.0 - 1.0, hash(n, 2, 5) * 2.0 - 1.0, hash(n, 3, 5) * 2.0 - 1.0);
        let l = x * x + y * y + z * z;
        if l > 0.05 && l < 1.0 { dirs.push(V3 { x: x / l.sqrt(), y: y / l.sqrt(), z: z / l.sqrt() }); }
        n += 1;
    }
    dirs
}

fn cast(rock: &[f32], falls: &[V2; 3], from: V3, d: V3) -> V2 {
    let mut t = 0.8;
    for step in 0..22 {
        let p = V3 { x: from.x + d.x * t, y: from.y + d.y * t, z: from.z + d.z * t };
        if p.y < 0.0 { return V2 { x: 9.0 / (9.0 + t), z: 0.0 }; }
        if p.x < -39.0 || p.x > 39.0 || p.y > 36.0 || rock[index_at(p)] > 0.0 { break; }
        for f in falls { if (p.x - f.x) * (p.x - f.x) + (p.z - f.z) * (p.z - f.z) < 2.0 { return V2 { x: 14.0 / (9.0 + t), z: 0.0 }; } }
        if step == 21 { return V2 { x: 0.0, z: 1.0 }; }
        t += 0.45 + t * 0.09;
    }
    V2 { x: 0.0, z: 0.0 }
}

fn build() -> World {
    let falls = [V2 { x: river(22.0) + 3.5, z: 22.0 }, V2 { x: river(63.0) - 4.0, z: 63.0 }, V2 { x: river(101.0) + 2.5, z: 101.0 }];
    let r = density(&falls);
    let (mut pos, mut index, mut slice) = (Vec::new(), Vec::new(), Vec::new());
    surface(&r, &mut pos, &mut index, &mut slice);
    let dirs = ray_dirs();
    let mut verts = Vec::with_capacity(pos.len() * 7);
    for p in &pos {
        let o = at(floor_i(p.x / S + 80.0), floor_i((p.y + 3.0) / S), floor_i(p.z / S));
        let (mut nx, mut ny, mut nz) = (r[o] as f64 - r[o + 1] as f64, r[o] as f64 - r[o + W as usize] as f64, r[o] as f64 - r[o + LAYER as usize] as f64);
        let l = (nx * nx + ny * ny + nz * nz).sqrt() + 0.000001;
        nx /= l; ny /= l; nz /= l;
        let from = V3 { x: p.x + nx * 0.3, y: p.y + ny * 0.3, z: p.z + nz * 0.3 };
        let (mut g, mut open) = (V3 { x: 0.0, y: 0.0, z: 0.0 }, 0.0);
        for d in &dirs {
            if nx * d.x + ny * d.y + nz * d.z <= -0.2 { continue; }
            let hit = cast(&r, &falls, from, *d);
            g.x += d.x * hit.x; g.y += d.y * hit.x; g.z += d.z * hit.x;
            open += hit.z;
        }
        for v in [p.x, p.y, p.z, g.x * 4.0 / 40.0, g.y * 4.0 / 40.0, g.z * 4.0 / 40.0, open / 40.0] { verts.push(v as f32); }
    }
    World { verts, index }
}

fn embers(e: &mut [f32], dt: f64, t: f64, cam_z: f64, seed: i64) {
    let mut n = 0;
    while n + 3 < e.len() {
        e[n + 3] = (e[n + 3] as f64 - dt) as f32;
        if e[n + 3] <= 0.0 {
            let i = n as i64;
            let z = cam_z + hash(i, seed, 1) * 70.0;
            e[n] = (river(z) + (hash(i, seed, 2) - 0.5) * 24.0) as f32;
            e[n + 1] = 0.0;
            e[n + 2] = z as f32;
            e[n + 3] = (2.0 + hash(i, seed, 3) * 6.0) as f32;
        }
        let (x, y, z) = (e[n] as f64, e[n + 1] as f64, e[n + 2] as f64);
        e[n] = (x + (noise(x * 0.4, y * 0.3 - t, z * 0.4, 65536) - 0.5) * 5.0 * dt) as f32;
        e[n + 1] = (y + (0.4 + 3.2 * noise(x * 0.3 + 40.0, y * 0.2 - t, z * 0.3, 65536)) * dt) as f32;
        e[n + 2] = (z + (noise(x * 0.4, y * 0.3 - t, z * 0.4 + 90.0, 65536) - 0.5) * 5.0 * dt) as f32;
        n += 4;
    }
}

fn digest(h: u32, words: impl Iterator<Item = u32>) -> u32 { words.fold(h, |h, w| (h ^ w).wrapping_mul(16777619)) }

/// Build the world and return its checksum.
#[no_mangle]
pub extern "C" fn hell_world() -> u32 {
    let w = build();
    digest(digest(0x811c9dc5, w.verts.iter().map(|v| v.to_bits())), w.index.iter().copied())
}
/// Move `count` embers for `steps` frames and return their checksum.
#[no_mangle]
pub extern "C" fn hell_embers(count: u32, steps: u32) -> u32 {
    let mut e = vec![0f32; count as usize * 4];
    for i in 0..steps as i64 { embers(&mut e, 1.0 / 60.0, i as f64 / 60.0, i as f64 / 10.0, i); }
    digest(0x811c9dc5, e.iter().map(|v| v.to_bits()))
}

#[allow(dead_code)]
fn main() {
    let ms = |f: &dyn Fn() -> u32| { let t = std::time::Instant::now(); let sum = f(); (t.elapsed().as_secs_f64() * 1000.0, sum) };
    for _ in 0..5 {
        let (a, b) = (ms(&hell_world), ms(&|| hell_embers(200000, 60)));
        println!("{{\"world\":{},\"embers\":{},\"mesh\":{},\"emberSum\":{}}}", a.0, b.0 / 60.0, a.1, b.1);
    }
}
