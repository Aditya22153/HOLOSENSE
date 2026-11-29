// =====================================================================================
// HOLOSENSE anatomy: organ systems placed inside a body outline.
// Body frame: +Y up, +Z front, person's LEFT is +X. Shoulders y~1.3, pelvis floor y~-1.2, head centre y~1.75.
// =====================================================================================
import * as S from './shapes.js';
import { part, tint, WET, MUSCLE, fit } from './anatomy.js';
import { heartParts, brainParts } from './anatomy.js';
import { lungParts } from './anatomy_organs.js';
const { PI, TAU, add, sub, mul, norm, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, xf, merge, splitCells, circlePts, rng, gridMesh, fixWinding, lathe } = S;

// ---------- small helpers ----------
const tube = (P, r, col, o) => { o = o || {}; const m = sweep(P, Object.assign({ r: typeof r === 'function' ? r : (() => r), seg: o.seg || 40, around: o.around || 14 }, o.sw || {})); return paint(m, tint(col, o.k === undefined ? 0.07 : o.k, o.sc || 9)); };
const org = (c, r, f, col, o) => { o = o || {}; return paint(blob({ c: c, rx: r[0], ry: r[1], rz: r[2], nu: o.nu || 40, nv: o.nv || 28, f: f }), tint(col, o.k === undefined ? 0.07 : o.k, o.sc || 8)); };
const P = (name, mesh, mat, info, extra) => part(name, mesh, mat, Object.assign({ info: info }, extra || {}));
const G = { ghost: true };
const ART = [0.80, 0.12, 0.12], VEN = [0.22, 0.32, 0.72];

// merge several parts' geometry (parts from split regions share vertex arrays) into one mesh
function mergeParts(parts) {
  const groups = new Map();
  parts.forEach(p => { const k = p.mesh.pos; let g = groups.get(k); if (!g) { g = { pos: k, col: p.mesh.col, nrm: p.mesh.nrm, idx: [] }; groups.set(k, g); } g.idx.push.apply(g.idx, p.mesh.idx); });
  const m = merge(Array.from(groups.values()).map(g => ({ pos: g.pos.slice(), idx: g.idx, col: g.col ? g.col.slice() : null })));
  m.nrm = S.normals(m); return m;
}
// transform every distinct vertex array once (scale s, then translate t)
function xfParts(parts, s, t) {
  const seen = new Set();
  parts.forEach(p => { const a = p.mesh.pos; if (seen.has(a)) return; seen.add(a); const sx = s[0], sy = s[1], sz = s[2]; for (let i = 0; i < a.length; i += 3) { a[i] = a[i] * sx + t[0]; a[i + 1] = a[i + 1] * sy + t[1]; a[i + 2] = a[i + 2] * sz + t[2]; } });
  return parts;
}
const asScale = (s) => Array.isArray(s) ? s : [s, s, s];

// ---------- body outline (ghost) ----------
function bodyOutline(full) {
  const list = [];
  list.push(blob({ c: [0, 1.76, 0.02], rx: 0.25, ry: 0.32, rz: 0.28, nu: 36, nv: 24 }));
  list.push(sweep([[0, 1.62, 0], [0, 1.45, 0], [0, 1.28, 0]], { r: 0.13, seg: 6, around: 16 }));
  list.push(blob({ c: [0, 0.05, 0], rx: 0.86, ry: 1.38, rz: 0.46, nu: 48, nv: 36, f: (dx, dy, dz) => 1 - 0.14 * smooth(0.5, 1, dy) * Math.abs(dx) - 0.18 * smooth(0.2, -1, dy) * Math.abs(dx) }));
  if (full) {
    [1, -1].forEach(sx => {
      list.push(sweep([[sx * 0.82, 1.15, 0], [sx * 1.0, 0.45, 0.02], [sx * 1.12, -0.25, 0.1], [sx * 1.2, -0.85, 0.2]], { r: t => lerp(0.15, 0.08, t), seg: 24, around: 12 }));
      list.push(blob({ c: [sx * 1.22, -1.0, 0.22], rx: 0.07, ry: 0.15, rz: 0.04, nu: 12, nv: 10 }));
      list.push(sweep([[sx * 0.36, -0.95, 0], [sx * 0.42, -1.9, 0.02], [sx * 0.42, -2.7, 0.0], [sx * 0.44, -3.25, 0]], { r: t => lerp(0.26, 0.07, Math.pow(t, 0.7)), seg: 32, around: 14 }));
      list.push(blob({ c: [sx * 0.44, -3.38, 0.14], rx: 0.1, ry: 0.07, rz: 0.24, nu: 14, nv: 10 }));
    });
  }
  const m = paint(merge(list), () => [0.55, 0.78, 0.95]);
  return P('Body outline', m, { vc: true, rough: 0.3, clearcoat: 0.6, opacity: 0.12, side: 'double' }, 'Transparent outline of the body so you can see where the organs sit.', { fixed: true, nl: true });
}

// ---------- digestive organs ----------
const PINK = [0.86, 0.58, 0.52], INT = [0.90, 0.66, 0.58], LIV = [0.52, 0.20, 0.14];

function stomachParts() {
  const path = [[0.04, 0.56, 0.0], [0.16, 0.50, 0.08], [0.32, 0.36, 0.12], [0.34, 0.14, 0.16], [0.22, -0.02, 0.17], [0.06, -0.03, 0.17]];
  const rp = t => 0.045 + 0.125 * smooth(0.05, 0.35, t) * (1 - 0.55 * smooth(0.55, 1, t)) + 0.03 * gauss(t - 0.4, 0.2);
  const m = tube(path, rp, [0.88, 0.58, 0.50], { seg: 56, around: 20, k: 0.06, sw: { disp: (t, th) => 1 + 0.05 * Math.sin(th * 2 + t * 9) } });
  return P('Stomach', m, Object.assign({ vc: true }, WET), 'J-shaped muscular bag that stores food and churns it with acid and enzymes into a thick liquid called chyme.');
}

function liverParts() {
  const f = (dx, dy, dz) => (1 - 0.28 * smooth(0.0, 1, -dy) - 0.4 * smooth(0.1, 1, dx) * (0.4 + 0.6 * Math.abs(dy)));
  const m = paint(blob({ c: [-0.22, 0.30, 0.06], rx: 0.56, ry: 0.24, rz: 0.30, nu: 56, nv: 36, f: (a, b, c) => f(a, b, c) + 0.012 * (fbm3(a * 5 + 3, b * 5, c * 5, 2) - 0.5) }), (x, y, z) => mixc(LIV, [0.62, 0.26, 0.18], fbm3(x * 9, y * 9, z * 9, 3)));
  const reg = splitCells(m, (cx) => (cx > -0.12 ? 'left' : 'right'));
  const mesh = (idx) => ({ pos: m.pos, idx: idx, col: m.col, nrm: m.nrm, nu: m.nu });
  return [
    P('Liver (right lobe)', mesh(reg.right), Object.assign({ vc: true }, WET), 'Largest internal organ. It makes bile, stores sugar as glycogen and cleans the blood of toxins.'),
    P('Liver (left lobe)', mesh(reg.left), Object.assign({ vc: true }, WET), 'The smaller, thinner lobe of the liver. It lies over the stomach.')
  ];
}

function giParts(opt) {
  opt = opt || {};
  const out = [];
  out.push(P('Esophagus (food pipe)', tube([[0, 1.40, -0.07], [0.01, 1.10, -0.07], [0.03, 0.78, -0.05], [0.04, 0.56, 0.0]], 0.036, [0.86, 0.50, 0.46], { seg: 40, around: 12 }), Object.assign({ vc: true }, MUSCLE), 'About 25 cm muscular tube. Waves of muscle squeeze (peristalsis) push swallowed food down to the stomach.'));
  out.push(stomachParts());
  out.push.apply(out, liverParts());
  out.push(P('Gallbladder', org([-0.28, 0.12, 0.20], [0.05, 0.09, 0.05], (a, b) => 1 + 0.2 * smooth(0.2, 1, -b) * 0, [0.30, 0.50, 0.22], { nu: 20, nv: 16 }), Object.assign({ vc: true }, WET), 'Small sac under the liver that stores bile and releases it into the small intestine to break down fats.'));
  out.push(P('Bile duct', tube([[-0.27, 0.06, 0.19], [-0.17, 0.02, 0.15], [-0.07, -0.01, 0.12]], 0.013, [0.42, 0.62, 0.28], { seg: 12, around: 8 }), Object.assign({ vc: true }, WET), 'Carries bile from the liver and gallbladder to the duodenum.'));
  out.push(P('Pancreas', tube([[-0.11, -0.05, 0.05], [0.02, 0.01, 0.0], [0.20, 0.08, -0.08], [0.40, 0.20, -0.14]], t => lerp(0.052, 0.032, t) * (1 + 0.12 * Math.sin(t * 40)), [0.92, 0.80, 0.55], { seg: 48, around: 12, k: 0.1 }), Object.assign({ vc: true }, MUSCLE), 'Gland behind the stomach. It sends digestive enzymes into the small intestine and makes insulin to control blood sugar.'));
  out.push(P('Spleen', org([0.54, 0.18, -0.16], [0.09, 0.17, 0.09], null, [0.45, 0.18, 0.28], { nu: 24, nv: 20 }), Object.assign({ vc: true }, WET), 'Fist-sized organ that filters old red blood cells and helps the body fight infection. Not part of digestion, but it sits beside the stomach.'));
  // small intestine
  const duo = [[0.06, -0.03, 0.17], [-0.04, -0.06, 0.14], [-0.13, -0.15, 0.08], [-0.05, -0.24, 0.10], [0.10, -0.22, 0.12]];
  out.push(P('Duodenum', tube(duo, 0.042, [0.92, 0.70, 0.55], { seg: 24, around: 12 }), Object.assign({ vc: true }, WET), 'First 25 cm of the small intestine. Bile and pancreatic juice enter here, and most chemical digestion begins.'));
  const rnd = rng(7), rows = 8, jej = [], ile = [];
  for (let r = 0; r < rows; r++) {
    const y = -0.27 - r * 0.075, dir = r % 2 ? -1 : 1, arr = r < 4 ? jej : ile;
    for (let k = 0; k < 6; k++) { const u = k / 5, x = dir * lerp(-0.32, 0.32, u) + 0.0; arr.push([x, y + 0.025 * Math.sin(k * 2.1 + r) , 0.10 + 0.07 * Math.sin(k * 1.3 + r * 1.7) + 0.02 * (rnd() - 0.5)]); }
  }
  jej.unshift(duo[4]);
  ile.unshift(jej[jej.length - 1]); ile.push([-0.36, -0.66, 0.10]);
  out.push(P('Jejunum', tube(jej, 0.040, [0.95, 0.60, 0.52], { seg: 160, around: 12, k: 0.1 }), Object.assign({ vc: true }, WET), 'Middle part of the small intestine. Its inner folds and villi absorb most sugars, amino acids and fats.'));
  out.push(P('Ileum', tube(ile, 0.037, [0.88, 0.56, 0.50], { seg: 170, around: 12, k: 0.1 }), Object.assign({ vc: true }, WET), 'Last part of the small intestine. It absorbs vitamin B12 and bile salts, then passes the leftovers to the large intestine.'));
  // large intestine
  const haus = (n) => (t, th) => 1 + 0.10 * Math.sin(t * n * TAU) * 1;
  out.push(P('Cecum', org([-0.44, -0.70, 0.08], [0.095, 0.11, 0.09], null, [0.82, 0.60, 0.48], { nu: 24, nv: 18 }), Object.assign({ vc: true }, WET), 'Pouch at the start of the large intestine where the ileum joins it.'));
  out.push(P('Appendix', tube([[-0.46, -0.79, 0.07], [-0.53, -0.90, 0.09], [-0.45, -0.97, 0.11]], 0.016, [0.88, 0.62, 0.52], { seg: 14, around: 8 }), Object.assign({ vc: true }, WET), 'Small worm-shaped pouch attached to the cecum. If it gets infected the result is appendicitis.'));
  out.push(P('Ascending colon', tube([[-0.44, -0.62, 0.06], [-0.46, -0.40, 0.05], [-0.47, -0.18, 0.04], [-0.46, -0.04, 0.04]], 0.07, [0.80, 0.55, 0.44], { seg: 30, around: 16, sw: { disp: haus(7) } }), Object.assign({ vc: true }, WET), 'Goes up the right side of the abdomen. It absorbs water and salts from the waste.'));
  out.push(P('Transverse colon', tube([[-0.46, -0.04, 0.04], [-0.40, 0.02, 0.18], [-0.20, -0.05, 0.24], [0.05, -0.10, 0.25], [0.28, -0.04, 0.20], [0.46, 0.05, 0.02]], 0.07, [0.78, 0.53, 0.43], { seg: 60, around: 16, sw: { disp: haus(10) } }), Object.assign({ vc: true }, WET), 'Crosses the abdomen from right to left, below the stomach and liver.'));
  out.push(P('Descending colon', tube([[0.46, 0.05, 0.02], [0.47, -0.20, 0.0], [0.46, -0.45, 0.0], [0.43, -0.68, 0.02]], 0.062, [0.76, 0.52, 0.42], { seg: 30, around: 16, sw: { disp: haus(8) } }), Object.assign({ vc: true }, WET), 'Runs down the left side of the abdomen and stores faeces until they are passed.'));
  out.push(P('Sigmoid colon', tube([[0.43, -0.68, 0.02], [0.32, -0.82, 0.08], [0.16, -0.78, 0.06], [0.06, -0.90, -0.02], [0.0, -0.96, -0.10]], 0.055, [0.74, 0.50, 0.42], { seg: 40, around: 14, sw: { disp: haus(6) } }), Object.assign({ vc: true }, WET), 'S-shaped bend that leads to the rectum.'));
  out.push(P('Rectum', tube([[0.0, -0.96, -0.10], [0.0, -1.08, -0.13], [0.0, -1.18, -0.12]], t => 0.05 + 0.02 * gauss(t - 0.3, 0.3), [0.72, 0.46, 0.40], { seg: 16, around: 14 }), Object.assign({ vc: true }, WET), 'Holds faeces briefly before they leave the body.'));
  out.push(P('Anal canal', tube([[0.0, -1.18, -0.12], [0.0, -1.30, -0.10]], 0.036, [0.66, 0.38, 0.34], { seg: 6, around: 12 }), Object.assign({ vc: true }, MUSCLE), 'The last few centimetres of the gut. Ring-shaped muscles (sphincters) control when waste leaves.'));
  if (opt.mouth) {
    out.push(P('Tongue', org([0, 1.69, 0.10], [0.09, 0.035, 0.12], (a, b, c) => 1 + 0.2 * Math.max(0, c) * 0, [0.84, 0.38, 0.40], { nu: 28, nv: 18 }), Object.assign({ vc: true }, WET), 'Muscle that moves food around, helps you swallow and carries the taste buds.'));
    [1, -1].forEach(sx => {
      const sd = sx > 0 ? 'Left' : 'Right';
      out.push(P(sd + ' parotid gland', org([sx * 0.23, 1.70, -0.02], [0.05, 0.08, 0.05], null, [0.90, 0.72, 0.46], { nu: 18, nv: 14 }), Object.assign({ vc: true }, WET), 'Largest salivary gland, in front of the ear. Its saliva starts to break starch down.'));
      out.push(P(sd + ' submandibular gland', org([sx * 0.11, 1.56, 0.08], [0.04, 0.035, 0.05], null, [0.90, 0.72, 0.46], { nu: 16, nv: 12 }), Object.assign({ vc: true }, WET), 'Salivary gland under the jaw. It makes most of the saliva when you are not eating.'));
      out.push(P(sd + ' sublingual gland', org([sx * 0.06, 1.61, 0.13], [0.025, 0.02, 0.05], null, [0.92, 0.76, 0.50], { nu: 14, nv: 10 }), Object.assign({ vc: true }, WET), 'Smallest salivary gland, under the tongue.'));
    });
    out.push(P('Pharynx (throat)', tube([[0, 1.74, 0.0], [0, 1.58, -0.05], [0, 1.44, -0.06]], t => lerp(0.075, 0.05, t), [0.88, 0.48, 0.44], { seg: 14, around: 14 }), Object.assign({ vc: true }, MUSCLE), 'Shared passage for food and air. Swallowing pushes food into the esophagus.'));
  }
  return out;
}

// ---------- urinary + others ----------
function urinaryParts() {
  const out = [], KID = [0.52, 0.16, 0.14];
  [[1, 'Left'], [-1, 'Right']].forEach(([sx, nm]) => {
    const f = (dx, dy, dz) => 1 - 0.40 * smooth(0.2, 1, -sx * dx) * gauss(dy, 0.5);
    out.push(P(nm + ' kidney', org([sx * 0.31, 0.12, -0.27], [0.10, 0.17, 0.075], f, KID, { nu: 36, nv: 26 }), Object.assign({ vc: true }, WET), 'Bean-shaped organ that filters the blood, removes waste and makes urine. Each kidney has about a million filtering units (nephrons).'));
    out.push(P(nm + ' adrenal gland', org([sx * 0.27, 0.33, -0.26], [0.06, 0.03, 0.045], null, [0.92, 0.76, 0.40], { nu: 14, nv: 10 }), Object.assign({ vc: true }, WET), 'Small gland on top of the kidney. It makes hormones such as adrenaline and cortisol.'));
    out.push(P(nm + ' ureter', tube([[sx * 0.26, 0.04, -0.26], [sx * 0.24, -0.35, -0.24], [sx * 0.16, -0.78, -0.12], [sx * 0.08, -0.98, 0.05]], 0.013, [0.95, 0.82, 0.55], { seg: 36, around: 8 }), Object.assign({ vc: true }, MUSCLE), 'Thin tube that carries urine from the kidney down to the bladder.'));
  });
  out.push(P('Urinary bladder', org([0, -1.03, 0.12], [0.15, 0.12, 0.13], (a, b) => 1 - 0.2 * smooth(0.3, 1, b), [0.86, 0.60, 0.50], { nu: 30, nv: 22 }), Object.assign({ vc: true }, WET), 'Muscular bag that stores urine until you are ready to pass it.'));
  out.push(P('Urethra', tube([[0, -1.13, 0.12], [0, -1.28, 0.10]], 0.018, [0.88, 0.62, 0.52], { seg: 6, around: 8 }), Object.assign({ vc: true }, MUSCLE), 'Tube that carries urine from the bladder out of the body.'));
  return out;
}

// ---------- heart, lungs, brain placed in the body frame ----------
function heartMerged(raw) {
  const hp = heartParts(true);
  xfParts(hp, [0.30, 0.30, 0.30], [0.10, 0.76, 0.10]);
  return P('Heart', mergeParts(hp), Object.assign({ vc: true }, WET), 'Muscular pump about the size of your fist. It beats around 70 times a minute to push blood around the body. See the Circulatory System model for its chambers.');
}
const LUNG_S = [0.58, 0.44, 0.52], LUNG_T = [0, 0.91, -0.02];
function lungsInBody(keep, scale, trans) {
  const lp = lungParts(true).filter(p => keep(p.name));
  xfParts(lp, scale || LUNG_S, trans || LUNG_T);
  return lp;
}

// ================================ MODELS ================================
export function organsParts() {
  const parts = [bodyOutline(false)];
  parts.push.apply(parts, giParts());
  parts.push.apply(parts, urinaryParts());
  parts.push(heartMerged());
  parts.push.apply(parts, lungsInBody(n => /lobe|Trachea \(|main bronchus|Larynx/.test(n)));
  const bp = brainParts(true, true); xfParts(bp, [0.17, 0.17, 0.17], [0, 1.83, 0.0]);
  parts.push(P('Brain', mergeParts(bp), Object.assign({ vc: true }, WET), 'The control centre of the body. It processes the senses, controls movement and is the seat of thought and memory. About 1.4 kg.'));
  parts.push(P('Spinal cord', tube([[0, 1.55, -0.14], [0, 0.8, -0.34], [0, 0.0, -0.36], [0, -0.7, -0.30]], 0.022, [0.95, 0.90, 0.78], { seg: 40, around: 10 }), Object.assign({ vc: true }, MUSCLE), 'Bundle of nerves running down the back inside the spine. It carries messages between the brain and the body.'));
  const dp = lungParts(true).filter(p => p.name === 'Diaphragm'); xfParts(dp, LUNG_S, LUNG_T);
  parts.push.apply(parts, dp);
  return fit(parts, 4.3);
}

export function digestiveParts() {
  const parts = [bodyOutline(false)];
  parts.push.apply(parts, giParts({ mouth: true }));
  return fit(parts, 4.3);
}

export function respiratoryParts() {
  const parts = [bodyOutline(false)];
  const S2 = [0.62, 0.50, 0.56], T2 = [0, 0.86, -0.02];
  parts.push.apply(parts, lungsInBody(() => true, S2, T2));
  // upper airway
  const toBody = (v) => [v[0], v[1], v[2]];
  parts.push(P('Nasal cavity', paint(blob({ c: [0, 1.74, 0.20], rx: 0.07, ry: 0.10, rz: 0.15, nu: 24, nv: 16, f: (a, b, c) => 1 + 0.1 * Math.max(0, -c) }), tint([0.90, 0.50, 0.48], 0.1, 8)), Object.assign({ vc: true }, WET), 'Warms, moistens and filters the air you breathe in. The lining catches dust with sticky mucus and tiny hairs.'));
  parts.push(P('Nostrils', paint(merge([blob({ c: [0.05, 1.64, 0.35], rx: 0.04, ry: 0.025, rz: 0.04, nu: 12, nv: 8 }), blob({ c: [-0.05, 1.64, 0.35], rx: 0.04, ry: 0.025, rz: 0.04, nu: 12, nv: 8 })]), () => [0.78, 0.40, 0.38]), Object.assign({ vc: true }, WET), 'The two openings where air enters the nose.'));
  parts.push(P('Paranasal sinuses', paint(merge([blob({ c: [0.12, 1.88, 0.22], rx: 0.07, ry: 0.05, rz: 0.05, nu: 16, nv: 12 }), blob({ c: [-0.12, 1.88, 0.22], rx: 0.07, ry: 0.05, rz: 0.05, nu: 16, nv: 12 })]), () => [0.95, 0.82, 0.62]), Object.assign({ vc: true }, WET), 'Air-filled spaces in the skull bones around the nose. They lighten the skull and add resonance to your voice.'));
  parts.push(P('Pharynx (throat)', tube([[0, 1.70, 0.08], [0, 1.58, -0.03], [0, 1.46, -0.04]], t => lerp(0.07, 0.045, t), [0.88, 0.48, 0.44], { seg: 14, around: 14 }), Object.assign({ vc: true }, MUSCLE), 'The throat. Air passes through it from the nose to the larynx.'));
  parts.push(P('Epiglottis', paint(blob({ c: [0, 1.57, 0.03], rx: 0.04, ry: 0.035, rz: 0.01, nu: 12, nv: 8 }), () => [0.92, 0.70, 0.62]), Object.assign({ vc: true }, WET), 'Leaf-shaped flap that closes over the windpipe when you swallow so food does not go into the lungs.'));
  // alveoli: magnified cluster beside the lungs
  const rnd = rng(5), ctr = [1.2, 0.5, 0.1], al = [], cap = [], stem = [];
  stem.push(sweep([[ctr[0] - 0.55, ctr[1] - 0.25, ctr[2]], [ctr[0] - 0.30, ctr[1] - 0.1, ctr[2]], [ctr[0] - 0.05, ctr[1], ctr[2]]], { r: t => lerp(0.05, 0.035, t), seg: 10, around: 12 }));
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, b = Math.acos(2 * rnd() - 1), rr = 0.10 + 0.07 * rnd(), c = [ctr[0] + 0.20 * Math.sin(b) * Math.cos(a), ctr[1] + 0.20 * Math.sin(b) * Math.sin(a), ctr[2] + 0.20 * Math.cos(b)];
    al.push(blob({ c: c, rx: rr, ry: rr, rz: rr, nu: 18, nv: 12, f: (x, y, z) => 1 + 0.05 * Math.sin(x * 9 + y * 7) }));
    for (let k = 0; k < 2; k++) { const ax = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]); cap.push(sweep(circlePts(c, rr * 1.03, ax, 24).concat([circlePts(c, rr * 1.03, ax, 24)[0]]), { r: 0.0075, seg: 48, around: 6 })); }
  }
  parts.push(P('Bronchiole (magnified)', paint(merge(stem), () => [0.88, 0.80, 0.72]), { vc: true, rough: 0.5 }, 'Tiniest air tube. It ends in a bunch of air sacs (alveoli). This part is magnified many times.'));
  parts.push(P('Alveoli (air sacs, magnified)', paint(merge(al), () => [0.95, 0.72, 0.72]), { vc: true, rough: 0.25, clearcoat: 0.6, opacity: 0.8, side: 'double' }, 'Thin-walled air sacs. Oxygen passes through the wall into the blood and carbon dioxide passes out. Your lungs hold about 300 million of them.'));
  parts.push(P('Capillaries on alveoli (magnified)', paint(merge(cap), () => [0.78, 0.14, 0.18]), { vc: true, rough: 0.4, clearcoat: 0.4 }, 'Tiny blood vessels wrapped around the alveoli. This is where gas exchange takes place.'));
  return fit(parts, 4.3);
}

// ---------- circulatory ----------
export function circulatoryParts() {
  const parts = [bodyOutline(true)];
  const s = 0.34, T = [0.10, 0.60, 0.10], A = (p) => [p[0] * s + T[0], p[1] * s + T[1], p[2] * s + T[2]];
  let hp = heartParts(true);
  xfParts(hp, [s, s, s], T);
  const thin = (n) => /aorta|brachio|carotid|subclavian|vena cava/i.test(n);
  hp.filter(p => !/Aorta \(|Brachiocephalic|carotid|subclavian|Superior vena|Inferior vena/.test(p.name)).forEach(p => parts.push(p));
  const art = (name, pts, r, info) => parts.push(P(name, tube(pts, r, ART, { seg: Math.max(10, pts.length * 12), around: 12, k: 0.05 }), Object.assign({ vc: true }, WET), info));
  const vein = (name, pts, r, info) => parts.push(P(name, tube(pts, r, VEN, { seg: Math.max(10, pts.length * 12), around: 12, k: 0.05 }), Object.assign({ vc: true }, WET), info));
  const R = (a, b) => typeof a === 'function' ? a : (t => lerp(a, b, t) * 1.35);
  const sh = (pts, dx, dz) => pts.map(p => [p[0] + dx, p[1], p[2] + (dz || 0)]);
  // aorta: ascending, arch, descending thoracic and abdominal
  const aroot = A([0.02, 0.37, 0.06]);
  art('Aorta (ascending, arch and descending)', [aroot, A([-0.02, 0.72, 0.07]), A([-0.04, 0.98, 0.05]), A([0.06, 1.22, -0.02]), A([0.28, 1.27, -0.12]), A([0.46, 1.13, -0.20]), [0.16, 1.0, -0.20], [0.10, 0.6, -0.22], [0.08, 0.2, -0.24], [0.07, -0.3, -0.24], [0.04, -0.75, -0.20]], R(0.040, 0.024), 'The body\'s largest artery. It carries oxygen-rich blood from the left ventricle up, over the heart in an arch, and down the body, giving off branches all the way.');
  art('Brachiocephalic trunk', [A([0.0, 1.16, -0.02]), A([-0.07, 1.36, -0.03]), [-0.12, 1.30, -0.04]], R(0.02, 0.018), 'First branch of the aortic arch. It divides to supply the right arm and right side of the head.');
  art('Right common carotid artery', [[-0.12, 1.30, -0.04], [-0.11, 1.45, 0.0], [-0.10, 1.62, 0.04], [-0.09, 1.78, 0.1]], R(0.017, 0.012), 'Carries blood up the right side of the neck to the head and brain.');
  art('Left common carotid artery', [A([0.17, 1.25, -0.06]), [0.10, 1.40, -0.02], [0.10, 1.58, 0.03], [0.09, 1.76, 0.1]], R(0.017, 0.012), 'Carries blood up the left side of the neck to the head and brain.');
  [[1, 'Left', 0.62], [-1, 'Right', 0.0]].forEach(([sx, nm]) => {
    const st = sx > 0 ? A([0.32, 1.25, -0.12]) : [-0.12, 1.30, -0.04];
    art(nm + ' subclavian and arm arteries', [st, [sx * 0.35, 1.32, -0.06], [sx * 0.70, 1.28, -0.02], [sx * 0.90, 0.90, 0.0], [sx * 1.0, 0.40, 0.0], [sx * 1.08, -0.20, 0.08], [sx * 1.14, -0.80, 0.16]], R(0.017, 0.007), 'Carries oxygen-rich blood through the shoulder, upper arm (brachial artery) and forearm (radial and ulnar arteries) to the hand. You feel your pulse at the radial artery in the wrist.');
    // iliac and leg arteries
    art(nm + ' iliac and leg arteries', [[0.04, -0.75, -0.20], [sx * 0.12, -0.95, -0.14], [sx * 0.26, -1.2, 0.02], [sx * 0.36, -1.9, 0.06], [sx * 0.40, -2.6, 0.02], [sx * 0.42, -3.1, 0.06], [sx * 0.44, -3.3, 0.18]], R(0.02, 0.008), 'Supplies the leg. The common iliac artery becomes the femoral artery in the thigh, then the popliteal artery behind the knee and the tibial arteries in the lower leg.');
    // renal artery and vein
    art(nm + ' renal artery', [[0.06, 0.12, -0.24], [sx * 0.14, 0.12, -0.26], [sx * 0.24, 0.12, -0.27]], 0.011, 'Short artery that carries blood to the kidney to be filtered.');
    vein(nm + ' renal vein', [[sx * 0.24, 0.07, -0.27], [sx * 0.14, 0.06, -0.26], [-0.08, 0.05, -0.22]], 0.012, 'Carries filtered blood from the kidney back to the inferior vena cava.');
    vein(nm + ' jugular and arm veins', sh([[-0.12 + sx * 0.0, 1.76, 0.05], [sx * 0.08, 1.55, 0.0], [sx * 0.18, 1.34, -0.03], [sx * 0.60, 1.20, 0.02], [sx * 0.85, 0.85, 0.04], [sx * 0.96, 0.35, 0.04], [sx * 1.04, -0.20, 0.10], [sx * 1.10, -0.80, 0.18]], sx * 0.07, -0.03), R(0.014, 0.006), 'Veins that bring oxygen-poor blood back from the head, neck and arm (jugular, subclavian, brachial and cephalic veins).');
    vein(nm + ' iliac and leg veins', sh([[sx * 0.45, -3.25, 0.20], [sx * 0.44, -2.6, 0.08], [sx * 0.40, -1.9, 0.10], [sx * 0.26, -1.2, 0.06], [sx * 0.12, -0.95, -0.06], [-0.10, -0.75, -0.12]], -sx * 0.07, -0.03), R(0.007, 0.022), 'Return oxygen-poor blood from the leg. One-way valves inside stop blood flowing backward against gravity.');
  });
  // fix: IVC and SVC as full body veins
  const ivcTop = A([-0.52, 0.22, -0.06]);
  vein('Inferior vena cava', [[-0.10, -0.75, -0.12], [-0.12, -0.2, -0.14], [-0.12, 0.2, -0.12], [ivcTop[0], ivcTop[1] - 0.03, ivcTop[2]], ivcTop], R(0.024, 0.040), 'Largest vein of the body. It returns oxygen-poor blood from the legs, abdomen and pelvis to the right atrium.');
  const svcTop = A([-0.50, 1.42, -0.05]), svcBot = A([-0.48, 0.60, -0.02]);
  vein('Superior vena cava', [[-0.12, 1.30, -0.03], [svcTop[0], svcTop[1], svcTop[2]], [svcBot[0], svcBot[1], svcBot[2]]], R(0.030, 0.030), 'Returns oxygen-poor blood from the head, neck and arms to the right atrium.');
  // major organs as ghost references: lungs and liver (faint)
  const lp = lungParts(true).filter(p => /lobe/.test(p.name)); xfParts(lp, LUNG_S, LUNG_T);
  parts.push(P('Lungs (reference)', mergeParts(lp), Object.assign({ vc: true }, WET, { opacity: 0.16, side: 'double' }), 'Where blood picks up oxygen. Shown faintly so you can follow the pulmonary arteries (blue) and veins (red) to the lungs.'));
  urinaryParts().filter(p => /kidney/.test(p.name)).forEach(p => { p.mat = Object.assign({}, p.mat, { opacity: 0.55 }); p.info = 'Filters the blood. Each kidney receives about 20% of the blood the heart pumps out. Shown faintly for reference.'; parts.push(p); });
  // hepatic / mesenteric supply: short branches
  art('Celiac and mesenteric arteries', [[0.06, 0.45, -0.22], [0.06, 0.40, -0.05], [0.04, 0.38, 0.12]], 0.013, 'Branches of the abdominal aorta that feed the stomach, liver, spleen, pancreas and intestines.');
  return fit(parts, 5.2);
}

// ---------- female reproductive system (frontal view, schematic but proportioned) ----------
export function femaleParts() {
  const parts = [];
  const PINKM = [0.86, 0.52, 0.52];
  const uf = (dx, dy, dz) => 1;
  // uterus: pear-shaped shell (semi-transparent) with a visible triangular cavity
  const prof = []; for (let i = 0; i <= 48; i++) { const y = i / 48; let r = y < 0.62 ? lerp(0.2, 0.5, smooth(0, 0.62, y)) : 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.62) / 0.38, 2))); prof.push([Math.max(0, r), y]); }
  const um = lathe([[0, 0.0]].concat(prof.slice(1)).concat([[0, 1.0]]), 48);
  xf(um, { s: [1, 1, 0.62] });
  parts.push(P('Uterus (womb) - muscular wall', paint(um, tint(PINKM, 0.07, 7)), Object.assign({ vc: true }, WET, { opacity: 0.5, side: 'double' }), 'Pear-shaped muscle about 7.5 cm long. A baby grows here during pregnancy. The thick muscle wall is called the myometrium.'));
  const cav = blob({ c: [0, 0.52, 0], rx: 0.30, ry: 0.36, rz: 0.06, nu: 32, nv: 24, f: (a, b) => 0.28 + 0.72 * smooth(-0.4, 1, b) });
  parts.push(P('Endometrium (uterine lining)', paint(cav, tint([0.80, 0.22, 0.28], 0.1, 10)), Object.assign({ vc: true }, WET), 'Soft inner lining of the uterus. It thickens each month and, if there is no pregnancy, is shed as the menstrual period. A fertilised egg implants here.'));
  parts.push(P('Cervix', paint(lathe([[0, -0.30], [0.14, -0.30], [0.19, -0.22], [0.21, -0.10], [0.20, 0.02], [0.17, 0.10], [0, 0.10]], 36), tint([0.82, 0.46, 0.46], 0.06, 8)), Object.assign({ vc: true }, WET), 'Narrow lower end of the uterus that opens into the vagina. It stays closed in pregnancy and widens during birth.'));
  parts.push(P('Vagina', paint(sweep([[0, -0.22, -0.02], [0, -0.7, -0.06], [0, -1.15, -0.12]], { rx: t => lerp(0.18, 0.13, t), ry: 0.08, seg: 20, around: 18 }), tint([0.88, 0.48, 0.50], 0.07, 8)), Object.assign({ vc: true }, WET, { opacity: 0.8, side: 'double' }), 'Muscular canal about 8-10 cm long that leads from the cervix to the outside. It is the birth canal.'));
  [[1, 'Left'], [-1, 'Right']].forEach(([sx, nm]) => {
    const path = [[sx * 0.28, 0.86, 0], [sx * 0.55, 1.02, 0.02], [sx * 0.95, 1.0, 0.03], [sx * 1.25, 0.84, 0.03], [sx * 1.40, 0.62, 0.03]];
    parts.push(P(nm + ' fallopian tube', paint(sweep(path, { r: t => 0.028 + 0.04 * smooth(0.5, 1, t), seg: 44, around: 12 }), tint([0.92, 0.56, 0.54], 0.07, 9)), Object.assign({ vc: true }, WET), 'About 10 cm long tube that carries the egg from the ovary to the uterus. Fertilisation usually takes place in its outer part.'));
    const fim = [], e = [sx * 1.40, 0.62, 0.03];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; fim.push(sweep([e, [e[0] + sx * 0.04 + 0.06 * Math.cos(a), e[1] - 0.06 + 0.04 * Math.sin(a), e[2] + 0.06 * Math.sin(a) * 1.2], [e[0] + sx * 0.02 + 0.11 * Math.cos(a), e[1] - 0.14 + 0.07 * Math.sin(a), e[2] + 0.11 * Math.sin(a) * 1.2]], { r: t => lerp(0.014, 0.004, t), seg: 6, around: 6 })); }
    parts.push(P(nm + ' fimbriae', paint(merge(fim), () => [0.95, 0.60, 0.58]), Object.assign({ vc: true }, WET), 'Finger-like fringes at the end of the fallopian tube. They sweep the egg released by the ovary into the tube.'));
    const oc = [sx * 1.42, 0.34, 0.0];
    parts.push(P(nm + ' ovary', paint(blob({ c: oc, rx: 0.17, ry: 0.12, rz: 0.10, nu: 32, nv: 22, f: (a, b, c) => 1 + 0.05 * (fbm3(a * 7, b * 7, c * 7, 2) - 0.5) }), (x, y, z) => mixc([0.90, 0.78, 0.70], [0.80, 0.62, 0.55], fbm3(x * 14, y * 14, z * 14, 2))), Object.assign({ vc: true }, WET), 'Almond-sized organ that stores eggs, releases one egg about every month (ovulation) and makes the hormones oestrogen and progesterone.'));
    const fl = [], rn = rng(sx > 0 ? 3 : 9);
    for (let i = 0; i < 5; i++) { const a = rn() * TAU, b = Math.acos(2 * rn() - 1), q = 0.025 + 0.02 * rn(); fl.push(blob({ c: [oc[0] + 0.16 * Math.sin(b) * Math.cos(a) * 0.9, oc[1] + 0.11 * Math.cos(b), oc[2] + 0.09 * Math.sin(b) * Math.sin(a) + 0.02], rx: q, ry: q, rz: q, nu: 12, nv: 8 })); }
    parts.push(P(nm + ' ovarian follicles', paint(merge(fl), () => [0.96, 0.92, 0.84]), { vc: true, rough: 0.2, clearcoat: 0.8 }, 'Tiny fluid-filled sacs in the ovary, each holding an immature egg. One ripens each month and releases the egg.'));
    parts.push(P(nm + ' ovarian ligament', paint(sweep([[sx * 1.28, 0.38, 0], [sx * 0.9, 0.62, -0.02], [sx * 0.46, 0.74, -0.02]], { r: 0.012, seg: 18, around: 8 }), () => [0.90, 0.82, 0.70]), { vc: true, rough: 0.6 }, 'Cord of tissue that anchors the ovary to the uterus.'));
  });
  return fit(parts, 3.2);
}
