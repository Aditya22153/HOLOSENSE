// =====================================================================================
// HOLOSENSE chemistry and biology models: VSEPR shapes, crystal lattices + carbon allotropes,
// DNA double helix with replication fork, nephron + alveoli.
// =====================================================================================
import { S, P, MAT, WET, mix3, flat, boxMesh, sphere, cyl, cone, ring, arrow, merged, moveParts, EL, fit, tint, capShell, orient, PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, xf, merge, circlePts, gridMesh, rng } from './kit.js';

const unit = (v) => norm(v);

// ===================================== VSEPR =====================================
const T4 = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(unit);
const plane = (n, a0) => { const o = []; for (let k = 0; k < n; k++) { const a = (a0 || 0) + k * TAU / n; o.push([Math.cos(a), 0, Math.sin(a)]); } return o; };
const OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const nh3 = [90, 210, 330].map(p => { const a = p * PI / 180, b = 68 * PI / 180; return [Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a)]; });
const bentSO2 = [[Math.sin(59.5 * PI / 180), -Math.cos(59.5 * PI / 180), 0], [-Math.sin(59.5 * PI / 180), -Math.cos(59.5 * PI / 180), 0]];
const wat = [[Math.sin(52.25 * PI / 180), -Math.cos(52.25 * PI / 180), 0], [-Math.sin(52.25 * PI / 180), -Math.cos(52.25 * PI / 180), 0]];
const MOLS = [
  { f: 'CO₂', n: 'carbon dioxide', c: 'C', l: 'O', b: [[1, 0, 0], [-1, 0, 0]], lp: [], shape: 'Linear', ang: '180°', axe: 'AX₂', info: 'Two bonding pairs and no lone pairs on carbon. They stay as far apart as possible, giving a straight molecule.', dbl: true },
  { f: 'BF₃', n: 'boron trifluoride', c: 'B', l: 'F', b: plane(3), lp: [], shape: 'Trigonal planar', ang: '120°', axe: 'AX₃', info: 'Three bonding pairs, no lone pairs. The three fluorines lie in one plane, 120° apart.' },
  { f: 'SO₂', n: 'sulphur dioxide', c: 'S', l: 'O', b: bentSO2, lp: [[0, 1, 0]], shape: 'Bent (V-shaped)', ang: '119°', axe: 'AX₂E', info: 'Two bonds and one lone pair. The lone pair pushes the bonds closer together than 120°.', dbl: true },
  { f: 'CH₄', n: 'methane', c: 'C', l: 'H', b: T4, lp: [], shape: 'Tetrahedral', ang: '109.5°', axe: 'AX₄', info: 'Four bonding pairs, no lone pairs, pointing to the corners of a tetrahedron.' },
  { f: 'NH₃', n: 'ammonia', c: 'N', l: 'H', b: nh3, lp: [[0, 1, 0]], shape: 'Trigonal pyramidal', ang: '107°', axe: 'AX₃E', info: 'Three bonds and one lone pair. The lone pair repels the bonds, squeezing the angle below 109.5°.' },
  { f: 'H₂O', n: 'water', c: 'O', l: 'H', b: wat, lp: [[0, 0.55, 0.83], [0, 0.55, -0.83]].map(unit), shape: 'Bent (V-shaped)', ang: '104.5°', axe: 'AX₂E₂', info: 'Two bonds and two lone pairs. Lone pairs repel more strongly than bonds, so the angle shrinks to 104.5°.' },
  { f: 'PCl₅', n: 'phosphorus pentachloride', c: 'P', l: 'Cl', b: [[0, 1, 0], [0, -1, 0]].concat(plane(3)), lp: [], shape: 'Trigonal bipyramidal', ang: '90° and 120°', axe: 'AX₅', info: 'Five bonding pairs. Three lie in a plane (120°) and two are above and below (90°).' },
  { f: 'SF₄', n: 'sulphur tetrafluoride', c: 'S', l: 'F', b: [[0, 1, 0], [0, -1, 0], [Math.cos(2.094), 0, Math.sin(2.094)], [Math.cos(2.094), 0, -Math.sin(2.094)]], lp: [[1, 0, 0]], shape: 'See-saw', ang: '~90° and ~120°', axe: 'AX₄E', info: 'Five electron pairs, one of them a lone pair, which sits in the plane where it has the most room.' },
  { f: 'ClF₃', n: 'chlorine trifluoride', c: 'Cl', l: 'F', b: [[0, 1, 0], [0, -1, 0], [1, 0, 0]], lp: [[Math.cos(2.094), 0, Math.sin(2.094)], [Math.cos(2.094), 0, -Math.sin(2.094)]], shape: 'T-shaped', ang: '~90°', axe: 'AX₃E₂', info: 'Three bonds and two lone pairs. The lone pairs take two of the three plane positions, leaving a T shape.' },
  { f: 'SF₆', n: 'sulphur hexafluoride', c: 'S', l: 'F', b: OCT, lp: [], shape: 'Octahedral', ang: '90°', axe: 'AX₆', info: 'Six bonding pairs pointing to the corners of an octahedron, all angles 90°.' },
  { f: 'BrF₅', n: 'bromine pentafluoride', c: 'Br', l: 'F', b: [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], lp: [[0, -1, 0]], shape: 'Square pyramidal', ang: '~90°', axe: 'AX₅E', info: 'Five bonds and one lone pair on an octahedral arrangement.' },
  { f: 'XeF₄', n: 'xenon tetrafluoride', c: 'Xe', l: 'F', b: [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], lp: [[0, 1, 0], [0, -1, 0]], shape: 'Square planar', ang: '90°', axe: 'AX₄E₂', info: 'Four bonds and two lone pairs on an octahedral arrangement. The two lone pairs sit opposite each other, above and below the plane.' }
];
export function vseprParts() {
  const parts = [], BL = 1.0;
  MOLS.forEach((m, i) => {
    const col = i % 4, row = Math.floor(i / 4), C = [(col - 1.5) * 3.4, (1 - row) * 3.3, 0];
    const rc = m.l === 'H' ? 0.17 : 0.24, rcen = m.c === 'H' ? 0.17 : 0.34;
    const tag = m.f + ' (' + m.n + ')';
    const head = m.shape + ', ' + m.ang + ' (' + m.axe + '). ';
    parts.push(P(tag + ': central atom ' + m.c, flat(sphere(C, rcen, 26, 18), EL[m.c] || [0.6, 0.6, 0.6]), MAT.ball, head + m.info));
    const lig = [], bonds = [];
    m.b.forEach(d => {
      const dd = norm(d), p = add(C, mul(dd, BL));
      lig.push(sphere(p, rc, 22, 16));
      if (m.dbl) { const side = norm(cross(dd, [0, 0, 1])), off = mul(side, 0.055); bonds.push(cyl(add(C, off), add(p, off), 0.03, 10), cyl(sub(C, off), sub(p, off), 0.03, 10)); }
      else bonds.push(cyl(C, p, 0.045, 10));
    });
    parts.push(P(tag + ': ' + m.l + ' atoms (' + m.b.length + ')', flat(merge(lig), EL[m.l] || [0.6, 0.6, 0.6]), MAT.ball, head + 'The ' + m.b.length + ' ' + m.l + ' atoms are bonded to the central ' + m.c + ' atom.'));
    parts.push(P(tag + ': bonds', flat(merge(bonds), [0.78, 0.8, 0.84]), MAT.metal, 'Covalent bonds (shared electron pairs) joining the central atom to its neighbours.' + (m.dbl ? ' The two sticks of each bond show a double bond.' : '')));
    if (m.lp.length) {
      const lobes = m.lp.map(d => { const dd = norm(d), a = add(C, mul(dd, 0.1)), b = add(C, mul(dd, 1.0)); return sweep([a, add(a, mul(sub(b, a), 0.5)), b], { r: t => 0.3 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8) + 0.01, seg: 10, around: 18 }); });
      parts.push(P(tag + ': lone pair' + (m.lp.length > 1 ? 's (' + m.lp.length + ')' : ''), flat(merge(lobes), [1.0, 0.9, 0.3]), Object.assign({}, MAT.ball, { opacity: 0.55 }), 'A lone pair is a pair of electrons on the central atom that is not shared in a bond. It takes up more room than a bonding pair and pushes the bonds away. ' + head));
    }
  });
  return fit(parts, 8.0);
}

// ===================================== crystal lattices + carbon allotropes =====================================
const CELL = (c, a, nm, info) => { const e = []; const p = (i, j, k) => [c[0] + i * a, c[1] + j * a, c[2] + k * a]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { e.push(cyl(p(0, i, j), p(1, i, j), 0.012, 6), cyl(p(i, 0, j), p(i, 1, j), 0.012, 6), cyl(p(i, j, 0), p(i, j, 1), 0.012, 6)); } return P(nm, flat(merge(e), [1, 0.85, 0.3]), MAT.glowing([0.5, 0.4, 0.1], 0.8), info); };
function bondsByDistance(atoms, d, tol, r) { const out = []; for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) { const dd = len(sub(atoms[i], atoms[j])); if (Math.abs(dd - d) < tol) out.push(cyl(atoms[i], atoms[j], r, 8)); } return out; }
function c60() {
  const phi = (1 + Math.sqrt(5)) / 2, pts = [], seen = new Set();
  const perm = (a, b, c) => [[a, b, c], [b, c, a], [c, a, b]];
  const base = [[0, 1, 3 * phi], [1, 2 + phi, 2 * phi], [phi, 2, 2 * phi + 1]];
  base.forEach(b => perm(b[0], b[1], b[2]).forEach(q => { const sg = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]]; sg.forEach(s => { const v = [q[0] * s[0], q[1] * s[1], q[2] * s[2]], key = v.map(x => x.toFixed(3)).join(','); if (!seen.has(key)) { seen.add(key); pts.push(v); } }); }));
  return pts; // 60 vertices, edge length 2
}
function sheetAtoms(nx, ny, a) { const o = [], dx = Math.sqrt(3) * a, dy = 3 * a; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x0 = i * dx, y0 = j * dy; [[0, 0], [dx / 2, a / 2], [dx / 2, 1.5 * a], [0, 2 * a]].forEach(q => o.push([x0 + q[0], y0 + q[1]])); } return o; }
export function latticeParts() {
  const parts = [], POS = { nacl: [-4.2, 1.9, 0], cu: [0, 1.9, 0], dia: [4.2, 1.9, 0], gra: [-4.2, -1.9, 0], c60: [0, -1.9, 0], nt: [4.2, -1.9, 0] };
  // --- NaCl ---
  { const c = POS.nacl, s = 0.42, na = [], cl = [], bd = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { const p = [c[0] + (i - 1.5) * s, c[1] + (j - 1.5) * s, c[2] + (k - 1.5) * s]; ((i + j + k) % 2 ? cl : na).push(p); if (i < 3) bd.push(cyl(p, [p[0] + s, p[1], p[2]], 0.012, 6)); if (j < 3) bd.push(cyl(p, [p[0], p[1] + s, p[2]], 0.012, 6)); if (k < 3) bd.push(cyl(p, [p[0], p[1], p[2] + s], 0.012, 6)); }
    parts.push(P('Sodium chloride: sodium ions (Na⁺)', flat(merge(na.map(p => sphere(p, 0.085, 14, 10))), EL.Na), MAT.ball, 'Rock salt lattice. The small Na⁺ ions sit between Cl⁻ ions. Each ion has 6 neighbours of the opposite charge.'));
    parts.push(P('Sodium chloride: chloride ions (Cl⁻)', flat(merge(cl.map(p => sphere(p, 0.14, 14, 10))), EL.Cl), MAT.ball, 'The larger Cl⁻ ions. The lattice is a cube-shaped arrangement held together by strong electrostatic attraction (ionic bonds).'));
    parts.push(P('Sodium chloride: ionic bonds', flat(merge(bd), [0.85, 0.87, 0.9]), MAT.metal, 'Lines joining neighbouring ions of opposite charge. This is why salt crystals are hard, brittle and have high melting points.'));
  }
  // --- copper FCC ---
  { const c = POS.cu, a = 0.7, o = [-a, -a, -a], at = [], seen = new Set(), add1 = (x, y, z) => { const k = [x, y, z].map(q => q.toFixed(2)).join(','); if (!seen.has(k)) { seen.add(k); at.push([c[0] + x * a + o[0] * 0.5 * 2, c[1] + y * a + o[1] * 0.5 * 2, c[2] + z * a + o[2] * 0.5 * 2]); } };
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) for (let k = 0; k <= 2; k++) { add1(i, j, k); if (i < 2 && j < 2) add1(i + 0.5, j + 0.5, k); if (i < 2 && k < 2) add1(i + 0.5, j, k + 0.5); if (j < 2 && k < 2) add1(i, j + 0.5, k + 0.5); }
    parts.push(P('Copper: atoms (face-centred cubic)', flat(merge(at.map(p => sphere(p, 0.115, 14, 10))), EL.Cu), MAT.copper, 'Metals like copper pack atoms in a face-centred cubic (FCC) lattice: an atom at each corner and in the middle of each face. Each atom touches 12 others and the packing is 74% full.'));
    parts.push(CELL([c[0] + o[0], c[1] + o[1], c[2] + o[2]], a, 'Copper: one unit cell', 'The smallest repeating block (unit cell) of the lattice. It contains the equivalent of 4 atoms.'));
  }
  // --- diamond ---
  { const c = POS.dia, a = 0.78, at = [], seen = new Set(), off = a * 1.0;
    const addD = (x, y, z) => { if (x > 2.001 || y > 2.001 || z > 2.001) return; const k = [x, y, z].map(q => q.toFixed(2)).join(','); if (!seen.has(k)) { seen.add(k); at.push([c[0] + (x - 1) * a, c[1] + (y - 1) * a, c[2] + (z - 1) * a]); } };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]].forEach(f => { addD(i + f[0], j + f[1], k + f[2]); addD(i + f[0] + .25, j + f[1] + .25, k + f[2] + .25); });
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { addD(i, j, 2); addD(i, 2, j); addD(2, i, j); }
    parts.push(P('Diamond: carbon atoms', flat(merge(at.map(p => sphere(p, 0.07, 12, 8))), [0.82, 0.92, 1.0]), Object.assign({}, MAT.ball, { rough: 0.05, clearcoat: 1 }), 'Diamond: every carbon atom is bonded to 4 others in a tetrahedral network, so it is the hardest natural material and does not conduct electricity.'));
    parts.push(P('Diamond: C–C bonds', flat(merge(bondsByDistance(at, a * Math.sqrt(3) / 4, 0.02, 0.022)), [0.55, 0.65, 0.78]), MAT.metal, 'Strong single covalent bonds at 109.5° to each other. All outer electrons are used in bonds, so none are free to carry current.'));
  }
  // --- graphite ---
  { const c = POS.gra, a = 0.2, nx = 5, ny = 3, sh = sheetAtoms(nx, ny, a), W = nx * Math.sqrt(3) * a, H = ny * 3 * a, atL = [[], [], []], bdL = [[], [], []];
    for (let L = 0; L < 3; L++) { const sx = (L % 2) * a * 0.87, sy = (L % 2) * a * 0.5; atL[L] = sh.map(q => [c[0] + q[0] + sx - W / 2, c[1] + (L - 1) * 0.42, c[2] + q[1] + sy - H / 2]); bdL[L] = bondsByDistance(atL[L], a, 0.01, 0.012); }
    parts.push(P('Graphite: carbon atoms', flat(merge([].concat(...atL.map(l => l.map(p => sphere(p, 0.04, 10, 8))))), [0.25, 0.26, 0.3]), MAT.ball, 'Graphite: carbon atoms arranged in flat sheets of hexagons. Each atom bonds to 3 others and has one free electron, so graphite conducts electricity.'));
    parts.push(P('Graphite: bonds within the layers', flat(merge([].concat(...bdL)), [0.5, 0.52, 0.58]), MAT.metal, 'Strong covalent bonds inside each layer. The layers themselves are held only by weak forces, so they slide over each other and graphite feels slippery (pencil lead, lubricant).'));
    const gap = []; for (let L = 0; L < 2; L++) atL[L].forEach((p, i) => { if (i % 6 === 0) gap.push(cyl(p, atL[L + 1][i], 0.004, 5)); });
    parts.push(P('Graphite: weak forces between layers', flat(merge(gap), [0.6, 0.85, 1.0]), Object.assign({}, MAT.glowing([0.2, 0.4, 0.6], 0.6), { opacity: 0.5 }), 'Weak van der Waals forces hold the layers about 0.34 nm apart.'));
  }
  // --- C60 ---
  { const c = POS.c60, v = c60(), k = 0.115, at = v.map(q => [c[0] + q[0] * k, c[1] + q[1] * k, c[2] + q[2] * k]);
    parts.push(P('Buckminsterfullerene C₆₀: carbon atoms', flat(merge(at.map(p => sphere(p, 0.055, 12, 8))), [0.2, 0.22, 0.28]), MAT.ball, 'A hollow ball of 60 carbon atoms shaped like a football (truncated icosahedron) with 12 pentagons and 20 hexagons. Discovered in 1985 and named after Buckminster Fuller.'));
    parts.push(P('Buckminsterfullerene C₆₀: bonds', flat(merge(bondsByDistance(at, 2 * k, 0.02, 0.018)), [0.7, 0.72, 0.78]), MAT.metal, 'Each carbon bonds to 3 others. Fullerenes can trap other atoms and are studied for drug delivery and solar cells.'));
  }
  // --- nanotube ---
  { const c = POS.nt, a = 0.13, n = 9, nr = 11, dx = Math.sqrt(3) * a, R = n * dx / TAU, at = [];
    for (let j = 0; j < nr; j++) for (let i = 0; i < n; i++) [[0, 0], [dx / 2, a / 2], [dx / 2, 1.5 * a], [0, 2 * a]].forEach(q => { const ang = (i * dx + q[0]) / R, y = j * 3 * a + q[1]; at.push([c[0] + R * Math.cos(ang), c[1] + y - nr * 1.5 * a, c[2] + R * Math.sin(ang)]); });
    const rot = (p) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2]; const ca = Math.cos(0.5), sa = Math.sin(0.5); return [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca, z]; };
    const at2 = at.map(rot);
    parts.push(P('Carbon nanotube: carbon atoms', flat(merge(at2.map(p => sphere(p, 0.03, 8, 6))), [0.25, 0.27, 0.32]), MAT.ball, 'A graphene sheet rolled into a tube about 1 nm wide. Carbon nanotubes are about 100 times stronger than steel at one-sixth of the weight and conduct heat and electricity very well.'));
    parts.push(P('Carbon nanotube: bonds', flat(merge(bondsByDistance(at2, a, 0.012, 0.01)), [0.6, 0.62, 0.7]), MAT.metal, 'The hexagon network of C–C bonds wraps around the tube.'));
  }
  return fit(parts, 8.4);
}

// ===================================== DNA double helix + replication fork =====================================
export function dnaParts() {
  const parts = [], R = 0.4, D = 0.17, PITCH = 10 * D, W = TAU / PITCH, OFF = 2.3, N1 = 20, N2 = 18;
  const bez = (p0, p1, p2, t) => add(add(mul(p0, (1 - t) * (1 - t)), mul(p1, 2 * (1 - t) * t)), mul(p2, t * t));
  // axes: parent (vertical), left and right daughters (curving apart)
  const mkAxis = (pts, n) => { const out = [], N = []; for (let k = 0; k <= n; k++) out.push(pts(k / n)); const T = out.map((p, k) => norm(sub(out[Math.min(n, k + 1)], out[Math.max(0, k - 1)]))); let nn = norm(cross(T[0], [0, 0, 1])); if (len(nn) < 0.1) nn = [1, 0, 0]; N.push(nn); for (let k = 1; k <= n; k++) { const q = N[k - 1]; N.push(norm(sub(q, mul(T[k], dot(q, T[k]))))); } const B = T.map((t, k) => cross(t, N[k])); const cum = [0]; for (let k = 1; k <= n; k++) cum.push(cum[k - 1] + len(sub(out[k], out[k - 1]))); return { P: out, T: T, N: N, B: B, L: cum[n], at(s) { const f = clamp(s / cum[n], 0, 1) * n, k = Math.min(n - 1, Math.floor(f)), u = f - k; return { c: add(mul(out[k], 1 - u), mul(out[k + 1], u)), N: norm(add(mul(N[k], 1 - u), mul(N[k + 1], u))), B: norm(add(mul(B[k], 1 - u), mul(B[k + 1], u))), T: norm(add(mul(T[k], 1 - u), mul(T[k + 1], u))) }; } }; };
  const parent = mkAxis(t => [0, -N1 * D * (1 - t), 0], 40);
  const dL = N2 * D, left = mkAxis(t => bez([0, 0, 0], [-0.25, dL * 0.45, 0], [-1.35, dL * 0.95, 0], t), 60), right = mkAxis(t => bez([0, 0, 0], [0.25, dL * 0.45, 0], [1.35, dL * 0.95, 0], t), 60);
  // helical positions of strand A / B at distance s along an axis (phase continues through the fork)
  const strand = (ax, s, which, s0) => { const f = ax.at(s), th = (s + s0) * W + (which ? OFF : 0); return add(f.c, add(mul(f.N, R * Math.cos(th)), mul(f.B, R * Math.sin(th)))); };
  const rnd = rng(21), seq = []; for (let i = 0; i < N1 + N2; i++) seq.push(rnd() < 0.5 ? 'AT' : 'GC'); const flip = []; for (let i = 0; i < N1 + N2; i++) flip.push(rnd() < 0.5);
  const COL = { A: [0.3, 0.85, 0.35], T: [0.95, 0.35, 0.3], G: [0.98, 0.82, 0.2], C: [0.25, 0.55, 0.95] };
  const baseOf = (i, which) => { const pair = seq[i], a = flip[i] ? 1 : 0; return pair[which ? 1 - a : a]; };
  const bb = { A: [], B: [], An: [], Bn: [] }, rungs = { AT: [], GC: [] }, stubs = [], hb = [], phos = { old: [], neu: [] }, prim = [];
  const sampleStrand = (ax, sA, sB, which, s0, step) => { const o = []; for (let s = sA; s <= sB + 1e-6; s += step) o.push(strand(ax, s, which, s0)); return o; };
  const rung = (ax, s, s0, i, paired) => {
    const a = strand(ax, s, 0, s0), b = strand(ax, s, 1, s0), mid = mul(add(a, b), 0.5), ba = baseOf(i, 0), bbz = baseOf(i, 1);
    const key = seq[i];
    const g = rungs[key];
    g.push([cyl(a, mid, 0.022, 6), COL[ba]]);
    if (paired) { g.push([cyl(mid, b, 0.022, 6), COL[bbz]]); const n = key === 'AT' ? 2 : 3; for (let q = 0; q < n; q++) { const t = 0.5 + (q - (n - 1) / 2) * 0.12; hb.push(sphere(add(mul(a, 1 - t), mul(b, t)), 0.012, 6, 4)); } }
    return [a, b];
  };
  // ---- parent duplex ----
  const parentPts = [[], []];
  for (let i = 0; i < N1; i++) { const s = (i + 0.5) * D, ab = rung(parent, s, 0, i, true); parentPts[0].push(ab[0]); parentPts[1].push(ab[1]); phos.old.push(sphere(ab[0], 0.05, 8, 6), sphere(ab[1], 0.05, 8, 6)); }
  const sP0 = N1 * D;                                                       // phase offset for daughters
  bb.A.push(sampleStrand(parent, 0.02, parent.L - 0.02, 0, 0, D / 3)); bb.B.push(sampleStrand(parent, 0.02, parent.L - 0.02, 1, 0, D / 3));
  // ---- left daughter: template = strand A (old), new = strand B' (leading) ----
  // ---- right daughter: template = strand B (old), new = strand A' (lagging, Okazaki fragments) ----
  const LG = 3, segsR = [[6, 10, true], [12, N2 - 1, false]];
  const sStart = 0.0;
  bb.A.push(sampleStrand(left, 0.0, left.L, 0, sP0, D / 3)); bb.B.push(sampleStrand(right, 0.0, right.L, 1, sP0, D / 3));
  const newL = sampleStrand(left, (LG + 0.5) * D - D / 2, left.L, 1, sP0, D / 3), newR1 = sampleStrand(right, 6 * D, 10.9 * D, 0, sP0, D / 3), newR2 = sampleStrand(right, 12 * D, right.L, 0, sP0, D / 3);
  for (let j = 0; j < N2; j++) {
    const s = (j + 0.5) * D, i = N1 + j;
    // left daughter
    const lp = left.at(s); const aL = strand(left, s, 0, sP0), bL = strand(left, s, 1, sP0);
    if (j >= LG) { rung(left, s, sP0, i, true); phos.neu.push(sphere(bL, 0.05, 8, 6)); } else { const mid = mul(add(aL, bL), 0.5); rungs[seq[i]].push([cyl(aL, add(aL, mul(sub(bL, aL), 0.35)), 0.022, 6), COL[baseOf(i, 0)]]); }
    phos.old.push(sphere(aL, 0.05, 8, 6));
    // right daughter (template = strand B, new = strand A')
    const aR = strand(right, s, 0, sP0), bR = strand(right, s, 1, sP0);
    const paired = (j >= 6 && j <= 10) || j >= 12;
    if (paired) { const mid = mul(add(aR, bR), 0.5), ba = baseOf(i, 0), bbz = baseOf(i, 1), key = seq[i]; rungs[key].push([cyl(bR, mid, 0.022, 6), COL[bbz]], [cyl(mid, aR, 0.022, 6), COL[ba]]); const n = key === 'AT' ? 2 : 3; for (let q = 0; q < n; q++) { const t = 0.5 + (q - (n - 1) / 2) * 0.12; hb.push(sphere(add(mul(bR, 1 - t), mul(aR, t)), 0.012, 6, 4)); } phos.neu.push(sphere(aR, 0.05, 8, 6)); if (j <= 7 && j >= 6) prim.push(sphere(aR, 0.062, 8, 6)); }
    else rungs[seq[i]].push([cyl(bR, add(bR, mul(sub(aR, bR), 0.35)), 0.022, 6), COL[baseOf(i, 1)]]);
    phos.old.push(sphere(bR, 0.05, 8, 6));
  }
  const tube = (pts, r, col, nm, info, mat) => parts.push(P(nm, flat(sweep(pts, { r: () => r, seg: pts.length * 2, around: 8 }), col), mat || MAT.plastic, info));
  tube(bb.A[0], 0.034, [0.2, 0.4, 0.95], 'Parental strand 1 (parent duplex)', 'One of the two original (parental) strands of the DNA double helix. The backbone is made of alternating sugar and phosphate groups. This strand is blue throughout.');
  tube(bb.B[0], 0.034, [0.95, 0.25, 0.25], 'Parental strand 2 (parent duplex)', 'The other original strand. The two strands run in opposite directions (antiparallel): one runs 5′ to 3′, the other 3′ to 5′.');
  tube(bb.A[1], 0.034, [0.2, 0.4, 0.95], 'Template strand 1 (leading-strand template)', 'Parental strand 1 now acts as the template for the leading strand. It is read 3′ to 5′ so the new strand can be made continuously towards the fork.');
  tube(bb.B[1], 0.034, [0.95, 0.25, 0.25], 'Template strand 2 (lagging-strand template)', 'Parental strand 2 is the template for the lagging strand. It is read away from the fork, so DNA is made in short pieces.');
  tube(newL, 0.034, [0.35, 0.95, 0.5], 'New leading strand', 'Newly made DNA that is built continuously by DNA polymerase in the 5′ to 3′ direction, following the helicase.');
  tube(newR1, 0.034, [1.0, 0.65, 0.2], 'New lagging strand: Okazaki fragment 2', 'The newest Okazaki fragment, still being extended by DNA polymerase. The first part is an RNA primer. Fragments are about 1000-2000 bases long in bacteria and about 100-200 in humans.');
  tube(newR2, 0.034, [1.0, 0.8, 0.3], 'New lagging strand: Okazaki fragment 1', 'An older Okazaki fragment. DNA ligase will seal the nick between this fragment and the next.');
  const grp = (list, nm, info) => { const m = merge(list.map(q => paint(q[0], () => q[1]))); parts.push(P(nm, m, MAT.plastic, info)); };
  grp(rungs.AT, 'Adenine–thymine base pairs (A–T)', 'Adenine (green) always pairs with thymine (red) through 2 hydrogen bonds.');
  grp(rungs.GC, 'Guanine–cytosine base pairs (G–C)', 'Guanine (yellow) always pairs with cytosine (blue) through 3 hydrogen bonds, which makes G–C rich DNA more stable.');
  parts.push(P('Hydrogen bonds', flat(merge(hb), [1, 1, 1]), MAT.glowing([0.5, 0.5, 0.5], 0.6), 'Weak bonds between the paired bases. They hold the two strands together but are easy to break one by one when the helicase opens the helix.'));
  parts.push(P('Phosphate groups (old strands)', flat(merge(phos.old), [0.95, 0.6, 0.2]), MAT.ball, 'Phosphate groups in the sugar-phosphate backbone of the parental strands.'));
  parts.push(P('Phosphate groups (new strands)', flat(merge(phos.neu), [0.98, 0.85, 0.35]), MAT.ball, 'Phosphate groups in the backbone of the newly made strands.'));
  parts.push(P('RNA primers', flat(merge(prim), [1.0, 0.45, 0.1]), MAT.ball, 'Short pieces of RNA laid down by primase. DNA polymerase can only add nucleotides to an existing 3′ end, so it needs a primer to start.'));
  // ---- enzymes ----
  const F0 = [0, 0, 0];
  const helic = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; helic.push(sphere([0.58 * Math.cos(a), -0.08, 0.58 * Math.sin(a)], 0.14, 14, 10)); } helic.push(ring([0, -0.08, 0], [0, 1, 0], 0.58, 0.05, 36));
  parts.push(P('Helicase', flat(merge(helic), [0.65, 0.4, 0.9]), MAT.ball, 'A ring-shaped enzyme (hexamer) that unwinds the double helix at the replication fork, using ATP to break the hydrogen bonds between the base pairs.'));
  const lAt = left.at((LG + 1.2) * D), rAt = right.at(10.5 * D), rAt2 = right.at(5.5 * D);
  const blobAt = (c, rx, ry, rz) => blob({ c: c, rx: rx, ry: ry, rz: rz, nu: 24, nv: 16, f: (x, y, z) => 1 + 0.08 * Math.sin(x * 5 + y * 4) });
  parts.push(P('DNA polymerase III (leading strand)', flat(blobAt(add(lAt.c, [-0.4, 0.02, 0.28]), 0.3, 0.22, 0.2), [0.2, 0.75, 0.75]), MAT.ball, 'The main replication enzyme. It reads the template and adds matching nucleotides to the new strand at about 1000 bases per second in bacteria.'));
  parts.push(P('Sliding clamp (leading strand)', flat(ring(lAt.c, lAt.T, 0.52, 0.045, 30), [0.95, 0.9, 0.3]), MAT.ball, 'A ring that encircles the DNA and holds the polymerase on, so it can copy long stretches without falling off.'));
  parts.push(P('DNA polymerase III (lagging strand)', flat(blobAt(add(rAt.c, [0.4, 0.02, 0.28]), 0.3, 0.22, 0.2), [0.2, 0.75, 0.75]), MAT.ball, 'A second polymerase copies the lagging strand, one Okazaki fragment at a time, working away from the fork.'));
  parts.push(P('Primase', flat(blobAt(add(rAt2.c, [0.34, 0, 0.25]), 0.17, 0.14, 0.14), [0.95, 0.5, 0.15]), MAT.ball, 'Makes the short RNA primer that every new Okazaki fragment starts from.'));
  const ssb = []; [0.7, 1.7, 2.7, 3.7].forEach(q => { const p = strand(right, q * D, 1, sP0); ssb.push(sphere(add(p, [0.1, 0, 0.1]), 0.09, 10, 8)); });
  parts.push(P('Single-strand binding proteins', flat(merge(ssb), [0.4, 0.8, 1.0]), MAT.ball, 'Coat the exposed single strand so that it cannot snap back together or be damaged.'));
  const nickAt = right.at(11.5 * D);
  parts.push(P('DNA ligase', flat(merge([ring(nickAt.c, nickAt.T, 0.5, 0.06, 30)]), [0.95, 0.4, 0.6]), MAT.ball, 'Joins the gap (nick) between two Okazaki fragments to make one continuous strand.'));
  return fit(parts, 6.0);
}

// ===================================== nephron + alveoli =====================================
export function nephronParts() {
  const parts = [], rnd = rng(17);
  const wig = (a, b, n, ax, ay, az, k) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(a[0], b[0], t) + ax * Math.sin(t * TAU * k), lerp(a[1], b[1], t) + ay * Math.sin(t * TAU * k + 1.2), lerp(a[2], b[2], t) + az * Math.cos(t * TAU * k)]); } return p; };
  const tubeP = (pts, r, col, nm, info, mat, extra) => { const m = sweep(pts, { r: typeof r === 'function' ? r : (() => r), seg: pts.length * 3, around: 14 }); parts.push(P(nm, paint(m, tint(col, 0.07, 10)), mat || Object.assign({ vc: true }, WET), info, extra)); return m; };
  const helixAround = (path, r, turns, n) => { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, f = t * (path.length - 1), k = Math.min(path.length - 2, Math.floor(f)), u = f - k, c = add(mul(path[k], 1 - u), mul(path[k + 1], u)), a = t * turns * TAU; out.push([c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)]); } return out; };
  // ---- kidney tissue slabs (translucent backdrop) ----
  parts.push(P('Renal cortex', flat(boxMesh([-0.2, 1.1, -0.5], [1.7, 0.8, 0.03]), [0.8, 0.28, 0.22]), Object.assign({}, MAT.matte, { opacity: 0.42 }), 'The outer layer of the kidney. Glomeruli, proximal and distal tubules are found here.', { fixed: true }));
  parts.push(P('Renal medulla', flat(boxMesh([-0.2, -1.0, -0.5], [1.7, 1.3, 0.03]), [0.65, 0.3, 0.3]), Object.assign({}, MAT.matte, { opacity: 0.42 }), 'The inner part of the kidney. The loops of Henle and collecting ducts run down through it and make the tissue salty so water can be reclaimed.', { fixed: true }));
  // ---- glomerulus and Bowman's capsule ----
  const G = [-1.0, 1.35, 0];
  parts.push(P('Bowman’s capsule', paint(sphere(G, 0.36, 32, 22), () => [0.95, 0.75, 0.7]), Object.assign({}, MAT.glass, { opacity: 0.38 }), 'Cup-shaped capsule around the glomerulus. It collects the fluid (filtrate) that is squeezed out of the blood.'));
  const loops = []; for (let k = 0; k < 10; k++) { const pts = []; for (let q = 0; q < 7; q++) { const a = rnd() * TAU, b = Math.acos(2 * rnd() - 1), r = 0.12 + 0.1 * rnd(); pts.push([G[0] + r * Math.sin(b) * Math.cos(a), G[1] + r * Math.cos(b), G[2] + r * Math.sin(b) * Math.sin(a)]); } loops.push(sweep(pts, { r: 0.028, seg: 24, around: 8 })); }
  parts.push(P('Glomerulus (capillary tuft)', paint(merge(loops), () => [0.85, 0.1, 0.12]), Object.assign({ vc: true }, WET), 'A tangle of about 50 tiny capillaries. Blood pressure here forces water, salts, glucose and urea through the thin walls into the capsule, while blood cells and proteins stay behind. This is ultrafiltration.'));
  tubeP([[-1.75, 1.95, 0], [-1.45, 1.8, 0], [-1.2, 1.62, 0], [-1.05, 1.5, 0]], 0.065, [0.85, 0.1, 0.12], 'Afferent arteriole', 'The wider blood vessel that brings blood into the glomerulus. Because it is wider than the vessel leaving, pressure builds up inside the glomerulus.');
  tubeP([[-0.9, 1.5, 0], [-0.78, 1.7, 0], [-0.55, 1.9, 0], [-0.3, 2.0, 0]], 0.035, [0.75, 0.15, 0.3], 'Efferent arteriole', 'The narrower vessel that carries blood away from the glomerulus. It then splits into the peritubular capillaries around the tubules.');
  // ---- tubules ----
  const pctPath = wig([-1.0, 1.0, 0], [-0.9, 0.5, 0], 40, 0.18, 0.0, 0.1, 4);
  tubeP(pctPath, 0.058, [0.95, 0.62, 0.5], 'Proximal convoluted tubule (PCT)', 'The first, coiled tubule. About 65% of the water and nearly all of the glucose and amino acids are reabsorbed here by cells with a brush border of microvilli.');
  const dLimb = [[-0.9, 0.5, 0], [-0.8, -0.2, 0], [-0.62, -1.0, 0], [-0.5, -1.7, 0], [-0.4, -2.0, 0]];
  tubeP(dLimb, 0.032, [0.95, 0.88, 0.55], 'Loop of Henle: descending limb', 'Thin tube that goes down into the medulla. It is permeable to water, which leaves by osmosis as the surrounding tissue gets saltier.');
  tubeP([[-0.4, -2.0, 0], [-0.3, -2.14, 0], [-0.2, -2.0, 0]], 0.04, [0.9, 0.78, 0.5], 'Loop of Henle: hairpin bend', 'The sharp turn at the bottom of the loop. The longer the loop, the more concentrated the urine an animal can make.');
  const aLimb = [[-0.2, -2.0, 0], [-0.17, -1.2, 0], [-0.14, -0.2, 0], [-0.2, 0.7, 0], [-0.45, 1.25, 0], [-0.62, 1.55, 0]];
  tubeP(aLimb, 0.048, [0.72, 0.45, 0.32], 'Loop of Henle: ascending limb', 'Thick tube that goes back up. Its walls pump out sodium and chloride ions but are waterproof, which builds the salty gradient of the medulla.');
  parts.push(P('Juxtaglomerular apparatus', paint(sphere([-0.68, 1.58, 0.0], 0.075, 14, 10), () => [0.95, 0.85, 0.2]), Object.assign({ vc: true }, WET), 'Where the distal tubule touches the arterioles of its own glomerulus. Its cells monitor salt and blood pressure and release renin to control blood pressure.'));
  const dct = wig([-0.62, 1.55, 0], [0.8, 1.35, 0], 50, 0.0, 0.2, 0.1, 3.5); dct.unshift([-0.62, 1.55, 0]);
  tubeP(dct, 0.05, [0.95, 0.7, 0.4], 'Distal convoluted tubule (DCT)', 'The second coiled tubule. Hormones such as aldosterone fine-tune how much sodium and potassium are reabsorbed or secreted here.');
  tubeP([[0.85, 1.4, 0], [0.85, 0.5, 0], [0.85, -0.6, 0], [0.9, -1.6, 0], [0.95, -2.3, 0]], t => lerp(0.075, 0.12, t), [0.78, 0.7, 0.4], 'Collecting duct', 'Many nephrons drain into one collecting duct. Under the control of ADH it reclaims more water and delivers urine to the renal pelvis.');
  tubeP([[1.5, 0.7, 0], [1.2, 0.6, 0], [0.88, 0.5, 0]], 0.05, [0.95, 0.7, 0.4], 'Tubule of a neighbouring nephron', 'The tubule of another nephron joining the same collecting duct.');
  // ---- blood vessels around the tubules ----
  const pc1 = helixAround(pctPath.map(p => [p[0], p[1], p[2]]), 0.12, 6, 90), pc2 = helixAround(dct, 0.1, 6, 110);
  parts.push(P('Peritubular capillaries', paint(merge([sweep(pc1, { r: 0.012, seg: 160, around: 6 }), sweep(pc2, { r: 0.012, seg: 200, around: 6 })]), () => [0.85, 0.15, 0.2]), Object.assign({ vc: true }, WET), 'A web of capillaries wrapped around the tubules. Reabsorbed water, glucose and salts pass back into the blood here.'));
  parts.push(P('Vasa recta (descending)', paint(sweep([[-0.55, 0.4, 0.14], [-0.45, -1.0, 0.14], [-0.3, -2.0, 0.14], [-0.3, -2.05, 0.18]], { r: 0.014, seg: 40, around: 6 }), () => [0.85, 0.15, 0.2]), Object.assign({ vc: true }, WET), 'Straight capillaries that run alongside the loop of Henle and carry blood into the medulla.'));
  parts.push(P('Vasa recta (ascending) and venule', paint(sweep([[-0.3, -2.05, 0.18], [-0.1, -1.0, 0.14], [-0.35, 0.6, 0.14], [-0.7, 1.4, 0.12], [-1.4, 1.9, 0.1], [-1.9, 2.0, 0.06]], { r: 0.02, seg: 70, around: 6 }), () => [0.25, 0.3, 0.8]), Object.assign({ vc: true }, WET), 'Return the reabsorbed water and salts to the veins as oxygen-poor blood. Because they run in a hairpin, they take water away without washing out the salty medulla.'));
  // ---- alveoli ----
  const AC = [3.6, 0.2, 0], al = [];
  const cluster = [[0.0, 0.0, 0.5], [0.85, 0.5, 0.42], [0.8, -0.55, 0.42], [-0.15, 1.0, 0.44], [-0.1, -1.0, 0.44], [-0.95, 0.5, 0.4], [-0.95, -0.6, 0.4], [0.0, 0.0, -0.0]].slice(0, 7);
  parts.push(P('Terminal bronchiole', paint(sweep([[2.6, 2.3, 0], [2.9, 1.5, 0], [3.2, 0.95, 0]], { r: t => 0.12 - 0.03 * t, seg: 20, around: 14 }), tint([0.85, 0.7, 0.6], 0.06, 8)), Object.assign({ vc: true }, WET), 'The smallest air tube without alveoli. Air arrives here from the windpipe and bronchi.'));
  parts.push(P('Alveolar duct', paint(sweep([[3.2, 0.95, 0], [3.4, 0.5, 0], [AC[0], AC[1], 0]], { r: 0.09, seg: 16, around: 14 }), tint([0.9, 0.6, 0.58], 0.06, 8)), Object.assign({ vc: true }, WET), 'A short passage lined with alveoli that opens into the alveolar sacs.'));
  const wallM = [], capM = [], capB = [];
  cluster.forEach((q, i) => {
    const c = [AC[0] + q[0] * 1.15, AC[1] + q[1] * 1.15, q[2] * 0.0], R = 0.46 + 0.04 * rnd();
    const dir = norm([q[0] * 0.2, q[1] * 0.2, 1]);
    wallM.push(capShell(c, R, [0, 0, -1], 0.0, 2.25, 36, 20, (a, ph) => 1 + 0.03 * Math.sin(ph * 5 + a * 4)));
    for (let k = 0; k < 10; k++) { const ph = k / 10 * TAU + rnd() * 0.3; const pts = []; for (let n = 0; n <= 10; n++) { const a = n / 10 * 2.2 + 0.05 + 0.05 * Math.sin(k * 3 + n); pts.push([c[0] + R * 0.985 * Math.sin(a) * Math.cos(ph + 0.4 * Math.sin(n * 0.9 + k)), c[1] + R * 0.985 * Math.sin(a) * Math.sin(ph + 0.4 * Math.sin(n * 0.9 + k)), c[2] - R * 0.985 * Math.cos(a)]); } (k % 2 ? capB : capM).push(sweep(pts, { r: 0.012, seg: 20, around: 6 })); }
  });
  parts.push(P('Alveoli (air sacs, cut open)', paint(merge(wallM), () => [0.95, 0.72, 0.74]), Object.assign({ vc: true }, WET, { opacity: 0.5, side: 'double' }), 'Tiny air sacs with walls one cell thick (about 0.2 micrometres). The lungs hold about 300 million, giving a gas exchange surface of roughly 70 square metres, the size of a tennis court.'));
  parts.push(P('Capillaries (oxygen-rich, leaving)', paint(merge(capM), () => [0.9, 0.12, 0.15]), Object.assign({ vc: true }, WET), 'Blood that has picked up oxygen. It returns to the heart through the pulmonary veins.'));
  parts.push(P('Capillaries (oxygen-poor, arriving)', paint(merge(capB), () => [0.25, 0.3, 0.85]), Object.assign({ vc: true }, WET), 'Blood from the body, low in oxygen and rich in carbon dioxide, arrives in these capillaries on the alveolar wall.'));
  parts.push(P('Pulmonary arteriole', paint(sweep([[5.5, 2.0, 0], [4.9, 1.5, 0], [4.4, 1.2, 0.1]], { r: 0.07, seg: 20, around: 10 }), () => [0.25, 0.3, 0.85]), Object.assign({ vc: true }, WET), 'Brings oxygen-poor blood from the heart to the alveoli.'));
  parts.push(P('Pulmonary venule', paint(sweep([[5.5, -1.8, 0], [4.9, -1.3, 0], [4.4, -1.1, 0.1]], { r: 0.07, seg: 20, around: 10 }), () => [0.9, 0.12, 0.15]), Object.assign({ vc: true }, WET), 'Carries oxygen-rich blood away from the alveoli towards the heart.'));
  const o2 = [], co2 = [];
  for (let k = 0; k < 7; k++) { const a = 0.4 + k * 0.5, r = 0.2 + 0.25 * (k % 3); const p = [AC[0] + r * Math.cos(a) * 1.3, AC[1] + r * Math.sin(a), 0.15]; o2.push(sphere(p, 0.04, 8, 6), sphere(add(p, [0.07, 0.03, 0]), 0.04, 8, 6)); }
  for (let k = 0; k < 5; k++) { const a = 1.0 + k * 0.9, r = 0.3 + 0.2 * (k % 2); const p = [AC[0] + r * Math.cos(a) * 1.2, AC[1] + r * Math.sin(a), 0.3]; co2.push(sphere(p, 0.045, 8, 6), sphere(add(p, [0.08, 0, 0]), 0.03, 8, 6), sphere(add(p, [-0.08, 0, 0]), 0.03, 8, 6)); }
  parts.push(P('Oxygen molecules (O₂)', flat(merge(o2), [1, 0.35, 0.3]), MAT.glowing([0.5, 0.1, 0.1], 0.8), 'Oxygen diffuses from the air in the alveolus, across the thin wall, into the blood where haemoglobin binds it.'));
  parts.push(P('Carbon dioxide molecules (CO₂)', flat(merge(co2), [0.6, 0.62, 0.68]), MAT.glowing([0.2, 0.2, 0.25], 0.6), 'Carbon dioxide diffuses the other way, from the blood into the alveolus, and is breathed out.'));
  parts.push(P('Alveolar macrophage', flat(blob({ c: [AC[0] - 0.55, AC[1] - 1.0, 0.25], rx: 0.1, ry: 0.1, rz: 0.1, nu: 16, nv: 12, f: (x, y, z) => 1 + 0.25 * Math.max(0, Math.sin(x * 6) * Math.sin(y * 5)) }), [0.55, 0.45, 0.6]), MAT.ball, 'A white blood cell that patrols the alveoli and eats dust, bacteria and other particles that reach the deep lung.'));
  return fit(parts, 8.0);
}
