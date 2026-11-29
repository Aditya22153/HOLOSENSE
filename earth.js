// =====================================================================================
// HOLOSENSE earth-science models: tectonic boundaries + faults, Earth interior + volcano,
// river course + drainage basin, atmosphere layers + global winds.
// =====================================================================================
import { P, MAT, WET, flat, boxMesh, sphere, cyl, cone, ring, arrow, ribbon, orient, splitBy, meshOf, capShell, fit, tint, PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, merge, circlePts, gridMesh, fixWinding, rng } from './kit.js';

const ss = smooth;
const glowM = (c, k, o) => MAT.glowing(c, k, o);
const WATER = Object.assign({}, MAT.glass, { opacity: 0.45, rough: 0.05 });

// ---- block of strata: layers = [{top(x,z), bot(x,z)}] ----
function solid(o) {
  const x0 = o.x0, x1 = o.x1, z0 = o.z0, z1 = o.z1, nx = Math.min(o.nx || 80, o.nz && o.nz > 30 ? 180 : 110), nz = o.nz || 8, ny = o.ny || 3, F = o.floor === undefined ? -1.2 : o.floor;
  const Y = (x, z) => { const t = Math.max(o.top(x, z), F), b = Math.max(Math.min(o.bot(x, z), t), F); return [b, t]; };
  const ms = [];
  ms.push(orient(gridMesh(nx, nz, (s, t) => { const x = lerp(x0, x1, s), z = lerp(z0, z1, t); return [x, Y(x, z)[1], z]; }), [0, 1, 0]));
  const sx = (z, dir) => ms.push(orient(gridMesh(nx, ny, (s, t) => { const x = lerp(x0, x1, s), y = Y(x, z); return [x, lerp(y[0], y[1], t), z]; }), dir));
  const sz = (x, dir) => ms.push(orient(gridMesh(nz, ny, (s, t) => { const z = lerp(z0, z1, s), y = Y(x, z); return [x, lerp(y[0], y[1], t), z]; }), dir));
  sx(z1, [0, 0, 1]); sx(z0, [0, 0, -1]); sz(x1, [1, 0, 0]); sz(x0, [-1, 0, 0]);
  if (o.base) ms.push(orient(gridMesh(nx, nz, (s, t) => { const x = lerp(x0, x1, s), z = lerp(z0, z1, t); return [x, Y(x, z)[0], z]; }), [0, -1, 0]));
  return merge(ms);
}
// stack thickness functions beneath a top surface
function stack(T, ths) {
  const topAt = (k, x, z) => { let y = T(x, z); for (let j = 0; j < k; j++) y -= ths[j](x, z); return y; };
  return ths.map((th, k) => ({ top: (x, z) => topAt(k, x, z), bot: (x, z) => k === ths.length - 1 ? -99 : topAt(k, x, z) - th(x, z) }));
}
const ROCK = {
  sed: [0.78, 0.63, 0.4], crust: [0.55, 0.5, 0.47], ocean: [0.22, 0.27, 0.32], lith: [0.72, 0.3, 0.18], asth: [0.93, 0.5, 0.16], mag: [1.0, 0.45, 0.1], contc: [0.62, 0.55, 0.5]
};

// ===================================== tectonics =====================================
export function tectonicParts() {
  const parts = [];
  const W = 1.5, D = 1.0;
  const dir = (a, b, r, col, nm, info) => parts.push(P(nm, flat(arrow(a, b, r, r * 4, r * 2.6), col), glowM(col.map(q => q * 0.5), 0.9), info));
  const layerPart = (C, nm, info, col, top, bot, mat, o) => {
    const m = solid(Object.assign({ x0: -W, x1: W, z0: -D, z1: D, top: top, bot: bot }, o || {}));
    parts.push(P(nm, paint(m, tint(col, 0.1, 8)), mat || MAT.stone, info));
    return m;
  };
  const shift = (list, C) => { list.forEach(p => { const a = p.mesh.pos; for (let i = 0; i < a.length; i += 3) { a[i] += C[0]; a[i + 1] += C[1]; a[i + 2] += C[2]; } }); };
  const addBlock = (C, build) => { const before = parts.length; build(); const mine = parts.slice(before), seen = new Set(); mine.forEach(p => { if (seen.has(p.mesh.pos)) return; seen.add(p.mesh.pos); const a = p.mesh.pos; for (let i = 0; i < a.length; i += 3) { a[i] += C[0]; a[i + 1] += C[1]; a[i + 2] += C[2]; } }); };
  const quakeAt = (c, nm, info, R0) => { const r = [ring(c, [0, 0, 1], R0 || 0.14, 0.012, 36), ring(c, [0, 0, 1], (R0 || 0.14) * 1.7, 0.01, 36), ring(c, [0, 0, 1], (R0 || 0.14) * 2.5, 0.008, 36)]; parts.push(P(nm + ': focus', flat(sphere(c, 0.055, 14, 10), [1, 0.2, 0.1]), glowM([1, 0.2, 0.1], 1.5), 'The focus (hypocentre) is the point underground where the rock first slips and an earthquake starts. ' + info)); parts.push(P(nm + ': seismic waves', flat(merge(r), [1, 0.7, 0.3]), Object.assign({}, glowM([0.7, 0.4, 0.1], 1), { opacity: 0.6 }), 'Seismic waves spread out from the focus in all directions. P-waves (push-pull) arrive first, then slower S-waves (side to side).')); };

  // 1. divergent (mid-ocean ridge) ------------------------------------------------------
  addBlock([-3.7, 1.25, 0], () => {
    const n = 'Divergent boundary (mid-ocean ridge)';
    const T = (x, z) => -0.2 + 0.22 * gauss(x, 0.95) - 0.32 * gauss(x, 0.14) + 0.03 * (fbm3(x * 3, 0, z * 3) - 0.5);
    const L = stack(T, [(x, z) => 0.22, (x, z) => 0.35 + 0.3 * (1 - gauss(x, 0.8)) - 0.5 * gauss(x, 0.2), () => 0]);
    layerPart(0, n + ': sea water', 'The ocean above the ridge.', [0.2, 0.5, 0.85], () => 0.02, (x, z) => Math.min(0.02, T(x, z)), WATER, { nx: 60 });
    layerPart(0, n + ': oceanic crust (basalt)', 'New crust of dark basalt made when magma rises and cools at the ridge. It gets older and thicker with distance from the ridge.', ROCK.ocean, L[0].top, L[0].bot, null, { nx: 140 });
    layerPart(0, n + ': lithospheric mantle', 'Cool, rigid upper mantle. Together with the crust it forms the tectonic plate (lithosphere).', ROCK.lith, L[1].top, L[1].bot, null, { nx: 140 });
    layerPart(0, n + ': asthenosphere', 'Hot, soft mantle that can flow slowly. It rises beneath the ridge and melts as the pressure drops, feeding the magma.', ROCK.asth, L[2].top, (x, z) => -1.2, null, { nx: 140, base: true });
    parts.push(P(n + ': magma chamber', flat(blob({ c: [0, -0.43, 0], rx: 0.2, ry: 0.13, rz: 1.04, nu: 30, nv: 18 }), ROCK.mag), glowM([1, 0.4, 0.05], 1.4), 'A reservoir of molten rock that feeds the ridge. As the plates pull apart, magma fills the gap and solidifies as new seafloor.'));
    dir([-0.18, 0.38, 1.05], [-1.2, 0.38, 1.05], 0.025, [1, 0.9, 0.3], n + ': plate motion arrows (left)', 'The two plates move away from each other, about 2 to 10 cm a year, roughly the speed fingernails grow.');
    dir([0.18, 0.38, 1.05], [1.2, 0.38, 1.05], 0.025, [1, 0.9, 0.3], n + ': plate motion arrows (right)', 'The plate on the right moves in the opposite direction.');
    dir([0, -1.0, 1.05], [0, -0.58, 1.05], 0.025, [1, 0.5, 0.2], n + ': mantle upwelling', 'Hot mantle rock rises beneath the ridge in a slow convection current.');
        quakeAt([0.0, -0.75, 0.5], n, 'Earthquakes at ridges are shallow and usually weak.', 0.1);
  });

  // 2. subduction (ocean-continent) ---------------------------------------------------------
  addBlock([0, 1.25, 0], () => {
    const n = 'Convergent boundary (subduction zone)';
    const slab = (x) => -0.15 - 0.4 * ss(-0.9, -0.2, x) - 0.78 * Math.max(0, x + 0.2);
    const topc = (x) => -0.5 + 0.7 * ss(-0.25, 0.4, x) + 0.33 * gauss(x - 1.0, 0.3);
    const T = (x, z) => Math.max(topc(x), slab(x)) + 0.02 * (fbm3(x * 4, 1, z * 4) - 0.5);
    const cth = (x) => 0.42 * ss(-0.25, 0.1, x) + 0.1 * gauss(x - 1, 0.5);
    const th = [(x, z) => cth(x), (x, z) => Math.max(0, T(x, z) - cth(x) - slab(x)), (x, z) => 0.2, (x, z) => 0.38, () => 0];
    const L = stack(T, th);
    layerPart(0, n + ': sea water', 'The ocean on the oceanic-plate side.', [0.2, 0.5, 0.85], () => 0.0, (x, z) => Math.min(0, T(x, z)), WATER, { nx: 80 });
    layerPart(0, n + ': continental crust', 'Thick, light granite-rich crust. It is too buoyant to sink, so it stays on top while the oceanic plate dives beneath it.', ROCK.contc, L[0].top, L[0].bot, null, { nx: 160 });
    layerPart(0, n + ': mantle wedge', 'The triangle of mantle between the sinking slab and the continental crust. Water released from the slab lowers its melting point, so magma forms here.', ROCK.asth, L[1].top, L[1].bot, null, { nx: 160 });
    layerPart(0, n + ': subducting oceanic crust', 'Cold, dense oceanic crust bending down into the mantle at a trench. It carries water and sediment down with it.', ROCK.ocean, L[2].top, L[2].bot, null, { nx: 160 });
    layerPart(0, n + ': subducting slab (lithospheric mantle)', 'The cold mantle part of the sinking plate (the slab). It pulls the rest of the plate down by its weight (slab pull).', ROCK.lith, L[3].top, L[3].bot, null, { nx: 160 });
    layerPart(0, n + ': asthenosphere', 'Hot, soft mantle beneath the plates.', ROCK.asth, L[4].top, () => -1.2, null, { nx: 160, base: true });
    parts.push(P(n + ': oceanic trench', flat(boxMesh([-0.22, -0.52, 1.0], [0.05, 0.02, 0.03]), [1, 1, 1]), MAT.stone, 'The deepest part of the ocean, a long narrow trench where the plate begins to sink. The Mariana Trench is about 11 km deep.', { nl: true }));
    // volcano arc
    const vol = sweep([[1.0, 0.5, 0], [1.0, 0.32, 0], [1.0, -0.2, 0], [1.02, -0.5, 0]], { r: 0.035, seg: 24, around: 10 });
    parts.push(P(n + ': magma conduit', flat(vol, [1, 0.4, 0.1]), glowM([1, 0.35, 0.05], 1.5), 'Magma rises through the crust along this pipe and erupts at the volcano.'));
    parts.push(P(n + ': magma pool', flat(blob({ c: [1.02, -0.45, 0], rx: 0.2, ry: 0.1, rz: 0.2, nu: 20, nv: 14 }), ROCK.mag), glowM([1, 0.4, 0.05], 1.3), 'Magma gathers in a chamber in the crust before eruption.'));
        dir([-1.4, 0.15, 1.05], [-0.55, 0.15, 1.05], 0.025, [1, 0.9, 0.3], n + ': oceanic plate motion', 'The oceanic plate moves towards the continent and then dives beneath it.');
    dir([1.45, 0.75, 1.05], [0.9, 0.75, 1.05], 0.025, [1, 0.9, 0.3], n + ': continental plate motion', 'The continental plate moves slowly the other way, riding over the sinking slab.');
    quakeAt([0.55, -0.68, 1.0], n, 'In subduction zones, earthquakes happen along the slab down to about 700 km deep (Wadati-Benioff zone) and include the largest earthquakes ever recorded.', 0.1);
  });

  // 3. continental collision ----------------------------------------------------------------
  addBlock([3.7, 1.25, 0], () => {
    const n = 'Convergent boundary (continental collision)';
    const T = (x, z) => 0.05 + 0.85 * gauss(x, 0.7) * (0.8 + 0.4 * fbm3(x * 2.5 + 3, 0, z * 3)) + 0.02 * (fbm3(x * 5, 2, z * 5) - 0.5);
    const fold = (i) => (x, z) => 0.07 + 0.045 * Math.sin(x * 8 + i * 1.7 + z * 0.5) * gauss(x, 1.2);
    const root = (x) => 0.42 + 0.65 * gauss(x, 0.8);
    const L = stack(T, [fold(0), fold(1), fold(2), (x, z) => root(x), (x, z) => 0.4 + 0.1 * gauss(x, 0.8), () => 0]);
    const names = [['upper sedimentary layer', ROCK.sed], ['middle sedimentary layer', [0.7, 0.55, 0.4]], ['lower sedimentary layer', [0.65, 0.5, 0.42]]];
    names.forEach((q, i) => layerPart(0, n + ': folded ' + q[0], 'Sedimentary rock crumpled into folds by the squeezing. Folds are how mountains like the Himalaya and Alps record the compression.', q[1], L[i].top, L[i].bot, null, { nx: 160 }));
    layerPart(0, n + ': thickened crust (mountain root)', 'Crust piles up to 70 km thick under the Himalaya, double the usual 35 km, with a deep root like an iceberg.', ROCK.contc, L[3].top, L[3].bot, null, { nx: 160 });
    layerPart(0, n + ': lithospheric mantle', 'Rigid mantle part of the plates. It is pushed down under the mountain.', ROCK.lith, L[4].top, L[4].bot, null, { nx: 160 });
    layerPart(0, n + ': asthenosphere', 'Hot, soft mantle.', ROCK.asth, L[5].top, () => -1.2, null, { nx: 160, base: true });
    const thr = [[-0.9, -0.1], [-0.5, -0.55], [-0.15, -1.0]].map(q => sweep([[q[0], 0.0, 1.0], [q[0] + 0.15, -0.35, 1.0], [q[0] + 0.5, q[1] - 0.25, 1.0]], { r: 0.012, seg: 12, around: 6 }));
    parts.push(P(n + ': thrust faults', flat(merge(thr), [0.15, 0.1, 0.1]), MAT.stone, 'Rock slices are pushed up and over each other along thrust faults, stacking the crust up.'));
        dir([-1.4, 0.55, 1.05], [-0.55, 0.55, 1.05], 0.025, [1, 0.9, 0.3], n + ': plate motion (left)', 'One continent moves towards the other (India moves north about 5 cm a year).');
    dir([1.4, 0.55, 1.05], [0.55, 0.55, 1.05], 0.025, [1, 0.9, 0.3], n + ': plate motion (right)', 'Neither continent subducts because both are light, so they crumple upwards instead.');
    quakeAt([-0.3, -0.5, 1.0], n, 'Collision zones have strong, shallow earthquakes, such as Nepal in 2015.', 0.1);
  });

  // 4. transform --------------------------------------------------------------------------------
  addBlock([-3.7, -1.25, 0], () => {
    const n = 'Transform boundary (strike-slip, e.g. San Andreas)';
    const T = (x, z) => 0.0 + 0.03 * (fbm3(x * 3, 0, z * 3) - 0.5) + 0.02 * Math.exp(-Math.pow(x / 0.04, 2));
    const L = stack(T, [() => 0.14, () => 0.34, () => 0.38, () => 0]);
    const sc = (x, z) => { const s1 = x < 0 ? 0.35 : -0.15, s2 = x < 0 ? -0.2 : -0.7; let c = [0.62, 0.55, 0.36]; if (Math.abs(z - s1) < 0.05) c = [0.2, 0.5, 0.9]; if (Math.abs(z - s2) < 0.05) c = [0.3, 0.3, 0.32]; if (Math.abs(x) < 0.025) c = [0.1, 0.05, 0.05]; return c; };
    const m0 = solid({ x0: -W, x1: W, z0: -D, z1: D, nx: 180, nz: 80, top: L[0].top, bot: L[0].bot });
    parts.push(P(n + ': ground surface (offset stream and road)', paint(m0, (x, y, z, nx_, ny_, nz_) => (ny_ > 0.8 ? sc(x, z) : ROCK.sed)), MAT.stone, 'Features that cross a transform fault, like this stream and road, get cut and shifted sideways as the plates slide past each other.'));
    layerPart(0, n + ': upper crust', 'The brittle crust. Stress builds up along the fault for decades, then is released in a sudden earthquake.', ROCK.crust, L[1].top, L[1].bot, null, { nx: 100 });
    layerPart(0, n + ': lithospheric mantle', 'The rigid mantle part of the plate.', ROCK.lith, L[2].top, L[2].bot, null, { nx: 100 });
    layerPart(0, n + ': asthenosphere', 'Hot, soft mantle below the plates.', ROCK.asth, L[3].top, () => -1.2, null, { nx: 100, base: true });
    parts.push(P(n + ': fault plane', flat(boxMesh([0, -0.42, 0], [0.012, 0.42, 1.01]), [0.9, 0.2, 0.15]), Object.assign({}, glowM([0.6, 0.1, 0.1], 0.6), { opacity: 0.7 }), 'The vertical fracture where the two plates grind past each other. The ground on each side moves horizontally in opposite directions.'));
    dir([-0.45, 0.15, 0.2], [-0.45, 0.15, 0.95], 0.025, [1, 0.9, 0.3], n + ': left plate motion', 'The left plate slides towards you.');
    dir([0.45, 0.15, 0.2], [0.45, 0.15, -0.7], 0.025, [1, 0.9, 0.3], n + ': right plate motion', 'The right plate slides away from you. Plates move in opposite directions side by side.');
    quakeAt([0, -0.3, 1.0], n, 'Transform faults make shallow, damaging earthquakes because the focus is only a few kilometres down.', 0.1);
  });

  // fault blocks (absolute boundaries) -----------------------------------------------------------
  const faultBlock = (C, n, sgn, dip, D0, texts) => {
    addBlock(C, () => {
      const ys = [0, -0.18, -0.5, -0.8, -1.2], W0 = 0.045;
      const bnd = (k) => (x, z) => { if (k === ys.length - 1) return -1.2; const xf = dip * (-ys[k]) - 0.2; return ys[k] + sgn * D0 * ss(-1, 1, (x - xf) / W0); };
      const cols = [ROCK.sed, ROCK.crust, ROCK.lith, ROCK.asth], nm = ['sedimentary strata', 'upper crust', 'lithospheric mantle', 'asthenosphere'];
      for (let k = 0; k < 4; k++) layerPart(0, n + ': ' + nm[k], texts.layer[Math.min(k, texts.layer.length - 1)], cols[k], bnd(k), bnd(k + 1), null, { nx: 200, base: k === 3 });
      const xa = dip * 0 - 0.2, xb = dip * 1.0 - 0.2, pl = boxMesh([0, 0, 0], [0.01, 0.62, 1.012]);
      pl.pos = Array.from(pl.pos); const ang = Math.atan2(dip, 1);
      for (let i = 0; i < pl.pos.length; i += 3) { const x = pl.pos[i], y = pl.pos[i + 1]; pl.pos[i] = x * Math.cos(ang) + y * Math.sin(ang) * 1; pl.pos[i + 1] = -x * Math.sin(ang) + y * Math.cos(ang); }
      for (let i = 0; i < pl.pos.length; i += 3) { pl.pos[i] += xa + dip * 0.62; pl.pos[i + 1] += -0.62; }
      parts.push(P(n + ': fault plane', flat(pl, [0.95, 0.2, 0.15]), Object.assign({}, glowM([0.6, 0.1, 0.1], 0.6), { opacity: 0.6 }), 'The sloping fracture where the blocks slip. ' + texts.plane));
      const xh = dip * 0.5 - 0.2 + 0.55, xf0 = dip * 0.5 - 0.2 - 0.55;
      dir(sgn < 0 ? [xh + 0.1, 0.35, 1.05] : [xh + 0.1, 0.15, 1.05], sgn < 0 ? [xh + 0.1, 0.0 - 0.18, 1.05] : [xh + 0.1, 0.52, 1.05], 0.02, [1, 0.9, 0.3], n + ': hanging-wall motion', texts.hang);
      dir(sgn < 0 ? [xf0 - 0.1, 0.0, 1.05] : [xf0 - 0.1, 0.3, 1.05], sgn < 0 ? [xf0 - 0.1, 0.12, 1.05] : [xf0 - 0.1, 0.1, 1.05], 0.012, [0.8, 0.8, 0.8], n + ': footwall', texts.foot);
      const f0 = [dip * 0.7 - 0.2, -0.7, 1.0];
      quakeAt(f0, n, texts.quake, 0.1);
    });
  };
  faultBlock([0, -1.25, 0], 'Normal fault (tension)', -1, 0.6, 0.22, {
    layer: ['Layers are stretched and the block above the fault (the hanging wall) drops down along the sloping fault plane. The matching strata no longer line up.', 'Rock layers on both sides of the fault used to be continuous.'],
    plane: 'In a normal fault the hanging wall moves DOWN relative to the footwall. This happens where the crust is being stretched (pulled apart), for example in the Basin and Range or the East African Rift.',
    hang: 'Hanging wall: the block resting on the fault plane slides down.', foot: 'Footwall: the block underneath the fault plane moves relatively up.', quake: 'Normal faults are caused by tension; they cause earthquakes up to magnitude 7.'
  });
  faultBlock([3.7, -1.25, 0], 'Reverse (thrust) fault (compression)', 1, 0.5, 0.25, {
    layer: ['Layers are squeezed and the hanging wall is pushed up and over the footwall. Older rock can end up on top of younger rock.', 'Rock layers are displaced in the opposite sense to a normal fault.'],
    plane: 'In a reverse fault the hanging wall moves UP relative to the footwall. This happens where the crust is being compressed, and shallow-dipping ones are called thrust faults. It builds mountains.',
    hang: 'Hanging wall: pushed up and over the footwall.', foot: 'Footwall: stays lower as the hanging wall rides up.', quake: 'Compression produces the biggest earthquakes, because large areas of fault can slip at once.'
  });
  return fit(parts.filter(p => p.mesh.pos.length > 60), 9.0);
}

// ===================================== Earth interior + volcano =====================================
export function interiorParts() {
  const parts = [], R = 1.0, C = [-2.1, 0, 0];
  const L = [
    ['Inner core', 0, 0.19, [1.0, 0.95, 0.7], 'A solid ball of iron and nickel about 1,220 km in radius. It is as hot as the Sun’s surface (about 5,400°C) but stays solid because of the enormous pressure.'],
    ['Outer core', 0.19, 0.546, [1.0, 0.65, 0.15], 'A liquid layer of iron and nickel about 2,260 km thick. Its swirling motion generates Earth’s magnetic field, which shields us from the solar wind.'],
    ['Lower mantle', 0.546, 0.89, [0.82, 0.22, 0.12], 'Hot, dense solid rock that is under huge pressure. It makes up more than half of Earth’s volume.'],
    ['Upper mantle and asthenosphere', 0.89, 0.965, [0.9, 0.42, 0.14], 'The upper mantle contains the asthenosphere, a soft, slowly flowing layer on which the tectonic plates move. Convection currents here drive plate tectonics.'],
    ['Lithospheric mantle', 0.965, 0.99, [0.55, 0.32, 0.25], 'The rigid top part of the mantle, welded to the crust to form the lithosphere that is broken into tectonic plates.'],
    ['Crust', 0.99, 1.0, [0.35, 0.3, 0.27], 'The thin outer skin: 5 to 10 km under oceans and 30 to 70 km under continents (shown thicker than true scale). The Mohorovičić discontinuity (Moho) separates it from the mantle.']
  ];
  const half = (r0, r1, plane) => gridMesh(40, 6, (s, t) => { const a = -PI / 2 + PI * s, r = lerp(r0, r1, t); return plane === 'A' ? [C[0], C[1] + r * Math.sin(a), C[2] + r * Math.cos(a)] : [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a), C[2]]; });
  L.forEach(l => {
    const m = merge([orient(half(l[1] * R, l[2] * R, 'A'), [1, 0, 0]), orient(half(l[1] * R, l[2] * R, 'B'), [0, 0, 1])]);
    parts.push(P('Earth: ' + l[0], paint(m, tint(l[3], 0.08, 6)), l[0] === 'Outer core' || l[0] === 'Inner core' ? glowM(l[3].map(q => q * 0.45), 0.8) : MAT.stone, l[4]));
  });
  // outer surface with a quarter removed
  const sph = fixWinding(gridMesh(96, 56, (s, t) => { const lo = s * TAU, la = t * PI; return [C[0] + R * Math.sin(la) * Math.cos(lo), C[1] + R * Math.cos(la), C[2] + R * Math.sin(la) * Math.sin(lo)]; }));
  const keep = splitBy(sph, (x, y, z) => (x > C[0] + 0.001 && z > C[2] + 0.001) ? null : 'k').k;
  const surf = meshOf(sph, keep);
  paint(surf, (x, y, z) => { const dx = x - C[0], dy = y - C[1], dz = z - C[2], n = fbm3(dx * 1.9 + 4, dy * 1.9, dz * 1.9, 5); if (Math.abs(dy) > 0.9) return [0.95, 0.97, 1.0]; if (n > 0.52) return mixc([0.3, 0.5, 0.2], [0.55, 0.45, 0.3], clamp((n - 0.52) * 5, 0, 1)); return mixc([0.05, 0.15, 0.4], [0.12, 0.35, 0.6], clamp((0.52 - n) * 4, 0, 1)); });
  parts.push(P('Earth: surface (crust with oceans and continents)', surf, Object.assign({}, MAT.matte, { clearcoat: 0.2 }), 'About 71% of the surface is covered by ocean and 29% by land. This is the outside of the crust.'));
  const arc = (a0, a1, r, ph) => { const pts = []; for (let i = 0; i <= 14; i++) { const a = lerp(a0, a1, i / 14); pts.push([C[0] + 0.02, C[1] + r * Math.sin(a), C[2] + r * Math.cos(a) * ph]); } return pts; };
  const conv = [];
  [[-1.2, 0.0, 0.75, 1], [0.2, 1.3, 0.75, 1], [-0.3, -1.2, 0.72, -1]].forEach(q => { const pts = arc(q[0], q[1], q[2], q[3] > 0 ? 1 : 1).map(p => add(p, [0.015, 0, 0])); conv.push(arrow(pts[pts.length - 2], pts[pts.length - 1], 0.015, 0.07, 0.04), sweep(pts.slice(0, pts.length - 1), { r: () => 0.015, seg: 14, around: 6 })); });
  parts.push(P('Earth: mantle convection currents', flat(merge(conv), [1, 0.85, 0.3]), glowM([0.7, 0.4, 0.1], 1), 'Hot rock rises, cools near the top, then sinks again in slow loops lasting millions of years. This drags the tectonic plates along.'));
  const ax = sweep([[C[0], C[1] - 1.25, C[2]], [C[0], C[1] + 1.25, C[2]]], { r: () => 0.008, seg: 2, around: 6 });
  parts.push(P('Earth: axis of rotation', flat(ax, [0.8, 0.85, 0.95]), MAT.metal, 'Earth spins once a day around this axis, tilted 23.5° to its orbit.', { fixed: true }));
  // -------- volcano cross-section --------
  const VC = [1.5, -0.35, 0], zA = -1.45, zB = 0;
  const cone_ = (x, z) => 1.05 * Math.exp(-Math.pow(Math.hypot(x, z - 0) / 0.7, 1.6)) - 0.38 * Math.exp(-Math.pow(Math.hypot(x, z) / 0.14, 2));
  const T = (x, z) => 0.0 + cone_(x, z) + 0.03 * (fbm3(x * 3.5, 2, z * 3.5) - 0.5);
  const sl = (i) => (x, z) => 0.18 + 0.03 * Math.sin(x * 3 + i) * 0;
  const sed = [ROCK.sed, [0.65, 0.5, 0.4], [0.5, 0.45, 0.4], [0.45, 0.4, 0.38]], stn = ['Ash and lava layers (recent eruptions)', 'Older ash layers', 'Sedimentary strata', 'Crystalline basement rock'];
  const Ls = stack(T, [(x, z) => 0.18 + 0.4 * gauss(x, 0.7) * 0.5, (x, z) => 0.25, (x, z) => 0.35, () => 0]);
  const vinfo = ['Layers of ash and lava build up the cone with each eruption, making a stratovolcano like Mount Fuji or Vesuvius.', 'Older deposits under the volcano.', 'Sedimentary rock layers laid down before the volcano formed.', 'Hard igneous and metamorphic rock deep beneath.'];
  const bd = [0, 1, 2, 3].map(k => solid({ x0: -1.5, x1: 1.5, z0: zA, z1: zB, nx: 120, nz: 28, top: Ls[k].top, bot: k === 3 ? () => -1.0 : Ls[k].bot, floor: -1.0, base: k === 3 }));
  bd.forEach((m, k) => { moveM(m, VC); parts.push(P('Volcano: ' + stn[k], paint(m, (x, y, z, nx_, ny_) => k === 0 && ny_ > 0.85 && y - VC[1] > 0.55 ? mixc([0.4, 0.38, 0.36], [0.95, 0.95, 0.95], ss(0.7, 0.95, y - VC[1])) : mixc(sed[k], mul(sed[k], 0.7), fbm3(x * 5, y * 5, z * 5))), MAT.stone, vinfo[k])); });
  const v = (x, y, z) => [VC[0] + x, VC[1] + y, VC[2] + z];
  parts.push(P('Volcano: magma chamber', flat(blob({ c: v(0, -0.62, -0.05), rx: 0.55, ry: 0.22, rz: 0.55, nu: 30, nv: 18 }), [1, 0.4, 0.08]), glowM([1, 0.35, 0.05], 1.5), 'A big pocket of molten rock (magma) several kilometres underground. When pressure builds, it forces magma up through the conduit.'));
  parts.push(P('Volcano: main conduit (vent)', flat(sweep([v(0, -0.5, -0.04), v(0, -0.1, -0.03), v(0, 0.35, -0.02), v(0, 0.66, -0.02)], { r: () => 0.055, seg: 24, around: 12 }), [1, 0.5, 0.1]), glowM([1, 0.4, 0.05], 1.6), 'The main pipe that carries magma up to the surface.'));
  parts.push(P('Volcano: side vent and dyke', flat(sweep([v(0.2, -0.5, -0.05), v(0.45, -0.1, -0.04), v(0.65, 0.1, -0.03)], { r: () => 0.028, seg: 18, around: 10 }), [1, 0.5, 0.1]), glowM([1, 0.4, 0.05], 1.5), 'A dyke is magma that cuts across the rock layers. It can feed a side vent (parasitic cone) on the flank.'));
  parts.push(P('Volcano: sill', flat(sweep([v(-0.1, -0.15, -0.1), v(-0.55, -0.12, -0.12), v(-1.1, -0.1, -0.1)], { r: () => 0.025, seg: 10, around: 8 }), [1, 0.5, 0.1]), glowM([1, 0.4, 0.05], 1.4), 'A sill is magma squeezed between rock layers, parallel to them.'));
  parts.push(P('Volcano: crater', flat(ring(v(0, 0.7, -0.0), [0, 1, 0], 0.15, 0.022, 28), [0.25, 0.2, 0.2]), MAT.stone, 'The bowl-shaped depression at the summit around the vent.'));
  // lava flow along the surface
  const flow = []; for (let i = 0; i <= 30; i++) { const t = i / 30, x = 0.14 + t * 0.62 + 0.05 * Math.sin(t * 9), z = -0.18 - 0.5 * t, y = T(x, z) + 0.015; flow.push(v(x, y, z)); }
  parts.push(P('Volcano: lava flow', flat(sweep(flow, { r: t => 0.04 * (1 - 0.3 * t), seg: 40, around: 8 }), [1, 0.35, 0.05]), glowM([1, 0.3, 0.05], 1.4), 'Molten rock that has erupted and runs downhill. Basaltic lava can flow at tens of km/h. It cools to black rock.'));
  const rr = rng(7), ash = [];
  for (let i = 0; i < 26; i++) { const t = i / 26, r = 0.1 + 0.55 * Math.pow(t, 0.7); ash.push(blob({ c: v((rr() - 0.5) * 0.7 * t * 1.6, 0.85 + t * 1.3, -0.1 + (rr() - 0.5) * 0.4), rx: r * 0.5, ry: r * 0.4, rz: r * 0.45, nu: 14, nv: 10, f: (x, y, z) => 1 + 0.25 * (fbm3(x * 5, y * 5, z * 5) - 0.5) })); }
  parts.push(P('Volcano: ash and gas plume', flat(merge(ash), [0.32, 0.3, 0.3]), Object.assign({}, MAT.matte, { opacity: 0.8 }), 'An eruption column of hot gas, ash and steam rising kilometres into the sky. Big plumes can block sunlight and cool the planet for a year or more.'));
  const bombs = []; for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 0.3 + 0.1 * i; bombs.push(sphere(v(Math.cos(a) * d * 0.6, 0.8 + 0.4 * Math.sin(i * 1.3) + 0.2, -0.1 - 0.2 * Math.sin(a)), 0.03, 8, 6)); }
  parts.push(P('Volcano: volcanic bombs', flat(merge(bombs), [1, 0.4, 0.1]), glowM([1, 0.3, 0.05], 1.2), 'Blobs of molten rock thrown out during eruption that cool in the air.'));
  return fit(parts, 8.0);
}
function moveM(m, t) { const a = m.pos; for (let i = 0; i < a.length; i += 3) { a[i] += t[0]; a[i + 1] += t[1]; a[i + 2] += t[2]; } return m; }

// ===================================== river course + drainage basin =====================================
export function riverParts() {
  const parts = [], X0 = -2.5, X1 = 2.5, Z0 = -2.7, Z1 = 2.9, rr = rng(5);
  // channel polylines (x,z)
  const mainP = []; for (let i = 0; i <= 90; i++) { const z = lerp(-2.3, 1.72, i / 90), u = (z + 2.3) / 4.02; mainP.push([0.05 + (0.1 + 0.42 * u * u) * Math.sin(z * (1.8 + 1.7 * u)) + 0.15 * Math.sin(z * 0.7), z]); }
  const joinPt = (z) => { let b = mainP[0], bd = 1e9; mainP.forEach(p => { const d = Math.abs(p[1] - z); if (d < bd) { bd = d; b = p; } }); return b; };
  const trib = (a, jz, bend) => { const j = joinPt(jz), pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push([lerp(a[0], j[0], t) + bend * Math.sin(t * PI * 2.2), lerp(a[1], j[1], t)]); } return pts; };
  const T1 = trib([-1.7, -1.8], -0.35, 0.16), T2 = trib([1.9, -1.2], 0.25, -0.18), T3 = trib([-1.5, 0.3], 0.95, 0.1);
  const delta = [-0.5, 0, 0.45].map(o => { const e = mainP[mainP.length - 1], pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([e[0] + o * t * 1.6 + 0.03 * Math.sin(t * 8), e[1] + t * 0.95]); } return pts; });
  const oxb = []; for (let i = 0; i <= 24; i++) { const a = lerp(0.8, 5.4, i / 24); oxb.push([0.9 + 0.28 * Math.cos(a), 0.55 + 0.28 * Math.sin(a)]); }
  const chans = [[mainP, 0.07, 0.05], [T1, 0.045, 0.035], [T2, 0.045, 0.035], [T3, 0.04, 0.03], [oxb, 0.04, 0.025]].concat(delta.map(d => [d, 0.04, 0.025]));
  const dist = (x, z, pl) => { let b = 1e9; for (let i = 0; i < pl.length - 1; i++) { const a = pl[i], c = pl[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); if (d < b) b = d; } return b; };
  const loop = []; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; loop.push([0.05 + (1.9 + 0.2 * Math.sin(a * 3)) * Math.cos(a) * (a < PI ? 1 : 1), -0.3 + (2.0 + 0.2 * Math.cos(a * 2)) * Math.sin(a) * 1]); }
  const rim = (x, z) => { const dx = (x - 0.05) / 2.0, dz = (z + 0.35) / 2.25; return Math.hypot(dx, dz); };
  const land = (x, z) => { const u = clamp((z - Z0) / (1.75 - Z0), 0, 1), base = 0.8 * Math.pow(1 - u, 1.9) + 0.03; const r = rim(x, z); const ridge = 0.5 * gauss(r - 1.0, 0.13) * (1 - 0.8 * ss(0.6, 1.9, z)); let h = base + ridge + 0.22 * (fbm3(x * 1.5 + 5, 0, z * 1.5, 4) - 0.4) * (1 - u) + 0.015 * (fbm3(x * 6, 1, z * 6) - 0.5); if (z > 1.75) h = lerp(h, -0.22, ss(1.7, 2.3, z)); const dl = gauss(Math.hypot(x - 0.2, z - 1.95), 0.45) * 0.09 * ss(1.4, 1.8, z); h += dl; return h; };
  const carve = (x, z) => { let d = 0; chans.forEach((c, k) => { const dd = dist(x, z, c[0]); const w = c[1] * (k === 0 && z < -0.8 ? 0.55 : 1); d = Math.max(d, 0.05 * Math.exp(-Math.pow(dd / (w * 1.3), 2)) * (k === 0 && z < -0.8 ? 1.9 : 1)); }); return d; };
  const H = (x, z) => { let h = land(x, z); const fall = 0.1 * ss(-1.45, -1.3, -z) * gauss(dist(x, z, mainP), 0.35); h -= carve(x, z) * (h > -0.12 ? 1 : 0); return h + fall * 0; };
  const nx = 130, nz = 110;
  const m = solid({ x0: X0, x1: X1, z0: Z0, z1: Z1, nx: nx, nz: nz, ny: 3, floor: -0.55, top: H, bot: () => -0.55, base: true });
  const cdist = (x, z) => Math.min(...chans.slice(0, 4).map(c => dist(x, z, c[0])));
  paint(m, (x, y, z, nx_, ny_) => {
    if (y < -0.0) return mixc([0.7, 0.6, 0.4], [0.5, 0.42, 0.3], clamp(-y * 3, 0, 1));
    const cd = cdist(x, z), slope = 1 - ny_; let c;
    if (z < -1.2) c = mixc([0.55, 0.5, 0.45], [0.95, 0.96, 1.0], ss(0.6, 0.85, y));
    else if (z < 0.2) c = mixc([0.25, 0.42, 0.18], [0.42, 0.4, 0.3], ss(0.1, 0.45, y + slope * 0.4));
    else c = mixc([0.55, 0.62, 0.25], [0.35, 0.5, 0.2], fbm3(x * 4, 0, z * 4));
    if (cd < 0.22 && z > 0.2 && z < 1.75) c = mixc(c, [0.85, 0.75, 0.35], 0.55 * (1 - cd / 0.22));
    if (z > 1.55 && y > -0.02) c = mixc(c, [0.8, 0.72, 0.45], ss(1.55, 1.95, z));
    return mul(c, 0.9 + 0.2 * fbm3(x * 9, y * 9, z * 9));
  });
  const reg = splitBy(m, (x, y, z) => y < -0.12 ? 'base' : z < -1.2 ? 'up' : z < 0.25 ? 'mid' : z < 1.5 ? 'low' : 'delta');
  const RI = {
    up: ['Upper course: mountains and V-shaped valleys', 'Near the source the river is steep and fast. It cuts down into the rock, forming deep V-shaped valleys, waterfalls and rapids. Erosion is mainly vertical (downcutting).'],
    mid: ['Middle course: wider valley and tributaries', 'The gradient gets gentler and the valley widens. Tributaries add water, and the river begins to swing from side to side, eroding sideways.'],
    low: ['Lower course: floodplain', 'Wide, flat and fertile land built from silt left by floods. The river meanders in big loops and has natural embankments (levees).'],
    delta: ['Delta and coast', 'Where the river meets the sea it slows and drops its sediment, building a fan-shaped delta with many channels (distributaries), as the Ganga–Brahmaputra delta does.'],
    base: ['Base of the terrain block', 'The underlying rock beneath the terrain.']
  };
  Object.keys(reg).forEach(k => parts.push(P(RI[k][0], meshOf(m, reg[k]), Object.assign({}, MAT.matte, { rough: 0.9 }), RI[k][1])));
  const wat = (pl, w, nm, info, col) => { const pts = pl.map(p => [p[0], H(p[0], p[1]) + 0.012, p[1]]); const rb = ribbon(pts, w, 0); parts.push(P(nm, flat(rb, col || [0.15, 0.45, 0.8]), Object.assign({}, MAT.glass, { opacity: 0.8, rough: 0.05 }), info)); return pts; };
  wat(mainP, t => 0.06 + 0.16 * t, 'Main river', 'The main channel from source to mouth. The river gets wider, deeper and slower on its way downstream and carries more sediment.');
  wat(T1, 0.07, 'Tributary 1 (left bank)', 'A tributary is a smaller stream that flows into the main river and adds to its flow. Each tributary drains its own part of the basin.');
  wat(T2, 0.07, 'Tributary 2 (right bank)', 'This tributary joins at a confluence, the point where two rivers meet.');
  wat(T3, 0.06, 'Tributary 3', 'Small streams and rills collect rain from the slopes and feed the larger rivers.');
  delta.forEach((d, i) => wat(d, 0.045, 'Distributary ' + (i + 1), 'A distributary is a channel that branches off the main river and carries water into the sea. It is the opposite of a tributary.'));
  wat(oxb, 0.07, 'Oxbow lake', 'A crescent-shaped lake left when a meander loop was cut off from the river after floods carved a shortcut. It slowly fills with mud and turns into marsh.', [0.12, 0.5, 0.7]);
  const lake = sphere([-0.0, 0, 0], 0.001, 4, 3);
  const sea = gridMesh(2, 2, (s, t) => [lerp(X0, X1, s), 0.0, lerp(1.66, Z1, t)]); orient(sea, [0, 1, 0]);
  parts.push(P('Sea / ocean', sea, Object.assign({}, WATER, { opacity: 0.4 }), 'The river ends here. The river mouth is where fresh water mixes with salt water in an estuary or delta.', { nl: false, fixed: true }));
  // watershed divide
  const wpts = loop.map(p => [p[0], H(p[0], p[1]) + 0.03, p[1]]).filter(p => p[1] < 1.6);
  const rimPts = []; for (let i = 0; i <= 80; i++) { const a = lerp(-PI * 0.1, PI * 1.1, i / 80) + 0, x = 0.05 + 2.0 * Math.cos(a) * 0.98, z = -0.35 - 2.25 * Math.sin(a) * 0.98; rimPts.push([x, H(x, z) + 0.04, z]); }
  parts.push(P('Watershed divide (drainage divide)', flat(sweep(rimPts.filter(p => p[2] < 1.5), { r: () => 0.022, seg: 120, around: 6 }), [1, 0.85, 0.2]), glowM([0.6, 0.4, 0.05], 1.0), 'The ridge line that separates one drainage basin from the next. Rain falling on one side flows to this river, on the other side to a different river.'));
  const src = [-0.1, -2.3]; parts.push(P('Source (spring or glacier)', flat(sphere([mainP[0][0], H(mainP[0][0], mainP[0][1]) + 0.05, mainP[0][1]], 0.07, 12, 8), [0.85, 0.95, 1.0]), MAT.ball, 'The place where a river begins, such as a spring, a lake or a melting glacier.'));
  const fz = -1.35, fp = joinPt(fz); const fc = [fp[0], H(fp[0], fp[1]) + 0.06, fp[1]];
  const foam = []; for (let i = 0; i < 9; i++) foam.push(sphere([fc[0] + (rr() - 0.5) * 0.08, fc[1] - i * 0.012, fc[2] + 0.015 * i], 0.02, 6, 5));
  parts.push(P('Waterfall and rapids', flat(merge(foam), [1, 1, 1]), glowM([0.5, 0.5, 0.5], 0.6), 'Waterfalls form where a river flows over a band of hard rock onto softer rock that erodes faster, so a step develops and moves slowly upstream.'));
  const lv = []; for (let i = 5; i < 85; i += 3) { const p = mainP[i]; if (p[1] > 0.4) lv.push(sphere([p[0] + 0.1, H(p[0] + 0.1, p[1]) + 0.012, p[1]], 0.02, 5, 4)); }
  parts.push(P('Meander', flat(sphere([mainP[62][0], H(mainP[62][0], mainP[62][1]) + 0.05, mainP[62][1]], 0.05, 8, 6), [1, 1, 1]), glowM([0.4, 0.4, 0.4], 0.6), 'A meander is a winding bend in the river. The water flows faster on the outside of the bend, eroding a river cliff, and slower on the inside, depositing a gravel bar (point bar).', { nl: false }));
  return fit(parts, 8.2);
}

// ===================================== atmosphere + winds =====================================
export function atmosphereParts() {
  const parts = [], R = 1.0, C = [-1.7, 0, 0];
  const globe = fixWinding(gridMesh(96, 56, (s, t) => { const lo = s * TAU, la = t * PI; return [C[0] + R * Math.sin(la) * Math.cos(lo), C[1] + R * Math.cos(la), C[2] + R * Math.sin(la) * Math.sin(lo)]; }));
  paint(globe, (x, y, z) => { const dx = x - C[0], dy = y - C[1], dz = z - C[2], n = fbm3(dx * 1.9 + 4, dy * 1.9, dz * 1.9, 5); if (Math.abs(dy) > 0.88) return [0.95, 0.97, 1.0]; if (n > 0.52) return mixc([0.3, 0.5, 0.2], [0.6, 0.5, 0.3], clamp((n - 0.52) * 5, 0, 1)); return mixc([0.05, 0.15, 0.4], [0.12, 0.35, 0.6], clamp((0.52 - n) * 4, 0, 1)); });
  parts.push(P('Earth', globe, MAT.matte, 'Earth’s surface. Uneven heating (more at the equator than at the poles) and Earth’s rotation drive the global wind belts.'));
  const shell = fixWinding(gridMesh(60, 36, (s, t) => { const lo = s * TAU, la = t * PI; return [C[0] + 1.1 * Math.sin(la) * Math.cos(lo), C[1] + 1.1 * Math.cos(la), C[2] + 1.1 * Math.sin(la) * Math.sin(lo)]; }));
  parts.push(P('Atmosphere (thin blue shell)', paint(shell, () => [0.4, 0.65, 1.0]), Object.assign({}, MAT.glass, { opacity: 0.18 }), 'A thin layer of air held by gravity. Drawn thicker than true scale: if Earth were a basketball, the atmosphere would be thinner than a sheet of paper.', { nl: false }));
  const pt = (lat, lon, r) => { const a = lat * PI / 180, b = lon * PI / 180; return [C[0] + r * Math.cos(a) * Math.cos(b), C[1] + r * Math.sin(a), C[2] + r * Math.cos(a) * Math.sin(b)]; };
  const east = (lon) => { const b = lon * PI / 180; return [-Math.sin(b), 0, Math.cos(b)]; };
  const north = (lat, lon) => { const a = lat * PI / 180, b = lon * PI / 180; return [-Math.sin(a) * Math.cos(b), Math.cos(a), -Math.sin(a) * Math.sin(b)]; };
  const belt = { trade: [], west: [], polar: [] };
  const wind = (lat, lon, kind) => { const hemi = lat > 0 ? 1 : -1, e = east(lon), n = north(lat, lon); let de, dn; if (kind === 'trade') { de = -1; dn = -hemi * 0.55; } else if (kind === 'west') { de = 1; dn = hemi * 0.5; } else { de = -1; dn = -hemi * 0.5; } const d = norm(add(mul(e, de), mul(n, dn))), p = pt(lat, lon, 1.03), q = add(p, mul(d, 0.2)); const qn = mul(norm(sub(q, C)), 1.03); const qq = add(C, qn); belt[kind].push(arrow(p, qq, 0.011, 0.05, 0.03)); };
  [[-70, 15], [-70, 75], [-70, 135], [-70, 195], [-70, 255], [-70, 315]].forEach(() => 0);
  const lons = []; for (let i = 0; i < 7; i++) lons.push(i * 52);
  lons.forEach(lo => { [-20, 18].forEach(la => wind(la, lo + 20, 'trade')); [-45, 45].forEach(la => wind(la, lo + 10, 'west')); [-75, 75].forEach(la => wind(la, lo, 'polar')); });
  const WC = { trade: [1, 0.85, 0.2], west: [0.4, 1, 0.5], polar: [0.5, 0.8, 1] };
  parts.push(P('Trade winds (0–30°)', flat(merge(belt.trade), WC.trade), glowM([0.5, 0.4, 0.1], 1), 'Steady winds that blow from the north-east in the northern hemisphere and from the south-east in the southern hemisphere, towards the equator. They bent westward by Earth’s rotation (the Coriolis effect). Sailors used them to cross oceans.'));
  parts.push(P('Westerlies (30–60°)', flat(merge(belt.west), WC.west), glowM([0.2, 0.5, 0.25], 1), 'Winds that blow from the west towards the east in the mid-latitudes. They carry weather systems across North America, Europe and Australia, and can be strong (the Roaring Forties).'));
  parts.push(P('Polar easterlies (60–90°)', flat(merge(belt.polar), WC.polar), glowM([0.2, 0.4, 0.5], 1), 'Cold, dry winds that blow from the east around the poles.'));
  const lat = (la, r, nm, info, col) => parts.push(P(nm, flat(ring([C[0], C[1] + r * Math.sin(la * PI / 180) * 1.0, C[2]], [0, 1, 0], r * Math.cos(la * PI / 180), 0.008, 80), col), glowM(col.map(q => q * 0.5), 0.9), info));
  lat(0, 1.05, 'Intertropical Convergence Zone (ITCZ)', 'Where the trade winds from both hemispheres meet near the equator. Warm air rises here, producing a belt of heavy rain and thunderstorms. Sailors called the calm area the doldrums.', [1, 0.4, 0.4]);
  lat(30, 1.05, 'Subtropical high (horse latitudes)', 'At about 30° north and south, air sinks, creating calm, dry weather. Most of the world’s deserts, like the Sahara, are here.', [1, 0.8, 0.3]);
  lat(60, 1.05, 'Polar front', 'Where cold polar air meets warm westerlies. Air rises, giving the stormy, changeable weather of the mid-latitudes.', [0.6, 0.7, 1]);
  const jet = (la, amp, nm, info) => { const pts = []; for (let i = 0; i <= 72; i++) { const lo = i / 72 * TAU, l = la + amp * Math.sin(lo * 4); pts.push(pt(l, lo * 180 / PI, 1.13)); } return parts.push(P(nm, flat(sweep(pts.concat([pts[0], pts[1]]), { r: () => 0.012, seg: 160, around: 6 }), [1, 1, 1]), glowM([0.5, 0.5, 0.7], 1.2), info)); };
  jet(34, 6, 'Subtropical jet stream', 'A fast, narrow river of air (up to 400 km/h) near the top of the troposphere, that blows from west to east. It steers weather and shortens flights travelling east.');
  jet(58, 8, 'Polar jet stream', 'Forms along the polar front and meanders in big waves (Rossby waves), pushing cold air south and warm air north.');
  // ---- layers column ----
  const X = 1.9, alt = [0, 12, 50, 85, 600, 1000], yy = [-1.4, -0.45, 0.2, 0.75, 1.45, 1.9];
  const Y = (k) => yy[k], rad = 0.55;
  const LY = [
    ['Troposphere', 0, 1, [0.35, 0.6, 0.95], '0 to 12 km. Contains about 80% of the air and nearly all the water vapour and weather. Temperature falls with height (about 6.5°C per km) to about −56°C at the top. Aeroplanes fly near the top.'],
    ['Stratosphere', 1, 2, [0.5, 0.7, 0.95], '12 to 50 km. Air is thin and dry and very stable, with no weather. Temperature rises with height because the ozone layer absorbs ultraviolet light. Weather balloons and high-flying spy planes reach here.'],
    ['Mesosphere', 2, 3, [0.65, 0.65, 0.95], '50 to 85 km. Temperature falls again to about −90°C, the coldest place on Earth. Most meteors burn up here, making shooting stars.'],
    ['Thermosphere', 3, 4, [0.8, 0.55, 0.9], '85 to 600 km. Very thin air heated by the Sun to over 1,000°C (but it would feel cold as there are so few molecules). Auroras occur here. The ISS orbits in this layer.'],
    ['Exosphere', 4, 5, [0.9, 0.5, 0.75], 'Above 600 km. The outermost layer where air thins out into space. Satellites orbit here and atoms can escape into space.']
  ];
  LY.forEach(l => { const m = lathe([[0.0, Y(l[1])], [rad, Y(l[1])], [rad, Y(l[2])], [0.0, Y(l[2])]], 36); m.pos = Array.from(m.pos); for (let i = 0; i < m.pos.length; i += 3) m.pos[i] += X; parts.push(P(l[0], paint(m, () => l[3]), Object.assign({}, MAT.glass, { opacity: 0.3 }), l[4], { nl: false })); });
  const disc = (k, nm, info) => { const m = lathe([[0, 0], [rad + 0.02, 0], [rad + 0.02, 0.01], [0, 0.01]], 36); for (let i = 0; i < m.pos.length; i += 3) { m.pos[i] += X; m.pos[i + 1] += Y(k); } parts.push(P(nm, paint(m, () => [1, 1, 1]), glowM([0.6, 0.6, 0.6], 0.8), info)); };
  disc(1, 'Tropopause', 'The boundary between the troposphere and stratosphere, at about 12 km. Temperature stops falling here.');
  disc(2, 'Stratopause', 'The boundary at about 50 km, where temperature is highest in the stratosphere.');
  disc(3, 'Mesopause', 'The boundary at about 85 km, the coldest place in the atmosphere.');
  const ozone = lathe([[0, Y(1) + 0.28], [rad - 0.02, Y(1) + 0.28], [rad - 0.02, Y(1) + 0.4], [0, Y(1) + 0.4]], 36); for (let i = 0; i < ozone.pos.length; i += 3) ozone.pos[i] += X;
  parts.push(P('Ozone layer', paint(ozone, () => [0.3, 1, 0.6]), Object.assign({}, glowM([0.1, 0.5, 0.25], 1), { opacity: 0.55 }), 'A band at 15 to 35 km where ozone (O₃) absorbs most of the Sun’s harmful ultraviolet rays. Without it, life on land would be damaged. CFCs thinned it, causing the ozone hole.'));
  const ev = cone([X - 0.1, Y(0), 0.1], [X - 0.1, Y(0) + 0.12, 0.1], 0.12, 14);
  parts.push(P('Mount Everest (8.8 km)', paint(ev, () => [0.9, 0.92, 0.95]), MAT.stone, 'The highest mountain, 8.8 km. It is still inside the troposphere, where the air has only about one third of sea-level pressure.'));
  const plane = merge([cyl([X + 0.15, Y(1) - 0.08, 0.2], [X + 0.3, Y(1) - 0.08, 0.2], 0.02, 8), cyl([X + 0.2, Y(1) - 0.08, 0.12], [X + 0.2, Y(1) - 0.08, 0.28], 0.006, 6)]);
  parts.push(P('Jet aeroplane (cruising at 10–12 km)', flat(plane, [0.9, 0.9, 0.95]), MAT.metal, 'Passenger jets cruise near the tropopause where the air is thin (less drag) and above most storms.'));
  const bal = merge([sphere([X - 0.2, Y(1) + 0.25, 0.1], 0.07, 12, 8), cyl([X - 0.2, Y(1) + 0.18, 0.1], [X - 0.2, Y(1) + 0.08, 0.1], 0.004, 5)]);
  parts.push(P('Weather balloon', flat(bal, [1, 0.8, 0.3]), MAT.ball, 'Carries instruments (radiosonde) up to about 30 km to measure temperature, pressure and humidity.'));
  const met = []; for (let i = 0; i < 4; i++) met.push(cone([X + 0.35 - i * 0.06, Y(2) + 0.45 - i * 0.12, 0.2], [X + 0.35 - i * 0.06 + 0.08, Y(2) + 0.45 - i * 0.12 + 0.16, 0.2], 0.012, 8));
  parts.push(P('Meteors burning up', flat(merge(met), [1, 0.8, 0.4]), glowM([1, 0.6, 0.1], 1.8), 'Small space rocks heat by friction and glow as they enter the mesosphere, about 80 km up.'));
  const au = []; for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 12; i++) pts.push([X - 0.45 + k * 0.28 + 0.03 * Math.sin(i), Y(3) + 0.1 + 0.05 * i, 0.5 + 0.03 * Math.sin(i * 0.7 + k)]); au.push(sweep(pts, { r: () => 0.02, seg: 24, around: 6 })); }
  parts.push(P('Aurora', flat(merge(au), [0.3, 1, 0.5]), Object.assign({}, glowM([0.1, 0.8, 0.3], 1.8), { opacity: 0.6 }), 'Colourful lights (aurora borealis and australis) at 100 to 300 km, made when charged particles from the Sun hit atoms in the thermosphere and make them glow.'));
  const iss = merge([boxMesh([X + 0.45, Y(4) - 0.1, 0.1], [0.05, 0.015, 0.015]), boxMesh([X + 0.45, Y(4) - 0.1, 0.1], [0.012, 0.05, 0.015]), boxMesh([X + 0.45, Y(4) - 0.1, 0.1], [0.012, 0.012, 0.09])]);
  parts.push(P('International Space Station (about 400 km)', flat(iss, [0.9, 0.9, 0.95]), MAT.metal, 'Orbits in the thermosphere about 400 km up, going around Earth every 90 minutes.'));
  // temperature curve
  const tp = [[-60, -1.4], [-56, -0.45], [-3, 0.2], [-92, 0.75], [400, 1.45], [600, 1.9]].map((q, i) => { const tx = X + 0.9 + (q[0] + 20) / 1500 * 1.4; return [tx, q[1], 0]; });
  const cur = []; tp.forEach((p, i) => { cur.push(p); });
  const warm = [[15, -1.4], [-56, -0.45], [-3, 0.2], [-92, 0.75], [900, 1.45], [1200, 1.9]];
  const curve = warm.map((q) => [X + 0.8 + (q[0] + 100) / 1300 * 1.0, q[1], 0]);
  parts.push(P('Temperature profile curve', flat(sweep(curve, { r: () => 0.016, seg: 60, around: 6 }), [1, 0.5, 0.3]), glowM([0.8, 0.3, 0.1], 1.4), 'How temperature changes with height: it falls in the troposphere, rises in the stratosphere (ozone heating), falls in the mesosphere, and rises steeply in the thermosphere.'));
  parts.push(P('Temperature axis', flat(cyl([X + 0.8, Y(0), 0], [X + 0.8, Y(5), 0], 0.006, 6), [0.8, 0.8, 0.85]), MAT.metal, 'The vertical line is altitude. The curve to its right shows relative temperature.'));
  return fit(parts, 8.4);
}
