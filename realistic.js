// Turns the pure-geometry anatomy parts into three.js groups (named meshes with hover info).
import * as THREE from 'three';
import { heartParts, brainParts } from './anatomy.js';
import { skullParts, skeletonParts } from './anatomy_bones.js';
import { lungParts, eyeParts } from './anatomy_organs.js';
import { organsParts, digestiveParts, respiratoryParts, circulatoryParts, femaleParts } from './anatomy_systems.js';
import { oceanParts, coastParts } from './terrain.js';
import { acGeneratorParts, dcMotorParts, opticsParts, atomExperimentParts } from './physics.js';
import { vseprParts, latticeParts, dnaParts, nephronParts } from './chembio.js';
import { tectonicParts, interiorParts, riverParts, atmosphereParts } from './earth.js';
import { harappaParts, ashokaParts } from './heritage.js';
import { leafParts, mitosisParts } from './bio2.js';
import { statesParts, periodicParts } from './chem2.js';
import { circuitParts } from './phys2.js';
import { moonParts } from './space2.js';

function toGeometry(m, cache) {
  let g = cache.get(m.pos);
  if (!g) {
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(m.pos), 3));
    if (m.nrm) g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(m.nrm), 3));
    if (m.col) g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(m.col), 3));
    cache.set(m.pos, g);
  }
  // regions of one surface share attributes but own their triangles
  const out = new THREE.BufferGeometry();
  for (const k in g.attributes) out.setAttribute(k, g.attributes[k]);
  out.setIndex(new THREE.BufferAttribute((m.pos.length / 3 > 65535 ? Uint32Array : Uint16Array).from(m.idx), 1));
  if (!m.nrm) out.computeVertexNormals();
  return out;
}

function toMaterial(o) {
  const op = o.opacity === undefined ? 1 : o.opacity;
  return new THREE.MeshPhysicalMaterial({
    color: o.vc ? 0xffffff : (o.color || 0xdddddd), vertexColors: !!(o.vc),
    roughness: o.rough === undefined ? 0.55 : o.rough, metalness: o.metal || 0,
    emissive: o.glow ? new THREE.Color(o.glow[0], o.glow[1], o.glow[2]) : 0x000000, emissiveIntensity: o.glow ? (o.glowK || 1) : 0,
    clearcoat: o.clearcoat || 0, clearcoatRoughness: o.clearcoatRough === undefined ? 0.3 : o.clearcoatRough,
    envMapIntensity: 0.9, transparent: op < 1, opacity: op, depthWrite: op >= 0.6,
    side: o.side === 'double' ? THREE.DoubleSide : THREE.FrontSide
  });
}

function assemble(parts) {
  const group = new THREE.Group(), cache = new Map();
  parts.forEach(p => {
    const mesh = new THREE.Mesh(toGeometry(p.mesh, cache), toMaterial(p.mat));
    mesh.name = p.name;
    mesh.userData.info = p.info || '';
    if (p.mat.opacity !== undefined && p.mat.opacity < 0.4) mesh.userData.ghost = true;
    if (p.fixed) mesh.userData.noExplode = true;
    if (p.nl) mesh.userData.nolabel = true;
    if (p.spin) mesh.userData.spin = p.spin;
    if (p.flow) { mesh.userData.flow = p.flow; mesh.userData.noExplode = true; }
    if (p.vib) { mesh.userData.vib = p.vib; mesh.userData.noExplode = true; }
    if (p.label) addLabel(mesh, p.label);
    group.add(mesh);
  });
  prepareSpin(group);
  return group;
}

// Parts flagged with spin:{axis:[x,y,z], speed, pivot} turn about a pivot: the part's own centre, or the centre of a named part.
function prepareSpin(group) {
  const centre = (m) => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return new THREE.Vector3((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2); };
  const byName = {}; group.children.forEach(m => { byName[m.name] = m; });
  const spinners = group.children.filter(m => m.userData.spin);
  if (!spinners.length) return;
  const pivots = spinners.map(m => { const sp = m.userData.spin; return sp.pivotPoint ? new THREE.Vector3(sp.pivotPoint[0], sp.pivotPoint[1], sp.pivotPoint[2]) : (sp.pivot && byName[sp.pivot] ? centre(byName[sp.pivot]) : centre(m)); });
  spinners.forEach((m, i) => {
    const g = m.geometry.clone(), c = pivots[i]; g.translate(-c.x, -c.y, -c.z); m.geometry = g; m.position.copy(c);
    const a = m.userData.spin.axis; m.userData.spinAxis = new THREE.Vector3(a[0], a[1], a[2]).normalize();
  });
}
// Text on the face of a part (canvas texture on a small plane; skipped outside a browser).
function addLabel(mesh, lb) {
  if (typeof document === 'undefined') return;
  const pa = mesh.geometry.attributes.position.array, n = new THREE.Vector3(...(lb.n || [0, 0, 1])).normalize();
  let mx = -1e9, mn = 1e9;
  for (let i = 0; i < pa.length; i += 3) { const d = pa[i] * n.x + pa[i + 1] * n.y + pa[i + 2] * n.z; if (d > mx) mx = d; if (d < mn) mn = d; }
  const eps = (mx - mn) * 0.02 + 1e-6, vs = [];
  for (let i = 0; i < pa.length; i += 3) { const d = pa[i] * n.x + pa[i + 1] * n.y + pa[i + 2] * n.z; if (d > mx - eps) vs.push(i); }
  const up = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y); if (up.lengthSq() < 1e-6) up.set(0, 0, -1).addScaledVector(n, n.z);
  const v = up.normalize(), u = new THREE.Vector3().crossVectors(v, n);
  let c = new THREE.Vector3(), u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  vs.forEach(i => { const p = new THREE.Vector3(pa[i], pa[i + 1], pa[i + 2]); c.add(p); const a = p.dot(u), b = p.dot(v); u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b); });
  c.multiplyScalar(1 / vs.length);
  const W = (u1 - u0) * 0.92, H = (v1 - v0) * 0.92; if (!(W > 0 && H > 0)) return;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.max(48, Math.round(512 * H / W)); const x = cv.getContext('2d');
  const wd = cv.width, ht = cv.height; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = lb.color || '#111';
  if (lb.sub) { x.font = '600 ' + Math.round(ht * 0.17) + 'px system-ui,sans-serif'; x.textAlign = 'left'; x.fillText(lb.sub, wd * 0.07, ht * 0.14); x.textAlign = 'center'; }
  let fs = Math.round(ht * (lb.sub || lb.name ? 0.46 : 0.7)); x.font = '700 ' + fs + 'px system-ui,sans-serif'; const tw = x.measureText(lb.text).width; if (tw > wd * 0.9) { fs = Math.floor(fs * wd * 0.9 / tw); x.font = '700 ' + fs + 'px system-ui,sans-serif'; } x.fillText(lb.text, wd / 2, ht * (lb.name ? 0.5 : 0.52));
  if (lb.name) { x.font = '500 ' + Math.round(ht * 0.15) + 'px system-ui,sans-serif'; x.fillText(lb.name, wd / 2, ht * 0.86); }
  const tex = new THREE.CanvasTexture(cv); if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  pl.position.copy(c).addScaledVector(n, (mx - mn) * 0.01 + 1e-4);
  pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, n));
  pl.raycast = () => { }; pl.userData.noExplode = true; pl.userData.ghost = true; pl.userData.nolabel = true;
  mesh.add(pl);
}
function spinUpdate(group) {
  const sp = group.children.filter(m => m.userData.spin), fl = group.children.filter(m => m.userData.flow), vb = group.children.filter(m => m.userData.vib);
  if (!sp.length && !fl.length && !vb.length) return null;
  const frac = (x) => x - Math.floor(x);
  return (t) => {
    sp.forEach(m => { m.quaternion.setFromAxisAngle(m.userData.spinAxis, t * m.userData.spin.speed + (m.userData.spin.phase || 0)); });
    fl.forEach(m => { const f = m.userData.flow, k = f.dist * frac(t * f.speed + (f.phase || 0)); m.position.set(f.dir[0] * k, f.dir[1] * k, f.dir[2] * k); });
    vb.forEach(m => { const v = m.userData.vib, s = t * v.speed, p = v.phase || 0; m.position.set(v.amp * Math.sin(s * 1.0 + p), v.amp * Math.sin(s * 1.37 + p * 1.3 + 1), v.amp * Math.sin(s * 0.83 + p * 0.7 + 2)); });
  };
}

const memo = {};
function make(key, fn, anim) {
  return function () {
    const parts = fn();            // geometry is rebuilt each time; meshes are cheap to discard
    const group = assemble(parts);
    return { group, update: anim ? anim(group) : spinUpdate(group) };
  };
}

const beat = (group) => (t) => {
  const ph = (t * 1.2) % 1, s = 1 + 0.035 * (Math.exp(-Math.pow((ph - 0.1) / 0.06, 2)) + 0.5 * Math.exp(-Math.pow((ph - 0.38) / 0.09, 2)));
  group.scale.setScalar(s);
};

export const buildHeart = make('heart', heartParts, beat);
export const buildBrain = make('brain', brainParts);
export const buildSkull = make('skull', () => skullParts(false));
export const buildSkeleton = make('skeleton', skeletonParts);
export const buildLungs = make('lungs', lungParts);
export const buildEye = make('eye', eyeParts);
export const buildOrgans = make('organs', organsParts);
export const buildDigestive = make('digestive', digestiveParts);
export const buildRespiratory = make('respiratory', respiratoryParts);
export const buildCirculatory = make('circulatory', circulatoryParts);
export const buildFemale = make('female', femaleParts);
export const buildOcean = make('ocean', oceanParts);
export const buildCoast = make('coast', coastParts);
export const buildAcGenerator = make('acgen', acGeneratorParts);
export const buildDcMotor = make('dcmotor', dcMotorParts);
export const buildOptics = make('optics', opticsParts);
export const buildAtomExperiment = make('atomexp', atomExperimentParts);
export const buildVsepr = make('vsepr', vseprParts);
export const buildLattice = make('lattice', latticeParts);
export const buildDna = make('dna', dnaParts);
export const buildNephron = make('nephron', nephronParts);
export const buildTectonic = make('tectonic', tectonicParts);
export const buildInterior = make('interior', interiorParts);
export const buildRiver = make('river', riverParts);
export const buildAtmosphere = make('atmosphere', atmosphereParts);
export const buildHarappa = make('harappa', harappaParts);
export const buildAshoka = make('ashoka', ashokaParts);
export const buildLeaf = make('leaf', leafParts);
export const buildMitosis = make('mitosis', mitosisParts);
export const buildStates = make('states', statesParts);
export const buildPeriodic = make('periodic', periodicParts);
export const buildCircuit = make('circuit', circuitParts);
export const buildMoonPhases = make('moonphases', moonParts);
