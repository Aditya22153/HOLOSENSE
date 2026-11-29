// Shared helpers for the science / heritage model files (pure geometry, no THREE).
import * as S from './shapes.js';
import { part, fit, tint, WET } from './anatomy.js';
const { PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, xf, merge, circlePts, gridMesh, fixWinding, normals, rng } = S;
export { S, part, fit, tint, WET, PI, TAU, add, sub, mul, dot, cross, norm, len, lerp, clamp, smooth, gauss, mixc, fbm3, paint, blob, sweep, lathe, xf, merge, circlePts, gridMesh, fixWinding, normals, rng };

export const P = (name, mesh, mat, info, extra) => part(name, mesh, mat, Object.assign({ info: info }, extra || {}));
export const mix3 = (a, b, t) => mixc(a, b, clamp(t, 0, 1));
export const flat = (m, c) => paint(m, () => c);
export const MAT = {
  metal: { vc: true, rough: 0.28, metal: 0.9, clearcoat: 0.3 },
  steel: { vc: true, rough: 0.4, metal: 0.8 },
  copper: { vc: true, rough: 0.3, metal: 0.95, clearcoat: 0.25 },
  plastic: { vc: true, rough: 0.35, clearcoat: 0.6 },
  rubber: { vc: true, rough: 0.85 },
  stone: { vc: true, rough: 0.9 },
  matte: { vc: true, rough: 0.8 },
  glass: { vc: true, rough: 0.05, clearcoat: 1, opacity: 0.3, side: 'double' },
  ball: { vc: true, rough: 0.22, clearcoat: 0.7 },
  glowing: (c, k, o) => Object.assign({ vc: true, rough: 0.4, glow: c, glowK: k || 1 }, o || {})
};

// ---- primitives ----
export function boxMesh(c, h, rot) {
  const pos = [], idx = [];
  const faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
  faces.forEach(f => {
    const n = f[0], u = f[1], v = f[2], b = pos.length / 3;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => pos.push(c[0] + h[0] * (n[0] + u[0] * q[0] + v[0] * q[1]), c[1] + h[1] * (n[1] + u[1] * q[0] + v[1] * q[1]), c[2] + h[2] * (n[2] + u[2] * q[0] + v[2] * q[1])));
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const m = { pos: pos, idx: idx, col: null };
  // orient each face outward
  for (let k = 0; k < idx.length; k += 6) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, d = idx[k + 2] * 3, nn = cross([pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], [pos[d] - pos[a], pos[d + 1] - pos[a + 1], pos[d + 2] - pos[a + 2]]);
    const fc = [pos[a] - c[0], pos[a + 1] - c[1], pos[a + 2] - c[2]];
    if (dot(nn, fc) < 0) for (let q = 0; q < 6; q += 3) { const t = idx[k + q + 1]; idx[k + q + 1] = idx[k + q + 2]; idx[k + q + 2] = t; }
  }
  return m;
}
export const sphere = (c, r, nu, nv) => blob({ c: c, rx: r, ry: r, rz: r, nu: nu || 20, nv: nv || 14 });
export const cyl = (a, b, r, around) => sweep([a, b], { r: () => r, seg: 2, around: around || 16 });
export const cone = (a, b, r, around) => sweep([a, b], { r: t => r * (1 - t), seg: 3, around: around || 14 });
export const ring = (c, axis, R, r, n) => { n = n || 40; const pts = circlePts(c, R, axis, n); return sweep(pts, { r: () => r, seg: n * 2, around: 10 }); };
export function arrow(a, b, r, hl, hr) {
  const d = norm(sub(b, a)), L = len(sub(b, a)); hl = hl || r * 4; hr = hr || r * 2.4;
  const mid = sub(b, mul(d, hl));
  return merge([cyl(a, mid, r, 10), cone(mid, b, hr, 12)].map(m => { paint(m, () => [1, 1, 1]); return m; }));
}
// flat strip along a polyline (e.g. river), widths per point, normal roughly +Y
export function ribbon(pts, widths, dy) {
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
    let t = [q[0] - o[0], 0, q[2] - o[2]]; t = norm(t); const n = [-t[2], 0, t[0]], w = (typeof widths === 'function' ? widths(i / (pts.length - 1)) : widths) / 2;
    pos.push(p[0] + n[0] * w, p[1] + (dy || 0), p[2] + n[2] * w, p[0] - n[0] * w, p[1] + (dy || 0), p[2] - n[2] * w);
  }
  for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const m = { pos: pos, idx: idx, col: null };
  let s = 0; for (let k = 0; k < idx.length; k += 3) { const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3; s += cross([pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]])[1]; }
  if (s < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  return m;
}
// make an open mesh face `dir`
export function orient(m, dir) {
  let s = 0; const p = m.pos, ix = m.idx;
  for (let k = 0; k < ix.length; k += 3) { const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3; s += dot(cross([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]), dir); }
  if (s < 0) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
  return m;
}
// sub-mesh of the triangles whose centroid satisfies keyFn(cx,cy,cz) -> key string; returns {key: idxArray}
export function splitBy(m, keyFn) {
  const out = {}, p = m.pos, ix = m.idx;
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3;
    const key = keyFn((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3);
    if (key === null || key === undefined) continue; (out[key] = out[key] || []).push(ix[k], ix[k + 1], ix[k + 2]);
  }
  return out;
}
export const meshOf = (base, idx) => ({ pos: base.pos, idx: idx, col: base.col, nrm: base.nrm });
// shell of a sphere between polar angles a0..a1 around `axis` (for cut-away views)
export function capShell(c, R, axis, a0, a1, nu, nv, f) {
  const ax = norm(axis), ref = Math.abs(ax[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], u = norm(cross(ax, ref)), v = cross(ax, u);
  const m = gridMesh(nu || 40, nv || 24, (s, t) => {
    const a = lerp(a0, a1, t), ph = s * TAU, r = R * (f ? f(a, ph) : 1);
    const d = add(add(mul(u, Math.sin(a) * Math.cos(ph)), mul(v, Math.sin(a) * Math.sin(ph))), mul(ax, Math.cos(a)));
    return add(c, mul(d, r));
  });
  return orient(m, ax) && m;
}
export function mergeParts(parts) { return merge(parts.map(p => p.mesh)); }
export const merged = (list) => merge(list);
// translate a part list (distinct vertex arrays once)
export function moveParts(parts, t, s) {
  const seen = new Set(); s = s === undefined ? 1 : s;
  parts.forEach(p => { const a = p.mesh.pos; if (seen.has(a)) return; seen.add(a); for (let i = 0; i < a.length; i += 3) { a[i] = a[i] * s + t[0]; a[i + 1] = a[i + 1] * s + t[1]; a[i + 2] = a[i + 2] * s + t[2]; } });
  return parts;
}
// atom colours (CPK-like)
export const EL = { H: [0.95, 0.95, 0.95], C: [0.25, 0.25, 0.27], N: [0.2, 0.3, 0.9], O: [0.9, 0.15, 0.12], F: [0.4, 0.85, 0.3], Cl: [0.25, 0.8, 0.25], P: [0.95, 0.55, 0.1], S: [0.95, 0.85, 0.2], Xe: [0.35, 0.75, 0.85], Br: [0.65, 0.18, 0.12], B: [0.95, 0.65, 0.65], Na: [0.62, 0.35, 0.92], Cu: [0.85, 0.5, 0.3] };
