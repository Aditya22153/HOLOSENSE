// =====================================================================================
// HOLOSENSE heritage models: Harappan seals (with clay impressions), Ashokan pillar + Sanchi stupa.
// =====================================================================================
import { P, MAT, flat, boxMesh, sphere, cyl, cone, ring, orient, splitBy, meshOf, fit, tint, PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, merge, circlePts, gridMesh, rng } from './kit.js';

const ss = smooth;
const moveM = (m, t) => { const a = m.pos; for (let i = 0; i < a.length; i += 3) { a[i] += t[0]; a[i + 1] += t[1]; a[i + 2] += t[2]; } return m; };
const rotY = (m, ang) => { const a = m.pos, c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; a[i] = x * c + z * s; a[i + 2] = -x * s + z * c; } return m; };
const STONE = { vc: true, rough: 0.85 };

// ----- 2D signed-distance helpers (negative inside) -----
const capD = (x, y, ax, ay, bx, by, r) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - t * dx, py - t * dy) - r; };
const ellD = (x, y, cx, cy, rx, ry, rot) => { const c = Math.cos(rot || 0), s = Math.sin(rot || 0), u = ((x - cx) * c + (y - cy) * s) / rx, v = (-(x - cx) * s + (y - cy) * c) / ry; return (Math.hypot(u, v) - 1) * Math.min(rx, ry); };
const ringD = (x, y, cx, cy, R, w) => Math.abs(Math.hypot(x - cx, y - cy) - R) - w;
const un = (...a) => Math.min(...a);

function animal(x, y, cx, cy, s, dir, kind) {
  const u = (x - cx) / s * dir, v = (y - cy) / s, k = s;
  const bodyL = kind === 'tiger' ? 0.2 : 0.16, bodyH = kind === 'elephant' ? 0.1 : 0.075;
  let d = ellD(u, v, 0, 0, bodyL, bodyH);
  d = un(d, ellD(u, v, bodyL + 0.05, 0.03, kind === 'elephant' ? 0.07 : 0.055, 0.05, 0.2));
  const lw = kind === 'elephant' ? 0.032 : 0.02;
  [-0.1, -0.04, 0.08, 0.14].forEach(lx => { d = un(d, capD(u, v, lx, -0.04, lx, -0.19, lw)); });
  d = un(d, capD(u, v, -bodyL + 0.01, 0.03, -bodyL - (kind === 'tiger' ? 0.15 : 0.06), kind === 'tiger' ? 0.1 : -0.06, 0.012));
  if (kind === 'elephant') { d = un(d, capD(u, v, bodyL + 0.1, 0.0, bodyL + 0.12, -0.15, 0.022), ellD(u, v, bodyL + 0.02, 0.05, 0.035, 0.06)); }
  if (kind === 'rhino') d = un(d, capD(u, v, bodyL + 0.09, 0.06, bodyL + 0.12, 0.13, 0.013), capD(u, v, bodyL + 0.05, 0.08, bodyL + 0.06, 0.11, 0.01));
  if (kind === 'buffalo') d = un(d, capD(u, v, bodyL + 0.07, 0.07, bodyL + 0.02, 0.14, 0.012), capD(u, v, bodyL + 0.02, 0.14, bodyL - 0.04, 0.12, 0.01));
  if (kind === 'tiger') d = un(d, capD(u, v, bodyL + 0.07, 0.05, bodyL + 0.1, 0.075, 0.015));
  return d * k;
}
const GLYPH = [
  (x, y) => un(capD(x, y, 0, -0.035, 0, 0.035, 0.007), capD(x, y, -0.02, 0.035, 0.02, 0.035, 0.007)),
  (x, y) => ringD(x, y, 0, 0, 0.026, 0.007),
  (x, y) => un(capD(x, y, -0.018, -0.035, -0.018, 0.035, 0.007), capD(x, y, 0.018, -0.035, 0.018, 0.035, 0.007)),
  (x, y) => un(ellD(x, y, 0, 0, 0.032, 0.016), capD(x, y, 0.03, 0, 0.055, 0.025, 0.006), capD(x, y, 0.03, 0, 0.055, -0.025, 0.006)),
  (x, y) => un(capD(x, y, -0.026, -0.03, -0.026, 0.03, 0.006), capD(x, y, 0, -0.03, 0, 0.03, 0.006), capD(x, y, 0.026, -0.03, 0.026, 0.03, 0.006), capD(x, y, -0.026, 0.03, 0.026, 0.03, 0.006)),
  (x, y) => un(capD(x, y, -0.03, -0.03, 0.03, 0.03, 0.007), capD(x, y, -0.03, 0.03, 0.03, -0.03, 0.007)),
  (x, y) => un(ringD(x, y, 0, 0.012, 0.022, 0.006), capD(x, y, 0, -0.012, 0, -0.04, 0.006))
];
const script = (x, y, y0, x0, n, order) => { let d = 1; for (let k = 0; k < n; k++) d = un(d, GLYPH[order[k % order.length]](x - (x0 + k * 0.125), y - y0)); return d; };
const SEALS = {
  unicorn: {
    name: 'Unicorn bull seal', glyph: [0, 2, 4, 3, 1], gy: 0.42,
    d: (x, y) => {
      let d = ellD(x, y, 0.02, -0.05, 0.27, 0.13);
      d = un(d, ellD(x, y, -0.12, 0.08, 0.13, 0.08), capD(x, y, -0.2, 0.0, -0.3, -0.03, 0.075), ellD(x, y, -0.35, -0.06, 0.1, 0.065, -0.35));
      d = un(d, capD(x, y, -0.38, 0.0, -0.37, 0.22, 0.014), capD(x, y, -0.37, 0.22, -0.28, 0.3, 0.012)); // the single horn
      [[-0.17], [-0.09], [0.16], [0.24]].forEach(l => { d = un(d, capD(x, y, l[0], -0.14, l[0], -0.33, 0.03)); });
      d = un(d, capD(x, y, 0.28, -0.03, 0.38, -0.18, 0.013), capD(x, y, -0.44, -0.27, -0.3, -0.27, 0.025), ellD(x, y, -0.27, -0.12, 0.05, 0.06));
      return d;
    }
  },
  pashupati: {
    name: 'Pashupati seal', glyph: [5, 0, 3, 2, 6], gy: 0.48,
    d: (x, y) => {
      y += 0.04; let d = capD(x, y, 0, 0.02, 0, 0.18, 0.05);
      d = un(d, ellD(x, y, 0, 0.25, 0.045, 0.05), capD(x, y, -0.03, 0.29, -0.13, 0.33, 0.014), capD(x, y, -0.13, 0.33, -0.12, 0.42, 0.012), capD(x, y, 0.03, 0.29, 0.13, 0.33, 0.014), capD(x, y, 0.13, 0.33, 0.12, 0.42, 0.012), capD(x, y, 0, 0.3, 0, 0.45, 0.012));
      d = un(d, capD(x, y, -0.04, 0.16, -0.14, 0.0, 0.02), capD(x, y, 0.04, 0.16, 0.14, 0.0, 0.02), ellD(x, y, -0.11, -0.04, 0.09, 0.028, -0.25), ellD(x, y, 0.11, -0.04, 0.09, 0.028, 0.25), capD(x, y, -0.15, -0.1, 0.15, -0.1, 0.014));
      d = un(d, animal(x, y, 0.33, 0.16, 0.8, -1, 'elephant'), animal(x, y, -0.34, 0.18, 0.8, 1, 'tiger'), animal(x, y, 0.3, -0.17, 0.8, -1, 'rhino'), animal(x, y, -0.3, -0.2, 0.8, 1, 'buffalo'));
      d = un(d, capD(x, y, -0.04, -0.34, 0.04, -0.34, 0.015));
      return d;
    }
  },
  elephant: {
    name: 'Elephant seal', glyph: [3, 1, 4, 2, 0], gy: 0.42,
    d: (x, y) => { let d = animal(x, y, 0.1, -0.05, 1.7, -1, 'elephant'); d = un(d, capD(x, y, -0.4, -0.38, 0.02, -0.38, 0.02)); return d; }
  }
};

// a thick tablet with a carved (or raised) face. fn(x,y)->signed distance of the motif. mode 'cut' or 'raise'
function tablet(W, H, T, fn, o) {
  const res = o.res || 96, depth = o.depth || 0.045, zf = T / 2, zb = -T / 2, raise = o.mode === 'raise';
  const mirror = o.mirror ? -1 : 1;
  const h = (x, y) => { const d = fn(x * mirror, y); const k = 1 - ss(-0.006, 0.012, d); return raise ? zf - depth + depth * k : zf - depth * k; };
  const top = gridMesh(res, res, (s, t) => { const x = lerp(-W / 2, W / 2, s), y = lerp(-H / 2, H / 2, t); return [x, y, h(x, y)]; });
  const ms = [orient(top, [0, 0, 1])];
  const edge = (fx, dir) => ms.push(orient(gridMesh(res, 2, (s, t) => { const p = fx(s); return [p[0], p[1], lerp(zb, h(p[0], p[1]), t)]; }), dir));
  edge(s => [lerp(-W / 2, W / 2, s), H / 2], [0, 1, 0]); edge(s => [lerp(-W / 2, W / 2, s), -H / 2], [0, -1, 0]); edge(s => [W / 2, lerp(-H / 2, H / 2, s)], [1, 0, 0]); edge(s => [-W / 2, lerp(-H / 2, H / 2, s)], [-1, 0, 0]);
  ms.push(orient(gridMesh(2, 2, (s, t) => [lerp(-W / 2, W / 2, s), lerp(-H / 2, H / 2, t), zb]), [0, 0, -1]));
  return { mesh: merge(ms), zf: zf, depth: depth };
}

export function harappaParts() {
  const parts = [], W = 1.1, H = 1.1, T = 0.22, SP = 1.6;
  Object.keys(SEALS).forEach((key, i) => {
    const S = SEALS[key], fn = (x, y) => { const m = S.d(x, y), sc = script(x, y, S.gy, -0.26, 5, S.glyph); return un(m, sc); };
    const X = (i - 1) * SP;
    // seal
    const t = tablet(W, H, T, fn, { res: 110, mode: 'cut' }), m = t.mesh;
    const parts3 = splitBy(m, (x, y, z) => z < t.zf - 0.02 ? (y > S.gy - 0.07 && (key !== 'elephant' || true) && Math.abs(y - S.gy) < 0.05 ? 'script' : 'motif') : 'body');
    paint(m, (x, y, z) => { const n = fbm3(x * 9, y * 9, z * 9, 3); return z < t.zf - 0.02 ? mixc([0.5, 0.45, 0.36], [0.62, 0.57, 0.47], n) : mixc([0.93, 0.89, 0.8], [0.82, 0.78, 0.68], n); });
    moveM(m, [X, 1.0, 0]);
    const nm = S.name;
    const bodyI = { unicorn: 'Harappan seals were carved from steatite (soapstone), a soft stone, then baked white-hot to harden. Most are about 2-3 cm square. The seal was carved in mirror image so that its impression would read correctly.', pashupati: 'This famous seal from Mohenjo-daro shows a seated figure surrounded by animals. Some scholars think it is a proto-Shiva (Pashupati, "lord of animals"), others a deity or shaman. It is still debated.', elephant: 'Seals with animals such as the elephant, rhinoceros, tiger and buffalo show the animals the Harappans knew. The elephant was probably valued for strength.' }[key];
    parts.push(P(nm + ': steatite tablet', meshOf(m, parts3.body), MAT.stone, bodyI));
    const mo = { unicorn: 'The "unicorn" is the most common motif, found on about 60% of all seals. It is shown as a bull with a single curved horn, with a cult object (a standard or trough) in front. Its meaning is unknown.', pashupati: 'A seated figure with a buffalo-horn headdress, in a yoga-like cross-legged posture with the hands on the knees. Elephant, tiger, rhinoceros and buffalo surround it.', elephant: 'The elephant is engraved in intaglio (cut into the stone), so every line is a groove.' }[key];
    if (parts3.motif) parts.push(P(nm + ': engraved motif (intaglio)', meshOf(m, parts3.motif), MAT.stone, mo));
    if (parts3.script) parts.push(P(nm + ': Indus script signs', meshOf(m, parts3.script), MAT.stone, 'The Indus script is a line of short signs, usually read right to left. There are about 400 different signs. It has not been deciphered because no long text or bilingual inscription has been found.'));
    // boss on the back
    const boss = merge([boxMesh([0, 0, -T / 2 - 0.07], [0.2, 0.09, 0.07]), ring([0, 0, -T / 2 - 0.07], [0, 1, 0], 0.0001, 0.0001, 6)].slice(0, 1));
    const hole = ring([0, 0.0, -T / 2 - 0.07], [0, 1, 0], 0.001, 0.001, 8);
    paint(boss, () => [0.88, 0.84, 0.75]); moveM(boss, [X, 1.0, 0]);
    parts.push(P(nm + ': perforated boss (back)', boss, MAT.stone, 'The raised knob on the back has a hole through it. A cord threaded through it let the seal be worn on the body or carried. Seals were used by merchants to mark goods.'));
    // clay sealing (mirror impression)
    const c = tablet(W, H, 0.12, fn, { res: 110, mode: 'raise', mirror: true, depth: 0.045 }), cm = c.mesh;
    paint(cm, (x, y, z) => { const n = fbm3(x * 8, y * 8, z * 8, 3), hi = z > c.zf - 0.02; return mixc(hi ? [0.8, 0.5, 0.36] : [0.68, 0.38, 0.27], [0.55, 0.3, 0.22], n * 0.7); });
    moveM(cm, [X, -0.55, 0]);
    parts.push(P(nm + ': clay sealing (impression)', cm, Object.assign({}, MAT.matte, { rough: 0.95 }), 'When the seal is pressed into wet clay, the carved grooves leave raised lines, and the picture reads the right way round. Clay sealings were stuck on bales and jars as a mark of ownership, like a signature or a lock.'));
  });
  // tray with the title plaque for the shelf look
  return fit(parts, 7.2);
}

// ===================================== Ashokan pillar + Sanchi stupa =====================================
function spokes(c, R, n, r) { const o = []; for (let k = 0; k < n; k++) { const a = k / n * TAU; o.push(cyl(c, [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), c[2]], r, 5)); } return o; }
function lion(sc) { // faces +X, sitting
  const ms = [blob({ c: [0, 0.18, 0], rx: 0.2, ry: 0.15, rz: 0.12, nu: 18, nv: 12 }), blob({ c: [0.15, 0.3, 0], rx: 0.1, ry: 0.12, rz: 0.1, nu: 14, nv: 10 }), blob({ c: [0.2, 0.4, 0], rx: 0.09, ry: 0.09, rz: 0.085, nu: 14, nv: 10 }), blob({ c: [0.17, 0.4, 0], rx: 0.12, ry: 0.12, rz: 0.12, nu: 14, nv: 10 }),
    cyl([0.15, 0.02, 0.05], [0.17, 0.3, 0.05], 0.03, 8), cyl([0.15, 0.02, -0.05], [0.17, 0.3, -0.05], 0.03, 8), cyl([-0.12, 0.0, 0.07], [-0.1, 0.18, 0.07], 0.05, 8), cyl([-0.12, 0.0, -0.07], [-0.1, 0.18, -0.07], 0.05, 8), cone([0.27, 0.38, 0], [0.34, 0.33, 0], 0.045, 8)];
  ms.forEach(m => { const a = m.pos; for (let i = 0; i < a.length; i++) a[i] *= sc; });
  return merge(ms);
}
export function ashokaParts() {
  const parts = [], PX = -3.1;
  // ------------ Ashokan pillar (Sarnath lion capital) ------------
  const y0 = -1.4, shaftTop = y0 + 2.5;
  const shaft = lathe([[0, y0], [0.19, y0], [0.19, y0 + 0.02], [0.165, y0 + 0.3], [0.14, shaftTop], [0, shaftTop]], 40); moveM(shaft, [PX, 0, 0]);
  parts.push(P('Ashokan pillar: polished shaft (monolith)', paint(shaft, tint([0.82, 0.74, 0.58], 0.05, 6)), Object.assign({}, MAT.stone, { rough: 0.32, clearcoat: 0.3 }), 'A single piece of Chunar sandstone about 12 m tall, tapering slightly and polished to a mirror finish. This is a hallmark of Mauryan stone craft. Ashoka (about 268-232 BCE) set up pillars across his empire with messages about dhamma.'));
  const base = boxMesh([PX, y0 - 0.06, 0], [0.34, 0.06, 0.34]);
  parts.push(P('Pillar: stone base', paint(base, tint([0.65, 0.58, 0.48], 0.08, 5)), MAT.stone, 'The pillar stands on a stone base and is not carved with a foot of its own.'));
  const bellProf = [[0.0, shaftTop], [0.14, shaftTop], [0.19, shaftTop + 0.08], [0.27, shaftTop + 0.2], [0.31, shaftTop + 0.32], [0.29, shaftTop + 0.43], [0.0, shaftTop + 0.43]];
  const bell = lathe(bellProf, 40);
  const petals = []; for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, r = 0.285; petals.push(blob({ c: [r * Math.cos(a), shaftTop + 0.27, r * Math.sin(a)], rx: 0.03, ry: 0.13, rz: 0.03, nu: 8, nv: 8 })); }
  const bm = merge([bell].concat(petals)); moveM(bm, [PX, 0, 0]);
  parts.push(P('Pillar: bell-shaped capital (inverted lotus)', paint(bm, tint([0.83, 0.75, 0.6], 0.05, 7)), Object.assign({}, MAT.stone, { rough: 0.32, clearcoat: 0.3 }), 'An inverted-lotus (bell) capital, a Persian-influenced form. The carved petals symbolise purity.'));
  const ay = shaftTop + 0.43, aby = ay + 0.2;
  const drum = lathe([[0, ay], [0.37, ay], [0.37, aby], [0, aby]], 48); moveM(drum, [PX, 0, 0]);
  parts.push(P('Pillar: abacus (circular drum)', paint(drum, tint([0.82, 0.73, 0.58], 0.05, 6)), Object.assign({}, MAT.stone, { rough: 0.32, clearcoat: 0.3 }), 'The round abacus bears sculpted animals and four Ashoka Chakras (wheels) in relief.'));
  const wh = [], an = [];
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2, r = 0.375, c = [PX + r * Math.cos(a), ay + 0.1, r * Math.sin(a)];
    const w = ring([0, 0, 0], [0, 0, 1], 0.08, 0.008, 24), sp = spokes([0, 0, 0], 0.08, 24, 0.0035), g = merge([w].concat(sp)); rotY(g, -a + PI / 2); moveM(g, c); wh.push(g);
    const b = a + PI / 4, c2 = [PX + 0.37 * Math.cos(b), ay + 0.1, 0.37 * Math.sin(b)]; const ani = blob({ c: [0, 0, 0], rx: 0.1, ry: 0.05, rz: 0.04, nu: 12, nv: 8 }); rotY(ani, -b + PI / 2); moveM(ani, c2); an.push(ani);
    const hd = blob({ c: [0.09, 0.03, 0], rx: 0.04, ry: 0.035, rz: 0.03, nu: 8, nv: 6 }); rotY(hd, -b + PI / 2); moveM(hd, c2); an.push(hd);
    [-0.06, 0.05].forEach(lx => { const l = cyl([lx, 0, 0], [lx, -0.045, 0], 0.01, 5); rotY(l, -b + PI / 2); moveM(l, c2); an.push(l); });
  }
  parts.push(P('Pillar: Ashoka Chakra (24-spoke wheel)', paint(merge(wh), () => [0.75, 0.65, 0.5]), MAT.stone, 'The wheel of dharma with 24 spokes. It is the central emblem of India’s national flag, with the 24 spokes standing for the hours of the day.'));
  parts.push(P('Pillar: animals in relief (elephant, bull, horse, lion)', paint(merge(an), () => [0.72, 0.62, 0.48]), MAT.stone, 'Four animals walk round the abacus: elephant, bull, horse and lion. They are often linked to the Buddha’s life and to the four directions.'));
  const lions = []; for (let k = 0; k < 4; k++) { const l = lion(1.0); rotY(l, -k * PI / 2); moveM(l, [PX, aby, 0]); lions.push(l); }
  parts.push(P('Pillar: four lions (Lion Capital of Sarnath)', paint(merge(lions), tint([0.84, 0.76, 0.62], 0.05, 8)), Object.assign({}, MAT.stone, { rough: 0.32, clearcoat: 0.3 }), 'Four lions sit back to back facing the four directions, symbolising power, courage and the spread of dhamma in all directions. This capital is India’s national emblem. It stood at Sarnath where the Buddha gave his first sermon.'));
  const cw = ring([0, 0, 0], [0, 0, 1], 0.17, 0.012, 32), cs = spokes([0, 0, 0], 0.17, 24, 0.005), crown = merge([cw].concat(cs)); moveM(crown, [PX, aby + 0.62, 0]);
  parts.push(P('Pillar: crowning Dharmachakra (original, now lost)', paint(crown, () => [0.78, 0.68, 0.5]), MAT.stone, 'A large wheel originally crowned the capital. It was found broken.'));
  // ------------ Sanchi stupa ------------
  const SX = 1.4, SY = -1.4, RA = 2.55;
  const mv = (m) => moveM(m, [SX, SY, 0]);
  const ground = mv(lathe([[0, -0.03], [3.0, -0.03], [3.0, 0.0], [0, 0.0]], 56));
  parts.push(P('Stupa: ground and circumambulation path (pradakshina patha)', paint(ground, tint([0.62, 0.55, 0.42], 0.1, 5)), MAT.stone, 'Pilgrims walk clockwise around the stupa on this path, as a sign of respect (pradakshina).'));
  const medhi = mv(lathe([[0, 0], [1.9, 0], [1.9, 0.5], [1.74, 0.55], [1.74, 0.62], [0, 0.62]], 56));
  parts.push(P('Stupa: drum (medhi)', paint(medhi, tint([0.8, 0.7, 0.55], 0.06, 5)), MAT.stone, 'The circular base platform (drum). A raised terrace on it served as a second circumambulation path.'));
  const dp = []; for (let k = 0; k <= 28; k++) { const a = k / 28 * PI / 2; dp.push([1.62 * Math.cos(a), 0.62 + 1.12 * Math.sin(a)]); }
  // lathe profile must go from axis outward: build explicitly
  const dome2 = mv(lathe([[0, 0.62 + 1.12]].concat(dp.slice().reverse().slice(1)).concat([[1.62, 0.62], [0, 0.62]]), 56));
  parts.push(P('Stupa: dome (anda)', paint(dome2, tint([0.93, 0.9, 0.82], 0.05, 4)), Object.assign({}, MAT.matte, { rough: 0.8 }), 'The solid hemispherical dome (anda, "egg") symbolises the dome of heaven and holds a relic casket of the Buddha or a monk. The Great Stupa at Sanchi, about 36 m across, was begun by Ashoka in the 3rd century BCE and enlarged by the Shungas.'));
  const hy = 0.62 + 1.12;
  const harm = [boxMesh([0, hy + 0.1, 0], [0.45, 0.02, 0.45])], posts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => cyl([q[0] * 0.42, hy + 0.1, q[1] * 0.42], [q[0] * 0.42, hy + 0.32, q[1] * 0.42], 0.02, 6));
  const rails = []; [0.2, 0.3].forEach(h => { rails.push(boxMesh([0, hy + h + 0.1, 0.42], [0.43, 0.008, 0.008]), boxMesh([0, hy + h + 0.1, -0.42], [0.43, 0.008, 0.008]), boxMesh([0.42, hy + h + 0.1, 0], [0.008, 0.008, 0.43]), boxMesh([-0.42, hy + h + 0.1, 0], [0.008, 0.008, 0.43])); });
  const hm = mv(merge(harm.concat(posts, rails)));
  parts.push(P('Stupa: harmika (square railing)', paint(hm, () => [0.82, 0.72, 0.58]), MAT.stone, 'A square railing on top of the dome, marking a sacred enclosure like a heavenly shrine.'));
  const yasti = mv(cyl([0, hy + 0.1, 0], [0, hy + 1.02, 0], 0.025, 8));
  parts.push(P('Stupa: central pole (yasti)', paint(yasti, () => [0.7, 0.62, 0.5]), MAT.stone, 'The mast through the centre represents the axis of the universe (axis mundi).'));
  const ch = [0.0, 0.3, 0.58].map((o, k) => { const r = 0.55 - k * 0.13; const m = lathe([[0, hy + 0.45 + o + 0.06], [r * 0.4, hy + 0.45 + o + 0.05], [r, hy + 0.45 + o], [r * 0.4, hy + 0.45 + o - 0.02], [0, hy + 0.45 + o - 0.02]], 32); return m; });
  parts.push(P('Stupa: umbrellas (chhatras)', paint(mv(merge(ch)), () => [0.78, 0.68, 0.52]), MAT.stone, 'Three stacked umbrellas stand for the Three Jewels of Buddhism: the Buddha, the Dharma (teaching) and the Sangha (community). Umbrellas were a sign of royal honour.'));
  // ground railing (vedika)
  const ang0 = [0, PI / 2, PI, 3 * PI / 2], inGap = (a) => ang0.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.19);
  const NP = 56, vp = [], vr = [];
  for (let k = 0; k < NP; k++) { const a = k / NP * TAU; if (inGap(a)) continue; const c = [RA * Math.cos(a), 0, RA * Math.sin(a)]; const p = boxMesh([0, 0.35, 0], [0.035, 0.35, 0.035]); rotY(p, -a); moveM(p, c); vp.push(p); }
  for (let q = 0; q < 4; q++) { [0.18, 0.37, 0.56].forEach(h => { const pts = []; const a0 = ang0[q] + 0.2, a1 = ang0[q] + PI / 2 - 0.2; for (let i = 0; i <= 16; i++) { const a = lerp(a0, a1, i / 16); pts.push([RA * Math.cos(a), h, RA * Math.sin(a)]); } vr.push(sweep(pts, { r: () => 0.016, seg: 24, around: 6 })); }); const pts = []; for (let i = 0; i <= 16; i++) { const a = lerp(ang0[q] + 0.2, ang0[q] + PI / 2 - 0.2, i / 16); pts.push([RA * Math.cos(a), 0.72, RA * Math.sin(a)]); } vr.push(sweep(pts, { r: () => 0.03, seg: 24, around: 8 })); }
  parts.push(P('Stupa: railing posts (vedika uprights)', paint(mv(merge(vp)), () => [0.84, 0.75, 0.6]), MAT.stone, 'The stone fence (vedika) copies earlier wooden railings. Uprights are fitted with lens-shaped crossbars.'));
  parts.push(P('Stupa: railing crossbars and coping', paint(mv(merge(vr)), () => [0.82, 0.72, 0.57]), MAT.stone, 'Three crossbars (suchi) join the posts and a top rail (ushnisha) runs along the top.'));
  // toranas
  const tor = [];
  for (let q = 0; q < 4; q++) {
    const g = []; const px = [-0.42, 0.42];
    px.forEach(x => { g.push(boxMesh([0, 0.8, x], [0.08, 0.8, 0.08])); [0.35, 0.8, 1.2].forEach(h => g.push(boxMesh([0, h, x], [0.11, 0.015, 0.11]))); });
    [[1.38, 0.62, 0.065], [1.62, 0.55, 0.065], [1.86, 0.48, 0.065]].forEach(a => { g.push(boxMesh([0, a[0], 0], [0.05, 0.05, a[1]])); [-1, 1].forEach(s => g.push(ring([0, a[0], s * a[1]], [1, 0, 0], 0.075, 0.025, 14))); });
    g.push(cyl([0, 1.88, 0], [0, 2.12, 0], 0.03, 6), boxMesh([0, 2.12, 0], [0.03, 0.008, 0.18]));
    [-0.55, 0.0, 0.55].forEach(z => g.push(blob({ c: [0, 1.22, z * 0.7], rx: 0.04, ry: 0.07, rz: 0.04, nu: 8, nv: 6 })));
    const m = merge(g); const a = ang0[q]; moveM(m, [0, 0, 0]); rotY(m, -a); moveM(m, [RA * Math.cos(a), 0, RA * Math.sin(a)]); tor.push(m);
  }
  parts.push(P('Stupa: four gateways (toranas)', paint(mv(merge(tor)), tint([0.85, 0.74, 0.55], 0.05, 6)), MAT.stone, 'The four toranas (gateways) were added in the 1st century BCE. Each has two pillars and three curved architraves covered in carvings of the Buddha’s life and Jataka stories. The Buddha is shown only through symbols such as the wheel, footprints and the bodhi tree.'));
  // stairs
  const st = []; for (let k = 0; k < 6; k++) st.push(boxMesh([2.1 - k * 0.07, 0.04 + k * 0.1, 0], [0.04, 0.04 + k * 0.05, 0.4 - k * 0.02]));
  parts.push(P('Stupa: stairway to the upper path', paint(mv(merge(st)), () => [0.78, 0.68, 0.55]), MAT.stone, 'A double staircase leads up to the terrace that runs around the drum.'));
  const ring2 = [];
  for (let k = 0; k < 32; k++) { const a = k / 32 * TAU; const p = boxMesh([0, 0.14, 0], [0.025, 0.14, 0.025]); rotY(p, -a); moveM(p, [1.78 * Math.cos(a), 0.62, 1.78 * Math.sin(a)]); ring2.push(p); }
  const rp = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU; rp.push([1.78 * Math.cos(a), 0.62 + 0.2, 1.78 * Math.sin(a)]); }
  ring2.push(sweep(rp.concat([rp[0], rp[1]]), { r: () => 0.012, seg: 140, around: 6 }));
  parts.push(P('Stupa: terrace railing', paint(mv(merge(ring2)), () => [0.82, 0.73, 0.58]), MAT.stone, 'A smaller railing around the terrace of the drum.'));
  return fit(parts, 8.6);
}
