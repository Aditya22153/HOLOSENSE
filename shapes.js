// =====================================================================================
// HOLOSENSE shape toolkit: pure geometry maths (no three.js), used by realistic.js.
// A mesh is { pos:number[], idx:number[], col:number[]|null, nu?:number }.
// Every builder returns a CLOSED, outward-facing mesh so lighting looks right.
// =====================================================================================
export const PI = Math.PI;
export const TAU = Math.PI * 2;

// ---------- small vector helpers (arrays of 3 numbers) ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const gauss = (x, w) => Math.exp(-(x * x) / (w * w));
export const mixc = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];

// ---------- noise ----------
function h3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), l(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    l(l(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), l(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
}
export function fbm3(x, y, z, oct) {
  oct = oct || 4; let a = 0, f = 1, s = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) { a += s * noise3(x * f, y * f, z * f); tot += s; f *= 2; s *= 0.5; }
  return a / tot; // 0..1
}
export function rng(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- grid mesh ----------
// fn(u, v, i, j) -> [x,y,z]; u runs around (wraps), v runs along. Triangles are stored two per cell.
export function gridMesh(nu, nv, fn) {
  const pos = [], idx = [], W = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv, i, j); pos.push(p[0], p[1], p[2]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  return { pos: pos, idx: idx, col: null, nu: nu, nv: nv };
}

// Make triangles face outward (signed volume must be positive for a closed surface)
export function fixWinding(m) {
  let vol = 0; const p = m.pos, ix = m.idx;
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3;
    vol += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  if (vol < 0) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
  return m;
}
export function volume(m) { // signed volume (for tests)
  let vol = 0; const p = m.pos, ix = m.idx;
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3;
    vol += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return vol / 6;
}

// Smooth vertex normals; vertices at the same position (seams, poles) share one normal
export function normals(m) {
  const p = m.pos, ix = m.idx, n = p.length / 3, rep = new Int32Array(n), key = new Map();
  for (let i = 0; i < n; i++) {
    const k = Math.round(p[i * 3] * 3000) + '_' + Math.round(p[i * 3 + 1] * 3000) + '_' + Math.round(p[i * 3 + 2] * 3000);
    if (!key.has(k)) key.set(k, i); rep[i] = key.get(k);
  }
  const acc = new Float64Array(n * 3);
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k], b = ix[k + 1], c = ix[k + 2];
    const e1 = [p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]];
    const e2 = [p[c * 3] - p[a * 3], p[c * 3 + 1] - p[a * 3 + 1], p[c * 3 + 2] - p[a * 3 + 2]];
    const f = cross(e1, e2);
    for (const v of [a, b, c]) { const r = rep[v] * 3; acc[r] += f[0]; acc[r + 1] += f[1]; acc[r + 2] += f[2]; }
  }
  const out = new Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = rep[i] * 3, l = Math.hypot(acc[r], acc[r + 1], acc[r + 2]) || 1;
    out[i * 3] = acc[r] / l; out[i * 3 + 1] = acc[r + 1] / l; out[i * 3 + 2] = acc[r + 2] / l;
  }
  return out;
}

// ---------- primitives ----------
// Ellipsoid with optional radial displacement f(dx,dy,dz,u,v) -> scale factor (dx,dy,dz = unit direction)
export function blob(o) {
  const rx = o.rx || 1, ry = o.ry || 1, rz = o.rz || 1, c = o.c || [0, 0, 0], nu = o.nu || 48, nv = o.nv || 32, f = o.f;
  const m = gridMesh(nu, nv, (u, v) => {
    const th = v * PI, ph = u * TAU, dx = Math.sin(th) * Math.cos(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.sin(ph);
    const s = f ? f(dx, dy, dz, u, v) : 1;
    return [c[0] + dx * rx * s, c[1] + dy * ry * s, c[2] + dz * rz * s];
  });
  return fixWinding(m);
}

// Surface of revolution about the Y axis. prof = [[radius, y], ...] (start and end with radius 0 to close it)
export function lathe(prof, nu, f) {
  const m = gridMesh(nu || 32, prof.length - 1, (u, v, i, j) => {
    const r = prof[j][0], y = prof[j][1], th = u * TAU, s = f ? f(th, y, r, j) : 1;
    return [r * s * Math.cos(th), y, r * s * Math.sin(th)];
  });
  return fixWinding(m);
}
export function profile(fn, y0, y1, n) { // sample a radius function r(y) into a closed lathe profile
  const pts = [[0, y0]];
  for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); pts.push([Math.max(0, fn(y)), y]); }
  pts.push([0, y1]); return pts;
}

// Uniform Catmull-Rom through control points, t in [0,1]
export function catmull(P, t) {
  const n = P.length - 1; if (n < 1) return P[0].slice();
  const s = Math.min(n - 1e-9, Math.max(0, t * n)), i = Math.floor(s), f = s - i;
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[Math.min(n, i + 1)], p3 = P[Math.min(n, i + 2)], f2 = f * f, f3 = f2 * f;
  const o = [0, 0, 0];
  for (let k = 0; k < 3; k++) o[k] = 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f3);
  return o;
}

// Tube with a radius that changes along its length (and optional elliptical section), closed with end caps.
// o: { r | rx,ry : number or fn(t), seg, around, disp(t, theta, x, y, z) -> scale, twist }
export function sweep(P, o) {
  o = o || {};
  const seg = o.seg || 48, around = o.around || 14;
  const fnOf = (f, d) => (typeof f === 'function' ? f : () => (f === undefined ? d : f));
  const r = fnOf(o.r, 0.05), rx = o.rx !== undefined ? fnOf(o.rx) : r, ry = o.ry !== undefined ? fnOf(o.ry) : r;
  const C = [], T = [], N = [], B = [];
  for (let k = 0; k <= seg; k++) C.push(catmull(P, k / seg));
  for (let k = 0; k <= seg; k++) T.push(norm(sub(C[Math.min(seg, k + 1)], C[Math.max(0, k - 1)])));
  const t0 = T[0], ax = Math.abs(t0[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  N.push(norm(sub(ax, mul(t0, dot(ax, t0)))));
  for (let k = 1; k <= seg; k++) { const n = N[k - 1]; N.push(norm(sub(n, mul(T[k], dot(n, T[k]))))); }
  for (let k = 0; k <= seg; k++) B.push(cross(T[k], N[k]));
  const m = gridMesh(around, seg, (u, v, i, j) => {
    const th = u * TAU + (o.twist ? o.twist * v : 0), t = v;
    let a = rx(t), b = ry(t);
    if (o.disp) { const d = o.disp(t, th, C[j][0], C[j][1], C[j][2]); a *= d; b *= d; }
    const c = Math.cos(th) * a, s = Math.sin(th) * b;
    return [C[j][0] + N[j][0] * c + B[j][0] * s, C[j][1] + N[j][1] * c + B[j][1] * s, C[j][2] + N[j][2] * c + B[j][2] * s];
  });
  if (o.caps !== false) {
    const W = around + 1;
    const c0 = m.pos.length / 3; m.pos.push(C[0][0], C[0][1], C[0][2]);
    const c1 = c0 + 1; m.pos.push(C[seg][0], C[seg][1], C[seg][2]);
    for (let i = 0; i < around; i++) {
      m.idx.push(c0, i, i + 1);                                   // near cap
      m.idx.push(c1, seg * W + i + 1, seg * W + i);               // far cap
    }
  }
  return fixWinding(m);
}

// Circle path helper for rings: returns control points of a circle (closed by repeating the first points)
export function circlePts(c, r, axis, n) {
  const a = norm(axis), ref = Math.abs(a[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(a, ref)), v = cross(a, u), pts = [];
  n = n || 16;
  for (let i = 0; i <= n + 1; i++) { const th = (i % n) / n * TAU; pts.push(add(c, add(mul(u, Math.cos(th) * r), mul(v, Math.sin(th) * r)))); }
  return pts;
}

// ---------- transforms and combining ----------
// Scale, then rotate about X, Y, Z (in that order), then translate. Mutates and returns m.
export function xf(m, o) {
  const s = o.s ? (Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]) : [1, 1, 1], r = o.r || [0, 0, 0], t = o.t || [0, 0, 0];
  const cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]), p = m.pos;
  for (let i = 0; i < p.length; i += 3) {
    let x = p[i] * s[0], y = p[i + 1] * s[1], z = p[i + 2] * s[2], t1;
    t1 = y * cx - z * sx; z = y * sx + z * cx; y = t1;
    t1 = x * cy + z * sy; z = -x * sy + z * cy; x = t1;
    t1 = x * cz - y * sz; y = x * sz + y * cz; x = t1;
    p[i] = x + t[0]; p[i + 1] = y + t[1]; p[i + 2] = z + t[2];
  }
  if (s[0] * s[1] * s[2] < 0) for (let k = 0; k < m.idx.length; k += 3) { const q = m.idx[k + 1]; m.idx[k + 1] = m.idx[k + 2]; m.idx[k + 2] = q; }
  return m;
}
export function mirrorX(m) { // mirror across the YZ plane (copy)
  const c = { pos: m.pos.slice(), idx: m.idx.slice(), col: m.col ? m.col.slice() : null };
  for (let i = 0; i < c.pos.length; i += 3) c.pos[i] = -c.pos[i];
  for (let k = 0; k < c.idx.length; k += 3) { const q = c.idx[k + 1]; c.idx[k + 1] = c.idx[k + 2]; c.idx[k + 2] = q; }
  return c;
}
export function merge(list) {
  const out = { pos: [], idx: [], col: null }, anyCol = list.some(m => m.col);
  if (anyCol) out.col = [];
  for (const m of list) {
    const base = out.pos.length / 3;
    for (let i = 0; i < m.pos.length; i++) out.pos.push(m.pos[i]);
    for (let i = 0; i < m.idx.length; i++) out.idx.push(m.idx[i] + base);
    if (anyCol) { if (m.col) for (let i = 0; i < m.col.length; i++) out.col.push(m.col[i]); else for (let i = 0; i < m.pos.length; i++) out.col.push(0.5); }
  }
  return out;
}

// ---------- colour ----------
// fn(x,y,z,nx,ny,nz) -> [r,g,b] in sRGB 0..1. Stored as linear colour (three.js vertex colours are linear).
export function paint(m, fn) {
  const nr = normals(m), n = m.pos.length / 3; m.nrm = nr; m.col = new Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = fn(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]);
    m.col[i * 3] = Math.pow(clamp(c[0], 0, 1), 2.2); m.col[i * 3 + 1] = Math.pow(clamp(c[1], 0, 1), 2.2); m.col[i * 3 + 2] = Math.pow(clamp(c[2], 0, 1), 2.2);
  }
  return m;
}
export const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

// ---------- splitting a grid mesh into named regions ----------
// keyFn(cx, cy, cz, i, j) -> region key (string) or null. Returns { key: number[] (index list) }.
// i, j are the grid cell (valid for meshes made by blob/lathe/sweep, before merge()).
export function splitCells(m, keyFn) {
  const out = {}, p = m.pos, ix = m.idx, nu = m.nu;
  for (let k = 0; k < ix.length / 3; k++) {
    const a = ix[k * 3] * 3, b = ix[k * 3 + 1] * 3, c = ix[k * 3 + 2] * 3;
    const cx = (p[a] + p[b] + p[c]) / 3, cy = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, cz = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
    const cell = k >> 1, i = cell % nu, j = (cell / nu) | 0;
    const key = keyFn(cx, cy, cz, i, j, k);
    if (key === null || key === undefined) continue;
    (out[key] = out[key] || []).push(ix[k * 3], ix[k * 3 + 1], ix[k * 3 + 2]);
  }
  return out;
}

// Place a mesh into a frame: local x -> ex, y -> ey, z -> ez, origin -> c. Mutates and returns m.
export function place(m, c, ex, ey, ez) {
  const p = m.pos;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    p[i] = c[0] + ex[0] * x + ey[0] * y + ez[0] * z;
    p[i + 1] = c[1] + ex[1] * x + ey[1] * y + ez[1] * z;
    p[i + 2] = c[2] + ex[2] * x + ey[2] * y + ez[2] * z;
  }
  if (dot(cross(ex, ey), ez) < 0) for (let k = 0; k < m.idx.length; k += 3) { const q = m.idx[k + 1]; m.idx[k + 1] = m.idx[k + 2]; m.idx[k + 2] = q; }
  return m;
}
// Orthonormal frame whose y axis is `dir` (for placing elongated parts along a direction)
export function frameY(dir) {
  const y = norm(dir), ref = Math.abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  const z = norm(cross(ref, y)), x = cross(y, z);
  return [x, y, z];
}
export function bounds(meshes) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) for (let i = 0; i < m.pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.pos[i + k]); hi[k] = Math.max(hi[k], m.pos[i + k]); }
  return { lo: lo, hi: hi };
}

// ---------- signed-distance helpers and iso-surface extraction ----------
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export function sdEll(x, y, z, cx, cy, cz, rx, ry, rz) { // ellipsoid (inigo quilez approximation)
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz, k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / rx, py / ry, pz / rz);
  return k0 * (k0 - 1) / (k1 || 1e-6);
}
export function sdCap(x, y, z, a, b, ra, rb) { // capsule between a and b with radius ra -> rb
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2], pax = x - a[0], pay = y - a[1], paz = z - a[2];
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz || 1), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - (rb === undefined ? ra : lerp(ra, rb, h));
}
// Marching tetrahedra: closed triangle mesh of {sdf < 0}. lo/hi = bounds, h = cell size.
export function isoMesh(sdf, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, N = nx * ny * nz;
  const V = new Float32Array(N);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[i + nx * (j + ny * k)] = sdf(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const pos = [], idx = [], emap = new Map();
  const CO = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const TETS = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
  const g = new Array(8), v = new Array(8);
  const pt = (ga, gb) => {
    const key = ga < gb ? ga * N + gb : gb * N + ga;
    let r = emap.get(key); if (r !== undefined) return r;
    const ia = ga % nx, ja = ((ga / nx) | 0) % ny, ka = (ga / (nx * ny)) | 0, ib = gb % nx, jb = ((gb / nx) | 0) % ny, kb = (gb / (nx * ny)) | 0;
    const va = V[ga], vb = V[gb], t = va / (va - vb);
    r = pos.length / 3; pos.push(lo[0] + (ia + (ib - ia) * t) * h, lo[1] + (ja + (jb - ja) * t) * h, lo[2] + (ka + (kb - ka) * t) * h);
    emap.set(key, r); return r;
  };
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const gp = (gi) => [lo[0] + (gi % nx) * h, lo[1] + (((gi / nx) | 0) % ny) * h, lo[2] + ((gi / (nx * ny)) | 0) * h];
  const emit = (a, b, c, ref, sign) => { // orient so the normal points away from `ref` (sign=+1) or toward it (sign=-1)
    const pa = P(a), pb = P(b), pc = P(c), n = cross(sub(pb, pa), sub(pc, pa)), cen = mul(add(add(pa, pb), pc), 1 / 3);
    if (dot(n, sub(cen, ref)) * sign >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { g[c] = (i + CO[c][0]) + nx * ((j + CO[c][1]) + ny * (k + CO[c][2])); v[c] = V[g[c]]; if (v[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    for (const T of TETS) {
      const I = [], O = [];
      for (const c of T) (v[c] < 0 ? I : O).push(c);
      if (I.length === 0 || O.length === 0) continue;
      if (I.length === 1) { const a = I[0]; emit(pt(g[a], g[O[0]]), pt(g[a], g[O[1]]), pt(g[a], g[O[2]]), gp(g[a]), 1); }
      else if (I.length === 3) { const o = O[0]; emit(pt(g[o], g[I[0]]), pt(g[o], g[I[1]]), pt(g[o], g[I[2]]), gp(g[o]), -1); }
      else {
        const a = I[0], b = I[1], c = O[0], d = O[1], mid = mul(add(gp(g[a]), gp(g[b])), 0.5);
        const ac = pt(g[a], g[c]), ad = pt(g[a], g[d]), bd = pt(g[b], g[d]), bc = pt(g[b], g[c]);
        emit(ac, ad, bd, mid, 1); emit(ac, bd, bc, mid, 1);
      }
    }
  }
  return { pos: pos, idx: idx, col: null };
}
// Normals from the field gradient: smoother and truer than triangle normals
export function sdfNormals(m, sdf) {
  const e = 0.006, p = m.pos, n = new Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
    n[i] = gx / l; n[i + 1] = gy / l; n[i + 2] = gz / l;
  }
  m.nrm = n; return m;
}
// Split any triangle mesh by a centroid classifier keyFn(cx,cy,cz) -> key
export function splitTris(m, keyFn) {
  const out = {}, p = m.pos, ix = m.idx;
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3;
    const key = keyFn((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3);
    if (key === null || key === undefined) continue; (out[key] = out[key] || []).push(ix[k], ix[k + 1], ix[k + 2]);
  }
  return out;
}
// paint using stored normals if present
export function paintN(m, fn) {
  const nr = m.nrm || normals(m), n = m.pos.length / 3; m.nrm = nr; m.col = new Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = fn(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]);
    m.col[i * 3] = Math.pow(clamp(c[0], 0, 1), 2.2); m.col[i * 3 + 1] = Math.pow(clamp(c[1], 0, 1), 2.2); m.col[i * 3 + 2] = Math.pow(clamp(c[2], 0, 1), 2.2);
  }
  return m;
}
