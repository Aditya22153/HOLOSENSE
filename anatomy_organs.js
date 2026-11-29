// =====================================================================================
// HOLOSENSE anatomy: lungs and eye (pure geometry, see anatomy.js for the conventions)
// =====================================================================================
import * as S from './shapes.js';
import { part, fit, tint, WET, MUSCLE, meshOf } from './anatomy.js';
const { PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, xf, merge, splitCells, circlePts, place, gridMesh, fixWinding, rng } = S;

// ===================================== LUNGS =====================================
export function lungParts(raw) {
  const parts = [], R = [0.40, 0.85, 0.45];
  const lobeOf = (sx, dx, dy, dz) => (-dz * 0.8 - dy * 0.6 > 0 ? 'lower' : (sx < 0 && dy < -0.05 && dz > -0.1 ? 'middle' : 'upper'));
  const LOBE_INFO = {
    upper: 'Top lobe. It reaches up behind the collarbone and takes air from the upper branches of the bronchial tree.',
    middle: 'Small lobe found only in the right lung, separated from the others by the horizontal and oblique fissures.',
    lower: 'Largest lobe, at the back and base of the lung. It sits on the diaphragm and does most of the gas exchange when you lie down.'
  };
  const trees = {};
  [1, -1].forEach(sx => {
    const C = [sx * 0.50, -0.05, 0.0];
    const f = (dx, dy, dz) => {
      const med = -sx * dx, d = -dz * 0.8 - dy * 0.6;
      let s = 1 - 0.30 * smooth(0.3, 1, dy) - 0.16 * smooth(0.35, 1, med) - 0.22 * smooth(-0.6, -1, dy);
      if (sx > 0) s -= 0.30 * smooth(0.2, 0.8, med) * smooth(0.1, 0.7, dz) * smooth(0.3, -0.5, dy);          // cardiac notch
      s -= 0.07 * gauss(d, 0.07);                                                                              // oblique fissure
      if (sx < 0) s -= 0.07 * gauss(dy + 0.05, 0.06) * smooth(0, 0.3, dz) * smooth(0.1, -0.1, d);            // horizontal fissure
      return s + 0.014 * (fbm3(dx * 16 + 2, dy * 16, dz * 16, 2) - 0.5) * 2;
    };
    const m = blob({ c: C, rx: R[0], ry: R[1], rz: R[2], nu: 120, nv: 96, f: f });
    paint(m, (x, y, z) => {
      const dx = (x - C[0]) / R[0], dy = (y - C[1]) / R[1], dz = (z - C[2]) / R[2], d = -dz * 0.8 - dy * 0.6;
      const n = fbm3(x * 6 + 4, y * 6, z * 6, 3), n2 = fbm3(x * 26, y * 26, z * 26, 2);
      let c = mixc([0.84, 0.55, 0.55], [0.92, 0.66, 0.64], n2);
      c = mixc(c, [0.34, 0.32, 0.37], smooth(0.56, 0.74, n) * 0.5);                                             // dark soot-like pigment
      const fis = Math.max(gauss(d, 0.07), sx < 0 ? gauss(dy + 0.05, 0.06) * smooth(0, 0.3, dz) * smooth(0.1, -0.1, d) : 0);
      return mixc(c, [0.45, 0.22, 0.24], fis * 0.7).map(v => v * (0.93 + 0.12 * n2));
    });
    const reg = splitCells(m, (cx, cy, cz) => lobeOf(sx, (cx - C[0]) / R[0], (cy - C[1]) / R[1], (cz - C[2]) / R[2]));
    const side = sx < 0 ? 'right' : 'left';
    Object.keys(reg).sort().forEach(k => {
      const nm = side[0].toUpperCase() + side.slice(1) + ' lung, ' + k + ' lobe' + (sx > 0 && k === 'upper' ? ' (with lingula)' : '');
      parts.push(part(nm, meshOf(m, reg[k]), Object.assign({ vc: true, opacity: 0.86 }, WET), { info: LOBE_INFO[k === 'upper' && sx > 0 ? 'upper' : k] }));
    });
    // bronchial tree, grown inside the lung
    const rnd = rng(sx > 0 ? 11 : 29), out = [];
    const inside = (p) => { const a = (p[0] - C[0]) / R[0], b = (p[1] - C[1]) / R[1], c = (p[2] - C[2]) / R[2]; return a * a + b * b + c * c < 0.62; };
    const grow = (p0, dir, r, L, depth) => {
      const p1 = add(p0, mul(dir, L)); if (!inside(p1)) return;
      out.push(sweep([p0, add(p0, mul(dir, L * 0.5)), p1], { r: t => lerp(r, r * 0.85, t), seg: 6, around: 8 }));
      if (depth <= 0) return;
      for (let q = 0; q < 2; q++) {
        const pr = norm(cross(dir, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])), nd = norm(add(add(dir, mul(pr, (q ? 1 : -1) * (0.7 + 0.3 * rnd()))), [0, -0.12, 0]));
        grow(p1, nd, r * 0.72, L * 0.78, depth - 1);
      }
    };
    const E = [sx * 0.30, 0.50, -0.03];
    grow(E, norm([sx * 0.35, 0.95, 0.1]), 0.026, 0.30, 4);       // upper lobe bronchus
    if (sx < 0) grow(E, norm([sx * 0.6, -0.25, 0.75]), 0.024, 0.30, 4); // middle lobe bronchus (right only)
    grow(E, norm([sx * 0.45, -0.85, -0.25]), 0.03, 0.38, 5);     // lower lobe bronchus
    trees[sx] = out;
    parts.push(part('Bronchial tree (' + side + ' lung)', paint(merge(out), tint([0.80, 0.78, 0.72], 0.05, 8)), { vc: true, rough: 0.5, clearcoat: 0.3 }, { info: 'Branching airways inside the ' + side + ' lung. Each division is narrower, ending in tiny bronchioles that lead to the alveoli.' }));
    parts.push(part(side[0].toUpperCase() + side.slice(1) + ' main bronchus', paint(sweep([[0, 0.76, 0], [sx * 0.15, 0.64, -0.02], [sx * 0.30, 0.50, -0.03]], { r: t => lerp(0.04, 0.032, t), seg: 14, around: 12 }), tint([0.82, 0.78, 0.72], 0.05, 8)), { vc: true, rough: 0.5, clearcoat: 0.3 }, { info: sx < 0 ? 'Wider, shorter and more vertical than the left one, so swallowed objects usually fall into the right lung.' : 'Longer and narrower than the right main bronchus; it passes under the aortic arch to the left lung.' }));
  });
  // trachea with cartilage rings, larynx
  parts.push(part('Trachea (windpipe)', paint(sweep([[0, 1.42, 0], [0, 1.10, 0], [0, 0.76, 0]], { r: 0.05, seg: 20, around: 16 }), tint([0.84, 0.74, 0.68], 0.05, 8)), { vc: true, rough: 0.45, clearcoat: 0.35 }, { info: 'About 12 cm long tube that carries air from the throat to the lungs. It forks into the two main bronchi at the carina.' }));
  const rings = []; for (let i = 0; i < 16; i++) rings.push(sweep(circlePts([0, 1.34 - i * 0.032, 0], 0.056, [0, 1, 0], 18), { r: 0.0095, around: 7, seg: 36 }));
  parts.push(part('Tracheal cartilage rings', paint(merge(rings), () => [0.93, 0.93, 0.88]), { vc: true, rough: 0.35, clearcoat: 0.5 }, { info: 'C-shaped rings of cartilage that keep the windpipe open so it cannot collapse when you breathe in.' }));
  parts.push(part('Larynx (voice box)', paint(blob({ c: [0, 1.52, 0.01], rx: 0.085, ry: 0.085, rz: 0.075, nu: 28, nv: 20, f: (dx, dy, dz) => 1 + 0.18 * Math.max(0, dz) * smooth(0.0, 1, dy + 0.5) }), tint([0.88, 0.84, 0.78], 0.04, 8)), { vc: true, rough: 0.4, clearcoat: 0.4 }, { info: 'Houses the vocal cords. Air passing over them makes sound. The front bump is the "Adam\'s apple".' }));
  parts.push(part('Diaphragm', paint(blob({ c: [0, -0.98, -0.04], rx: 1.0, ry: 0.2, rz: 0.62, nu: 50, nv: 30, f: (dx, dy, dz) => 1 - 0.1 * gauss(dx, 0.6) }), (x, y, z) => mixc([0.66, 0.27, 0.24], [0.85, 0.72, 0.58], smooth(0.5, 0.2, Math.hypot(x / 0.5, (z + 0.04) / 0.3)))), Object.assign({ vc: true }, MUSCLE), { info: 'Dome-shaped muscle under the lungs. When it contracts and flattens, the lungs expand and air flows in.' }));
  return raw ? parts : fit(parts, 3.0);
}

// ===================================== EYE (horizontal cut-away) =====================================
export function eyeParts() {
  const parts = [];
  // sphere-like shell about the optic (z) axis; only the lower half (y<0) so the inside is visible
  const shell = (R, a0, a1, f, centerZ, flip) => {
    const m = gridMesh(64, 48, (u, v) => {
      const a = lerp(a0, a1, v), ph = PI + u * PI, r = R * (f ? f(a, ph) : 1);
      return [r * Math.sin(a) * Math.cos(ph), r * Math.sin(a) * Math.sin(ph), (centerZ || 0) + r * Math.cos(a)];
    });
    // make normals point outward: test one triangle against the centre
    const p = m.pos, ix = m.idx; let sgn = 0;
    for (let k = 0; k < ix.length; k += 3 * 7) { const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3; const n = cross([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]); sgn += dot(n, [p[a], p[a + 1], p[a + 2] - (centerZ || 0)]); }
    if ((sgn < 0) !== !!flip) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
    return m;
  };
  const half = (m) => { for (let i = 1; i < m.pos.length; i += 3) m.pos[i] = Math.min(m.pos[i], 0); return m; }; // flatten the upper half onto the cut plane
  const DS = { side: 'double' };
  const sclera = paint(shell(1.0, 0.52, PI, null), (x, y, z) => { const n = fbm3(x * 9, y * 9, z * 9, 3); return mixc([0.93, 0.92, 0.90], [0.86, 0.80, 0.76], n * 0.6); });
  parts.push(part('Sclera (white of the eye)', sclera, Object.assign({ vc: true, rough: 0.45, clearcoat: 0.2 }, DS), { info: 'Tough white outer wall of the eyeball. It protects the eye, keeps its shape and is where the eye muscles attach.' }));
  const cornea = shell(0.70, 0, 0.7956, null, 0.376);
  parts.push(part('Cornea', paint(cornea, () => [0.85, 0.92, 0.96]), Object.assign({ vc: true, rough: 0.05, clearcoat: 1, clearcoatRough: 0.03, opacity: 0.35 }, DS), { info: 'Clear dome at the front of the eye. It does about two-thirds of the focusing of light.' }));
  parts.push(part('Choroid', paint(shell(0.965, 0.9, PI, null), (x, y, z) => mixc([0.26, 0.12, 0.08], [0.40, 0.17, 0.12], fbm3(x * 12, y * 12, z * 12, 2))), Object.assign({ vc: true, rough: 0.6 }, DS), { info: 'Dark layer rich in blood vessels between the sclera and the retina. It feeds the retina and absorbs stray light.' }));
  const OD = [0.30, 0];                                                           // optic disc position: (x, y) at the back
  parts.push(part('Retina', paint(shell(0.935, 0.95, PI, null), (x, y, z) => {
    const ang = Math.atan2(y - OD[1], x - OD[0]), d = Math.hypot(x - OD[0], y - OD[1]);
    let c = mixc([0.90, 0.48, 0.32], [0.80, 0.38, 0.26], fbm3(x * 10, y * 10, z * 10, 2));
    const ves = gauss(Math.sin(ang * 5 + d * 3.0), 0.12) * smooth(0.9, 0.2, d) * smooth(0.12, 0.2, d);
    return mixc(c, [0.65, 0.10, 0.10], ves * 0.65);
  }), Object.assign({ vc: true, rough: 0.5, clearcoat: 0.3 }, DS), { info: 'Light-sensitive layer lining the back of the eye. Its rods and cones turn light into nerve signals.' }));
  parts.push(part('Macula and fovea', paint(blob({ c: [0, 0, -0.925], rx: 0.1, ry: 0.1, rz: 0.012, nu: 24, nv: 12 }), () => [0.88, 0.62, 0.20]), { vc: true, rough: 0.4 }, { info: 'The macula is the small yellow area of sharpest vision. Its centre, the fovea, has the most cone cells; you use it to read.' }));
  parts.push(part('Optic disc (blind spot)', paint(blob({ c: [OD[0], 0, -0.91], rx: 0.085, ry: 0.085, rz: 0.012, nu: 24, nv: 12 }), () => [0.97, 0.85, 0.65]), { vc: true, rough: 0.4 }, { info: 'Where the optic nerve leaves the eye. It has no light-sensing cells, so it makes a "blind spot" in each eye.' }));
  parts.push(part('Vitreous humour', paint(half(blob({ c: [0, 0, 0], rx: 0.92, ry: 0.92, rz: 0.92, nu: 48, nv: 32 })), () => [0.80, 0.92, 0.95]), Object.assign({ vc: true, rough: 0.1, clearcoat: 0.8, opacity: 0.22 }, DS), { info: 'Clear jelly that fills the large space behind the lens. It holds the retina in place and keeps the eyeball round.' }));
  parts.push(part('Lens', paint(half(blob({ c: [0, 0, 0.60], rx: 0.30, ry: 0.30, rz: 0.15, nu: 40, nv: 28 })), () => [0.95, 0.88, 0.58]), Object.assign({ vc: true, rough: 0.1, clearcoat: 1, opacity: 0.62 }, DS), { info: 'Clear flexible disc behind the pupil. Tiny muscles change its shape so you can focus on near or far objects.' }));
  // iris: a thin cone with a central pupil, radial fibres
  const iris = gridMesh(64, 12, (u, v) => { const r = lerp(0.15, 0.50, v), ph = PI + u * PI; return [r * Math.cos(ph), r * Math.sin(ph), 0.74 - 0.05 * (1 - v) - 0.03 * v]; });
  { const p = iris.pos, ix = iris.idx; const a = ix[0] * 3, b = ix[1] * 3, c = ix[2] * 3; const n = cross([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]); if (n[2] < 0) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } }
  parts.push(part('Iris', paint(iris, (x, y, z) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), st = 0.5 + 0.5 * Math.sin(a * 46 + 3 * fbm3(x * 8, y * 8, 0, 2)); let c = mixc([0.20, 0.38, 0.58], [0.42, 0.60, 0.72], st); c = mixc(c, [0.55, 0.40, 0.20], smooth(0.28, 0.17, r)); return mixc(c, [0.08, 0.10, 0.14], smooth(0.46, 0.50, r)); }), Object.assign({ vc: true, rough: 0.35, clearcoat: 0.4 }, DS), { info: 'The coloured ring of muscle that opens and closes the pupil to control how much light enters the eye.' }));
  parts.push(part('Pupil', paint(half(blob({ c: [0, 0, 0.705], rx: 0.15, ry: 0.15, rz: 0.012, nu: 28, nv: 8 })), () => [0.02, 0.02, 0.03]), { vc: true, rough: 0.2 }, { info: 'The opening in the centre of the iris. It looks black because the light entering it is absorbed inside the eye.' }));
  const arc = (r, z, n) => { const p = []; for (let i = 0; i <= n; i++) { const ph = PI + i / n * PI; p.push([r * Math.cos(ph), r * Math.sin(ph), z]); } return p; };
  parts.push(part('Ciliary body', paint(sweep(arc(0.66, 0.58, 24), { r: 0.07, around: 10, seg: 48 }), () => [0.34, 0.22, 0.16]), { vc: true, rough: 0.6 }, { info: 'Ring of muscle around the lens. It tightens and relaxes to change the shape of the lens and also makes the watery aqueous humour.' }));
  const zon = []; for (let i = 1; i < 12; i++) { const ph = PI + i / 12 * PI, c = Math.cos(ph), s = Math.sin(ph); zon.push(sweep([[0.62 * c, 0.62 * s, 0.60], [0.30 * c, 0.30 * s, 0.61]], { r: 0.006, around: 5, seg: 4 })); }
  parts.push(part('Suspensory ligaments (zonules)', paint(merge(zon), () => [0.90, 0.88, 0.80]), { vc: true, rough: 0.5 }, { info: 'Fine fibres that hold the lens in place and pull on it to flatten it when the ciliary muscle relaxes.' }));
  parts.push(part('Optic nerve', paint(sweep([[0.30, 0, -0.92], [0.45, -0.02, -1.35], [0.70, -0.04, -1.95]], { r: t => lerp(0.13, 0.11, t), seg: 20, around: 14 }), tint([0.93, 0.88, 0.74], 0.05, 6)), { vc: true, rough: 0.5, clearcoat: 0.2 }, { info: 'Bundle of about a million nerve fibres that carries signals from the retina to the visual cortex of the brain.' }));
  [[1, 'Lateral'], [-1, 'Medial']].forEach(([sx, nm]) => {
    parts.push(part(nm + ' rectus muscle', paint(sweep([[sx * 0.97, -0.20, 0.30], [sx * 1.06, -0.20, -0.45], [sx * 0.80, -0.20, -1.55]], { rx: t => lerp(0.10, 0.14, t), ry: 0.06, seg: 24, around: 12 }), tint([0.62, 0.22, 0.20], 0.1, 8)), Object.assign({ vc: true }, MUSCLE), { info: sx > 0 ? 'Pulls the eye outward (away from the nose).' : 'Pulls the eye inward (toward the nose).' }));
  });
  // view the section from the front: the eye looks toward the viewer's left, the cut face toward the viewer
  const seen = new Set();
  parts.forEach(p => { if (seen.has(p.mesh)) return; seen.add(p.mesh); place(p.mesh, [0, 0, 0], [0, -1, 0], [0, 0, 1], [-1, 0, 0]); p.mesh.nrm = null; });
  parts.forEach(p => { p.mesh.nrm = S.normals(p.mesh); });
  return fit(parts, 3.0);
}
