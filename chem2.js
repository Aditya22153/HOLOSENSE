// =====================================================================================
// HOLOSENSE chemistry models, wave 2: states of matter, periodic table wall.
// =====================================================================================
import { P, MAT, flat, boxMesh, sphere, cyl, cone, ring, arrow, orient, fit, PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, merge, gridMesh, rng, EL } from './kit.js';

const glowM = (c, k, o) => MAT.glowing(c, k, o);
function fitS(parts, size) { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const seen = new Set(); parts.forEach(p => { const a = p.mesh.pos; if (seen.has(a)) return; seen.add(a); for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[i + k]); hi[k] = Math.max(hi[k], a[i + k]); } }); const k = size / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); fit(parts, size); parts.forEach(p => { if (p.flow) p.flow.dist *= k; if (p.vib) p.vib.amp *= k; }); return parts; }

// ===================================== states of matter =====================================
function water(c, q) { // q: unit rotation as [ax, ay, az] angles
  const rot = (v) => { let [x, y, z] = v; const [a, b, g] = q; let t = y * Math.cos(a) - z * Math.sin(a); z = y * Math.sin(a) + z * Math.cos(a); y = t; t = x * Math.cos(b) + z * Math.sin(b); z = -x * Math.sin(b) + z * Math.cos(b); x = t; t = x * Math.cos(g) - y * Math.sin(g); y = x * Math.sin(g) + y * Math.cos(g); x = t; return [x, y, z]; };
  const h1 = add(c, rot([0.095, -0.075, 0])), h2 = add(c, rot([-0.095, -0.075, 0]));
  const O = paint(sphere(c, 0.075, 12, 8), () => EL.O), H1 = paint(sphere(h1, 0.043, 10, 6), () => EL.H), H2 = paint(sphere(h2, 0.043, 10, 6), () => EL.H);
  const B = paint(merge([cyl(c, h1, 0.016, 6), cyl(c, h2, 0.016, 6)]), () => [0.8, 0.8, 0.85]);
  return [O, H1, H2, B];
}
export function statesParts() {
  const parts = [], rnd = rng(9), S = 2.4, GAP = 3.5;
  const box = (cx, nm, info) => {
    const e = [], h = S / 2, p = (i, j, k) => [cx + i * h, j * h, k * h];
    for (let i = -1; i <= 1; i += 2) for (let j = -1; j <= 1; j += 2) { e.push(cyl(p(-1, i, j), p(1, i, j), 0.014, 6), cyl(p(i, -1, j), p(i, 1, j), 0.014, 6), cyl(p(i, j, -1), p(i, j, 1), 0.014, 6)); }
    parts.push(P(nm + ': container', paint(merge(e), () => [0.7, 0.85, 1]), glowM([0.2, 0.4, 0.6], 0.9), info));
  };
  const X = [-GAP, 0, GAP];
  // --- solid: ordered grid, particles touching ---
  box(X[0], 'Solid', 'The container. In a solid the particles are packed tightly and can’t move around.');
  { const m = [], s = 0.5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) m.push.apply(m, water([X[0] + (i - 1.5) * s, (j - 1.5) * s, (k - 1.5) * s], [0, 0, 0.4 * ((i + j + k) % 2 ? 1 : -1) * 0]));
    parts.push(Object.assign(P('Solid (ice): water molecules in a fixed lattice', merge(m), MAT.ball, 'Solid: particles are held in a regular, fixed arrangement by strong forces. They vibrate on the spot but can’t change places. So a solid has a fixed shape and fixed volume, and can’t be compressed. Ice has an open hexagonal lattice, which is why it is less dense than water.'), { vib: { amp: 0.012, speed: 14, phase: 0 } })); }
  // --- liquid: random packing, lower 60% ---
  box(X[1], 'Liquid', 'The container. A liquid fills the bottom of its container and takes its shape.');
  { const groups = [[], [], []]; const pts = []; let tries = 0; while (pts.length < 64 && tries < 5000) { tries++; const p = [(rnd() - 0.5) * 2.0, -1.0 + rnd() * 1.4, (rnd() - 0.5) * 2.0]; if (pts.every(q => len(sub(p, q)) > 0.36)) pts.push(p); }
    pts.forEach((p, i) => groups[i % 3].push.apply(groups[i % 3], water([X[1] + p[0], p[1], p[2]], [rnd() * TAU, rnd() * TAU, rnd() * TAU])));
    groups.forEach((g, i) => parts.push(Object.assign(P('Liquid (water): molecules, group ' + (i + 1), merge(g), MAT.ball, 'Liquid: particles are still close together but can slide past one another, so a liquid flows and takes the shape of its container. It has a fixed volume but no fixed shape, and can hardly be compressed. The forces are weaker than in a solid.'), { vib: { amp: 0.07, speed: 3 + i, phase: i * 2 } })));
    const fl = [[-0.9, -0.2, 0.5], [0.6, -0.7, -0.4]].map(a => arrow([X[1] + a[0], a[1], a[2]], [X[1] + a[0] + 0.5, a[1] + 0.12, a[2]], 0.012, 0.06, 0.035));
    parts.push(P('Liquid: particle movement arrows', paint(merge(fl), () => [1, 0.9, 0.3]), glowM([0.6, 0.5, 0.1], 1), 'Particles move around slowly, sliding past each other.')); }
  // --- gas: widely spaced, 5 groups ---
  box(X[2], 'Gas', 'The container. A gas spreads out to fill the whole container.');
  { const groups = [[], [], [], [], []]; for (let i = 0; i < 20; i++) groups[i % 5].push.apply(groups[i % 5], water([X[2] + (rnd() - 0.5) * 2.1, (rnd() - 0.5) * 2.1, (rnd() - 0.5) * 2.1], [rnd() * TAU, rnd() * TAU, rnd() * TAU]));
    groups.forEach((g, i) => parts.push(Object.assign(P('Gas (steam): molecules, group ' + (i + 1), merge(g), MAT.ball, 'Gas: particles are far apart and move quickly in random directions, colliding with each other and the walls. This collision pressure is what we call gas pressure. A gas has no fixed shape or volume and is easily compressed.'), { vib: { amp: 0.28, speed: 1.6 + i * 0.4, phase: i * 1.7 } })));
    const fl = [[-0.7, 0.6, 0.2, 1.0, 0.4], [0.5, -0.5, 0.6, -0.9, 0.5], [-0.2, -0.8, -0.6, 0.6, -0.9]].map(a => arrow([X[2] + a[0], a[1], a[2]], [X[2] + a[0] + a[3] * 0.7, a[1] + a[4] * 0.5, a[2]], 0.012, 0.06, 0.035));
    parts.push(P('Gas: fast random motion arrows', paint(merge(fl), () => [1, 0.9, 0.3]), glowM([0.6, 0.5, 0.1], 1), 'Gas particles travel in straight lines at hundreds of metres per second until they collide.')); }
  // --- change-of-state arrows ---
  const trans = (xa, xb, y, up, nm, info, col) => parts.push(P(nm, paint(arrow([xa, y, 1.5], [xb, y, 1.5], 0.04, 0.2, 0.11), () => col), glowM(col.map(q => q * 0.4), 1.2), info));
  trans(X[0] + 1.5, X[1] - 1.5, 1.65, true, 'Melting', 'Melting: a solid absorbs heat (latent heat of fusion). The particles vibrate more until they break out of the lattice and can slide past each other. Water melts at 0°C.', [1, 0.6, 0.2]);
  trans(X[1] + 1.5, X[2] - 1.5, 1.65, true, 'Evaporation / boiling', 'Boiling: a liquid absorbs heat (latent heat of vaporisation) and its particles gain enough energy to break away completely. Water boils at 100°C at sea-level pressure. Evaporation is the same change but only at the surface and at any temperature.', [1, 0.4, 0.2]);
  trans(X[1] - 1.5, X[0] + 1.5, -1.65, true, 'Freezing', 'Freezing: a liquid loses heat to its surroundings, its particles slow down and lock into a lattice. Heat is released at constant temperature (0°C for water).', [0.4, 0.7, 1]);
  trans(X[2] - 1.5, X[1] + 1.5, -1.65, true, 'Condensation', 'Condensation: a gas loses heat and its particles slow and clump together to form a liquid, for example dew or the mist on a cold glass.', [0.3, 0.6, 1]);
  const sub_ = [cyl([X[0], 1.45, 1.4], [X[0], 1.45, 1.4], 0.001, 3)];
  // --- heating curve ---
  const HX = 6.5, w = 2.6, h = 2.6, Y0 = -h / 2, T = (t) => Y0 + t / 130 * h * 0.0 + 0;
  const cur = (t0, t1) => t0;
  const px = (q) => HX + q * w / 6, py = (tC) => Y0 + (tC + 40) / 180 * h;
  const seg = [
    ['Heating curve: ice warming (solid)', [[0, -30], [1, 0]], [0.5, 0.8, 1], 'Heating a solid: the temperature rises as the particles vibrate faster (kinetic energy increases).'],
    ['Heating curve: melting plateau (0°C)', [[1, 0], [2, 0]], [1, 0.7, 0.3], 'Melting: the temperature stays at 0°C while heat goes into breaking the bonds between particles, not into speeding them up (latent heat of fusion).'],
    ['Heating curve: water warming (liquid)', [[2, 0], [4, 100]], [0.3, 0.6, 1], 'Heating a liquid: the temperature rises from 0°C to 100°C. The particles move faster. The slope is gentler than for ice because water has a high specific heat capacity.'],
    ['Heating curve: boiling plateau (100°C)', [[4, 100], [5.5, 100]], [1, 0.4, 0.3], 'Boiling: the temperature stays at 100°C while the particles are separated into a gas. It takes much more heat than melting (latent heat of vaporisation is about 7 times greater).'],
    ['Heating curve: steam warming (gas)', [[5.5, 100], [6, 125]], [0.85, 0.85, 0.9], 'Heating a gas: the temperature rises again as the gas particles speed up.']
  ];
  seg.forEach(s => { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([px(lerp(s[1][0][0], s[1][1][0], t)), py(lerp(s[1][0][1], s[1][1][1], t)), 0]); } parts.push(P(s[0], paint(sweep(pts, { r: () => 0.038, seg: 14, around: 8 }), () => s[2]), glowM(s[2].map(q => q * 0.5), 1), s[3])); });
  parts.push(P('Heating curve: temperature axis', paint(arrow([HX - 0.1, py(-40), 0], [HX - 0.1, py(145), 0], 0.018, 0.1, 0.06), () => [0.9, 0.9, 0.95]), MAT.metal, 'Temperature (°C). The vertical axis of the heating curve.'));
  parts.push(P('Heating curve: heat-added axis', paint(arrow([HX - 0.1, py(-40), 0], [px(6.3), py(-40), 0], 0.018, 0.1, 0.06), () => [0.9, 0.9, 0.95]), MAT.metal, 'Heat energy added over time at a steady rate. The horizontal axis of the heating curve.'));
  [[0, 'solid'], [100, 'liquid']].forEach(q => { });
  parts.push(P('Heating curve: 0°C and 100°C guide lines', paint(merge([cyl([HX - 0.1, py(0), 0], [px(6), py(0), 0], 0.006, 5), cyl([HX - 0.1, py(100), 0], [px(6), py(100), 0], 0.006, 5)]), () => [0.6, 0.65, 0.8]), MAT.matte, 'Dashed-style guide lines at the melting point (0°C) and boiling point (100°C) of water.'));
  return fitS(parts, 12.0);
}

// ===================================== periodic table wall =====================================
const RAW = 'H Hydrogen 1.008|He Helium 4.0026|Li Lithium 6.94|Be Beryllium 9.0122|B Boron 10.81|C Carbon 12.011|N Nitrogen 14.007|O Oxygen 15.999|F Fluorine 18.998|Ne Neon 20.180|Na Sodium 22.990|Mg Magnesium 24.305|Al Aluminium 26.982|Si Silicon 28.085|P Phosphorus 30.974|S Sulphur 32.06|Cl Chlorine 35.45|Ar Argon 39.948|K Potassium 39.098|Ca Calcium 40.078|Sc Scandium 44.956|Ti Titanium 47.867|V Vanadium 50.942|Cr Chromium 51.996|Mn Manganese 54.938|Fe Iron 55.845|Co Cobalt 58.933|Ni Nickel 58.693|Cu Copper 63.546|Zn Zinc 65.38|Ga Gallium 69.723|Ge Germanium 72.630|As Arsenic 74.922|Se Selenium 78.971|Br Bromine 79.904|Kr Krypton 83.798|Rb Rubidium 85.468|Sr Strontium 87.62|Y Yttrium 88.906|Zr Zirconium 91.224|Nb Niobium 92.906|Mo Molybdenum 95.95|Tc Technetium 98|Ru Ruthenium 101.07|Rh Rhodium 102.91|Pd Palladium 106.42|Ag Silver 107.87|Cd Cadmium 112.41|In Indium 114.82|Sn Tin 118.71|Sb Antimony 121.76|Te Tellurium 127.60|I Iodine 126.90|Xe Xenon 131.29|Cs Caesium 132.91|Ba Barium 137.33|La Lanthanum 138.91|Ce Cerium 140.12|Pr Praseodymium 140.91|Nd Neodymium 144.24|Pm Promethium 145|Sm Samarium 150.36|Eu Europium 151.96|Gd Gadolinium 157.25|Tb Terbium 158.93|Dy Dysprosium 162.50|Ho Holmium 164.93|Er Erbium 167.26|Tm Thulium 168.93|Yb Ytterbium 173.05|Lu Lutetium 174.97|Hf Hafnium 178.49|Ta Tantalum 180.95|W Tungsten 183.84|Re Rhenium 186.21|Os Osmium 190.23|Ir Iridium 192.22|Pt Platinum 195.08|Au Gold 196.97|Hg Mercury 200.59|Tl Thallium 204.38|Pb Lead 207.2|Bi Bismuth 208.98|Po Polonium 209|At Astatine 210|Rn Radon 222|Fr Francium 223|Ra Radium 226|Ac Actinium 227|Th Thorium 232.04|Pa Protactinium 231.04|U Uranium 238.03|Np Neptunium 237|Pu Plutonium 244|Am Americium 243|Cm Curium 247|Bk Berkelium 247|Cf Californium 251|Es Einsteinium 252|Fm Fermium 257|Md Mendelevium 258|No Nobelium 259|Lr Lawrencium 266|Rf Rutherfordium 267|Db Dubnium 268|Sg Seaborgium 269|Bh Bohrium 270|Hs Hassium 277|Mt Meitnerium 278|Ds Darmstadtium 281|Rg Roentgenium 282|Cn Copernicium 285|Nh Nihonium 286|Fl Flerovium 289|Mc Moscovium 290|Lv Livermorium 293|Ts Tennessine 294|Og Oganesson 294';
const ELS = RAW.split('|').map((s, i) => { const q = s.split(' '); return { z: i + 1, sym: q[0], name: q[1], mass: q[2] }; });
const GASES = new Set(['H', 'He', 'N', 'O', 'F', 'Ne', 'Cl', 'Ar', 'Kr', 'Xe', 'Rn']), LIQ = new Set(['Br', 'Hg']);
const NATURAL_TO = 92, SYNTH_NOTE = 'Man-made (synthetic) element: it does not occur naturally in useful amounts and is made in nuclear reactors or particle accelerators.';
// layout: period (1..7), group (1..18) ; f-block placed on 2 extra rows
function place(z) {
  if (z === 1) return [1, 1]; if (z === 2) return [1, 18];
  const lens = [2, 8, 8, 18, 18, 32, 32], starts = [3, 11, 19, 37, 55, 87]; let per = 2, zi = 3;
  for (let p = 2; p <= 7; p++) { const n = lens[p - 1]; if (z < zi + n) { per = p; break; } zi += n; per = p; }
  const k = z - zi;
  if (per === 2 || per === 3) return [per, k < 2 ? k + 1 : k + 11];
  if (per === 4 || per === 5) return [per, k + 1];
  // periods 6 and 7: s (2), f (14), d (10), p (6)
  if (k < 2) return [per, k + 1];
  if (k < 16) return ['f', per, k - 2];            // lanthanide / actinide row, index 0..13
  return [per, k - 16 + 3 + 0];                     // group 3..18 (La/Ac placed in f row; Lu/Lr start group 3)
}
const CAT = {
  alkali: [0.95, 0.45, 0.4], alkaline: [0.98, 0.7, 0.35], transition: [0.55, 0.7, 0.95], post: [0.55, 0.85, 0.8], metalloid: [0.7, 0.85, 0.45], nonmetal: [0.5, 0.9, 0.55], halogen: [0.95, 0.9, 0.35], noble: [0.75, 0.6, 0.95], lanth: [0.95, 0.6, 0.8], actin: [0.85, 0.5, 0.7], unknown: [0.7, 0.7, 0.75]
};
const CATNAME = { alkali: 'Alkali metal', alkaline: 'Alkaline earth metal', transition: 'Transition metal', post: 'Post-transition metal', metalloid: 'Metalloid', nonmetal: 'Reactive nonmetal', halogen: 'Halogen', noble: 'Noble gas', lanth: 'Lanthanide', actin: 'Actinide', unknown: 'Unknown properties (predicted)' };
function category(e, pos) {
  const z = e.z; if (z >= 109 && z !== 113 && z !== 114 && z !== 115 && z !== 116) return 'unknown'; if (z === 113 || z === 114 || z === 115 || z === 116) return 'unknown';
  if (z === 118) return 'unknown'; if (z === 117) return 'unknown';
  if (z === 2 || z === 10 || z === 18 || z === 36 || z === 54 || z === 86) return 'noble';
  if (z === 9 || z === 17 || z === 35 || z === 53 || z === 85) return 'halogen';
  if (pos[0] === 'f' || z === 57 || z === 89) return pos[1] === 6 || z === 57 ? 'lanth' : 'actin';
  if (z >= 58 && z <= 71) return 'lanth'; if (z >= 90 && z <= 103) return 'actin';
  if ([3, 11, 19, 37, 55, 87].includes(z)) return 'alkali';
  if ([4, 12, 20, 38, 56, 88].includes(z)) return 'alkaline';
  if ([5, 14, 32, 33, 51, 52].includes(z)) return 'metalloid';
  if ([1, 6, 7, 8, 15, 16, 34].includes(z)) return 'nonmetal';
  if ([13, 31, 49, 50, 81, 82, 83, 84].includes(z)) return 'post';
  return 'transition';
}
const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
const CAP = { s: 2, p: 6, d: 10, f: 14 };
const EXC = { 24: '[Ar] 3d⁵ 4s¹', 29: '[Ar] 3d¹⁰ 4s¹', 41: '[Kr] 4d⁴ 5s¹', 42: '[Kr] 4d⁵ 5s¹', 44: '[Kr] 4d⁷ 5s¹', 45: '[Kr] 4d⁸ 5s¹', 46: '[Kr] 4d¹⁰', 47: '[Kr] 4d¹⁰ 5s¹', 57: '[Xe] 5d¹ 6s²', 58: '[Xe] 4f¹ 5d¹ 6s²', 64: '[Xe] 4f⁷ 5d¹ 6s²', 78: '[Xe] 4f¹⁴ 5d⁹ 6s¹', 79: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', 89: '[Rn] 6d¹ 7s²', 90: '[Rn] 6d² 7s²', 91: '[Rn] 5f² 6d¹ 7s²', 92: '[Rn] 5f³ 6d¹ 7s²', 93: '[Rn] 5f⁴ 6d¹ 7s²', 96: '[Rn] 5f⁷ 6d¹ 7s²', 103: '[Rn] 5f¹⁴ 7s² 7p¹' };
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n) => String(n).split('').map(d => SUP[+d]).join('');
const NOBLE = [[2, 'He'], [10, 'Ne'], [18, 'Ar'], [36, 'Kr'], [54, 'Xe'], [86, 'Rn']];
function econfig(z) {
  if (EXC[z]) return EXC[z];
  let left = z, out = []; for (const o of ORDER) { if (left <= 0) break; const cap = CAP[o[1]], n = Math.min(cap, left); out.push([o, n]); left -= n; }
  let core = null, skip = 0; for (const q of NOBLE) if (z > q[0]) { core = q; } let acc = 0, idx = 0;
  if (core) { let s = 0; for (; idx < out.length; idx++) { s += out[idx][1]; if (s === core[0]) { idx++; break; } } }
  const rest = out.slice(core ? idx : 0).sort((a, b) => (+a[0][0] * 10 + 'spdf'.indexOf(a[0][1])) - (+b[0][0] * 10 + 'spdf'.indexOf(b[0][1])));
  return (core ? '[' + core[1] + '] ' : '') + rest.map(q => q[0] + sup(q[1])).join(' ');
}
function blockOf(z, pos) { if (pos[0] === 'f' || z === 57 || z === 89) return 'f'; const g = pos[1]; if (z === 2) return 's'; return g <= 2 ? 's' : g <= 12 ? 'd' : 'p'; }
function rel(e, pos) { // relative atomic size (0.3..1) from period / group trends (not data)
  const per = pos[0] === 'f' ? pos[1] : pos[0], g = pos[0] === 'f' ? 3 : pos[1];
  let r = 0.35 + per * 0.07 - (g > 2 && g < 13 ? 0.06 : 0) * 0 - Math.max(0, g - 12) * 0.018 - (g > 2 && g <= 12 ? (g - 2) * 0.0 : 0);
  if (g >= 13) r -= (g - 12) * 0.015; if (per >= 6) r -= 0.04; if (e.z === 2 || e.z === 10 || e.z === 18 || e.z === 36 || e.z === 54 || e.z === 86 || e.z === 118) r -= 0.04;
  if (g === 1 || g === 2) r += 0.12 - (g - 1) * 0.04; if (e.z === 1) r = 0.3;
  return clamp(r, 0.28, 1.0);
}
export function periodicParts() {
  const parts = [], CW = 1.0, CH = 1.0, GX = 1.08, GY = 1.08, tilt = -0.6;
  const rotX = (m) => { const a = m.pos, c = Math.cos(tilt), s = Math.sin(tilt); for (let i = 0; i < a.length; i += 3) { const y = a[i + 1], z = a[i + 2]; a[i + 1] = y * c - z * s; a[i + 2] = y * s + z * c; } return m; };
  const n = [0, -Math.sin(tilt), Math.cos(tilt)];
  ELS.forEach(e => {
    const pos = place(e.z); let col, row;
    if (pos[0] === 'f') { col = 3 + pos[2]; row = pos[1] === 6 ? 8.9 : 9.9; } else { col = pos[1]; row = pos[0]; }
    const posTag = pos[0] === 'f' ? [pos[1], 3] : pos;
    const cat = category(e, pos), r = rel(e, pos.length === 3 ? ['f', pos[1]] : pos), hgt = 0.18 + 0.7 * r;
    const cx = (col - 9.5) * GX, cy = -(row - 4.5) * GY;
    const m = boxMesh([cx, cy, hgt / 2 - 0.0], [CW / 2 * 0.96, CH / 2 * 0.96, hgt / 2]);
    paint(m, () => CAT[cat]); rotX(m);
    const per = pos[0] === 'f' ? pos[1] : pos[0], grp = pos[0] === 'f' ? 'f-block (no group number)' : String(pos[1]);
    const st = GASES.has(e.sym) ? 'gas' : LIQ.has(e.sym) ? 'liquid' : (e.z > 104 ? 'unknown (predicted solid)' : 'solid');
    const info = e.name + ' (' + e.sym + '), atomic number ' + e.z + '. Atomic mass ' + e.mass + (e.z === 43 || e.z === 61 || e.z === 89 || e.z > 92 || e.z === 84 || e.z === 85 || e.z === 86 || e.z === 87 || e.z === 88 ? ' (of the most stable isotope)' : '') + '. ' + CATNAME[cat] + '; ' + blockOf(e.z, pos) + '-block; period ' + per + ', group ' + grp + '. State at room temperature: ' + st + '. Electron configuration: ' + econfig(e.z) + '.' + (e.z > NATURAL_TO || e.z === 43 || e.z === 61 ? ' ' + SYNTH_NOTE : '') + ' Block height = rough relative atomic size.';
    parts.push(P(e.name + ' (' + e.sym + ', Z=' + e.z + ')', m, Object.assign({}, MAT.plastic, { rough: 0.35 }), info, { label: { text: e.sym, sub: String(e.z), name: e.name.length > 9 ? e.name.slice(0, 9) : e.name, n: n, color: '#101820' } }));
  });
  // legend key blocks
  Object.keys(CAT).forEach((k, i) => { const x = (2 + i * 1.25 - 9.5) * GX + 0.0, y = -(10.9 - 4.5) * GY; const m = boxMesh([x, y, 0.08], [0.2, 0.2, 0.08]); paint(m, () => CAT[k]); rotX(m); parts.push(P('Key: ' + CATNAME[k], m, MAT.plastic, 'Colour key for the element groups: ' + CATNAME[k] + '.')); });
  return fitS(parts, 12.5);
}
