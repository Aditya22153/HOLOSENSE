// =====================================================================================
// HOLOSENSE terrain models: ocean-floor relief and coastal landforms made by waves.
// Pure geometry (no THREE). Heightfields are used for ground, signed-distance fields for
// overhanging rock (caves, arches, stacks). Front is +Z, up is +Y, sea level is y = 0.
// =====================================================================================
import * as S from './shapes.js';
import { part, fit } from './anatomy.js';
const { PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, merge, gridMesh, fixWinding, isoMesh, splitTris, normals, rng, smin, smax, xf } = S;

const P = (name, mesh, mat, info, extra) => part(name, mesh, mat, Object.assign({ info: info }, extra || {}));
const mix3 = (a, b, t) => mixc(a, b, clamp(t, 0, 1));
// orient an open mesh so most of its triangle normals face `dir`
function orient(m, dir) {
  let s = 0; const p = m.pos, ix = m.idx;
  for (let k = 0; k < ix.length; k += 3) { const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3; const n = cross([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]); s += dot(n, dir); }
  if (s < 0) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
  return m;
}
const meshOf = (base, idx) => ({ pos: base.pos, idx: idx, col: base.col, nrm: base.nrm });
// 1-D smooth interpolation through knots [[x,h],...]
function curve(K, x) {
  if (x <= K[0][0]) return K[0][1]; if (x >= K[K.length - 1][0]) return K[K.length - 1][1];
  let i = 0; while (K[i + 1][0] < x) i++;
  const t = (x - K[i][0]) / (K[i + 1][0] - K[i][0]), s = t * t * (3 - 2 * t); return lerp(K[i][1], K[i + 1][1], s);
}

// ===================================== OCEAN RELIEF =====================================
const X0 = -3.2, X1 = 3.2, Z0 = -1.3, Z1 = 1.3, YB = -3.0;
const SHELF = [[-3.2, 0.85], [-2.7, 0.62], [-2.3, 0.18], [-2.15, 0.0], [-1.55, -0.22], [-1.4, -0.30], [-1.0, -1.22], [-0.55, -1.55], [0.0, -1.62], [1.6, -1.66], [2.0, -1.7], [2.3, -1.2], [2.8, 0.15], [3.2, 0.25]];
function oceanH(x, z) {
  let h = curve(SHELF, x);
  const land = 1 - smooth(-2.35, -2.1, x), n = fbm3(x * 2.2 + 3, z * 2.2, 1.3, 4) - 0.5;
  h += land * (0.45 * n + 0.18 * Math.sin(x * 3 + z * 2.2) * smooth(-2.9, -2.4, -x * 1.0 + 0));
  h += 0.95 * gauss(x - 0.55, 0.42) * (1 + 0.18 * Math.sin(z * 5 + 1)) - 0.22 * gauss(x - 0.55, 0.07);        // mid-ocean ridge with rift
  h += 1.32 * gauss(Math.hypot(x - 1.3, (z - 0.15) * 1.25), 0.27);                                          // seamount
  h -= 1.0 * gauss(x - 2.02, 0.11) * (0.9 + 0.1 * Math.sin(z * 3));                                           // deep trench
  h += 0.38 * gauss(Math.hypot(x - 2.75, z + 0.35), 0.2) + 0.26 * gauss(Math.hypot(x - 2.7, z - 0.55), 0.16); // volcanic islands
  h += (1 - land) * 0.05 * (fbm3(x * 7, z * 7, 4, 3) - 0.5) * (h < -0.35 ? 1 : 0.3);                         // sea-floor roughness
  return h;
}
function oceanColor(x, y, z, nx, ny) {
  if (y > 0.02) { const t = fbm3(x * 4, z * 4, 0, 3); const g = mix3([0.34, 0.50, 0.22], [0.48, 0.40, 0.24], smooth(0.35, 0.9, y) * 0.8 + t * 0.2); return mix3(g, [0.92, 0.94, 0.96], smooth(0.62, 0.9, y) * 0.0); }
  const d = -y, n = fbm3(x * 9, z * 9, 1, 2);
  let c = mix3([0.86, 0.80, 0.56], [0.55, 0.72, 0.62], smooth(0, 0.3, d));            // sandy shelf
  c = mix3(c, [0.36, 0.54, 0.64], smooth(0.3, 1.0, d));
  c = mix3(c, [0.22, 0.34, 0.50], smooth(1.0, 1.6, d));
  c = mix3(c, [0.10, 0.16, 0.30], smooth(1.6, 2.5, d));
  return c.map(v => v * (0.92 + 0.14 * n));
}

export function oceanParts() {
  const parts = [], NU = 300, NV = 90;
  const surf = gridMesh(NU, NV, (u, v) => { const x = lerp(X0, X1, u), z = lerp(Z0, Z1, v); return [x, oceanH(x, z), z]; });
  orient(surf, [0, 1, 0]);
  paint(surf, oceanColor);
  const seamC = [1.3, 0.15];
  const reg = splitCells0(surf, (cx, cy, cz) => {
    if (cx < -2.15 || (cx < -2.0 && cy > 0)) return 'land';
    if (cx > 2.3 && cy > -1.0) return 'arc';
    if (Math.hypot(cx - seamC[0], (cz - seamC[1]) * 1.25) < 0.5 && cy > -1.2) return 'seamount';
    if (cx > 1.75 && cx < 2.3 && cy < -1.75) return 'trench';
    if (cx > 0.05 && cx < 1.05 && cy > -1.3) return 'ridge';
    if (cx < -1.4) return 'shelf';
    if (cx < -0.98) return 'slope';
    if (cx < -0.5) return 'rise';
    return 'plain';
  });
  const INFO = {
    land: ['Continent (land)', 'Dry land that rises above sea level. The continents are made of lighter granite-type rock.'],
    shelf: ['Continental shelf', 'Gently sloping, shallow sea floor at the edge of a continent, down to about 200 m. It is rich in fish and often holds oil and gas.'],
    slope: ['Continental slope', 'Steep drop from the edge of the shelf to the deep sea floor. Underwater canyons cut into it.'],
    rise: ['Continental rise', 'Gentle apron of mud and sand that has slid down the slope and piled up at its foot.'],
    plain: ['Abyssal plain', 'Vast flat sea floor 3,000 to 6,000 m deep, covered in fine mud. It makes up about half of the ocean floor.'],
    ridge: ['Mid-ocean ridge', 'Underwater mountain chain where plates move apart and new sea floor is made. A rift valley runs along its crest.'],
    seamount: ['Seamount', 'Underwater volcano that does not reach the surface. Flat-topped ones are called guyots.'],
    trench: ['Ocean trench', 'The deepest part of the ocean, where one plate sinks beneath another. The Mariana Trench is about 11,000 m deep.'],
    arc: ['Volcanic island arc', 'Chain of volcanic islands formed above a trench where a plate is pushed down and melts.']
  };
  Object.keys(reg).forEach(k => { const i = INFO[k]; parts.push(P(i[0], meshOf(surf, reg[k]), { vc: true, rough: 0.8 }, i[1])); });
  // cut faces (crust cross-section)
  const wallCol = (x, y, z, top) => { const d = top - y, cont = x < -2.15; const sed = mix3([0.80, 0.66, 0.44], [0.55, 0.42, 0.30], smooth(0, 0.18, d));
    const crust = cont ? [0.58, 0.50, 0.48] : [0.30, 0.30, 0.34]; const man = [0.62, 0.22, 0.12];
    let c = mix3(sed, crust, smooth(0.1, 0.3, d)); c = mix3(c, mix3(crust, [0.12, 0.10, 0.12], 0.5), smooth(0.6, 1.0, d)); c = mix3(c, man, smooth(1.6, 2.2, d) * (cont ? 0 : 0.7) + smooth(2.2, 2.8, d) * 0.5);
    return c.map(v => v * (0.94 + 0.1 * Math.sin(d * 38 + fbm3(x * 3, y * 3, z * 3, 2) * 4))); };
  const walls = [];
  const wallMesh = (n, edge, dir) => { const m = gridMesh(n, 24, (u, v) => { const e = edge(u), top = oceanH(e[0], e[1]); return [e[0], lerp(top, YB, v), e[1]]; }); orient(m, dir); paint(m, (x, y, z) => wallCol(x, y, z, oceanH(x, z))); return m; };
  walls.push(wallMesh(300, u => [lerp(X0, X1, u), Z1], [0, 0, 1]), wallMesh(300, u => [lerp(X0, X1, u), Z0], [0, 0, -1]), wallMesh(90, u => [X0, lerp(Z0, Z1, u)], [-1, 0, 0]), wallMesh(90, u => [X1, lerp(Z0, Z1, u)], [1, 0, 0]));
  const floor = orient(gridMesh(2, 2, (u, v) => [lerp(X0, X1, u), YB, lerp(Z0, Z1, v)]), [0, -1, 0]); paint(floor, () => [0.45, 0.14, 0.08]);
  parts.push(P('Earth\'s crust and mantle (cut face)', merge(walls.concat([floor])), { vc: true, rough: 0.85 }, 'Cut through the Earth\'s outer layers. Thick continental crust (left) and thinner, darker oceanic crust (right) sit on top of the hot mantle.'));
  // water (translucent volume)
  const wat = [];
  const wallW = (n, edge, dir) => { const m = gridMesh(n, 6, (u, v) => { const e = edge(u), top = Math.min(0, oceanH(e[0], e[1])); return [e[0], lerp(0, top, v), e[1]]; }); orient(m, dir); return m; };
  wat.push(orient(gridMesh(2, 2, (u, v) => [lerp(-2.15, X1, u), 0, lerp(Z0, Z1, v)]), [0, 1, 0]), wallW(300, u => [lerp(X0, X1, u), Z1], [0, 0, 1]), wallW(300, u => [lerp(X0, X1, u), Z0], [0, 0, -1]));
  parts.push(P('Ocean water', paint(merge(wat), () => [0.25, 0.55, 0.80]), { vc: true, rough: 0.05, clearcoat: 1, opacity: 0.28, side: 'double' }, 'Sea water. Sea level (0 m) is the surface; depth is measured down from here.', { fixed: true }));
  // submarine
  const sub0 = [-0.35, -0.72, 0.30];
  const hull = sweep([[-0.42, 0, 0], [-0.2, 0, 0], [0.2, 0, 0], [0.42, 0, 0]], { r: t => 0.095 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * t)), 0.5), seg: 24, around: 18 });
  const tower = sweep([[0.02, 0.07, 0], [0.02, 0.17, 0]], { r: 0.045, seg: 3, around: 14 });
  const peri = sweep([[0.02, 0.17, 0], [0.02, 0.27, 0], [0.06, 0.27, 0]], { r: 0.008, seg: 8, around: 8 });
  const fins = merge([sweep([[-0.36, 0, 0.0], [-0.36, 0, 0.14]], { r: t => 0.01, seg: 2, around: 8 }), sweep([[-0.36, 0, -0.14], [-0.36, 0, 0]], { r: 0.01, seg: 2, around: 8 }), sweep([[-0.36, 0.12, 0], [-0.36, 0.0, 0]], { r: 0.01, seg: 2, around: 8 })]);
  const prop = merge([0, 1, 2, 3].map(i => { const a = i * PI / 2; return sweep([[-0.45, 0, 0], [-0.46, 0.06 * Math.cos(a), 0.06 * Math.sin(a)]], { r: 0.012, seg: 2, around: 6 }); }));
  [[hull, 'Submarine hull', [0.55, 0.60, 0.66], 'Strong pressure hull. Ballast tanks fill with water to dive and with air to surface.'], [tower, 'Conning tower', [0.50, 0.55, 0.60], 'Raised part of the hull that holds the periscope and the hatch.'], [peri, 'Periscope', [0.2, 0.2, 0.22], 'Lets the crew see above the surface while the submarine is underwater.'], [fins, 'Dive planes and rudder', [0.46, 0.50, 0.55], 'Fins that steer the submarine up, down and sideways.'], [prop, 'Propeller', [0.78, 0.62, 0.28], 'Spins to push the submarine through the water.']].forEach(a => {
    const m = a[0]; xf(m, { t: sub0 }); paint(m, () => a[2]); parts.push(P(a[1], m, { vc: true, rough: 0.35, clearcoat: 0.4 }, a[3]));
  });
  return fit(parts, 4.2);
}
// split grid cells by a key function of the centroid (works for open gridMesh surfaces)
function splitCells0(m, keyFn) {
  const out = {}, p = m.pos, ix = m.idx;
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3;
    const key = keyFn((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3);
    if (key === null || key === undefined) continue; (out[key] = out[key] || []).push(ix[k], ix[k + 1], ix[k + 2]);
  }
  return out;
}

// ===================================== COASTAL LANDFORMS =====================================
const CX0 = -3.2, CX1 = 3.2, CZ0 = -2.0, CZ1 = 2.5, CY0 = -0.9, SHORE = -0.35;
const HEAD = { c: [-2.15, 0.40, 0.35], h: [0.55, 0.50, 0.85] }, ARCH = { c: [-0.95, 0.30, 0.95], h: [0.32, 0.40, 1.30] };
const STACK = [0.38, 1.95, 0.20], STUMP = [1.0, 2.12, 0.24];
const SPIT = [[1.05, 0.05], [1.5, 0.38], [2.0, 0.58], [2.5, 0.64], [2.9, 0.6]];
const sdBox = (x, y, z, c, h, r) => { const qx = Math.abs(x - c[0]) - h[0] + r, qy = Math.abs(y - c[1]) - h[1] + r, qz = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
const sdBox2 = (x, z, c, h) => { const qx = Math.abs(x - c[0]) - h[0], qz = Math.abs(z - c[2]) - h[2]; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); };
const sdCapsule = (x, y, z, a, b, r) => { const pa = [x - a[0], y - a[1], z - a[2]], ba = sub(b, a), t = clamp(dot(pa, ba) / dot(ba, ba), 0, 1); return Math.hypot(pa[0] - ba[0] * t, pa[1] - ba[1] * t, pa[2] - ba[2] * t) - r; };
const sdCylY = (x, z, y, cx, cz, r, y0, y1) => { const d = Math.hypot(x - cx, z - cz) - r, e = Math.max(y0 - y, y - y1); return Math.hypot(Math.max(d, 0), Math.max(e, 0)) + Math.min(Math.max(d, e), 0); };
function distPath(x, z, path) { let best = 1e9; for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], abx = b[0] - a[0], abz = b[1] - a[1], t = clamp(((x - a[0]) * abx + (z - a[1]) * abz) / (abx * abx + abz * abz), 0, 1); best = Math.min(best, Math.hypot(x - a[0] - abx * t, z - a[1] - abz * t)); } return best; }
const rockN = (x, y, z) => 0.16 * (fbm3(x * 2.6 + 1, y * 2.6, z * 2.6, 3) - 0.5) + 0.03 * (fbm3(x * 11, y * 11, z * 11, 2) - 0.5);

function coastH(x, z) {
  const bayW = smooth(0.95, 1.5, x);
  const dRock = Math.min(sdBox2(x, z, HEAD.c, HEAD.h), sdBox2(x, z, ARCH.c, ARCH.h), z - SHORE, Math.hypot(x - STACK[0], z - STACK[1]) - STACK[2], Math.hypot(x - STUMP[0], z - STUMP[1]) - STUMP[2]);
  const n = fbm3(x * 3, z * 3, 5, 3) - 0.5;
  let plat = -0.012 + 0.012 * n - 0.55 * smooth(0.5, 1.0, dRock) - 0.28 * smooth(1.0, 2.2, dRock);
  const hc = lerp(plat, 0.86 + 0.05 * n, smooth(SHORE + 0.05, SHORE - 0.07, z));
  const dune = lerp(0.62 + 0.05 * n, 0.0, smooth(-1.05, 0.05, z));                       // beach profile
  const sea = -0.012 - 0.55 * smooth(0.05, 1.2, z) - 0.2 * smooth(1.2, 2.6, z);
  const hb = z < 0.05 ? dune + 0.015 * n : lerp(-0.012, sea, smooth(0.05, 0.35, z));
  let h = lerp(hc, hb, bayW);
  const ds = distPath(x, z, SPIT); h = Math.max(h, (0.085 - 0.05 * smooth(0, 0.14, ds)) * (1 - smooth(0.12, 0.2, ds)) * smooth(0.96, 1.2, x) * 1.0 - 0.0 * 0);
  return h;
}
function coastColor(x, y, z) {
  const n = fbm3(x * 10, y * 4, z * 10, 3), bayW = smooth(0.95, 1.5, x);
  if (y > 0.3) return mix3([0.36, 0.50, 0.22], [0.50, 0.46, 0.26], n * 0.8);
  if (y > 0.02) return mix3([0.86, 0.78, 0.56], [0.94, 0.88, 0.70], n);                // dry sand
  if (y > -0.04 && bayW > 0.5) return mix3([0.76, 0.68, 0.48], [0.66, 0.60, 0.44], n);   // wet sand
  if (y > -0.06) return mix3([0.40, 0.38, 0.36], [0.55, 0.50, 0.44], n);                 // wave-cut platform rock
  const d = -y; return mix3([0.50, 0.72, 0.66], [0.18, 0.40, 0.56], smooth(0.1, 0.8, d)).map(v => v * (0.92 + 0.14 * n));
}
function rockColor(x, y, z, nx, ny, nz, topY) {
  const n = fbm3(x * 5, y * 2, z * 5, 3), band = 0.5 + 0.5 * Math.sin(y * 24 + 3 * n);
  let c = mix3([0.62, 0.55, 0.46], [0.46, 0.42, 0.38], band);
  c = mix3(c, [0.30, 0.28, 0.26], smooth(0.18, 0.0, y) * 0.8);                           // wet / dark near the water line
  if (ny > 0.55 && y > topY - 0.14) c = mix3(c, [0.36, 0.52, 0.22], smooth(0.55, 0.85, ny));    // grass on top
  return c.map(v => v * (0.9 + 0.2 * n));
}

export function coastParts() {
  const parts = [];
  const gm = (nu, nv) => gridMesh(nu, nv, (u, v) => { const x = lerp(CX0, CX1, u), z = lerp(CZ0, CZ1, v); return [x, coastH(x, z), z]; });
  const g = gm(300, 170); orient(g, [0, 1, 0]); paint(g, coastColor);
  const rock = (x, z) => Math.min(sdBox2(x, z, HEAD.c, HEAD.h), sdBox2(x, z, ARCH.c, ARCH.h));
  const reg = splitCells0(g, (cx, cy, cz) => {
    const bayW = smooth(0.95, 1.5, cx), ds = distPath(cx, cz, SPIT);
    if (cy > 0.3) return 'land';
    if (bayW > 0.3 && ds < 0.17 && cy > -0.015) return 'spit';
    if (bayW > 0.4 && cz < 0.35 && cy > -0.05) return 'beach';
    if (cy > -0.06 && cy < 0.3 && bayW < 0.5) return 'platform';
    return 'sea';
  });
  const INF = {
    land: ['Coastal land and cliff top', 'Grassy land above the cliffs. It is slowly worn back as waves attack the base of the cliff.'],
    platform: ['Wave-cut platform', 'Flat rock shelf at sea level left behind as the cliff retreats. It is exposed at low tide.'],
    beach: ['Beach', 'Sand and pebbles deposited by waves in a sheltered bay, where the waves lose energy.'],
    spit: ['Sand spit', 'Long ridge of sand built out from the coast by longshore drift, the zigzag movement of sand along the shore.'],
    sea: ['Shallow sea floor', 'Gently sloping sea bed in front of the coast.']
  };
  Object.keys(reg).forEach(k => { const i = INF[k]; parts.push(P(i[0], meshOf(g, reg[k]), { vc: true, rough: 0.85 }, i[1])); });
  // soil skirt around the block
  const skirt = (n, edge, dir) => { const m = gridMesh(n, 8, (u, v) => { const e = edge(u); return [e[0], lerp(coastH(e[0], e[1]), CY0, v), e[1]]; }); orient(m, dir); paint(m, (x, y, z) => { const d = coastH(x, z) - y; return mix3(y > 0.3 ? [0.52, 0.40, 0.26] : [0.76, 0.70, 0.55], [0.36, 0.30, 0.24], smooth(0, 0.5, d)); }); return m; };
  const sk = [skirt(300, u => [lerp(CX0, CX1, u), CZ1], [0, 0, 1]), skirt(300, u => [lerp(CX0, CX1, u), CZ0], [0, 0, -1]), skirt(170, u => [CX0, lerp(CZ0, CZ1, u)], [-1, 0, 0]), skirt(170, u => [CX1, lerp(CZ0, CZ1, u)], [1, 0, 0])];
  const bot = orient(gridMesh(2, 2, (u, v) => [lerp(CX0, CX1, u), CY0, lerp(CZ0, CZ1, v)]), [0, -1, 0]); paint(bot, () => [0.3, 0.25, 0.2]);
  parts.push(P('Ground section', merge(sk.concat([bot])), { vc: true, rough: 0.9 }, 'Cut face of the ground under the coast.', { fixed: true }));

  // ---------- rock features (signed-distance fields) ----------
  const H = 0.045;
  // headland with sea cave and wave-cut notch
  const caveA = [HEAD.c[0], 0.17, 1.35], caveB = [HEAD.c[0], 0.20, 0.55], caveR = 0.17;
  const headSDF = (x, y, z) => {
    const dH = sdBox(x, y, z, HEAD.c, HEAD.h, 0.22) + 0.13 * smooth(0.1, 0.9, y) + rockN(x, y, z) + 0.04 * smooth(0.5, 1.5, z - HEAD.c[2]) * (fbm3(x * 2, y * 2, z * 2, 2) - 0.5);
    const notch = Math.max(Math.abs(y - 0.07) - 0.06, Math.max(-0.08 - dH, dH - 0.02));
    return Math.max(Math.max(dH, -notch), -sdCapsule(x, y, z, caveA, caveB, caveR));
  };
  const hm = isoMesh(headSDF, [HEAD.c[0] - HEAD.h[0] - 0.25, CY0 + 0.75, HEAD.c[2] - HEAD.h[2] - 0.1], [HEAD.c[0] + HEAD.h[0] + 0.25, HEAD.c[1] + HEAD.h[1] + 0.2, HEAD.c[2] + HEAD.h[2] + 0.25], H);
  paint(hm, (x, y, z, nx, ny, nz) => rockColor(x, y, z, nx, ny, nz, HEAD.c[1] + HEAD.h[1] - 0.12));
  const hr = splitTris(hm, (cx, cy, cz) => {
    const dc = Math.min(Math.hypot(cx - caveA[0], cy - caveA[1], 0) , 9);
    if (cz > 0.42 && Math.hypot(cx - HEAD.c[0], cy - 0.19) < 0.26 && cz < 1.45) return 'cave';
    if (cy < 0.17 && cy > -0.02) return 'notch';
    return 'head';
  });
  parts.push(P('Headland (cliff)', meshOf(hm, hr.head), { vc: true, rough: 0.9 }, 'Hard rock jutting into the sea. Waves focus their energy on it, so it is attacked from three sides.'));
  if (hr.notch) parts.push(P('Wave-cut notch', meshOf(hm, hr.notch), { vc: true, rough: 0.95 }, 'Waves undercut the base of the cliff by hydraulic action and abrasion, cutting a notch. When the rock above gets too heavy it collapses and the cliff retreats.'));
  if (hr.cave) parts.push(P('Sea cave', meshOf(hm, hr.cave), { vc: true, rough: 0.95 }, 'Waves force water and air into cracks in the cliff and widen them into a cave.'));
  // arch promontory
  const tA = [ARCH.c[0] - 0.8, 0.02, 1.47], tB = [ARCH.c[0] + 0.8, 0.02, 1.47], tR = 0.34;
  const archSDF = (x, y, z) => {
    const d = sdBox(x, y, z, ARCH.c, ARCH.h, 0.2) + 0.08 * smooth(0.3, 0.7, y) + rockN(x, y, z) * 1.1;
    return Math.max(d, -sdCapsule(x, y, z, tA, tB, tR));
  };
  const am = isoMesh(archSDF, [ARCH.c[0] - 0.55, CY0 + 0.75, ARCH.c[2] - 1.0], [ARCH.c[0] + 0.55, ARCH.c[1] + 0.55, ARCH.c[2] + 1.1], H);
  paint(am, (x, y, z, nx, ny, nz) => rockColor(x, y, z, nx, ny, nz, ARCH.c[1] + ARCH.h[1] - 0.06));
  const ar = splitTris(am, (cx, cy, cz) => (Math.hypot(cy - tA[1], cz - tA[2]) < tR + 0.07 && Math.abs(cx - ARCH.c[0]) < 0.6 && cy < 0.5 ? 'arch' : 'rest'));
  parts.push(P('Rock promontory', meshOf(am, ar.rest), { vc: true, rough: 0.9 }, 'Narrow headland of rock. Waves attack both sides until a cave forms and cuts all the way through.'));
  if (ar.arch) parts.push(P('Sea arch', meshOf(am, ar.arch), { vc: true, rough: 0.95 }, 'A cave worn right through a headland. The roof gets thinner and will eventually collapse.'));
  // stack and stump
  const stackSDF = (x, y, z) => {
    const w = STACK[2] * (1 - 0.18 * smooth(0.2, 0.8, y) + 0.1 * gauss(y - 0.1, 0.12));
    return sdCylY(x, z, y, STACK[0], STACK[1], w, CY0 + 0.75, 0.78) + rockN(x, y, z) * 1.4;
  };
  const sm = isoMesh(stackSDF, [STACK[0] - 0.4, CY0 + 0.7, STACK[1] - 0.4], [STACK[0] + 0.4, 0.95, STACK[1] + 0.4], 0.035);
  paint(sm, (x, y, z, nx, ny, nz) => rockColor(x, y, z, nx, ny, nz, 0.78));
  parts.push(P('Sea stack', sm, { vc: true, rough: 0.9 }, 'Tall pillar of rock left standing when the roof of an arch collapses.'));
  const stSDF = (x, y, z) => sdCylY(x, z, y, STUMP[0], STUMP[1], STUMP[2], CY0 + 0.75, 0.2) + rockN(x, y, z) * 1.2;
  const tm = isoMesh(stSDF, [STUMP[0] - 0.4, CY0 + 0.7, STUMP[1] - 0.4], [STUMP[0] + 0.4, 0.4, STUMP[1] + 0.4], 0.035);
  paint(tm, (x, y, z, nx, ny, nz) => rockColor(x, y, z, nx, ny, nz, 0.2));
  parts.push(P('Sea stump', tm, { vc: true, rough: 0.9 }, 'Stack worn down by waves until only a low stump is left, covered at high tide.'));
  // waves (translucent sea) and arrows
  const wat = [];
  wat.push(orient(gridMesh(120, 60, (u, v) => { const x = lerp(CX0, CX1, u), z = lerp(SHORE + 0.05, CZ1, v); return [x, 0.012 + 0.018 * Math.sin(z * 9 + x * 1.5) * smooth(0.0, 1.0, z), z]; }), [0, 1, 0]));
  const wallW = (n, edge, dir) => { const m = gridMesh(n, 6, (u, v) => { const e = edge(u), top = Math.min(0, coastH(e[0], e[1])); return [e[0], lerp(0.012, top, v), e[1]]; }); orient(m, dir); return m; };
  wat.push(wallW(300, u => [lerp(CX0, CX1, u), CZ1], [0, 0, 1]));
  parts.push(P('Sea (waves)', paint(merge(wat), () => [0.22, 0.55, 0.78]), { vc: true, rough: 0.05, clearcoat: 1, opacity: 0.32, side: 'double' }, 'Waves wear away the coast by hydraulic action, abrasion and attrition, then carry the material along the shore.', { fixed: true }));
  const arrows = [];
  [[-1.6, 2.4], [-0.1, 2.4], [1.7, 2.4]].forEach(a => {
    arrows.push(sweep([[a[0], 0.14, a[1]], [a[0], 0.14, a[1] - 0.42]], { r: 0.025, seg: 2, around: 10 }));
    const cone = lathe([[0, 0], [0.07, 0], [0, 0.14]].map(p => [p[0], p[1]]), 16); xf(cone, { r: [-PI / 2, 0, 0], t: [a[0], 0.14, a[1] - 0.42] }); arrows.push(cone);
  });
  parts.push(P('Wave direction', paint(merge(arrows), () => [0.95, 0.95, 0.98]), { vc: true, rough: 0.4, emissive: 0.2 }, 'Waves usually arrive at an angle. They push sand up the beach at an angle and let it run straight back down, so the sand drifts along the shore (longshore drift).'));
  return fit(parts, 4.4);
}
