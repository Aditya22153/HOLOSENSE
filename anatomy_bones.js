// =====================================================================================
// HOLOSENSE anatomy: skull and skeleton (pure geometry, see anatomy.js for the conventions)
// =====================================================================================
import * as S from './shapes.js';
import { part, fit, angd, tint, BONE, meshOf } from './anatomy.js';
const { PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, xf, merge,
  splitCells, circlePts, mirrorX, place, frameY, profile, gridMesh, fixWinding, bounds } = S;

const IVORY = [0.90, 0.85, 0.74];
const boneTint = (k) => tint(IVORY.map(v => v * (k || 1)), 0.05, 12);
const angle = (a, b) => Math.acos(clamp(dot(norm(a), norm(b)), -1, 1));

// ===================================== SKULL (signed-distance model) =====================================
const ARCH_U = { rx: 0.34, zk: 0.60, z0: 0.96, y: -0.40 }, ARCH_L = { rx: 0.31, zk: 0.56, z0: 0.90, y: -0.52 };
const archPts = (A, y, n, maxAng) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * (maxAng || 1.5); p.push([A.rx * Math.sin(a), y, A.z0 - A.zk * (1 - Math.cos(a))]); } return p; };
const chainD = (x, y, z, pts, r) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, S.sdCap(x, y, z, pts[i], pts[i + 1], r)); return d; };
const UARCH = archPts(ARCH_U, -0.29, 12), LARCH = archPts(ARCH_L, -0.60, 12);
const CRC = [0, 0.52, -0.08], CRR = [0.73, 0.74, 0.90];
const cor = (dy) => 0.14 + 0.16 * (1 - dy);                       // where the coronal suture runs

// Which cranial bone a direction (from the middle of the cranium) belongs to
function cranialBone(dx, dy, dz) {
  const d = norm([dx, dy, dz]), side = d[0] > 0 ? 'left' : 'right', ax = Math.abs(d[0]);
  if (ax > 0.78 && d[1] > -0.4 && d[1] < 0.25 && d[2] > 0.08 && d[2] < cor(d[1])) return 'sphenoid|' + side;
  if (d[2] > cor(d[1]) && d[1] > -0.6) return 'frontal|';
  if (ax > 0.55 && d[1] < 0.30 && d[1] > -0.75 && d[2] > -0.55) return 'temporal|' + side;
  if (d[2] < -0.58 - 0.10 * d[1] || d[1] < -0.55) return 'occipital|';
  return 'parietal|' + side;
}
const wob = (x, y, z, k) => (S.noise3(x * 9 + k, y * 9, z * 9) - 0.5) * 0.16;   // makes the suture lines wavy like real ones
const cranialAt = (x, y, z) => cranialBone((x - CRC[0]) / CRR[0] + wob(x, y, z, 1), (y - CRC[1]) / CRR[1] + wob(x, y, z, 5), (z - CRC[2]) / CRR[2] + wob(x, y, z, 9));
const sutureAt = (x, y, z) => {
  const k = cranialAt(x, y, z), e = 0.016;
  return (cranialAt(x + e, y, z) !== k || cranialAt(x - e, y, z) !== k || cranialAt(x, y + e, z) !== k || cranialAt(x, y - e, z) !== k || cranialAt(x, y, z + e) !== k || cranialAt(x, y, z - e) !== k) ? 1 : 0;
};
const isFacePos = (x, y, z) => z > 0.25 && y < 0.34;

// the individual cut-outs and additions, shared by the shape, the bone naming and the colouring
const prim = (x, y, z) => {
  const ax = Math.abs(x);
  return {
    ax: ax,
    orb: S.sdEll(ax, y, z, 0.30, 0.19, 0.64, 0.19, 0.17, 0.36),
    nas: S.sdEll(ax, y, z, 0, 0.02, 0.94, 0.085, 0.15, 0.26),
    ear: S.sdEll(ax, y, z, 0.62, 0.10, -0.10, 0.07, 0.05, 0.05),
    fm: S.sdEll(x, y, z, 0, 0.0, -0.35, 0.12, 0.12, 0.16),
    zy: Math.min(S.sdEll(ax, y, z, 0.46, -0.03, 0.66, 0.12, 0.10, 0.10), S.sdCap(ax, y, z, [0.48, -0.01, 0.62], [0.61, 0.03, 0.40], 0.065, 0.045), S.sdCap(ax, y, z, [0.61, 0.03, 0.40], [0.65, 0.07, 0.02], 0.045, 0.035))
  };
};
function skullShape(x, y, z) {
  const ax = Math.abs(x), p = prim(x, y, z);
  let d = S.sdEll(ax, y, z, CRC[0], CRC[1], CRC[2], CRR[0], CRR[1], CRR[2]);
  d = S.smax(d, -y - 0.02, 0.05);                                                  // flat skull base
  if (y < 0.5 && z > -0.05) {                                                      // facial skeleton
    const f = S.smin(S.sdEll(ax, y, z, 0, -0.02, 0.50, 0.50, 0.42, 0.50), S.sdEll(ax, y, z, 0, -0.18, 0.62, 0.36, 0.22, 0.36), 0.10);
    d = S.smin(d, f, 0.10);
    d = S.smin(d, p.zy, 0.09);
    if (y < -0.06 && y > -0.52) d = S.smin(d, chainD(ax, y, z, UARCH, 0.095), 0.05);
  }
  d = S.smin(d, S.sdCap(ax, y, z, [0.06, 0.40, 0.82], [0.50, 0.38, 0.62], 0.055, 0.04), 0.06);   // brow ridges
  d = S.smin(d, S.sdEll(ax, y, z, 0.50, -0.05, -0.30, 0.085, 0.14, 0.085), 0.06);                     // mastoid process
  d = S.smax(d, -p.orb, 0.035);                                                    // eye sockets
  d = S.smax(d, -p.nas, 0.03);                                                     // nasal opening
  d = S.smax(d, -S.sdEll(ax, y, z, 0.76, 0.30, 0.22, 0.14, 0.20, 0.24), 0.08);     // temporal fossa
  d = S.smax(d, -p.ear, 0.02);                                                     // ear canal
  d = S.smax(d, -p.fm, 0.03);                                                      // foramen magnum
  if (Math.abs(d) < 0.09) {                                                        // fine surface detail near the surface only
    d += 0.004 * (fbm3(x * 16, y * 16, z * 16, 2) - 0.5);
    if (!isFacePos(x, y, z)) d += 0.005 * sutureAt(x, y, z);
  }
  return d;
}
function mandibleShape(x, y, z) {
  const ax = Math.abs(x), Y = y * 0.62;
  const path = [[0.55, -0.50, -0.04], [0.52, -0.60, 0.14], [0.44, -0.66, 0.40], [0.28, -0.70, 0.68], [0.12, -0.72, 0.82], [0, -0.72, 0.85]];
  let body = 1e9; for (let i = 0; i < path.length - 1; i++) body = Math.min(body, S.sdCap(ax, Y, z, [path[i][0], path[i][1] * 0.62, path[i][2]], [path[i + 1][0], path[i + 1][1] * 0.62, path[i + 1][2]], 0.062));
  let d = S.smin(body, S.sdEll(ax, y, z, 0.57, -0.20, 0.01, 0.03, 0.30, 0.16), 0.07);                  // ramus
  d = S.smin(d, S.sdEll(ax, y, z, 0.60, 0.13, -0.03, 0.06, 0.045, 0.07), 0.04);                         // condyle
  d = S.smin(d, S.sdCap(ax, y, z, [0.56, -0.05, 0.14], [0.55, 0.18, 0.22], 0.03, 0.012), 0.04);         // coronoid process
  d = S.smin(d, S.sdEll(x, y, z, 0, -0.77, 0.85, 0.13, 0.07, 0.06), 0.05);                              // chin
  d = S.smin(d, chainD(ax, y, z, LARCH, 0.07), 0.05);                                                    // tooth-bearing ridge
  if (Math.abs(d) < 0.08) d += 0.004 * (fbm3(x * 16, y * 16, z * 16, 2) - 0.5);
  return d;
}

export function buildSkull(coarse) {
  const sm = S.isoMesh(skullShape, [-0.95, -0.6, -1.1], [0.95, 1.3, 1.1], coarse ? 0.04 : 0.028); S.sdfNormals(sm, skullShape);
  const mm = S.isoMesh(mandibleShape, [-0.8, -0.95, -0.2], [0.8, 0.3, 1.0], coarse ? 0.036 : 0.025); S.sdfNormals(mm, mandibleShape); xf(mm, { t: [0, 0.07, 0] });
  const regionAt = (x, y, z) => {
    const p = prim(x, y, z), side = x > 0 ? 'left' : 'right';
    if (p.orb < 0.07 && z > 0.25) return 'orbit|' + side;
    if (p.zy < 0.03) return 'zygomatic|' + side;
    if (isFacePos(x, y, z)) {
      if (p.ax < 0.13 && y > 0.10 && z > 0.72) return 'nasal|';
      return 'maxilla|';
    }
    return cranialAt(x, y, z);
  };
  const bone = (m, hue) => S.paintN(m, (x, y, z) => {
    const n = fbm3(x * 11, y * 11, z * 11, 3), c = mixc([0.86, 0.80, 0.68], [0.93, 0.89, 0.78], n).map(v => v * (hue || 1));
    return c;
  });
  S.paintN(sm, (x, y, z) => {
    const p = prim(x, y, z), n = fbm3(x * 11, y * 11, z * 11, 3), n2 = fbm3(x * 40, y * 40, z * 40, 2);
    let c = mixc([0.84, 0.77, 0.64], [0.94, 0.90, 0.79], n).map(v => v * (0.94 + 0.1 * n2));
    let dark = 0;
    if (p.orb < 0.02 && z < 0.9) dark = Math.max(dark, S.smooth(0.85, 0.45, z) * 0.9);
    if (p.nas < 0.02) dark = Math.max(dark, S.smooth(0.95, 0.65, z) * 0.95);
    if (p.ear < 0.02 || p.fm < 0.02) dark = Math.max(dark, 0.95);
    c = mixc(c, [0.14, 0.10, 0.07], dark);
    if (!isFacePos(x, y, z) && sutureAt(x, y, z)) c = mixc(c, [0.55, 0.47, 0.36], 0.65);
    return c;
  });
  bone(mm, 1.0);
  const regs = S.splitTris(sm, regionAt);
  // teeth
  const W_U = [['incisor', 0.085, 0.15], ['incisor', 0.066, 0.14], ['canine', 0.078, 0.17], ['premolar', 0.072, 0.12], ['premolar', 0.068, 0.12], ['molar', 0.105, 0.11], ['molar', 0.10, 0.105], ['molar', 0.09, 0.10]];
  const W_L = [['incisor', 0.058, 0.13], ['incisor', 0.064, 0.14], ['canine', 0.07, 0.165], ['premolar', 0.072, 0.12], ['premolar', 0.072, 0.12], ['molar', 0.112, 0.11], ['molar', 0.105, 0.105], ['molar', 0.10, 0.10]];
  function teeth(A, list, y, upper) {
    const out = { incisor: [], canine: [], premolar: [], molar: [] }, samples = []; let accum = 0, prev = [0, 0];
    for (let a = 0; a <= 1.6; a += 0.002) { const x = A.rx * Math.sin(a), z = -A.zk * (1 - Math.cos(a)); if (a > 0) accum += Math.hypot(x - prev[0], z - prev[1]); prev = [x, z]; samples.push({ a: a, d: accum }); }
    const angAt = (d) => { for (let i = 0; i < samples.length; i++) if (samples[i].d >= d) return samples[i].a; return 1.6; };
    let dpos = 0;
    list.forEach(([kind, w, h]) => {
      const a = angAt(dpos + w / 2); dpos += w;
      const cx = A.rx * Math.sin(a), cz = A.z0 - A.zk * (1 - Math.cos(a)), tx = A.rx * Math.cos(a), tz = -A.zk * Math.sin(a), tl = Math.hypot(tx, tz);
      const T = [tx / tl, 0, tz / tl], N = [-tz / tl, 0, tx / tl];
      const th = kind === 'incisor' ? 0.4 : kind === 'canine' ? 0.8 : kind === 'premolar' ? 0.85 : 1.0, tp = kind === 'incisor' ? 0.4 : kind === 'canine' ? 0.75 : kind === 'premolar' ? 0.22 : 0.06;
      const tooth = blob({ rx: w / 2, ry: h / 2, rz: w * th / 2, nu: 18, nv: 14, f: (dx, dy, dz) => { let s = 1 - tp * smooth(0, upper ? -1 : 1, dy); if (kind === 'molar' || kind === 'premolar') s += 0.07 * Math.sin(dx * 6) * Math.sin(dz * 6) * smooth(0.2, upper ? -0.8 : 0.8, dy); return s; } });
      [1, -1].forEach(sx => { const m = { pos: tooth.pos.slice(), idx: tooth.idx.slice(), col: null }; place(m, [sx * cx, y, cz], [sx * T[0], 0, T[2]], [0, 1, 0], [sx * N[0], 0, N[2]]); out[kind].push(m); });
    });
    return out;
  }
  const enamel = (list) => paint(merge(list), tint([0.93, 0.90, 0.80], 0.03, 20));
  return { skull: sm, regions: regs, mandible: mm, teeth: { U: teeth(ARCH_U, W_U, ARCH_U.y, true), L: teeth(ARCH_L, W_L, -0.49, false) }, enamel: enamel };
}

const CRANIAL_INFO = {
  frontal: 'Forms the forehead and the roof of the eye sockets. It protects the front of the brain and holds the frontal sinuses.',
  parietal: 'Two large bones that form the roof and upper sides of the skull. They meet in the middle at the sagittal suture.',
  temporal: 'Forms the lower side of the skull. It holds the ear canal and the inner ear and has the mastoid process behind the ear.',
  occipital: 'Forms the back and base of the skull. The large opening (foramen magnum) lets the spinal cord join the brain.',
  sphenoid: 'Butterfly-shaped bone that forms part of the temple, the base of the skull and the side of the eye socket.',
  orbit: 'Eye socket. A bony cup that protects the eyeball and holds the eye muscles and the optic nerve.'
};
const TOOTH_INFO = {
  incisor: 'Chisel-shaped front teeth used to bite and cut food. There are 4 on top and 4 below.',
  canine: 'Pointed teeth beside the incisors, used to tear food. Their roots are the longest of all teeth.',
  premolar: 'Teeth with two cusps, used to crush and grind food. There are 8 in an adult.',
  molar: 'Broad back teeth with several cusps for grinding. Adults have 12 including the wisdom teeth.'
};

export function skullParts(raw) {
  const sk = buildSkull(raw), parts = [], cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const INFO = Object.assign({}, CRANIAL_INFO, {
    maxilla: 'Upper jaw bone. It holds the upper teeth, forms the floor of the eye sockets and surrounds the nasal opening.',
    nasal: 'Two small bones that form the bridge of the nose. The rest of the nose is cartilage.',
    zygomatic: 'Cheekbone. It joins the maxilla, frontal and temporal bones and forms the zygomatic arch that runs back to the ear.'
  });
  const NAME = { orbit: 'Orbit (eye socket)', maxilla: 'Maxilla (upper jaw)', nasal: 'Nasal bones', zygomatic: 'Zygomatic bone (cheekbone)' };
  Object.keys(sk.regions).sort().forEach(k => {
    const [bone, side] = k.split('|');
    parts.push(part((NAME[bone] || cap(bone) + ' bone') + (side ? ' (' + side + ')' : ''), meshOf(sk.skull, sk.regions[k]), Object.assign({ vc: true }, BONE), { info: INFO[bone] }));
  });
  parts.push(part('Mandible (lower jaw)', sk.mandible, Object.assign({ vc: true }, BONE), { info: 'The only movable bone of the skull. It hinges at the temporomandibular joint and holds the lower teeth.' }));
  [['U', 'Upper'], ['L', 'Lower']].forEach(([k, nm]) => ['incisor', 'canine', 'premolar', 'molar'].forEach(kind => {
    const list = sk.teeth[k][kind]; if (!list.length) return;
    parts.push(part(nm + ' ' + kind + 's', sk.enamel(list), { vc: true, rough: 0.28, clearcoat: 0.5, clearcoatRough: 0.2 }, { info: TOOTH_INFO[kind] }));
  }));
  return raw ? parts : fit(parts, 3.0);
}


// ===================================== SKELETON =====================================
const lin = (pts, y) => { // piecewise-smooth interpolation of [y, value] knots (knots listed from high y to low y)
  for (let i = 0; i < pts.length - 1; i++) if (y <= pts[i][0] && y >= pts[i + 1][0]) { const t = (pts[i][0] - y) / (pts[i][0] - pts[i + 1][0]); return lerp(pts[i][1], pts[i + 1][1], t * t * (3 - 2 * t)); }
  return y > pts[0][0] ? pts[0][1] : pts[pts.length - 1][1];
};
const SPINE_Z = [[1.62, 0.0], [1.45, 0.035], [1.30, 0.0], [1.0, -0.07], [0.7, -0.075], [0.45, -0.0], [0.30, 0.04], [0.05, -0.06], [-0.3, -0.13]];
const zc = (y) => lin(SPINE_Z, y);
const shaft = (pts, rm, r0, r1, seg) => sweep(pts, { r: t => rm + (r0 - rm) * Math.exp(-Math.pow(t / 0.14, 2)) + (r1 - rm) * Math.exp(-Math.pow((1 - t) / 0.14, 2)), seg: seg || 30, around: 12 });
const rod = (pts, r0, r1, seg) => sweep(pts, { r: t => lerp(r0, r1 === undefined ? r0 : r1, t), seg: seg || 14, around: 8 });
const ell = (c, r, rot) => xf(blob({ rx: r[0], ry: r[1], rz: r[2], nu: 20, nv: 14 }), { r: rot || [0, 0, 0], t: c });
const bonePaint = (m, k) => paint(m, boneTint(k || 1));

function vertebra(kind, rb, hb) {
  const body = lathe(profile(y => rb * (1.0 - 0.14 * Math.pow(Math.abs(y) / (hb / 2), 2) + (Math.abs(y) < hb * 0.35 ? -0.05 : 0)), -hb / 2, hb / 2, 6), 20);
  xf(body, { s: [1, 1, 0.9] });
  const sp = { cervical: [0.06, 0.0], thoracic: [0.10, -0.045], lumbar: [0.075, -0.01] }[kind], tl = { cervical: 0.05, thoracic: 0.075, lumbar: 0.085 }[kind];
  const list = [body];
  list.push(rod([[0, 0.005, -rb * 0.8], [0, 0.005 + sp[1] * 0.5, -rb * 1.4], [0, sp[1], -rb * 1.2 - sp[0]]], 0.014, 0.008));   // spinous process
  [1, -1].forEach(sx => {
    list.push(rod([[sx * rb * 0.6, 0.0, -rb * 0.6], [sx * (rb + tl * 0.6), 0.004, -rb * 0.95], [sx * (rb + tl), 0.006, -rb * 1.05]], 0.015, 0.009));  // transverse process
    list.push(rod([[sx * rb * 0.55, 0, -rb * 0.4], [sx * rb * 0.6, 0, -rb * 0.95]], 0.016, 0.014));               // pedicle
  });
  list.push(sweep(circlePts([0, 0, -rb * 1.05], rb * 0.5, [0, 1, 0], 14), { r: 0.012, around: 8, seg: 28 }));  // neural arch
  return merge(list);
}
export function skeletonParts() {
  const parts = [], BP = (nm, m, info, k) => parts.push(part(nm, bonePaint(m, k), Object.assign({ vc: true }, BONE), { info: info }));
  // ---- skull ----
  const sk = skullParts(true), b = bounds(sk.map(p => p.mesh)), k = 0.56 / (b.hi[1] - b.lo[1]), seen = new Set();
  const ty = 2.0 - b.hi[1] * k, tz = -0.0 - (b.lo[2] + b.hi[2]) / 2 * k + 0.02;
  sk.forEach(p => { if (!seen.has(p.mesh.pos)) { seen.add(p.mesh.pos); const a = p.mesh.pos; for (let i = 0; i < a.length; i += 3) { a[i] *= k; a[i + 1] = a[i + 1] * k + ty; a[i + 2] = a[i + 2] * k + tz; } } parts.push(p); });
  // ---- spine ----
  const ys = [], names = [];
  for (let i = 0; i < 7; i++) { ys.push(lerp(1.60, 1.33, i / 6)); names.push(['Cervical vertebra C' + (i + 1) + (i === 0 ? ' (atlas)' : i === 1 ? ' (axis)' : ''), 'cervical']); }
  for (let i = 0; i < 12; i++) { ys.push(lerp(1.27, 0.69, i / 11)); names.push(['Thoracic vertebra T' + (i + 1), 'thoracic']); }
  for (let i = 0; i < 5; i++) { ys.push(lerp(0.62, 0.30, i / 4)); names.push(['Lumbar vertebra L' + (i + 1), 'lumbar']); }
  const INFO_V = { cervical: 'Neck vertebra. It supports the head and allows it to nod and turn; the holes in its side protect the arteries to the brain.', thoracic: 'Chest vertebra. It carries a pair of ribs and gives the upper back its gentle backward curve.', lumbar: 'Lower-back vertebra. The largest and strongest of the movable vertebrae; it carries most of the body weight.' };
  const discs = [];
  ys.forEach((y, i) => {
    const kind = names[i][1], t = i / (ys.length - 1), rb = kind === 'cervical' ? 0.034 + 0.01 * (i / 6) : kind === 'thoracic' ? 0.048 + 0.015 * ((i - 7) / 11) : 0.07 + 0.015 * ((i - 19) / 4), hb = kind === 'cervical' ? 0.034 : kind === 'thoracic' ? 0.04 : 0.056;
    const m = vertebra(kind, rb, hb); xf(m, { t: [0, y, zc(y)] });
    BP(names[i][0], m, INFO_V[kind]);
    if (i < ys.length - 1) { const yd = (y + ys[i + 1]) / 2; discs.push(xf(lathe(profile(() => rb * 0.95, -0.007, 0.007, 3), 18), { t: [0, yd, zc(yd)] })); }
  });
  parts.push(part('Intervertebral discs', paint(merge(discs), () => [0.60, 0.66, 0.72]), { vc: true, rough: 0.55, clearcoat: 0.2 }, { info: 'Soft cartilage cushions between the vertebrae. They absorb shocks and let the spine bend.' }));
  // ---- sacrum, coccyx ----
  const sac = blob({ rx: 0.14, ry: 0.19, rz: 0.045, nu: 30, nv: 22, f: (dx, dy, dz) => 1 - 0.62 * smooth(-0.2, -1, dy) });
  xf(sac, { r: [0.4, 0, 0], t: [0, 0.12, -0.125] }); BP('Sacrum', sac, 'Triangular bone of five fused vertebrae at the base of the spine. It wedges between the two hip bones.', 0.97);
  BP('Coccyx (tailbone)', rod([[0, -0.07, -0.15], [0, -0.17, -0.14], [0, -0.23, -0.11]], 0.022, 0.008, 10), 'Small tailbone of 3 to 5 fused vertebrae. It is the remnant of a tail and an anchor for pelvic muscles.');
  // ---- pelvis ----
  const hip = (sx) => {
    const L = [], X = (x) => sx * x;
    L.push(xf(blob({ rx: 0.125, ry: 0.15, rz: 0.028, nu: 28, nv: 20, f: (dx, dy, dz) => 1 - 0.25 * smooth(0.0, -1, dy) * (1 - Math.abs(dx)) }), { r: [0, -0.75 * sx, 0.3 * sx], t: [X(0.225), 0.25, 0.0] }));           // ilium wing
    L.push(ell([X(0.20), 0.05, 0.02], [0.065, 0.065, 0.06]));                                                                                     // acetabulum
    L.push(rod([[X(0.19), 0.04, -0.01], [X(0.16), -0.12, -0.06], [X(0.13), -0.25, -0.05]], 0.03, 0.036, 16)); L.push(ell([X(0.13), -0.26, -0.05], [0.045, 0.035, 0.04])); // ischium
    L.push(rod([[X(0.19), 0.04, 0.03], [X(0.13), -0.04, 0.11], [X(0.04), -0.10, 0.145]], 0.026, 0.022, 16));                                    // pubis
    L.push(rod([[X(0.13), -0.25, -0.05], [X(0.09), -0.19, 0.07], [X(0.04), -0.10, 0.145]], 0.02, 0.02, 16));                                    // ischiopubic ramus
    L.push(rod([[X(0.30), 0.36, -0.12], [X(0.36), 0.33, 0.0], [X(0.33), 0.26, 0.10]], 0.016, 0.02, 14));                                        // iliac crest
    return merge(L);
  };
  BP('Hip bone (left)', hip(1), 'Large flaring bone made of the ilium, ischium and pubis fused together. It carries the socket (acetabulum) for the thigh bone.', 0.96);
  BP('Hip bone (right)', hip(-1), 'Large flaring bone made of the ilium, ischium and pubis fused together. It carries the socket (acetabulum) for the thigh bone.', 0.96);
  // ---- ribs, costal cartilage, sternum ----
  const yT = (kk) => lerp(1.27, 0.69, (kk - 1) / 11), RX = (kk) => 0.13 + 0.19 * Math.sin(Math.PI * (kk + 1) / 14), ZST = 0.19;
  const ribs = { l: [], r: [] }, cart = { l: [], r: [] };
  for (let kk = 1; kk <= 12; kk++) {
    const y0 = yT(kk), Rx = RX(kk), Rz = 0.46 * Rx, drop = 0.065 + 0.006 * kk, pm = kk <= 10 ? 0.8 * PI : 0.5 * PI;
    [1, -1].forEach(sx => {
      const pts = []; for (let i = 0; i <= 14; i++) { const ps = i / 14 * pm; pts.push([sx * (0.05 + (Rx - 0.05) * Math.sin(ps)), y0 - drop * Math.pow(i / 14, 1.3), zc(y0) + 0.0 + Rz * (1 - Math.cos(ps))]); }
      ribs[sx > 0 ? 'l' : 'r'].push(sweep(pts, { r: 0.0125 - 0.0003 * kk, around: 8, seg: 28 }));
      if (kk <= 10) {
        const e = pts[pts.length - 1], tx = kk <= 7 ? sx * 0.032 : sx * (0.06 + 0.012 * (kk - 8)), ty2 = kk <= 7 ? e[1] + 0.005 : e[1] + 0.07 - 0.02 * (kk - 8);
        cart[sx > 0 ? 'l' : 'r'].push(rod([e, [(e[0] + tx) / 2, (e[1] + ty2) / 2 + 0.012, (e[2] + ZST) / 2], [tx, ty2, kk <= 7 ? ZST : ZST - 0.01]], 0.011, 0.01, 12));
      }
    });
  }
  const ribInfo = (kk) => kk <= 7 ? 'True rib: joins the sternum directly through its own costal cartilage.' : kk <= 10 ? 'False rib: its cartilage joins the cartilage of the rib above, not the sternum itself.' : 'Floating rib: short and free at the front, it does not reach the sternum.';
  for (let kk = 1; kk <= 12; kk++) { BP('Rib ' + kk + ' (left)', ribs.l[kk - 1], ribInfo(kk) + ' Part of the rib cage protecting the heart and lungs.', 0.98); BP('Rib ' + kk + ' (right)', ribs.r[kk - 1], ribInfo(kk) + ' Part of the rib cage protecting the heart and lungs.', 0.98); }
  parts.push(part('Costal cartilage (left)', paint(merge(cart.l), () => [0.70, 0.78, 0.80]), { vc: true, rough: 0.5, clearcoat: 0.3 }, { info: 'Flexible cartilage joining the front of the ribs to the sternum. It lets the chest expand when you breathe.' }));
  parts.push(part('Costal cartilage (right)', paint(merge(cart.r), () => [0.70, 0.78, 0.80]), { vc: true, rough: 0.5, clearcoat: 0.3 }, { info: 'Flexible cartilage joining the front of the ribs to the sternum. It lets the chest expand when you breathe.' }));
  BP('Manubrium', xf(blob({ rx: 0.085, ry: 0.065, rz: 0.02, nu: 22, nv: 14 }), { t: [0, 1.20, ZST + 0.0] }), 'Upper part of the sternum. It meets the collarbones and the first pair of ribs.');
  BP('Body of the sternum', xf(blob({ rx: 0.052, ry: 0.145, rz: 0.017, nu: 22, nv: 16 }), { t: [0, 0.99, ZST] }), 'Long flat middle part of the breastbone. The cartilages of ribs 2 to 7 attach along its edges.');
  BP('Xiphoid process', xf(blob({ rx: 0.022, ry: 0.05, rz: 0.012, nu: 14, nv: 10 }), { t: [0, 0.81, ZST - 0.005] }), 'Small pointed tip at the bottom of the sternum. It is cartilage in childhood and slowly turns to bone.');
  // ---- shoulder girdle and arms ----
  const arm = (sx) => {
    const X = (x) => sx * x, out = {};
    out.clav = sweep([[X(0.04), 1.22, 0.18], [X(0.14), 1.25, 0.20], [X(0.27), 1.26, 0.13], [X(0.40), 1.26, 0.02]], { r: t => 0.017 - 0.006 * t, seg: 26, around: 10 });
    const sc = xf(blob({ rx: 0.10, ry: 0.16, rz: 0.016, nu: 24, nv: 18 }), { r: [0, -0.5 * sx, 0], t: [X(0.24), 1.02, -0.15] });
    out.scap = merge([sc, rod([[X(0.15), 1.10, -0.19], [X(0.28), 1.15, -0.11], [X(0.40), 1.25, -0.03]], 0.014, 0.012, 14), ell([X(0.41), 1.26, -0.0], [0.04, 0.02, 0.05]), rod([[X(0.33), 1.17, -0.04], [X(0.36), 1.17, 0.05]], 0.012, 0.01, 8), ell([X(0.38), 1.10, -0.04], [0.025, 0.04, 0.02])]);
    out.hum = merge([shaft([[X(0.43), 1.16, 0.0], [X(0.47), 0.88, 0.005], [X(0.50), 0.62, 0.0]], 0.02, 0.026, 0.026, 30), ell([X(0.42), 1.18, 0.0], [0.045, 0.045, 0.045]), ell([X(0.50), 0.58, 0.0], [0.05, 0.03, 0.035])]);
    out.uln = merge([shaft([[X(0.51), 0.58, -0.02], [X(0.56), 0.28, -0.015], [X(0.60), -0.04, 0.0]], 0.013, 0.02, 0.011, 24), ell([X(0.51), 0.595, -0.03], [0.026, 0.03, 0.03])]);
    out.rad = merge([shaft([[X(0.55), 0.57, 0.015], [X(0.61), 0.28, 0.02], [X(0.66), -0.04, 0.012]], 0.012, 0.013, 0.02, 24)]);
    // hand
    const H = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) H.push(ell([X(0.60 + c * 0.018), -0.06 - r * 0.02, 0.0], [0.011, 0.01, 0.012]));
    const fx = [0.595, 0.62, 0.645, 0.665], fl = [[0.075, 0.045, 0.032], [0.085, 0.05, 0.035], [0.08, 0.048, 0.034], [0.07, 0.04, 0.03]];
    fx.forEach((x0, f) => { let y = -0.11; const sp = (f - 1.5) * 0.004; fl[f].forEach((L, j) => { H.push(rod([[X(x0 + sp * j), y, 0.0], [X(x0 + sp * (j + 1)), y - L * 0.95, 0.0]], j === 0 ? 0.0085 : 0.0075, 0.0065, 6)); y -= L; }); });
    let ty2 = -0.08, tx = 0.685; [0.055, 0.04, 0.032].forEach((L, j) => { H.push(rod([[X(tx), ty2, 0.02], [X(tx + 0.02), ty2 - L, 0.04]], 0.009, 0.007, 6)); tx += 0.02; ty2 -= L; });
    out.hand = merge(H);
    return out;
  };
  [[1, 'left'], [-1, 'right']].forEach(([sx, sd]) => {
    const a = arm(sx);
    BP('Clavicle (' + sd + ' collarbone)', a.clav, 'S-shaped collarbone. It links the sternum to the shoulder blade and braces the shoulder away from the chest.');
    BP('Scapula (' + sd + ' shoulder blade)', a.scap, 'Flat triangular bone on the back of the ribcage. Its socket (glenoid) holds the head of the humerus.', 0.97);
    BP('Humerus (' + sd + ')', a.hum, 'The upper arm bone. Its round head fits into the shoulder socket and its lower end forms the elbow.');
    BP('Ulna (' + sd + ')', a.uln, 'Forearm bone on the little-finger side. Its hook (olecranon) forms the point of the elbow.');
    BP('Radius (' + sd + ')', a.rad, 'Forearm bone on the thumb side. It rotates around the ulna so the palm can turn up and down.');
    BP('Hand bones (' + sd + '): carpals, metacarpals, phalanges', a.hand, '27 bones: 8 wrist bones (carpals), 5 palm bones (metacarpals) and 14 finger bones (phalanges).');
  });
  // ---- legs ----
  const leg = (sx) => {
    const X = (x) => sx * x, out = {};
    out.fem = merge([shaft([[X(0.25), 0.04, 0.0], [X(0.225), -0.35, 0.025], [X(0.195), -0.65, 0.025], [X(0.175), -0.88, 0.0]], 0.032, 0.04, 0.05, 40), ell([X(0.20), 0.10, 0.0], [0.05, 0.05, 0.05]), rod([[X(0.205), 0.095, 0.0], [X(0.235), 0.05, -0.005]], 0.026, 0.03, 8), ell([X(0.27), 0.03, -0.01], [0.04, 0.05, 0.04]), ell([X(0.15), -0.93, -0.015], [0.04, 0.045, 0.05]), ell([X(0.21), -0.93, -0.015], [0.04, 0.045, 0.05])]);
    out.pat = ell([X(0.18), -0.95, 0.065], [0.035, 0.042, 0.016]);
    out.tib = merge([shaft([[X(0.175), -0.98, 0.0], [X(0.172), -1.35, 0.005], [X(0.165), -1.78, 0.0]], 0.026, 0.05, 0.03, 40), ell([X(0.14), -1.80, 0.0], [0.022, 0.03, 0.025])]);
    out.fib = merge([shaft([[X(0.235), -1.00, -0.012], [X(0.225), -1.40, -0.012], [X(0.21), -1.80, -0.012]], 0.0115, 0.017, 0.018, 30)]);
    const F = [ell([X(0.165), -1.91, -0.075], [0.04, 0.035, 0.06]), ell([X(0.165), -1.85, -0.005], [0.04, 0.03, 0.04]), ell([X(0.165), -1.935, 0.075], [0.05, 0.025, 0.04])];
    for (let m = 0; m < 5; m++) { const x0 = 0.135 + m * 0.027, len2 = 0.1 - 0.008 * (m === 0 ? -1 : m), y0 = -1.94; F.push(rod([[X(x0), y0, 0.07], [X(x0 + (m - 1) * 0.004), -1.97, 0.07 + len2]], 0.009, 0.0075, 6)); const z1 = 0.07 + len2; F.push(rod([[X(x0 + (m - 1) * 0.004), -1.975, z1], [X(x0 + (m - 1) * 0.006), -1.98, z1 + (m === 0 ? 0.05 : 0.03)]], 0.008, 0.006, 4)); }
    out.foot = merge(F);
    return out;
  };
  [[1, 'left'], [-1, 'right']].forEach(([sx, sd]) => {
    const l = leg(sx);
    BP('Femur (' + sd + ' thigh bone)', l.fem, 'The longest, heaviest and strongest bone of the body. Its ball-shaped head fits into the hip socket.');
    BP('Patella (' + sd + ' kneecap)', l.pat, 'A small triangular bone embedded in the thigh tendon. It protects the knee and improves the pull of the thigh muscles.');
    BP('Tibia (' + sd + ' shinbone)', l.tib, 'The thick shin bone that carries your body weight from the knee to the ankle.');
    BP('Fibula (' + sd + ')', l.fib, 'The thin bone beside the tibia. It does not carry much weight but stabilises the ankle and anchors muscles.');
    BP('Foot bones (' + sd + '): tarsals, metatarsals, phalanges', l.foot, '26 bones: 7 ankle bones (tarsals, including the heel bone calcaneus), 5 metatarsals and 14 toe bones (phalanges).');
  });
  return fit(parts, 4.0);
}
