// =====================================================================================
// HOLOSENSE physics models: AC generator, DC motor/generator, optical bench, atom experiments.
// Parts flagged with spin:{axis, speed, pivot} are turned by realistic.js.
// =====================================================================================
import { S, P, MAT, mix3, flat, boxMesh, sphere, cyl, cone, ring, arrow, merged, moveParts, EL, fit, tint, PI, TAU, add, sub, mul, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, xf, merge, circlePts, gridMesh, rng, cross } from './kit.js';

const COPPER = [0.80, 0.42, 0.22], STEELC = [0.72, 0.74, 0.78], WOOD = [0.52, 0.34, 0.18], CARBON = [0.08, 0.08, 0.09];

// ===================================== generator / motor =====================================
function machine(kind) {
  const parts = [], dc = kind === 'dc', SP = 1.8, AX = [0, 0, 1];
  const spin = { axis: AX, speed: SP, pivot: 'Axle' };
  // base and supports
  parts.push(P('Base board', flat(boxMesh([0, -1.15, 0.25], [2.4, 0.07, 1.9]), WOOD), MAT.matte, 'Wooden base that holds the machine steady.', { fixed: true }));
  [-1.2, 0.95].forEach((z, i) => {
    const m = merge([boxMesh([0, -0.62, z], [0.16, 0.42, 0.07]), ring([0, 0, z], [0, 0, 1], 0.1, 0.045, 18)]); flat(m, [0.45, 0.47, 0.52]);
    parts.push(P(i ? 'Bearing stand (front)' : 'Bearing stand (back)', m, MAT.steel, 'Holds the axle and lets it turn smoothly.', { fixed: true }));
  });
  // magnets (field is horizontal, from N to S)
  const pole = (x, col, nm, info) => { const sg = Math.sign(x), m = merge([boxMesh([x, 0, 0], [0.3, 0.62, 0.8]), boxMesh([sg * 1.75, -0.08, 0], [0.22, 0.78, 0.85])]); paint(m, (px, py, pz) => (Math.abs(px) < 1.5 ? mix3(col, [0.85, 0.87, 0.9], 0.3 + 0.1 * fbm3(px * 6, py * 6, pz * 6, 2)) : mix3([0.3, 0.32, 0.36], col, 0.25))); parts.push(P(nm, m, MAT.metal, info, { fixed: true })); };
  pole(-1.15, [0.86, 0.15, 0.15], 'North pole of the magnet', 'The north pole of the permanent magnet. Magnetic field lines leave from here and run to the south pole.');
  pole(1.15, [0.15, 0.30, 0.86], 'South pole of the magnet', 'The south pole of the magnet. Field lines enter here. The field between the poles is almost uniform.');
  const fl = [];
  [-0.45, -0.15, 0.15, 0.45].forEach(y => [-0.6, 0, 0.6].forEach(z => { fl.push(arrow([-0.82, y, z], [0.82, y, z], 0.012, 0.09, 0.034)); }));
  parts.push(P('Iron yoke', flat(boxMesh([0, -0.92, 0], [1.97, 0.14, 0.85]), [0.3, 0.32, 0.36]), MAT.steel, 'Soft iron that joins the two poles and carries the magnetic field between them.', { fixed: true }));
  parts.push(P('Magnetic field lines', paint(merge(fl), () => [0.55, 0.9, 1.0]), Object.assign({}, MAT.glowing([0.2, 0.6, 0.8], 0.6)), 'Imaginary lines that show the direction of the magnetic field, from north to south. The coil cuts through these lines as it turns.', { fixed: true }));
  // axle
  parts.push(P('Axle', flat(cyl([0, 0, -1.55], [0, 0, 2.0], 0.05, 16), STEELC), MAT.steel, 'Steel shaft that carries the coil. Turning the crank (or the motor torque) rotates it.', { spin }));
  // coil: 4 turns of copper wire
  const W = 0.62, Lc = 0.74, loops = [];
  for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 0.05; const pts = [[-W, y, -Lc], [W, y, -Lc], [W, y, Lc], [-W, y, Lc], [-W, y, -Lc], [W, y, -Lc]]; loops.push(sweep(pts, { r: 0.018, seg: 60, around: 8 })); }
  parts.push(P('Armature coil (rotor)', paint(merge(loops), tint(COPPER, 0.08, 14)), MAT.copper, dc ? 'Rectangular coil of insulated copper wire. In the motor, current in the coil feels a force in the magnetic field and turns. In a generator, turning it makes current.' : 'Rectangular coil of copper wire that is turned in the magnetic field. The changing flux through the coil induces an alternating emf (Faraday\'s law).', { spin }));
  // coil end leads
  parts.push(P('Coil leads', paint(merge([cyl([W, -0.07, Lc], [0.03, -0.03, 1.12], 0.016, 8), cyl([-W, 0.07, Lc], [-0.03, 0.03, 1.42], 0.016, 8)]), () => [0.85, 0.75, 0.2]), MAT.plastic, 'Insulated wires that connect the two ends of the coil to the slip rings or commutator.', { spin }));
  // slip rings (AC) or split-ring commutator (DC)
  if (!dc) {
    parts.push(P('Slip ring 1', flat(ring([0, 0, 1.12], [0, 0, 1], 0.2, 0.06, 28), [0.85, 0.55, 0.28]), MAT.copper, 'Complete copper ring joined to one end of the coil. The brush stays in contact with it all the time, so the current keeps changing direction (AC).', { spin }));
    parts.push(P('Slip ring 2', flat(ring([0, 0, 1.42], [0, 0, 1], 0.2, 0.06, 28), [0.85, 0.55, 0.28]), MAT.copper, 'Second complete ring joined to the other end of the coil.', { spin }));
  } else {
    const half = (a0, nm) => { const pts = []; for (let i = 0; i <= 14; i++) { const a = a0 + i / 14 * (PI - 0.22); pts.push([0.2 * Math.cos(a), 0.2 * Math.sin(a), 1.28]); } const m = sweep(pts, { r: 0.06, seg: 28, around: 10 }); return m; };
    parts.push(P('Commutator half ring A', flat(merge([half(0.11), cyl([0, 0, 1.12], [0.14, 0, 1.28], 0.01, 6)]), [0.88, 0.58, 0.3]), MAT.copper, 'One half of the split ring. It is joined to one end of the coil.', { spin }));
    parts.push(P('Commutator half ring B', flat(merge([half(PI + 0.11)]), [0.88, 0.58, 0.3]), MAT.copper, 'The other half of the split ring. The tiny gap between the halves is where the brushes swap over every half turn, reversing the current in the coil so the push on the coil always keeps the same direction.', { spin }));
  }
  // brushes
  const bz = dc ? [1.28, 1.28] : [1.12, 1.42];
  const bpos = dc ? [[0, 0.3, 1.28], [0, -0.3, 1.28]] : [[0, 0.3, 1.12], [0, 0.3, 1.42]];
  parts.push(P('Carbon brushes', flat(merge(bpos.map(p => boxMesh(p, [0.07, 0.11, 0.08]))), CARBON), MAT.rubber, 'Blocks of carbon pressed lightly against the rings by springs. They carry current between the rotating coil and the outside circuit.', { fixed: true }));
  parts.push(P('Brush springs and holders', flat(merge(bpos.map((p, i) => merge([sweep([[p[0], p[1] + (i && dc ? -0.12 : 0.12), p[2]], [p[0], p[1] + (i && dc ? -0.24 : 0.24), p[2]], [p[0], p[1] + (i && dc ? -0.3 : 0.3), p[2]]], { r: 0.02, seg: 6, around: 8 }), boxMesh([p[0], p[1] + (i && dc ? -0.36 : 0.36), p[2]], [0.09, 0.03, 0.1])]))), [0.55, 0.57, 0.6]), MAT.steel, 'Springs keep each brush in firm contact with the ring.', { fixed: true }));
  // external circuit
  const wire = (pts, col) => sweep(pts, { r: 0.018, seg: pts.length * 14, around: 8 });
  if (!dc) {
    const w1 = wire([[0, 0.66, 1.12], [0.3, 0.9, 1.12], [1.5, 0.9, 1.12], [1.8, 0.2, 1.12], [1.8, -0.35, 1.12]]), w2 = wire([[0, 0.66, 1.42], [0.3, 0.8, 1.42], [1.2, 0.8, 1.42], [1.5, 0.1, 1.42], [1.7, -0.35, 1.42]]);
    parts.push(P('Connecting wires', paint(merge([w1, w2]), () => [0.15, 0.15, 0.17]), MAT.rubber, 'Wires that carry the generated current to the lamp.', { fixed: true }));
    // lamp
    const bulb = sphere([1.75, -0.12, 1.3], 0.26, 28, 20);
    parts.push(P('Lamp (load)', paint(bulb, () => [0.85, 0.95, 1.0]), MAT.glass, 'A small bulb. It glows when the generator makes a current. It flickers in step with the alternating current.', { fixed: true }));
    parts.push(P('Lamp filament', paint(sweep([[1.65, -0.3, 1.3], [1.7, -0.12, 1.3], [1.8, -0.12, 1.3], [1.85, -0.3, 1.3]], { r: 0.012, seg: 16, around: 6 }), () => [1, 0.9, 0.5]), MAT.glowing([1, 0.75, 0.3], 2.0), 'Thin tungsten wire that heats up and glows.', { fixed: true }));
    parts.push(P('Lamp base', paint(merge([cyl([1.75, -0.6, 1.3], [1.75, -0.36, 1.3], 0.13, 16), boxMesh([1.75, -1.0, 1.3], [0.26, 0.04, 0.2])]), () => [0.6, 0.6, 0.65]), MAT.metal, 'Screw cap and stand of the lamp.', { fixed: true }));
  } else {
    const w1 = wire([[0, 0.66, 1.28], [0.3, 0.85, 1.28], [1.2, 0.85, 1.28], [1.5, 0.2, 1.28], [1.6, -0.4, 1.28]]), w2 = wire([[0, -0.66, 1.28], [0.3, -0.85, 1.28], [1.1, -0.85, 1.4], [1.5, -0.6, 1.4], [1.9, -0.4, 1.4]]);
    parts.push(P('Connecting wires', paint(merge([w1, w2]), () => [0.15, 0.15, 0.17]), MAT.rubber, 'Wires that join the brushes to the battery.', { fixed: true }));
    parts.push(P('Battery (DC supply)', paint(merge([cyl([1.75, -0.78, 1.3], [1.75, -0.1, 1.3], 0.2, 20)]), (x, y) => (y > -0.2 ? [0.8, 0.8, 0.82] : mix3([0.12, 0.35, 0.8], [0.9, 0.7, 0.1], smooth(-0.55, -0.4, y)))), MAT.plastic, 'A cell that supplies direct current. With a battery connected the machine works as an electric motor; if you turn the crank instead it works as a DC generator.', { fixed: true }));
    parts.push(P('Battery terminals', paint(merge([cyl([1.75, -0.1, 1.3], [1.75, -0.04, 1.3], 0.07, 12)]), () => [0.85, 0.85, 0.88]), MAT.metal, 'The + terminal (top) and the - terminal (base) of the cell.', { fixed: true }));
    // force arrows on coil sides (Fleming's left hand rule)
    const f1 = arrow([W, 0.06, 0], [W, 0.54, 0], 0.016, 0.1, 0.045), f2 = arrow([-W, -0.06, 0], [-W, -0.54, 0], 0.016, 0.1, 0.045);
    parts.push(P('Force on coil sides', paint(merge([f1, f2]), () => [1.0, 0.85, 0.2]), MAT.glowing([0.8, 0.6, 0.1], 0.7), 'The magnetic force on each long side of the coil. The two forces point in opposite directions, so together they twist the coil (a torque). Fleming\'s left-hand rule gives the direction.', { spin }));
  }
  // crank
  parts.push(P('Hand crank', paint(merge([cyl([0, 0, -1.55], [0, 0, -1.78], 0.06, 12), cyl([0, 0, -1.78], [0, 0.55, -1.78], 0.045, 10), cyl([0, 0.55, -1.78], [0, 0.55, -2.1], 0.07, 14), sphere([0, 0.55, -2.12], 0.08, 14, 10)]), () => [0.55, 0.57, 0.62]), MAT.steel, dc ? 'Turn this handle by hand to use the machine as a generator.' : 'Turn this handle to rotate the coil. Faster turning gives a bigger voltage and a higher frequency.', { spin }));
  return fit(parts, 4.4);
}
export const acGeneratorParts = () => machine('ac');
export const dcMotorParts = () => machine('dc');

// ===================================== optical bench =====================================
function prismMesh(tri, z0, z1) {
  const pos = [], idx = [], n = tri.length;
  const cen = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3, (z0 + z1) / 2];
  const quad = (a, b, c, d) => { const o = pos.length / 3; [a, b, c, d].forEach(p => pos.push(p[0], p[1], p[2])); const nn = cross(sub(b, a), sub(c, a)); const mid = [(a[0] + c[0]) / 2 - cen[0], (a[1] + c[1]) / 2 - cen[1], (a[2] + c[2]) / 2 - cen[2]]; if (nn[0] * mid[0] + nn[1] * mid[1] + nn[2] * mid[2] >= 0) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else idx.push(o, o + 2, o + 1, o, o + 3, o + 2); };
  for (let i = 0; i < n; i++) { const a = tri[i], b = tri[(i + 1) % n]; quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]); }
  const cap = (z) => { const o = pos.length / 3; tri.forEach(p => pos.push(p[0], p[1], z)); const nn = z > cen[2] ? 1 : -1; const cr = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]); if ((cr > 0) === (nn > 0)) idx.push(o, o + 1, o + 2); else idx.push(o, o + 2, o + 1); };
  cap(z0); cap(z1);
  return { pos: pos, idx: idx, col: null };
}
export function opticsParts() {
  const parts = [], f = 1.2, u = 3.4, h = 0.7, v = 1 / (1 / f - 1 / u), im = -h * v / u, AY = 0;
  // rail with scale
  parts.push(P('Optical bench rail', paint(boxMesh([0, -1.15, 0], [4.8, 0.08, 0.2]), (x, y, z) => mix3([0.3, 0.32, 0.36], [0.5, 0.52, 0.56], 0.5 + 0.5 * fbm3(x * 3, y * 3, z * 3, 2))), MAT.metal, 'Straight metal rail with a ruler. The lens, object and screen slide along it.', { fixed: true }));
  const ticks = []; for (let x = -4.6; x <= 4.61; x += 0.2) ticks.push(boxMesh([x, -1.065, 0.19], [0.006, Math.abs(Math.round(x * 5) % 5) === 0 ? 0.035 : 0.02, 0.005]));
  parts.push(P('Rail scale', flat(merge(ticks), [0.05, 0.05, 0.05]), MAT.matte, 'Ruler marks on the rail used to measure the object distance u and image distance v.', { fixed: true }));
  const post = (x, hgt, nm, info) => parts.push(P(nm, flat(merge([boxMesh([x, -1.15 + (hgt + 0.1) / 2 * 0 + (-0.07 + hgt / 2), 0], [0.05, hgt / 2, 0.05]), boxMesh([x, -1.07, 0], [0.18, 0.04, 0.22])]), [0.35, 0.37, 0.42]), MAT.steel, info, { fixed: true }));
  // principal axis (dashes)
  const dash = []; for (let x = -4.5; x < 4.5; x += 0.2) dash.push(cyl([x, AY, 0.02], [x + 0.11, AY, 0.02], 0.008, 6));
  parts.push(P('Principal axis', flat(merge(dash), [0.95, 0.95, 1]), MAT.glowing([0.5, 0.5, 0.6], 0.5), 'Straight line through the optical centre of the lens, at right angles to it.', { fixed: true }));
  // lens (biconvex, axis along x)
  const R = 0.95, T = 0.2, prof = []; for (let i = 0; i <= 24; i++) { const r = R * i / 24; prof.push([r, T * (1 - (r / R) * (r / R))]); } for (let i = 24; i >= 0; i--) { const r = R * i / 24; prof.push([r, -T * (1 - (r / R) * (r / R))]); }
  const lensM = lathe(prof, 56); xf(lensM, { r: [0, 0, PI / 2] });
  parts.push(P('Convex lens', paint(lensM, () => [0.8, 0.95, 1.0]), Object.assign({}, MAT.glass, { opacity: 0.38 }), 'Thicker in the middle. It bends parallel rays towards its focus and can form a real, inverted image. Here f = 1.2 units.', { fixed: true }));
  parts.push(P('Lens holder', flat(merge([ring([0, AY, 0], [1, 0, 0], R + 0.04, 0.04, 40), boxMesh([0, -1.1 + 0.15, 0], [0.04, 0.17, 0.04]), boxMesh([0, -1.0 - 0.07 + 0.05, 0], [0.04, 0.04, 0.04])]), [0.3, 0.32, 0.36]), MAT.steel, 'Ring frame that holds the lens upright on the rail.', { fixed: true }));
  parts.push(P('Support post of lens', flat(boxMesh([0, -0.5 - 0.1, 0], [0.05, 0.4, 0.05]), [0.35, 0.37, 0.42]), MAT.steel, 'Post that clamps the lens frame to the rail.', { fixed: true }));
  // object and image
  const OX = -u;
  parts.push(P('Object (arrow)', paint(arrow([OX, AY, 0], [OX, AY + h, 0], 0.03, 0.14, 0.07), () => [0.95, 0.2, 0.15]), MAT.glowing([0.5, 0.05, 0.03], 0.6), 'The object, 3.4 units from the lens, which is beyond 2F. The image will be real, inverted and smaller.'));
  parts.push(P('Object holder', flat(merge([boxMesh([OX, -0.6, 0], [0.04, 0.55, 0.04]), boxMesh([OX, -1.07, 0], [0.16, 0.04, 0.2])]), [0.35, 0.37, 0.42]), MAT.steel, 'Slider that holds the object on the rail.', { fixed: true }));
  const SX = v + 0.06;
  parts.push(P('Screen', paint(boxMesh([SX, AY - 0.1, 0], [0.025, 0.75, 0.75]), (x, y, z) => [0.95, 0.95, 0.93]), MAT.matte, 'White screen. Move it until the image is sharp; then its distance from the lens is the image distance v.', { fixed: true }));
  parts.push(P('Screen holder', flat(merge([boxMesh([SX, -0.7, 0], [0.04, 0.35, 0.04]), boxMesh([SX, -1.07, 0], [0.16, 0.04, 0.2])]), [0.35, 0.37, 0.42]), MAT.steel, 'Slider that holds the screen.', { fixed: true }));
  parts.push(P('Real inverted image', paint(arrow([v, AY, 0.03], [v, AY + im, 0.03], 0.024, 0.11, 0.055), () => [0.2, 0.9, 0.3]), MAT.glowing([0.05, 0.5, 0.1], 0.8), 'The image formed on the screen: real (it can be caught on a screen), inverted and smaller than the object (magnification about -0.55).'));
  // F and 2F
  const mk = (x, r, c, nm, info) => parts.push(P(nm, flat(sphere([x, AY, 0], r, 14, 10), c), MAT.glowing(c.map(q => q * 0.5), 0.8), info, { fixed: true }));
  mk(f, 0.06, [1, 0.85, 0.2], 'Principal focus F (right)', 'Rays parallel to the axis meet at this point after passing through the lens.');
  mk(-f, 0.06, [1, 0.85, 0.2], 'Principal focus F (left)', 'A ray that passes through this point comes out parallel to the axis.');
  mk(2 * f, 0.05, [1, 0.5, 0.2], 'Point 2F (right)', 'A distance 2f from the lens. An object here gives an image of the same size.');
  mk(-2 * f, 0.05, [1, 0.5, 0.2], 'Point 2F (left)', 'A distance 2f from the lens on the object side.');
  mk(0, 0.04, [1, 1, 1], 'Optical centre O', 'The centre of the lens. A ray through O goes straight on, without bending.');
  // light rays
  const tip = [OX, AY + h, 0], I = [v, AY + im, 0];
  const poly = (pts, n) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) o.push(add(mul(pts[i], 1 - k / n), mul(pts[i + 1], k / n))); o.push(pts[pts.length - 1]); return o; };
  const rayT = (pts0, c, nm, info) => { const pts = poly(pts0, 8); parts.push(P(nm, paint(sweep(pts, { r: 0.016, seg: pts.length * 2, around: 6 }), () => c), MAT.glowing(c.map(q => q * 0.6), 1.1), info, { fixed: true })); };
  rayT([tip, [0, AY + h, 0], I], [1, 0.25, 0.25], 'Ray 1 (parallel to the axis)', 'A ray parallel to the principal axis bends at the lens and passes through the focus F on the other side.');
  rayT([tip, [0, AY, 0], I], [0.3, 1, 0.4], 'Ray 2 (through the centre)', 'A ray through the optical centre goes straight through without bending.');
  const y3 = h - h / (u - f) * u; rayT([tip, [-f, AY, 0], [0, AY + y3, 0], I], [1, 0.9, 0.3], 'Ray 3 (through the focus)', 'A ray that passes through the focus on the object side comes out of the lens parallel to the axis.');
  // lamp
  parts.push(P('Light source', flat(merge([boxMesh([-4.55, -0.15, 0], [0.22, 0.4, 0.3]), boxMesh([-4.55, -1.07, 0], [0.22, 0.04, 0.22])]), [0.2, 0.22, 0.26]), MAT.metal, 'Lamp housing that lights the object.', { fixed: true }));
  parts.push(P('Lamp window', flat(boxMesh([-4.31, -0.15, 0], [0.01, 0.28, 0.2]), [1, 0.95, 0.7]), MAT.glowing([1, 0.9, 0.5], 1.3), 'Bright opening of the lamp.', { fixed: true }));
  // prism + dispersion, in front of the bench
  const pz = 2.3, px = -1.0;
  const tri = [[-0.55 + px, -0.45], [0.55 + px, -0.45], [0 + px, 0.5]];
  parts.push(P('Glass prism', paint(prismMesh(tri, pz - 0.4, pz + 0.4), () => [0.75, 0.92, 1.0]), Object.assign({}, MAT.glass, { opacity: 0.4 }), 'A triangular block of glass. White light is refracted at both faces and splits into the colours of the spectrum because each colour bends by a different amount.', { fixed: true }));
  parts.push(P('Prism stand', flat(merge([boxMesh([px, -1.07, pz], [0.8, 0.04, 0.5]), boxMesh([px, -0.78, pz], [0.65, 0.04, 0.42])]), [0.3, 0.32, 0.36]), MAT.steel, 'Base on which the prism rests.', { fixed: true }));
  parts.push(P('White light ray', paint(sweep([[-4.0, 0.02, pz], [-0.28 + px, 0.02, pz], [0.359 + px, -0.12, pz]], { r: 0.02, seg: 12, around: 6 }), () => [1, 1, 1]), MAT.glowing([0.8, 0.8, 0.8], 1.4), 'A narrow beam of white light entering the prism.', { fixed: true }));
  const cols = [[0.55, 0.0, 0.9, 'Violet'], [0.3, 0.2, 1.0, 'Indigo'], [0.1, 0.4, 1.0, 'Blue'], [0.1, 0.9, 0.3, 'Green'], [1.0, 0.95, 0.1, 'Yellow'], [1.0, 0.55, 0.05, 'Orange'], [1.0, 0.1, 0.05, 'Red']];
  cols.forEach((c, i) => { const ang = (29.5 - i * 0.9) * PI / 180, E = [0.359 + px, -0.12, pz], d = [Math.cos(ang), -Math.sin(ang), 0]; parts.push(P(c[3] + ' ray', paint(sweep([E, add(E, mul(d, 2.6))], { r: 0.014, seg: 6, around: 6 }), () => c.slice(0, 3)), MAT.glowing(c.slice(0, 3).map(q => q * 0.6), 1.3), c[3] + ' light is bent ' + (i < 3 ? 'the most (shortest wavelength)' : i > 4 ? 'the least (longest wavelength)' : 'by an in-between amount') + ' as it passes through the prism.', { fixed: true })); });
  return fit(parts, 6.4);
}

// ===================================== Rutherford + Bohr =====================================
export function atomExperimentParts() {
  const parts = [], C = [-1.8, 0, 0], RS = 2.0;
  // lead source box with a channel
  parts.push(P('Radioactive source in lead block', flat(merge([boxMesh([-4.15, 0, 0], [0.4, 0.55, 0.55])]), [0.38, 0.4, 0.46]), MAT.metal, 'Lead block with a narrow channel. Radium or polonium inside emits alpha particles, which come out as a thin beam.'));
  parts.push(P('Source opening', flat(cyl([-3.78, 0, 0], [-3.7, 0, 0], 0.07, 14), [0.02, 0.02, 0.03]), MAT.matte, 'The slit where the alpha beam leaves.'));
  // gold foil
  const foil = boxMesh(C, [0.05, 1.0, 1.0]); paint(foil, (x, y, z) => mix3([0.95, 0.75, 0.22], [1.0, 0.88, 0.45], 0.5 + 0.5 * fbm3(x * 12, y * 12, z * 12, 2)));
  parts.push(P('Thin gold foil', foil, Object.assign({}, MAT.metal, { rough: 0.2, opacity: 0.95 }), 'Gold hammered about 100 nm thin (a few hundred atoms deep) so that alpha particles can pass through.'));
  // magnified atom with nucleus
  const atom = sphere([C[0], 0, 0.0], 0.55, 28, 20);
  parts.push(P('Gold atom (magnified)', paint(atom, () => [0.6, 0.8, 1]), Object.assign({}, MAT.glass, { opacity: 0.18 }), 'A gold atom drawn much larger than the real thing. Almost all of its volume is empty space with a few light electrons.'));
  parts.push(P('Gold nucleus', flat(sphere([C[0], 0, 0], 0.07, 18, 12), [1.0, 0.25, 0.15]), MAT.glowing([0.9, 0.12, 0.05], 1.2), 'A tiny, dense, positively charged nucleus holds nearly all the atom\'s mass. It is about 10,000 times smaller than the atom.'));
  // ZnS screen band
  const band = []; const aStart = -2.7, aEnd = 2.7;
  const sc = gridMesh(120, 4, (s, t) => { const a = lerp(aStart, aEnd, s), z = lerp(-0.3, 0.3, t); return [C[0] + RS * Math.cos(a), RS * Math.sin(a), z]; });
  const bm = merge([sc]); // outward faces: verify using orient from kit
  const scm = { pos: sc.pos, idx: sc.idx, col: null };
  parts.push(P('Zinc sulphide screen', paint(scm, (x, y, z) => mix3([0.25, 0.55, 0.35], [0.5, 0.85, 0.55], 0.5 + 0.5 * Math.sin((x + 5) * 9))), Object.assign({}, MAT.matte, { opacity: 0.55, side: 'double', glow: [0.1, 0.35, 0.15], glowK: 0.6 }), 'Curved screen coated with zinc sulphide. It gives a tiny flash of light (scintillation) wherever an alpha particle hits it.'));
  // paths of alpha particles
  const trail = (pts, c, nm, info) => parts.push(P(nm, paint(sweep(pts, { r: 0.016, seg: pts.length * 10, around: 6 }), () => c), MAT.glowing(c.map(q => q * 0.5), 1.1), info));
  const sx = -3.7, endR = (a) => [C[0] + RS * Math.cos(a), RS * Math.sin(a), 0];
  // undeflected: five rays straight through
  [-0.5, -0.25, 0.0, 0.25, 0.5].forEach((y, i) => { const hitX = C[0] + Math.sqrt(RS * RS - y * y * 0) ; trail([[sx, 0, 0].map((q, k) => (k === 1 ? y * 0.9 : q)), [C[0], y * 0.9, 0], [C[0] + RS - 0.02, y * 0.9, 0]], [0.35, 0.65, 1.0], i === 2 ? 'Alpha beam passing straight through' : 'Alpha particle (undeflected ' + (i + 1) + ')', 'Most alpha particles (about 99.99%) go straight through the foil. This shows that the atom is mostly empty space.'); });
  // small deflection
  trail([[sx, 0.3 * 0 + 0.55, 0], [C[0] - 0.25, 0.55, 0], [C[0] + 0.1, 0.5, 0], [C[0] + 0.9, 0.85, 0], endR(0.5)], [0.5, 0.8, 1.0], 'Alpha particle (small deflection)', 'A few alpha particles are bent through small angles as they pass near an atom, repelled by its positive charge.');
  // large deflection and back-scatter
  trail([[sx, 0.12, 0], [C[0] - 0.6, 0.12, 0], [C[0] - 0.2, 0.3, 0], [C[0] + 0.2, 0.7, 0], endR(1.1)], [0.8, 0.9, 1.0], 'Alpha particle (large deflection)', 'Some alpha particles are turned through large angles when they pass close to the nucleus.');
  trail([[sx, 0.04, 0], [C[0] - 0.55, 0.04, 0], [C[0] - 0.25, 0.1, 0], [C[0] - 0.2, 0.0, 0], [C[0] - 0.5, -0.5, 0], [C[0] - 1.0, -0.8, 0], endR(-2.5)], [1.0, 0.9, 0.9], 'Alpha particle (bounced back)', 'About 1 in 8,000 alpha particles bounced almost straight back. Rutherford said it was "as if you fired a 15-inch shell at tissue paper and it came back". Only a tiny, dense, positive nucleus can do that.');
  // alpha particles on the beams
  const al = []; [[-3.3, 0], [-2.9, 0], [-2.5, 0], [-3.1, 0.25], [-2.7, 0.25], [-3.2, -0.25], [-2.6, -0.25]].forEach(p => al.push(sphere([p[0], p[1] * 0.9, 0], 0.055, 12, 8)));
  parts.push(P('Alpha particles', flat(merge(al), [0.4, 0.7, 1.0]), MAT.glowing([0.15, 0.35, 0.7], 1.0), 'Alpha particles are helium nuclei (2 protons and 2 neutrons) with a charge of +2. They are fired at the gold foil.'));
  // scintillation flashes
  const fl = []; [[0.0, 0], [0.62, 0], [-0.4, -0.5]].forEach(() => 0);
  const flashPts = [endR(0), endR(0.5), endR(-2.5), endR(1.1), endR(0.1), endR(-0.1)]; flashPts.forEach(p => fl.push(sphere(p, 0.07, 10, 8)));
  parts.push(P('Scintillation flashes', flat(merge(fl), [0.9, 1.0, 0.7]), MAT.glowing([0.7, 0.95, 0.4], 1.6), 'Tiny flashes of light seen through a microscope where alpha particles strike the screen. Geiger and Marsden counted them at many angles.'));
  parts.push(P('Detector microscope', flat(merge([cyl([C[0] + 2.7 * Math.cos(2.2), 2.7 * Math.sin(2.2), 0], [C[0] + 2.05 * Math.cos(2.2), 2.05 * Math.sin(2.2), 0], 0.14, 16)]), [0.15, 0.17, 0.2]), MAT.metal, 'A movable microscope used to look at the screen and count the flashes.'));

  // ---------- Bohr model of sodium ----------
  const BC = [3.6, 0, 0], rnd = rng(11), rr = [0.62, 1.12, 1.62], pr = [], ne = [];
  const cluster = (n, col, seed) => { const g = rng(seed), out = []; for (let i = 0; i < n; i++) { let q; do { q = [g() * 2 - 1, g() * 2 - 1, g() * 2 - 1]; } while (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] > 1); out.push(sphere([BC[0] + q[0] * 0.2, q[1] * 0.2, q[2] * 0.2], 0.095, 12, 8)); } return out; };
  parts.push(P('Nucleus protons', flat(merge(cluster(11, 0, 3)), [0.95, 0.2, 0.15]), MAT.ball, 'Sodium has 11 protons. Each carries one unit of positive charge.'));
  parts.push(P('Nucleus neutrons', flat(merge(cluster(12, 0, 4)), [0.62, 0.64, 0.68]), MAT.ball, 'Sodium-23 has 12 neutrons. They carry no charge and add mass.'));
  const shellInfo = ['K shell (n = 1): holds up to 2 electrons. Lowest energy.', 'L shell (n = 2): holds up to 8 electrons.', 'M shell (n = 3): sodium has just 1 electron here, which it easily loses to form Na+.'];
  rr.forEach((R, i) => parts.push(P('Orbit ' + (i + 1) + ' (' + 'KLM'[i] + ' shell)', flat(ring(BC, [0, 0, 1], R, 0.012, 64), [0.7, 0.85, 1.0]), MAT.glowing([0.25, 0.45, 0.6], 0.7), 'Allowed circular orbit. ' + shellInfo[i])));
  const counts = [2, 8, 1], speeds = [3.0, 1.9, 1.2];
  counts.forEach((n, i) => { const els = []; for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 0.5; els.push(sphere([BC[0] + rr[i] * Math.cos(a), rr[i] * Math.sin(a), 0], 0.085, 14, 10)); } parts.push(P('Electrons in ' + 'KLM'[i] + ' shell (n=' + (i + 1) + ')', flat(merge(els), [0.2, 0.55, 1.0]), MAT.glowing([0.1, 0.3, 0.9], 1.4), n + (n > 1 ? ' electrons' : ' electron') + ' orbiting in the ' + 'KLM'[i] + ' shell. ' + (i === 2 ? 'This single outer electron is why sodium is so reactive.' : 'Electrons stay in fixed energy levels and do not radiate while they orbit (Bohr, 1913).'), { spin: { axis: [0, 0, 1], speed: speeds[i], pivot: 'Nucleus protons' } })); });
  // photon emitted when an electron drops from n=3 to n=2
  const wave = []; for (let i = 0; i <= 40; i++) { const t = i / 40; wave.push([BC[0] + 1.2 + t * 0.9, 1.15 + 0.1 * Math.sin(t * 24), 0]); }
  parts.push(P('Photon emitted (n = 3 to n = 2)', paint(sweep(wave, { r: 0.016, seg: 60, around: 6 }), () => [1, 0.85, 0.2]), MAT.glowing([0.9, 0.7, 0.1], 1.4), 'When an electron falls from a higher level to a lower one it gives out a photon. For sodium n=3 to n=2 is the yellow light (589 nm) of street lamps.'));
  parts.push(P('Electron transition arrow', paint(arrow([BC[0] + 1.35, 0.9, 0], [BC[0] + 0.88, 0.62, 0], 0.012, 0.09, 0.04), () => [1, 1, 1]), MAT.glowing([0.6, 0.6, 0.6], 0.8), 'The electron jumps from the 3rd to the 2nd shell.'));
  return fit(parts, 7.0);
}
