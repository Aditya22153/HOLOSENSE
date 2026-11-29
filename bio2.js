// =====================================================================================
// HOLOSENSE biology models, wave 2: photosynthesis in a leaf, mitosis + meiosis stage set.
// =====================================================================================
import { P, MAT, WET, flat, boxMesh, sphere, cyl, cone, ring, arrow, orient, fit, tint, PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, merge, circlePts, gridMesh, rng } from './kit.js';

const glowM = (c, k, o) => MAT.glowing(c, k, o);
const WALL = Object.assign({}, MAT.glass, { opacity: 0.34, rough: 0.2 });
const moveM = (m, t) => { const a = m.pos; for (let i = 0; i < a.length; i += 3) { a[i] += t[0]; a[i + 1] += t[1]; a[i + 2] += t[2]; } return m; };
function fitS(parts, size) { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const seen = new Set(); parts.forEach(p => { const a = p.mesh.pos; if (seen.has(a)) return; seen.add(a); for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[i + k]); hi[k] = Math.max(hi[k], a[i + k]); } }); const k = size / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); fit(parts, size); parts.forEach(p => { if (p.flow) p.flow.dist *= k; if (p.vib) p.vib.amp *= k; }); return parts; }

// ===================================== photosynthesis in a leaf =====================================
export function leafParts() {
  const parts = [], rnd = rng(11), XW = 2.2, ZD = 1.1;
  const Y = { cu0: 1.0, ue0: 0.78, pal0: 0.28, spg0: -0.45, le0: -0.78, cu1: -0.85 };
  const slab = (x0, x1, y0, y1, z0, z1) => boxMesh([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]);
  const Z = ZD;
  parts.push(P('Waxy cuticle (upper)', flat(slab(-XW, XW, 0.97, 1.03, -Z, Z), [0.95, 0.85, 0.4]), Object.assign({}, MAT.plastic, { opacity: 0.85 }), 'A waterproof, waxy layer on the top of the leaf that reduces water loss. It is thickest on the sunny upper surface.'));
  // upper epidermis: flat tile cells
  const ue = []; for (let i = 0; i < 10; i++) for (let k = 0; k < 4; k++) { const x = -XW + 0.22 + i * 0.44, z = -Z + 0.27 + k * 0.55; ue.push(blob({ c: [x, 0.88, z], rx: 0.2, ry: 0.1, rz: 0.25, nu: 12, nv: 8 })); }
  parts.push(P('Upper epidermis', flat(merge(ue), [0.75, 0.9, 0.65]), Object.assign({}, MAT.plastic, { opacity: 0.8 }), 'A single layer of tightly packed, transparent cells with no chloroplasts. It protects the leaf and lets light pass through to the cells below.'));
  // palisade mesophyll
  const pal = [], chl = [];
  for (let i = 0; i < 13; i++) for (let k = 0; k < 6; k++) {
    const x = -XW + 0.17 + i * 0.34, z = -Z + 0.18 + k * 0.4 + (i % 2) * 0.05, cy = 0.5;
    pal.push(blob({ c: [x, cy, z], rx: 0.14, ry: 0.27, rz: 0.16, nu: 12, nv: 10 }));
    for (let q = 0; q < 6; q++) chl.push(blob({ c: [x + (rnd() - 0.5) * 0.15, cy + (rnd() - 0.5) * 0.4, z + (rnd() - 0.5) * 0.16], rx: 0.035, ry: 0.02, rz: 0.03, nu: 7, nv: 5 }));
  }
  parts.push(P('Palisade mesophyll cells', flat(merge(pal), [0.45, 0.78, 0.35]), Object.assign({}, WALL, { opacity: 0.55 }), 'Tall, column-shaped cells packed just under the upper epidermis. They contain the most chloroplasts, so most photosynthesis happens here.'));
  // spongy mesophyll: irregular cells with air spaces
  const spg = [], chl2 = [];
  for (let i = 0; i < 40; i++) {
    const x = -XW + 0.2 + rnd() * (2 * XW - 0.4), y = lerp(-0.4, 0.2, rnd()), z = -Z + 0.2 + rnd() * (2 * Z - 0.4);
    if (Math.hypot(x, y + 0.08) < 0.5 && true) { if (Math.abs(x) < 0.45) continue; }
    const r = 0.1 + rnd() * 0.09;
    spg.push(blob({ c: [x, y, z], rx: r * 1.2, ry: r, rz: r * 1.1, nu: 12, nv: 8 }));
    for (let q = 0; q < 3; q++) chl2.push(blob({ c: [x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r, z + (rnd() - 0.5) * r], rx: 0.03, ry: 0.018, rz: 0.026, nu: 6, nv: 5 }));
  }
  parts.push(P('Spongy mesophyll cells', flat(merge(spg), [0.55, 0.8, 0.45]), Object.assign({}, WALL, { opacity: 0.55 }), 'Loosely packed, rounded cells with large air spaces between them. Gases (CO₂ in, O₂ and water vapour out) diffuse through these air spaces to reach every cell.'));
  parts.push(P('Chloroplasts (in the cells)', flat(merge(chl.concat(chl2)), [0.1, 0.6, 0.15]), MAT.ball, 'Green organelles that absorb light with chlorophyll. A single mesophyll cell holds 30–70 chloroplasts. Zoom view on the right.'));
  parts.push(P('Air spaces', flat(blob({ c: [0, -0.05, 0], rx: 0.0001, ry: 0.0001, rz: 0.0001, nu: 4, nv: 4 }), [1, 1, 1]), MAT.stone, 'The gaps between spongy mesophyll cells.', { nl: true }));
  // lower epidermis with stomata
  const le = []; for (let i = 0; i < 10; i++) for (let k = 0; k < 4; k++) { const x = -XW + 0.22 + i * 0.44, z = -Z + 0.27 + k * 0.55; if (Math.abs(x - 0.0) < 0.2 && z > 0.6) continue; if (Math.abs(x - 1.3) < 0.2 && z > 0.6) continue; if (Math.abs(x + 1.3) < 0.2 && z > 0.6) continue; le.push(blob({ c: [x, -0.68, z], rx: 0.2, ry: 0.1, rz: 0.25, nu: 12, nv: 8 })); }
  parts.push(P('Lower epidermis', flat(merge(le), [0.72, 0.88, 0.62]), Object.assign({}, MAT.plastic, { opacity: 0.8 }), 'The lower layer of protective cells. It has many more stomata than the upper epidermis, which keeps the pores in the shade and cooler, reducing water loss.'));
  parts.push(P('Waxy cuticle (lower)', flat(slab(-XW, XW, -0.82, -0.78, -Z, Z), [0.95, 0.85, 0.4]), Object.assign({}, MAT.plastic, { opacity: 0.7 }), 'A thin wax layer on the underside.'));
  const gc = [], pores = [];
  [-1.3, 0.0, 1.3].forEach(x => { const z = Z - 0.28; [-1, 1].forEach(s => { gc.push(blob({ c: [x + s * 0.1, -0.68, z], rx: 0.08, ry: 0.11, rz: 0.14, nu: 12, nv: 10, f: (dx, dy, dz) => 1 + 0.15 * Math.sin(dz * 3) })); }); });
  parts.push(P('Guard cells', flat(merge(gc), [0.25, 0.65, 0.25]), MAT.ball, 'A pair of bean-shaped cells around each stoma. When they fill with water they swell and bend apart, opening the pore in daylight. When they lose water they close it, which stops the leaf wilting.'));
  const pr = [-1.3, 0.0, 1.3].map(x => boxMesh([x, -0.68, Z - 0.28], [0.015, 0.1, 0.12]));
  parts.push(P('Stomata (pores)', flat(merge(pr), [0.05, 0.1, 0.05]), MAT.matte, 'Tiny pores (singular: stoma) that let CO₂ diffuse in and O₂ and water vapour out (transpiration). A leaf can have 100–300 per square millimetre.'));
  // vascular bundle along z
  const VC = [0, -0.1];
  const xylem = [[-0.12, 0.08], [0.0, 0.1], [0.12, 0.06], [-0.05, -0.02]].map(q => cyl([VC[0] + q[0], VC[1] + q[1], -Z], [VC[0] + q[0], VC[1] + q[1], Z], 0.055, 14));
  parts.push(P('Xylem vessels', flat(merge(xylem), [0.85, 0.8, 0.55]), MAT.plastic, 'Dead, hollow tubes reinforced with lignin that carry water and dissolved minerals up from the roots to the leaf. The water is used in photosynthesis and replaces what is lost through the stomata.'));
  const phl = [[0.0, -0.22], [0.11, -0.2], [-0.12, -0.2]].map(q => cyl([VC[0] + q[0], VC[1] + q[1], -Z], [VC[0] + q[0], VC[1] + q[1], Z], 0.045, 12));
  parts.push(P('Phloem sieve tubes', flat(merge(phl), [0.95, 0.6, 0.45]), MAT.plastic, 'Living tubes that carry the sugars made in photosynthesis away from the leaf to the rest of the plant (translocation), for growth or storage.'));
  const cc = [[-0.06, -0.29], [0.06, -0.3], [0.17, -0.27]].map(q => cyl([VC[0] + q[0], VC[1] + q[1], -Z], [VC[0] + q[0], VC[1] + q[1], Z], 0.022, 8));
  parts.push(P('Companion cells', flat(merge(cc), [0.9, 0.75, 0.3]), MAT.plastic, 'Small cells beside the sieve tubes. They keep the sieve tubes alive and supply the energy to load sugar into them.'));
  const sh = []; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; const x = VC[0] + 0.32 * Math.cos(a), y = VC[1] + 0.28 * Math.sin(a) + 0.0; sh.push(blob({ c: [x, y, 0], rx: 0.07, ry: 0.07, rz: Z, nu: 8, nv: 6 })); }
  parts.push(P('Bundle sheath cells', flat(merge(sh), [0.7, 0.85, 0.55]), Object.assign({}, WALL, { opacity: 0.6 }), 'A ring of cells around the vein (vascular bundle) that controls what moves between the vein and the mesophyll.'));
  // chloroplast zoom
  const CC = [3.9, 0.15, 0.2], rx = 0.9, ry = 0.5;
  parts.push(P('Chloroplast: outer membrane', flat(blob({ c: CC, rx: rx, ry: ry, rz: 0.5, nu: 30, nv: 20 }), [0.5, 0.85, 0.5]), Object.assign({}, WALL, { opacity: 0.3 }), 'A double membrane surrounds the chloroplast. The inner membrane controls what enters and leaves.'));
  const gr = [], lam = [], gp = [[-0.4, 0.1, 0.1], [-0.1, -0.1, -0.15], [0.2, 0.12, 0.05], [0.45, -0.08, -0.1], [-0.15, 0.15, -0.2], [0.05, -0.2, 0.2], [0.55, 0.12, 0.15]];
  gp.forEach((p, gi) => { for (let d = 0; d < 7; d++) gr.push(cyl([CC[0] + p[0] - 0.12, CC[1] + p[1] + (d - 3) * 0.03 * 1.0, CC[2] + p[2]].map((v, i) => i === 1 ? v : v), [CC[0] + p[0] + 0.12, CC[1] + p[1] + (d - 3) * 0.03, CC[2] + p[2]], 0.13, 16)); });
  const grM = merge(gr.map(g => { const q = g; return q; }));
  // grana as stacks of discs standing on y (axis = y): rebuild properly
  const grana = []; gp.forEach(p => { for (let d = 0; d < 7; d++) { const y = CC[1] + p[1] + (d - 3) * 0.032; grana.push(cyl([CC[0] + p[0], y - 0.012, CC[2] + p[2]], [CC[0] + p[0], y + 0.012, CC[2] + p[2]], 0.13, 18)); } });
  parts.push(P('Grana (thylakoid stacks)', flat(merge(grana), [0.08, 0.5, 0.12]), MAT.ball, 'Stacks of flattened sacs (thylakoids) that look like piles of coins. Chlorophyll and the proteins of the light-dependent reactions are in their membranes. Light splits water here, releasing O₂ and making ATP and NADPH.'));
  for (let i = 0; i < gp.length - 1; i++) lam.push(cyl([CC[0] + gp[i][0], CC[1] + gp[i][1], CC[2] + gp[i][2]], [CC[0] + gp[i + 1][0], CC[1] + gp[i + 1][1], CC[2] + gp[i + 1][2]], 0.014, 6));
  parts.push(P('Stroma lamellae', flat(merge(lam), [0.2, 0.65, 0.25]), MAT.ball, 'Thin membrane tubes that connect the grana to each other.'));
  parts.push(P('Stroma (Calvin cycle)', flat(blob({ c: CC, rx: rx * 0.93, ry: ry * 0.9, rz: 0.46, nu: 24, nv: 16 }), [0.7, 0.95, 0.6]), Object.assign({}, WALL, { opacity: 0.24 }), 'The fluid around the grana. The Calvin cycle runs here: enzymes (Rubisco) use ATP and NADPH to build glucose from CO₂ (light-independent reactions).'));
  parts.push(P('Starch granule', flat(blob({ c: [CC[0] - 0.65, CC[1] - 0.15, CC[2] + 0.1], rx: 0.13, ry: 0.1, rz: 0.1, nu: 14, nv: 10 }), [0.97, 0.97, 0.9]), MAT.ball, 'Spare glucose is stored temporarily as starch grains.'));
  parts.push(P('Plastoglobuli (lipid droplets)', flat(merge([[0.7, 0.2, 0.0], [0.62, -0.25, 0.1], [-0.55, 0.28, -0.2]].map(q => sphere([CC[0] + q[0], CC[1] + q[1], CC[2] + q[2]], 0.04, 8, 6))), [0.95, 0.75, 0.2]), MAT.ball, 'Small oil droplets that store lipids and pigments.'));
  // light, gases, water, sugar: animated arrows
  const mk = (a, b, r) => arrow(a, b, r, r * 4.5, r * 2.8);
  const row = (pts) => merge(pts.map(p => mk(p[0], p[1], 0.03)));
  const sun = []; for (let i = 0; i < 5; i++) sun.push([[-1.9 + i * 0.95, 2.35, 0.2 + (i % 2) * 0.2], [-1.9 + i * 0.95, 1.65, 0.2 + (i % 2) * 0.2]]);
  parts.push(Object.assign(P('Sunlight', flat(row(sun), [1, 0.9, 0.2]), glowM([0.8, 0.6, 0.05], 1.6), 'Light energy from the Sun. Chlorophyll absorbs mostly red and blue light and reflects green, which is why leaves look green.'), { flow: { dir: [0, -1, 0], dist: 0.18, speed: 0.8, phase: 0 } }));
  const co2 = []; [-1.3, 0.0, 1.3].forEach(x => co2.push([[x, -1.6, Z + 0.1], [x, -1.05, Z + 0.1]], [[x, -2.1, Z + 0.1], [x, -1.55, Z + 0.1]]));
  parts.push(Object.assign(P('Carbon dioxide (CO₂) entering', flat(row(co2), [0.6, 0.65, 0.7]), glowM([0.2, 0.2, 0.25], 1), 'CO₂ from the air diffuses in through the open stomata, down its concentration gradient. It is the carbon source for making glucose.'), { flow: { dir: [0, 1, 0], dist: 0.5, speed: 0.5, phase: 0 } }));
  const o2 = []; [-1.2, 0.1, 1.4].forEach(x => o2.push([[x, -1.05, Z + 0.35], [x, -1.6, Z + 0.35]], [[x, -1.6, Z + 0.35], [x, -2.15, Z + 0.35]]));
  parts.push(Object.assign(P('Oxygen (O₂) leaving', flat(row(o2), [0.95, 0.35, 0.3]), glowM([0.5, 0.1, 0.1], 1), 'Oxygen is a by-product of photosynthesis. It diffuses out through the stomata into the air. Almost all the O₂ we breathe comes from photosynthesis.'), { flow: { dir: [0, -1, 0], dist: 0.55, speed: 0.5, phase: 0 } }));
  const wat = []; for (let k = 0; k < 3; k++) wat.push([[0.0, -0.1, -Z - 0.9 + k * 0.7], [0.0, -0.1, -Z - 0.3 + k * 0.7]]);
  parts.push(Object.assign(P('Water (H₂O) from the roots', flat(row(wat), [0.3, 0.55, 1]), glowM([0.1, 0.2, 0.6], 1), 'Water travels up the xylem from the roots. It is a reactant in photosynthesis and its splitting provides electrons and hydrogen ions.'), { flow: { dir: [0, 0, 1], dist: 0.7, speed: 0.45, phase: 0 } }));
  const sug = []; for (let k = 0; k < 3; k++) sug.push([[0.1, -0.3, Z + 0.7 - k * 0.7], [0.1, -0.3, Z + 0.1 - k * 0.7]].map(p => [p[0], p[1], p[2]]));
  parts.push(Object.assign(P('Sugar (glucose) leaving in the phloem', flat(row(sug.map(s => [[0.1, -0.3, Z + 0.1 + (s[0][2] - Z - 0.1)], [0.1, -0.3, Z + (s[1][2] - Z - 0.1) + 0.0]])), [0.98, 0.7, 0.35]), glowM([0.6, 0.3, 0.05], 1), 'The sugars made in the leaf are loaded into the phloem and carried to roots, fruits and growing tips.'), { flow: { dir: [0, 0, 1], dist: 0.7, speed: 0.45, phase: 0.5 } }));
  parts.push(P('Equation of photosynthesis', flat(boxMesh([0, -2.7, 0.2], [2.2, 0.005, 0.3]), [0.7, 1, 0.7]), glowM([0.2, 0.5, 0.2], 1), '6CO₂ + 6H₂O + light energy → C₆H₁₂O₆ (glucose) + 6O₂. Carbon dioxide and water, using light, make glucose and oxygen.', { label: { text: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', color: '#143a14', n: [0, 1, 0] } }));
  return fitS(parts.filter(p => p.name !== 'Air spaces'), 9.0);
}

// ===================================== mitosis + meiosis =====================================
const MAT_COL = [0.92, 0.2, 0.2], PAT_COL = [0.2, 0.42, 0.95];
const ONE = (c, r) => (m) => paint(m, () => c);
function chromatidArm(c, u, v, L, col, w) { return paint(sweep([add(c, add(mul(u, -L / 2), mul(v, -w))), c, add(c, add(mul(u, L / 2), mul(v, w)))], { r: () => 0.026, seg: 10, around: 7 }), () => col); }
// replicated chromosome: two chromatids crossing at the centromere (X shape)
function chromX(c, u, v, L, col) { return [chromatidArm(c, u, v, L, col, 0.055), chromatidArm(c, u, v, L, col, -0.055), paint(sphere(c, 0.032, 8, 6), () => mixc(col, [1, 1, 1], 0.45))]; }
// single chromatid being pulled (V shape trailing away from the pole)
function chromV(c, away, side, L, col) { const a = add(c, add(mul(away, L * 0.5), mul(side, 0.07))), b = add(c, add(mul(away, L * 0.5), mul(side, -0.07))); return [paint(sweep([a, add(c, mul(away, L * 0.1)), c], { r: () => 0.026, seg: 10, around: 7 }), () => col), paint(sweep([b, add(c, mul(away, L * 0.1)), c], { r: () => 0.026, seg: 10, around: 7 }), () => col), paint(sphere(c, 0.03, 8, 6), () => mixc(col, [1, 1, 1], 0.45))]; }
function rod(c, u, L, col) { return paint(sweep([add(c, mul(u, -L / 2)), c, add(c, mul(u, L / 2))], { r: () => 0.024, seg: 8, around: 7 }), () => col); }

export function mitosisParts() {
  const parts = [], R = 0.62, SP = 1.9, ROW = 1.9, X0 = -2 * SP;
  const rnd = rng(3);
  const cell = (C, rx, ry, rz, f) => blob({ c: C, rx: rx, ry: ry, rz: rz, nu: 28, nv: 18, f: f });
  const centriole = (c, ax) => merge([cyl(add(c, mul(ax, -0.03)), add(c, mul(ax, 0.03)), 0.014, 6), cyl(add(c, [0.0, 0.0, 0]), add(c, mul(ax, 0.0)), 0.001, 3)]);
  const fibre = (a, b) => sweep([a, add(mul(a, 0.5), mul(b, 0.5)), b], { r: () => 0.005, seg: 6, around: 4 });
  const stage = (title, defn, items) => {
    // items: {cells:[{C,rx,ry,rz,f}], chrom:[mesh], spindle:[meshes], cent:[meshes], nuclei:[{C,r}], nucleolus, extra}
    const pre = title;
    items.cells.forEach((c, i) => parts.push(P(pre + ': cell membrane' + (items.cells.length > 1 ? ' ' + (i + 1) : ''), flat(cell(c.C, c.rx, c.ry, c.rz, c.f), [0.8, 0.9, 1.0]), Object.assign({}, WALL, { opacity: 0.25 }), defn)));
    if (items.nuclei) parts.push(P(pre + ': nucleus / nuclear envelope', flat(merge(items.nuclei.map(n => blob({ c: n.C, rx: n.r, ry: n.r, rz: n.r, nu: 20, nv: 14 }))), [0.95, 0.85, 0.5]), Object.assign({}, WALL, { opacity: items.nOp || 0.35 }), items.nInfo || 'The nucleus holds the DNA inside a double membrane (nuclear envelope).'));
    if (items.nucleolus) parts.push(P(pre + ': nucleolus', flat(merge(items.nucleolus.map(c => sphere(c, 0.055, 10, 8))), [0.75, 0.5, 0.2]), MAT.ball, 'The dense spot where ribosomes are made. It disappears before division.'));
    if (items.chrom && items.chrom.length) parts.push(P(pre + ': chromosomes', merge(items.chrom), MAT.ball, items.chInfo || 'Chromosomes (red = from the mother, blue = from the father).'));
    if (items.extra) items.extra.forEach(e => parts.push(P(pre + ': ' + e.n, e.mesh, e.mat || MAT.ball, e.info)));
    if (items.spindle && items.spindle.length) parts.push(P(pre + ': spindle fibres', flat(merge(items.spindle), [0.9, 0.9, 0.6]), MAT.matte, 'Protein threads (microtubules) of the spindle. They attach to the centromere of each chromosome and move the chromosomes.'));
    if (items.cent && items.cent.length) parts.push(P(pre + ': centrioles', flat(merge(items.cent), [0.2, 0.7, 0.3]), MAT.ball, 'Centrioles at each pole organise the spindle fibres (animal cells).'));
  };
  const long = 0.36, short = 0.24, U = [0, 1, 0], V = [0, 0, 1], X = [1, 0, 0];
  const mother = [MAT_COL, [0.95, 0.5, 0.2]], father = [PAT_COL, [0.2, 0.75, 0.9]];
  // ---- MITOSIS row ----
  const MY = 1.9, mt = (i) => [X0 + i * SP, MY, 0];
  { // interphase
    const C = mt(0), ch = []; for (let k = 0; k < 4; k++) { const pts = []; const o = [(rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.2]; for (let n = 0; n < 8; n++) pts.push(add(C, add(o, [(rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3]))); ch.push(paint(sweep(pts, { r: () => 0.011, seg: 30, around: 5 }), () => k % 2 ? PAT_COL : MAT_COL)); }
    stage('Mitosis – Interphase', 'Interphase: the cell grows, carries out its normal work and copies its DNA (S phase). The chromosomes are long and thin (chromatin) and cannot be seen separately. Interphase takes up about 90% of the cell cycle.', { cells: [{ C: C, rx: R, ry: R * 0.9, rz: R * 0.9 }], nuclei: [{ C: C, r: 0.37 }], nucleolus: [add(C, [0.08, 0.05, 0.1])], chrom: ch, chInfo: 'Chromatin: DNA unwound into thin threads so that genes can be read.', cent: [centriole(add(C, [0.45, 0.2, 0]), [1, 0, 0]), centriole(add(C, [0.45, 0.2, 0.05]), [0, 1, 0])] });
  }
  { // prophase
    const C = mt(1), ch = [], pos = [[-0.16, 0.12, 0.08], [0.12, -0.14, 0.1], [-0.08, -0.12, -0.14], [0.14, 0.15, -0.1]];
    pos.forEach((p, k) => { const dir = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), vv = norm(cross(dir, [0, 0.2, 1])); ch.push.apply(ch, chromX(add(C, p), dir, vv, k < 2 ? long : short, k % 2 ? PAT_COL : MAT_COL)); });
    stage('Mitosis – Prophase', 'Prophase: the chromosomes condense and become visible as two identical sister chromatids joined at the centromere. The nuclear envelope starts to break down and the spindle begins to form as the centrioles move to opposite poles.', { cells: [{ C: C, rx: R, ry: R * 0.9, rz: R * 0.9 }], nuclei: [{ C: C, r: 0.4 }], nOp: 0.14, chrom: ch, chInfo: 'Each chromosome is now a pair of identical sister chromatids (X-shape).', cent: [centriole(add(C, [-0.5, 0.0, 0]), [1, 0, 0]), centriole(add(C, [0.5, 0.0, 0]), [1, 0, 0])], spindle: [fibre(add(C, [-0.5, 0, 0]), add(C, [-0.2, 0.12, 0])), fibre(add(C, [0.5, 0, 0]), add(C, [0.2, -0.1, 0.08]))] });
  }
  { // metaphase
    const C = mt(2), ch = [], sp = [], pos = [[0, 0.18, 0.12], [0, -0.14, 0.15], [0, 0.1, -0.15], [0, -0.17, -0.1]];
    pos.forEach((p, k) => { ch.push.apply(ch, chromX(add(C, p), [0, 1, 0], [1, 0, 0], k < 2 ? long : short, k % 2 ? PAT_COL : MAT_COL)); sp.push(fibre(add(C, [-0.52, 0, 0]), add(C, [p[0] - 0.02, p[1], p[2]])), fibre(add(C, [0.52, 0, 0]), add(C, [p[0] + 0.02, p[1], p[2]]))); });
    stage('Mitosis – Metaphase', 'Metaphase: the chromosomes line up along the equator (metaphase plate) of the cell. Each sister chromatid is attached to a spindle fibre from the opposite pole. A checkpoint makes sure all are attached before the cell moves on.', { cells: [{ C: C, rx: R, ry: R * 0.9, rz: R * 0.9 }], chrom: ch, chInfo: 'Chromosomes aligned at the equator.', spindle: sp, cent: [centriole(add(C, [-0.52, 0, 0]), [1, 0, 0]), centriole(add(C, [0.52, 0, 0]), [1, 0, 0])] });
  }
  { // anaphase
    const C = mt(3), ch = [], sp = [], pos = [[0.0, 0.18, 0.12, long, MAT_COL], [0.0, -0.14, 0.15, long, PAT_COL], [0, 0.1, -0.15, short, MAT_COL], [0, -0.17, -0.1, short, PAT_COL]];
    pos.forEach(p => { [-1, 1].forEach(s => { const c = add(C, [s * 0.27, p[1], p[2]]); ch.push.apply(ch, chromV(c, [s, 0, 0], [0, 1, 0], p[3], p[4])); sp.push(fibre(add(C, [s * 0.6, 0, 0]), c)); }); });
    stage('Mitosis – Anaphase', 'Anaphase: the centromeres split and the spindle fibres shorten, pulling the sister chromatids to opposite ends of the cell. Each chromatid is now a separate chromosome. The cell elongates.', { cells: [{ C: C, rx: R * 1.1, ry: R * 0.82, rz: R * 0.82 }], chrom: ch, chInfo: 'Sister chromatids pulled apart: each pole receives one complete set.', spindle: sp, cent: [centriole(add(C, [-0.62, 0, 0]), [1, 0, 0]), centriole(add(C, [0.62, 0, 0]), [1, 0, 0])] });
  }
  { // telophase + cytokinesis
    const C = mt(4), ch = [], pin = (dx, dy, dz) => 1 - 0.55 * Math.exp(-Math.pow(dx / 0.2, 2));
    [-1, 1].forEach(s => { [[0.12, long, MAT_COL], [-0.1, long, PAT_COL], [0.2, short, MAT_COL], [-0.2, short, PAT_COL]].forEach((p, k) => { const c = add(C, [s * 0.38 + (k > 1 ? 0.03 * s : 0), p[0] * 1.3 * (k % 2 ? 1 : -1) * 0.7, (k - 1.5) * 0.08]); ch.push(rod(c, norm([0.3 * s, 1, 0.4]), p[1] * 0.8, p[2])); }); });
    stage('Mitosis – Telophase and cytokinesis', 'Telophase: a new nuclear envelope forms around each set of chromosomes, which uncoil again. Cytokinesis: the cell membrane pinches in (cleavage furrow) and divides the cytoplasm, giving two genetically identical daughter cells (2n each).', { cells: [{ C: C, rx: R * 1.28, ry: R * 0.74, rz: R * 0.74, f: pin }], nuclei: [{ C: add(C, [-0.4, 0, 0]), r: 0.26 }, { C: add(C, [0.4, 0, 0]), r: 0.26 }], nOp: 0.3, chrom: ch, chInfo: 'Chromosomes decondense again inside the two new nuclei.', nInfo: 'A new nuclear envelope reforms around each set of chromosomes.', extra: [{ n: 'cleavage furrow (animal cell)', mesh: flat(ring(C, [1, 0, 0], 0.2, 0.014, 24), [0.9, 0.5, 0.9]), mat: glowM([0.5, 0.2, 0.5], 1), info: 'The cell membrane pinches inwards in a ring, squeezed by a ring of actin and myosin, until the cell splits in two (in plant cells a cell plate forms instead).' }] });
  }
  // ---- MEIOSIS I row ----
  const IY = 0, mi = (i) => [X0 + i * SP, IY, 0];
  const bivalent = (c, vOff, L, c1, c2, cross) => { // two homologues side by side (each X), with a chiasma
    const out = [], a = add(c, [-0.06, vOff, 0]), b = add(c, [0.06, vOff, 0]);
    out.push.apply(out, chromX(a, [0, 1, 0], [1, 0, 0], L, c1)); out.push.apply(out, chromX(b, [0, 1, 0], [1, 0, 0], L, c2));
    return out;
  };
  { // prophase I
    const C = mi(0), ch = [], cx = [];
    const L1 = long, L2 = short;
    ch.push.apply(ch, bivalent(add(C, [-0.12, 0.1, 0.05]), 0, L1, MAT_COL, PAT_COL));
    ch.push.apply(ch, bivalent(add(C, [0.18, -0.12, -0.05]), 0, L2, mother[1], father[1]));
    // crossing over: exchanged blue/red segments on the inner chromatids of bivalent 1
    const c0 = add(C, [-0.12, 0.1, 0.05]);
    cx.push(paint(sweep([add(c0, [-0.02, 0.0, 0]), add(c0, [-0.0, 0.1, 0]), add(c0, [0.02, 0.18, 0])], { r: () => 0.03, seg: 10, around: 7 }), () => PAT_COL), paint(sweep([add(c0, [0.1, 0.0, 0]), add(c0, [0.08, 0.1, 0]), add(c0, [0.1, 0.18, 0])], { r: () => 0.03, seg: 10, around: 7 }), () => MAT_COL));
    cx.push(paint(sphere(add(c0, [0.04, 0.08, 0.0]), 0.04, 10, 8), () => [1, 0.9, 0.2]));
    stage('Meiosis I – Prophase I', 'Prophase I: chromosomes condense and homologous chromosomes pair up (synapsis) to form bivalents. Non-sister chromatids swap pieces of DNA at crossing-over points (chiasmata), shuffling genes between the mother’s and father’s chromosomes. This is why every gamete is genetically different.', { cells: [{ C: C, rx: R, ry: R * 0.9, rz: R * 0.9 }], nuclei: [{ C: C, r: 0.42 }], nOp: 0.12, chrom: ch, chInfo: 'Homologous chromosomes (one red, one blue) lie side by side as bivalents.', extra: [{ n: 'crossing over (chiasma)', mesh: merge(cx), info: 'Crossing over: segments of the chromatids exchange. The yellow marker is the chiasma, where the exchange takes place. It produces recombinant chromatids that are part red and part blue.' }], cent: [centriole(add(C, [-0.5, 0, 0]), [1, 0, 0]), centriole(add(C, [0.5, 0, 0]), [1, 0, 0])] });
  }
  { // metaphase I
    const C = mi(1), ch = [], sp = [];
    [[0.0, 0.17, long, MAT_COL, PAT_COL, 1], [0.0, -0.16, short, mother[1], father[1], -1]].forEach(p => { const cm = add(C, [-0.11 * p[5], p[1], 0]), cp = add(C, [0.11 * p[5], p[1], 0]); ch.push.apply(ch, chromX(cm, [0, 1, 0], [0, 0, 1], p[2], p[3])); ch.push.apply(ch, chromX(cp, [0, 1, 0], [0, 0, 1], p[2], p[4])); sp.push(fibre(add(C, [-0.52, 0, 0]), add(cm, [-0.03 * p[5], 0, 0])), fibre(add(C, [0.52, 0, 0]), add(cp, [0.03 * p[5], 0, 0]))); });
    stage('Meiosis I – Metaphase I', 'Metaphase I: the homologous pairs (bivalents) line up at the equator. Which side each homologue faces is random (independent assortment), which is another source of variation. Each chromosome is attached to fibres from one pole only.', { cells: [{ C: C, rx: R, ry: R * 0.9, rz: R * 0.9 }], chrom: ch, chInfo: 'Homologous pairs lined up side by side on either side of the equator.', spindle: sp, cent: [centriole(add(C, [-0.52, 0, 0]), [1, 0, 0]), centriole(add(C, [0.52, 0, 0]), [1, 0, 0])] });
  }
  { // anaphase I
    const C = mi(2), ch = [], sp = [];
    [[0.17, long, MAT_COL, PAT_COL, 1], [-0.16, short, mother[1], father[1], -1]].forEach(p => { const a = add(C, [-0.28 * p[4], p[0], 0]), b = add(C, [0.28 * p[4], p[0], 0]); ch.push.apply(ch, chromX(a, [0, 1, 0], [0, 0, 1], p[1], p[2])); ch.push.apply(ch, chromX(b, [0, 1, 0], [0, 0, 1], p[1], p[3])); sp.push(fibre(add(C, [-0.58, 0, 0]), a), fibre(add(C, [0.58, 0, 0]), b)); });
    stage('Meiosis I – Anaphase I', 'Anaphase I: the homologous chromosomes are pulled apart to opposite poles. Unlike mitosis, the centromeres do not split, so each chromosome still has two chromatids. This is the step that halves the chromosome number.', { cells: [{ C: C, rx: R * 1.1, ry: R * 0.84, rz: R * 0.84 }], chrom: ch, chInfo: 'Whole chromosomes (each still two chromatids) move to the poles.', spindle: sp, cent: [centriole(add(C, [-0.62, 0, 0]), [1, 0, 0]), centriole(add(C, [0.62, 0, 0]), [1, 0, 0])] });
  }
  { // telophase I
    const C = mi(3), ch = [], pin = (dx) => 1 - 0.5 * Math.exp(-Math.pow(dx / 0.2, 2));
    [-1, 1].forEach(s => { ch.push.apply(ch, chromX(add(C, [s * 0.4, 0.1, 0]), [0, 1, 0], [0, 0, 1], long, s < 0 ? MAT_COL : PAT_COL)); ch.push.apply(ch, chromX(add(C, [s * 0.4, -0.16, 0]), [0, 1, 0], [0, 0, 1], short, s < 0 ? father[1] : mother[1])); });
    stage('Meiosis I – Telophase I and cytokinesis', 'Telophase I: the cell divides into two haploid cells (n). Each has one chromosome from every homologous pair, but each chromosome still has two chromatids. A short rest may follow, with no DNA replication before meiosis II.', { cells: [{ C: C, rx: R * 1.3, ry: R * 0.72, rz: R * 0.72, f: pin }], chrom: ch, chInfo: 'Two haploid cells, each with two double chromosomes.' });
  }
  // ---- MEIOSIS II row ----
  const IIY = -1.9, m2 = (i) => [X0 + i * SP, IIY, 0];
  const pairCells = (C, vert) => [add(C, vert ? [0, 0.62, 0] : [-0.62, 0, 0]), add(C, vert ? [0, -0.62, 0] : [0.62, 0, 0])];
  { // metaphase II
    const C = m2(0), ch = [], sp = [], cs = pairCells(C, true), cols = [[MAT_COL, father[1]], [PAT_COL, mother[1]]];
    cs.forEach((c, i) => { [[-0.1, long, cols[i][0]], [0.1, short, cols[i][1]]].forEach(q => { ch.push.apply(ch, chromX(add(c, [0, 0, q[0]]), [1, 0, 0], [0, 1, 0], q[1], q[2])); }); sp.push(fibre(add(c, [-0.34, 0, 0]), add(c, [-0.02, 0, -0.1])), fibre(add(c, [0.34, 0, 0]), add(c, [0.02, 0, 0.1]))); });
    stage('Meiosis II – Metaphase II', 'Metaphase II: in each of the two haploid cells the chromosomes line up at the equator, like mitosis. The spindles of the two cells lie at right angles to the first division. The chromatids are no longer identical because of crossing over.', { cells: cs.map(c => ({ C: c, rx: 0.5, ry: 0.5, rz: 0.5 })), chrom: ch, chInfo: 'In each cell, 2 double chromosomes line up at the equator.', spindle: sp });
  }
  { // anaphase II
    const C = m2(1), ch = [], sp = [], cs = pairCells(C, true), cols = [[MAT_COL, father[1]], [PAT_COL, mother[1]]];
    cs.forEach((c, i) => { [[-0.1, long, cols[i][0]], [0.1, short, cols[i][1]]].forEach(q => { [-1, 1].forEach(s => { const p = add(c, [s * 0.18, 0, q[0]]); ch.push.apply(ch, chromV(p, [s, 0, 0], [0, 1, 0], q[1], q[2])); }); }); sp.push(fibre(add(c, [-0.4, 0, 0]), add(c, [-0.18, 0, -0.1])), fibre(add(c, [0.4, 0, 0]), add(c, [0.18, 0, 0.1]))); });
    stage('Meiosis II – Anaphase II', 'Anaphase II: the centromeres divide and the sister chromatids are pulled apart to opposite poles of each cell, just as in mitosis.', { cells: cs.map(c => ({ C: c, rx: 0.56, ry: 0.44, rz: 0.44 })), chrom: ch, chInfo: 'Chromatids (now chromosomes) pulled apart in both cells.', spindle: sp });
  }
  { // telophase II: four haploid cells
    const C = m2(2), ch = [];
    const cs = [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42]].map(q => add(C, [q[0], q[1], 0]));
    const cl = [MAT_COL, [0.95, 0.5, 0.35], PAT_COL, [0.4, 0.55, 0.95]], cl2 = [father[1], [0.6, 0.35, 0.8], mother[1], [0.9, 0.7, 0.2]];
    cs.forEach((c, i) => { ch.push(rod(add(c, [0, 0.07, 0]), norm([0.3, 1, 0.2]), long * 0.8, cl[i])); ch.push(rod(add(c, [0, -0.1, 0]), norm([-0.3, 1, 0.2]), short * 0.8, cl2[i])); });
    stage('Meiosis II – Telophase II: four gametes', 'Telophase II and cytokinesis: four haploid (n) daughter cells result. Each has half the chromosome number of the parent cell and a unique mixture of genes. In animals these become sperm or egg cells (gametes), in plants spores.', { cells: cs.map(c => ({ C: c, rx: 0.38, ry: 0.38, rz: 0.38 })), nuclei: cs.map(c => ({ C: c, r: 0.24 })), nOp: 0.28, chrom: ch, chInfo: 'Four different haploid cells, each with one chromosome from each pair (some are recombinant).', nInfo: 'Nuclei reform around each haploid set of chromosomes.' });
  }
  // summary strips
  parts.push(P('Chromosome colour key: from mother', flat(sphere([X0 + 4 * SP, IIY + 0.35, 0], 0.15, 12, 8), MAT_COL), MAT.ball, 'Red chromosomes are inherited from the mother (maternal homologues).'));
  parts.push(P('Chromosome colour key: from father', flat(sphere([X0 + 4 * SP, IIY - 0.35, 0], 0.15, 12, 8), PAT_COL), MAT.ball, 'Blue chromosomes are inherited from the father (paternal homologues). Pieces that are part red and part blue show crossing over.'));
  parts.push(P('Cells shown: 2n = 4', flat(boxMesh([X0 + 4 * SP, IIY, 0], [0.18, 0.02, 0.02]), [0.9, 0.9, 0.9]), MAT.matte, 'For clarity, the parent cell here has only 4 chromosomes (2 pairs): 2n = 4. Human cells have 46 (23 pairs).'));
  return fitS(parts, 11.0);
}
