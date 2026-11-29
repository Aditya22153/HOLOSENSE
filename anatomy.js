// =====================================================================================
// HOLOSENSE anatomy: realistic, anatomically shaped models described as pure geometry.
// Each builder returns an array of parts: { name, mesh, mat, info, fixed?, nl? }.
// realistic.js turns these into three.js groups. Front of every model is +Z, up is +Y,
// and the person's LEFT side is +X (as seen by a viewer facing the model).
// =====================================================================================
import * as S from './shapes.js';
const { PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, xf, merge,
  splitCells, circlePts, mirrorX, place, frameY, profile, gridMesh, fixWinding, bounds, normals } = S;

export const part = (name, mesh, mat, o) => Object.assign({ name: name, mesh: mesh, mat: mat || {} }, o || {});
const angd = (a, b) => { const d = Math.abs(a - b) % TAU; return d > PI ? TAU - d : d; };
// colour with soft noise variation: base colour, strength k, noise scale sc
const tint = (c, k, sc) => (x, y, z) => { const n = fbm3(x * sc, y * sc, z * sc, 3), f = 1 + k * (n - 0.5) * 2; return [c[0] * f, c[1] * f, c[2] * f]; };
const WET = { rough: 0.38, clearcoat: 0.55, clearcoatRough: 0.3 };                     // moist tissue
const MUSCLE = { rough: 0.5, clearcoat: 0.25, clearcoatRough: 0.45 };
const BONE = { rough: 0.62, clearcoat: 0.08, clearcoatRough: 0.6 };
const meshOf = (base, idx) => ({ pos: base.pos, idx: idx, col: base.col, nrm: base.nrm, nu: base.nu });

// Centre the model on the origin and scale it so its largest side equals `size`
export function fit(parts, size) {
  const b = bounds(parts.map(p => p.mesh)), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2];
  const k = size / Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]), seen = new Set();
  parts.forEach(p => { if (seen.has(p.mesh.pos)) return; seen.add(p.mesh.pos); const a = p.mesh.pos; for (let i = 0; i < a.length; i += 3) { a[i] = (a[i] - c[0]) * k; a[i + 1] = (a[i + 1] - c[1]) * k; a[i + 2] = (a[i + 2] - c[2]) * k; } });
  return parts;
}

// A short vessel / tube with tapered radius and mottled colour
function vessel(pts, r0, r1, color, o) {
  o = o || {};
  const m = sweep(pts, { r: t => lerp(r0, r1, t) * (o.bulge ? 1 + o.bulge(t) : 1), seg: o.seg || 40, around: o.around || 14 });
  return paint(m, tint(color, 0.1, 9));
}
// Valve: a fibrous ring plus thin leaflets that hang along the flow direction n
function valve(c, n, r, leaflets, color) {
  const [ex, ey, ez] = frameY(n), list = [sweep(circlePts(c, r, n, 22), { r: r * 0.13, around: 8, seg: 44 })];
  for (let q = 0; q < leaflets; q++) {
    const a = (q + 0.3) / leaflets * TAU, rad = add(mul(ex, Math.cos(a)), mul(ez, Math.sin(a))), tan = add(mul(ex, -Math.sin(a)), mul(ez, Math.cos(a)));
    const lf = blob({ rx: r * (leaflets === 2 ? 0.95 : 0.62), ry: r * 0.8, rz: r * 0.07, nu: 16, nv: 12 });
    const dir = norm(add(mul(n, 0.9), mul(rad, -0.35)));
    place(lf, add(add(c, mul(rad, r * 0.78)), mul(n, r * 0.42)), tan, dir, norm(cross(tan, dir)));
    list.push(lf);
  }
  return paint(merge(list), () => color);
}

// ===================================== HEART =====================================
export function heartParts(raw) {
  const parts = [];
  const B0 = [-0.02, 0.40, 0.02], APEX = [0.62, -0.78, 0.26], axv = sub(APEX, B0), L = len(axv), A = norm(axv);
  const U = norm(sub([1, 0, 0], mul(A, A[0]))), W = cross(A, U);
  const R0 = 0.56, ZR = 0.82, PHI_G = 0.96, PHI_P = 4.10;
  const rProf = t => Math.pow(Math.max(0, 1 - Math.pow(t, 1.7)), 0.6) * (0.72 + 0.28 * smooth(0, 0.2, t));
  function vent(t, phi, off) {
    const g = (gauss(angd(phi, PHI_G), 0.1) + gauss(angd(phi, PHI_P), 0.1)) * (1 - smooth(0.8, 0.98, t));
    const s = 1 - 0.05 * g - 0.045 * gauss(t - 0.075, 0.035) + (off || 0);
    const r = rProf(t) * s * R0, q = add(mul(U, Math.cos(phi) * r), mul(W, Math.sin(phi) * r * ZR)), p = add(add(B0, mul(A, t * L)), q);
    const n = 1 + (fbm3(p[0] * 5, p[1] * 5, p[2] * 5, 3) - 0.5) * 0.035;
    return add(add(B0, mul(A, t * L)), mul(q, n));
  }
  // ---- ventricles (one smooth surface, then split into right and left by the interventricular grooves) ----
  const NU = 96, NV = 64, vm = gridMesh(NU, NV, (u, v) => vent(v, u * TAU));
  const cap = vm.pos.length / 3; vm.pos.push(B0[0], B0[1], B0[2]);
  for (let i = 0; i < NU; i++) vm.idx.push(cap, i, i + 1);
  fixWinding(vm);
  paint(vm, (x, y, z) => {
    const p = [x - B0[0], y - B0[1], z - B0[2]], t = dot(p, A) / L, q = sub(p, mul(A, t * L)), ph0 = Math.atan2(dot(q, W) / ZR, dot(q, U)), ph = ph0 < 0 ? ph0 + TAU : ph0;
    const n1 = fbm3(x * 7 + 3, y * 7, z * 7, 4), n2 = fbm3(x * 24, y * 24, z * 24, 2);
    let c = mixc([0.46, 0.12, 0.11], [0.64, 0.21, 0.18], n1);
    const zone = clamp(gauss(t - 0.05, 0.065) * 1.2 + (gauss(angd(ph, PHI_G), 0.14) + gauss(angd(ph, PHI_P), 0.14)) * (1 - smooth(0.45, 0.9, t)) * 1.0, 0, 1);
    const fat = zone * smooth(0.38, 0.56, n1 * 0.7 + n2 * 0.3 + 0.05);
    c = mixc(c, [0.90, 0.74, 0.42], fat * 0.75);
    const sh = 0.92 + 0.16 * n2; return [c[0] * sh, c[1] * sh, c[2] * sh];
  });
  const reg = splitCells(vm, (cx, cy, cz, i, j, k) => {
    let ii = i, jj = j; if (k >= 2 * NU * NV) { ii = k - 2 * NU * NV; jj = 0; }
    const phi = (ii + 0.5) / NU * TAU, t = (jj + 0.5) / NV;
    return (phi > PHI_G && phi < PHI_P && t < 0.86) ? 'rv' : 'lv';
  });
  parts.push(part('Right ventricle', meshOf(vm, reg.rv), Object.assign({ vc: true }, WET), { info: 'Thin-walled chamber on the front of the heart. It pumps oxygen-poor blood through the pulmonary valve to the lungs.' }));
  parts.push(part('Left ventricle', meshOf(vm, reg.lv), Object.assign({ vc: true }, WET), { info: 'The strongest chamber (wall about 1 cm thick). It forms the apex and pumps oxygen-rich blood through the aortic valve to the whole body.' }));

  // ---- atria and auricles ----
  const lump = (seed, a) => (dx, dy, dz) => 1 + a * (fbm3(dx * 2.6 + seed, dy * 2.6, dz * 2.6, 3) - 0.5) * 2;
  const atrial = (m) => paint(m, (x, y, z) => { const n = fbm3(x * 8, y * 8, z * 8, 3); return mixc([0.46, 0.16, 0.19], [0.62, 0.26, 0.27], n); });
  parts.push(part('Right atrium', atrial(blob({ c: [-0.50, 0.40, 0.0], rx: 0.30, ry: 0.38, rz: 0.30, nu: 56, nv: 40, f: lump(1, 0.04) })), Object.assign({ vc: true }, WET), { info: 'Upper right chamber. It receives oxygen-poor blood from the body through the superior and inferior vena cava.' }));
  parts.push(part('Right auricle (atrial appendage)', atrial(sweep([[-0.40, 0.66, 0.16], [-0.30, 0.78, 0.30], [-0.12, 0.80, 0.36], [0.02, 0.70, 0.36]], { rx: t => 0.14 * (1 - t) + 0.035, ry: 0.05, seg: 30, around: 14 })), Object.assign({ vc: true }, WET), { info: 'Ear-shaped pouch of the right atrium that wraps around the root of the aorta.' }));
  parts.push(part('Left atrium', atrial(blob({ c: [0.36, 0.46, -0.30], rx: 0.40, ry: 0.26, rz: 0.24, nu: 56, nv: 40, f: lump(7, 0.04) })), Object.assign({ vc: true }, WET), { info: 'Upper left chamber on the back of the heart. It receives oxygen-rich blood from the four pulmonary veins.' }));
  parts.push(part('Left auricle (atrial appendage)', atrial(sweep([[0.50, 0.58, -0.10], [0.62, 0.72, 0.06], [0.58, 0.86, 0.20], [0.46, 0.90, 0.26]], { rx: t => 0.10 * (1 - t * 0.6) + 0.02, ry: 0.05, seg: 30, around: 14 })), Object.assign({ vc: true }, WET), { info: 'Small pouch of the left atrium that lies beside the pulmonary trunk.' }));

  // ---- great vessels ----
  const ART = [0.80, 0.33, 0.30], VEN = [0.33, 0.37, 0.66], PUL = [0.78, 0.30, 0.28];
  parts.push(part('Aorta (ascending aorta and arch)', vessel([[0.02, 0.37, 0.06], [-0.02, 0.72, 0.07], [-0.04, 0.98, 0.05], [0.06, 1.22, -0.02], [0.28, 1.27, -0.12], [0.46, 1.13, -0.20], [0.52, 0.80, -0.26], [0.52, 0.40, -0.30], [0.50, 0.0, -0.32]], 0.125, 0.10, ART, { seg: 90, bulge: t => 0.22 * gauss(t - 0.05, 0.04) }), Object.assign({ vc: true }, WET), { info: 'The largest artery. It carries oxygen-rich blood from the left ventricle, arches over the heart and runs down the back of the body.' }));
  parts.push(part('Brachiocephalic trunk', vessel([[0.0, 1.16, -0.02], [-0.07, 1.36, -0.03], [-0.13, 1.56, -0.04]], 0.058, 0.05, ART), Object.assign({ vc: true }, WET), { info: 'First branch of the aortic arch. It supplies blood to the right arm and the right side of the head.' }));
  parts.push(part('Left common carotid artery', vessel([[0.17, 1.25, -0.06], [0.15, 1.45, -0.06], [0.13, 1.62, -0.06]], 0.044, 0.04, ART), Object.assign({ vc: true }, WET), { info: 'Carries oxygen-rich blood up the left side of the neck to the head and brain.' }));
  parts.push(part('Left subclavian artery', vessel([[0.32, 1.25, -0.12], [0.44, 1.46, -0.10], [0.62, 1.55, -0.08]], 0.046, 0.04, ART), Object.assign({ vc: true }, WET), { info: 'Supplies blood to the left arm.' }));
  parts.push(part('Pulmonary trunk', vessel([[0.10, 0.44, 0.30], [0.14, 0.80, 0.24], [0.10, 1.02, 0.08]], 0.115, 0.10, VEN, { bulge: t => 0.12 * gauss(t, 0.15) }), Object.assign({ vc: true }, WET), { info: 'Leaves the right ventricle and divides in two. It carries oxygen-poor blood to the lungs.' }));
  parts.push(part('Right pulmonary artery', vessel([[0.10, 1.02, 0.08], [-0.15, 1.05, -0.08], [-0.50, 0.98, -0.14], [-0.74, 0.92, -0.16]], 0.075, 0.055, VEN), Object.assign({ vc: true }, WET), { info: 'Carries oxygen-poor blood to the right lung, passing behind the ascending aorta.' }));
  parts.push(part('Left pulmonary artery', vessel([[0.10, 1.02, 0.08], [0.35, 1.06, -0.04], [0.58, 1.0, -0.12], [0.82, 0.92, -0.15]], 0.07, 0.05, VEN), Object.assign({ vc: true }, WET), { info: 'Carries oxygen-poor blood to the left lung.' }));
  parts.push(part('Superior vena cava', vessel([[-0.48, 0.60, -0.02], [-0.50, 1.0, -0.03], [-0.50, 1.42, -0.05]], 0.088, 0.085, VEN), Object.assign({ vc: true }, WET), { info: 'Large vein that returns oxygen-poor blood from the head, neck and arms to the right atrium.' }));
  parts.push(part('Inferior vena cava', vessel([[-0.52, 0.22, -0.06], [-0.55, -0.22, -0.10], [-0.55, -0.50, -0.12]], 0.10, 0.10, VEN), Object.assign({ vc: true }, WET), { info: 'Largest vein of the body. It returns oxygen-poor blood from the lower body to the right atrium.' }));
  const pv = (name, a, b, c, info) => parts.push(part(name, vessel([a, b, c], 0.052, 0.046, PUL), Object.assign({ vc: true }, WET), { info: info }));
  pv('Left superior pulmonary vein', [0.58, 0.54, -0.34], [0.84, 0.66, -0.36], [1.02, 0.72, -0.34], 'Brings oxygen-rich blood from the upper left lung to the left atrium.');
  pv('Left inferior pulmonary vein', [0.58, 0.38, -0.34], [0.84, 0.32, -0.36], [1.02, 0.26, -0.34], 'Brings oxygen-rich blood from the lower left lung to the left atrium.');
  pv('Right superior pulmonary vein', [-0.12, 0.54, -0.36], [-0.50, 0.62, -0.40], [-0.82, 0.70, -0.36], 'Brings oxygen-rich blood from the upper right lung to the left atrium.');
  pv('Right inferior pulmonary vein', [-0.12, 0.36, -0.36], [-0.50, 0.30, -0.40], [-0.82, 0.26, -0.36], 'Brings oxygen-rich blood from the lower right lung to the left atrium.');

  // ---- coronary vessels: they lie on the surface of the heart muscle and feed it ----
  const path = (ts, phiOf, off) => ts.map(t => vent(t, phiOf(t), off));
  const cor = (name, pts, r, col, info) => parts.push(part(name, vessel(pts, r, r * 0.6, col, { seg: 60, around: 10 }), Object.assign({ vc: true }, WET), { info: info }));
  cor('Left anterior descending artery (LAD)', [[0.13, 0.56, 0.16]].concat(path([0.05, 0.16, 0.30, 0.46, 0.62, 0.78, 0.9], t => PHI_G - 0.1 + 0.1 * smooth(0, 0.3, t), 0.045)), 0.02, [0.86, 0.16, 0.14], 'Runs down the groove between the ventricles and feeds the front of the left ventricle. A blockage here causes a serious heart attack.');
  cor('Right coronary artery (RCA)', [[-0.10, 0.56, 0.16]].concat([1.7, 2.2, 2.7, 3.2, 3.7].map((ph, i) => vent(0.075 + 0.01 * i, ph, 0.05))), 0.02, [0.86, 0.16, 0.14], 'Runs in the groove between the right atrium and right ventricle and feeds the right side of the heart.');
  cor('Left circumflex artery', [[0.14, 0.56, 0.10]].concat([0.55, 0.15, -0.3, -0.75, -1.2].map((ph, i) => vent(0.08 + 0.01 * i, ph, 0.05))), 0.018, [0.86, 0.16, 0.14], 'Wraps around the left side of the heart in the groove between the left atrium and left ventricle.');
  cor('Great cardiac vein', path([0.06, 0.18, 0.32, 0.48, 0.62, 0.74], t => PHI_G + 0.2, 0.04).concat([vent(0.08, 0.6, 0.05)]).reverse(), 0.02, [0.30, 0.30, 0.62], 'Runs beside the LAD and carries oxygen-poor blood from the heart muscle toward the coronary sinus.');

  // ---- valves (inside the heart: use Explode or X-ray to see them) ----
  const c0 = (t, du, dw) => add(add(add(B0, mul(A, t * L)), mul(U, du)), mul(W, dw));
  const VAL = [0.93, 0.86, 0.78];
  parts.push(part('Tricuspid valve', valve(c0(0.16, -0.14, 0.06), A, 0.12, 3, VAL), { vc: true, rough: 0.5 }, { info: 'Three-flap valve between the right atrium and right ventricle. It stops blood flowing backwards.' }));
  parts.push(part('Mitral (bicuspid) valve', valve(c0(0.16, 0.14, -0.12), A, 0.10, 2, VAL), { vc: true, rough: 0.5 }, { info: 'Two-flap valve between the left atrium and left ventricle.' }));
  parts.push(part('Aortic valve', valve([0.02, 0.32, 0.05], [0, 1, 0.1], 0.09, 3, VAL), { vc: true, rough: 0.5 }, { info: 'Three half-moon cusps that let blood leave the left ventricle and stop it falling back.' }));
  parts.push(part('Pulmonary valve', valve([0.10, 0.34, 0.27], [0.1, 1, -0.2], 0.085, 3, VAL), { vc: true, rough: 0.5 }, { info: 'Three half-moon cusps between the right ventricle and the pulmonary trunk.' }));
  const sd = norm(add(mul(U, Math.cos(PHI_G)), mul(W, ZR * Math.sin(PHI_G)))), sn = norm(cross(A, sd));
  const septum = blob({ rx: 0.5 * L, ry: 0.30, rz: 0.055, nu: 36, nv: 24 });
  place(septum, add(B0, mul(A, 0.46 * L)), A, sd, sn);
  parts.push(part('Interventricular septum', paint(septum, tint([0.62, 0.22, 0.2], 0.1, 8)), Object.assign({ vc: true }, MUSCLE), { info: 'Thick muscular wall that separates the right and left ventricles so the two blood flows never mix.' }));
  const dot3 = (name, p, info, col) => parts.push(part(name, paint(blob({ c: p, rx: 0.032, ry: 0.032, rz: 0.032, nu: 16, nv: 12 }), () => col), { rough: 0.3, emissive: 0xffb020, emissiveIntensity: 0.5, vc: true }, { info: info }));
  dot3('Sinoatrial (SA) node', [-0.50, 0.73, 0.12], 'The natural pacemaker. A small patch of special cells in the right atrium that starts each heartbeat.', [1, 0.8, 0.2]);
  dot3('Atrioventricular (AV) node', c0(0.04, -0.12, 0.0), 'Receives the signal from the atria, pauses it briefly, then passes it on to the ventricles.', [1, 0.8, 0.2]);

  if (!raw) fit(parts, 3.0);
  return parts;
}

// ===================================== BRAIN =====================================
export function brainParts(raw, lowres) {
  const parts = [], CR = { rx: 0.62, ry: 0.55, rz: 0.86, c: [0, 0.12, 0] };
  // which lobe a direction belongs to (dx,dy,dz = normalised position on the ellipsoid; +z is the front)
  function lobeOf(dx, dy, dz) {
    const ax = Math.abs(dx), lat = -0.28 - 0.30 * dz;
    if (dy < lat && ax > 0.45 && dz > -0.60) return 'temporal';
    if (dy < -0.5 && dz > 0.35) return 'frontal';
    if (dy < -0.5) return ax > 0.3 ? 'temporal' : 'occipital';
    if (dz < -0.60) return 'occipital';
    if (dz > 0.05 + 0.2 * (1 - dy)) return 'frontal';
    return 'parietal';
  }
  const TINT = { frontal: [0.45, 0.66, 1.0], parietal: [1.0, 0.86, 0.40], temporal: [0.50, 0.86, 0.55], occipital: [0.95, 0.45, 0.42] };
  const F1 = (x, y, z) => fbm3(x * 5.0 + 5, y * 5.0, z * 5.0, 2), F2 = (x, y, z) => fbm3(x * 10.5 + 11, y * 10.5, z * 10.5, 2);
  const dist = (F, dx, dy, dz) => { const e = 0.012, n0 = F(dx, dy, dz), gx = (F(dx + e, dy, dz) - n0) / e, gy = (F(dx, dy + e, dz) - n0) / e, gz = (F(dx, dy, dz + e) - n0) / e; return Math.abs(n0 - 0.5) / (Math.hypot(gx, gy, gz) + 1e-3); };
  const grooves = (dx, dy, dz) => Math.min(smooth(0.004, 0.046, dist(F1, dx, dy, dz)), 0.5 + 0.5 * smooth(0.002, 0.026, dist(F2, dx, dy, dz)));   // 0 inside a sulcus, 1 on a gyrus
  const fissure = (dx, dy, dz) => gauss(dx * CR.rx, 0.02) * smooth(-0.35, 0.15, dy);
  const lateral = (dx, dy, dz) => gauss(dy - (-0.28 - 0.30 * dz), 0.05) * smooth(0.5, 0.8, Math.abs(dx));
  const central = (dx, dy, dz) => gauss(dz - (0.05 + 0.2 * (1 - dy)), 0.035) * smooth(0.1, 0.5, dy);
  const NUc = lowres ? 120 : 280, NVc = lowres ? 80 : 180;
  const cm = blob({
    c: CR.c, rx: CR.rx, ry: CR.ry, rz: CR.rz, nu: NUc, nv: NVc, f: (dx, dy, dz) => {
      const g = grooves(dx, dy, dz);
      let s = 1 - 0.07 * (1 - g) - 0.20 * fissure(dx, dy, dz) - 0.11 * lateral(dx, dy, dz) - 0.09 * central(dx, dy, dz) - 0.10 * smooth(-0.3, -1, dy);
      s += 0.07 * smooth(-0.1, -0.45, dy) * smooth(0.45, 0.75, Math.abs(dx)) * smooth(-0.2, 0.2, dz) * smooth(0.95, 0.55, dz);   // temporal lobe bulge and pole
      return s;
    }
  });
  paint(cm, (x, y, z) => {
    const dx = (x - CR.c[0]) / CR.rx, dy = (y - CR.c[1]) / CR.ry, dz = (z - CR.c[2]) / CR.rz, l = Math.hypot(dx, dy, dz) || 1, ux = dx / l, uy = dy / l, uz = dz / l;
    const g = grooves(ux, uy, uz), lobe = lobeOf(ux, uy, uz), n = fbm3(x * 9, y * 9, z * 9, 3);
    let c = mixc([0.80, 0.60, 0.58], [0.88, 0.70, 0.67], n);
    c = mixc(c, TINT[lobe], 0.42);
    const dark = 1 - 0.30 * (1 - g) - 0.35 * Math.max(fissure(ux, uy, uz), lateral(ux, uy, uz), central(ux, uy, uz));
    return [c[0] * dark, c[1] * dark, c[2] * dark];
  });
  const hemi = (x) => (x > 0 ? 'left' : 'right');
  const reg = splitCells(cm, (cx, cy, cz) => {
    const dx = (cx - CR.c[0]) / CR.rx, dy = (cy - CR.c[1]) / CR.ry, dz = (cz - CR.c[2]) / CR.rz;
    return lobeOf(dx, dy, dz) + '|' + hemi(cx);
  });
  const INFO = {
    frontal: 'Largest lobe, behind the forehead. Controls thinking, planning, personality, speech production and voluntary movement.',
    parietal: 'Top and back of the head. Processes touch, pain, temperature and spatial awareness; it also helps with reading and maths.',
    temporal: 'Above the ears. Handles hearing, language understanding and the formation of memories.',
    occipital: 'Rear of the brain. The visual cortex: it receives and interprets what the eyes see.'
  };
  Object.keys(reg).sort().forEach(k => {
    const [lobe, side] = k.split('|');
    parts.push(part(lobe.charAt(0).toUpperCase() + lobe.slice(1) + ' lobe (' + side + ' hemisphere)', meshOf(cm, reg[k]), Object.assign({ vc: true }, WET), { info: INFO[lobe] }));
  });
  // corpus callosum: bridge of nerve fibres inside, under the fissure
  parts.push(part('Corpus callosum', paint(sweep([[0, 0.12, 0.40], [0, 0.26, 0.32], [0, 0.32, 0.10], [0, 0.31, -0.18], [0, 0.22, -0.40], [0, 0.10, -0.46]], { rx: 0.15, ry: 0.035, seg: 40, around: 14 }), tint([0.95, 0.92, 0.86], 0.04, 6)), Object.assign({ vc: true }, MUSCLE), { info: 'Thick band of about 200 million nerve fibres that joins the left and right hemispheres so they can share information.' }));
  // cerebellum with fine horizontal folds (folia)
  const CB = { c: [0, -0.34, -0.58], rx: 0.54, ry: 0.21, rz: 0.29 };
  const cb = blob({ c: CB.c, rx: CB.rx, ry: CB.ry, rz: CB.rz, nu: 96, nv: 80, f: (dx, dy, dz) => 1 - 0.035 * (0.5 + 0.5 * Math.sin(dy * 62 + 3 * fbm3(dx * 3, dy, dz * 3, 2))) - 0.05 * gauss(dx * CB.rx, 0.015) });
  paint(cb, (x, y, z) => { const dy = (y - CB.c[1]) / CB.ry, f = 0.5 + 0.5 * Math.sin(dy * 62 + 3 * fbm3(((x - CB.c[0]) / CB.rx) * 3, dy, ((z - CB.c[2]) / CB.rz) * 3, 2)); const k = 0.82 + 0.18 * f; return [0.74 * k, 0.50 * k, 0.45 * k]; });
  parts.push(part('Cerebellum', cb, Object.assign({ vc: true }, WET), { info: 'The "little brain" under the back of the cerebrum. It coordinates balance, posture and smooth, precise movements.' }));
  // brainstem: midbrain, pons (front bulge) and medulla
  const bs = sweep([[0, -0.22, 0.02], [0, -0.48, -0.08], [0, -0.74, -0.22], [0, -1.0, -0.32]], { rx: t => 0.13 + 0.05 * gauss(t - 0.32, 0.16), ry: t => 0.13 + 0.055 * gauss(t - 0.32, 0.16) - 0.035 * t, seg: 40, around: 20 });
  parts.push(part('Brainstem (midbrain, pons, medulla)', paint(bs, tint([0.90, 0.82, 0.72], 0.05, 8)), Object.assign({ vc: true }, WET), { info: 'Connects the brain to the spinal cord. It controls breathing, heart rate, swallowing and the sleep cycle.' }));
  if (!raw) fit(parts, 3.0);
  return parts;
}

export { angd, tint, WET, MUSCLE, BONE, meshOf };
