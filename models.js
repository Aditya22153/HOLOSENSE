// =====================================================================================
// HOLOSENSE model library: procedural educational 3D models.
// Every model is built from NAMED parts, so labels (L), hold-for-info, X-ray, wireframe
// and Exploded View all work on them. They are simplified, schematic teaching models.
// =====================================================================================
import * as THREE from 'three';
import { buildHeart, buildBrain, buildSkull, buildSkeleton, buildLungs, buildEye, buildOrgans, buildDigestive, buildRespiratory, buildCirculatory, buildFemale, buildOcean, buildCoast, buildAcGenerator, buildDcMotor, buildOptics, buildAtomExperiment, buildVsepr, buildLattice, buildDna, buildNephron, buildTectonic, buildInterior, buildRiver, buildAtmosphere, buildHarappa, buildAshoka, buildLeaf, buildMitosis, buildStates, buildPeriodic, buildCircuit, buildMoonPhases } from './realistic.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.05 }, o || {}));
const ghost = (c, op) => mat(c, { transparent: true, opacity: op === undefined ? 0.22 : op, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2 });
const glow = (c) => mat(c, { emissive: c, emissiveIntensity: 0.9, roughness: 0.4 });
function rng(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const S = (r, w, h) => new THREE.SphereGeometry(r, w || 28, h || 20);
const C = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg || 20);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const CONE = (r, h, seg) => new THREE.ConeGeometry(r, h, seg || 16);
const TOR = (R, r, arc, seg) => new THREE.TorusGeometry(R, r, 8, seg || 48, arc || PI * 2);
const LATHE = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 32);

// ---- builders: put() adds a named mesh; opts { rot, s, info, fixed (never explodes), nl (no label) } ----
function finish(g, mesh, name, o) {
  mesh.name = name; o = o || {};
  if (o.info) mesh.userData.info = o.info;
  if (o.fixed) mesh.userData.noExplode = true;
  if (o.nl) mesh.userData.nolabel = true;
  g.add(mesh); return mesh;
}
function put(g, name, geo, m, pos, o) {
  const mesh = new THREE.Mesh(geo, m); o = o || {};
  if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
  if (o.rot) mesh.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
  if (o.s !== undefined) { if (Array.isArray(o.s)) mesh.scale.set(o.s[0], o.s[1], o.s[2]); else mesh.scale.setScalar(o.s); }
  return finish(g, mesh, name, o);
}
function rod(g, name, a, b, r, m, o) { // capsule between two points
  const A = V(a[0], a[1], a[2]), d = V(b[0], b[1], b[2]).sub(A), len = d.length();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10), m);
  mesh.position.copy(A).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return finish(g, mesh, name, o);
}
function tube(g, name, pts, r, m, o) { // smooth tube through points
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2])));
  return finish(g, new THREE.Mesh(new THREE.TubeGeometry(curve, (o && o.seg) || 40, r, 8, false), m), name, o);
}
function lumpy(geo, amp, freq, seed) { // folded / bumpy surface
  const p = geo.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * freq + seed) * Math.sin(v.y * freq * 1.3 + seed * 2) * Math.sin(v.z * freq * 0.9 + seed * 3);
    const k = 1 + amp * n; p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  geo.computeVertexNormals(); return geo;
}
function sides(fn) { fn(-1, 'right'); fn(1, 'left'); } // patient's right is on the viewer's left

// ---- procedural textures ----
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v) + h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
}
function fbm(x, y, o) { let a = 0, f = 1, s = 0.5; for (let i = 0; i < (o || 4); i++) { a += s * noise2(x * f, y * f); f *= 2; s *= 0.5; } return a; }
function nz(u, v, sc, oct) { return fbm(Math.cos(u * PI * 2) * sc + 50, Math.sin(u * PI * 2) * sc + v * sc + 50, oct || 4); } // seamless around the sphere
const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
function paint(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = fn(x / w, y / h), i = (y * w + x) * 4;
    im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = p.length > 3 ? p[3] : 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ===================================== HUMAN BODY =====================================
function skeleton() {
  const g = new THREE.Group(), bone = mat(0xece4d0, { roughness: 0.75 }), dark = mat(0xd9cfb4, { roughness: 0.8 });
  put(g, 'Skull (cranium)', S(0.27), bone, [0, 1.74, 0], { s: [0.88, 1.0, 1.0], info: 'Protects the brain. 8 cranial + 14 facial bones.' });
  put(g, 'Mandible (jaw)', B(0.24, 0.08, 0.2), bone, [0, 1.52, 0.06], { info: 'The only movable bone of the skull.' });
  for (let i = 0; i < 24; i++) {
    const t = i / 23, y = 1.42 - t * 1.5, z = -0.02 + 0.05 * Math.sin(t * PI * 2);
    const nm = i < 7 ? 'Cervical vertebra C' + (i + 1) : i < 19 ? 'Thoracic vertebra T' + (i - 6) : 'Lumbar vertebra L' + (i - 18);
    put(g, nm, C(0.055 + t * 0.02, 0.055 + t * 0.02, 0.045, 12), dark, [0, y, z], { nl: true, info: 'Part of the vertebral column (33 vertebrae in total).' });
  }
  for (let k = 0; k < 10; k++) {
    const y = 1.2 - k * 0.075, R = 0.2 + 0.12 * Math.sin((k + 1) / 11 * PI);
    put(g, 'Rib pair ' + (k + 1), TOR(R, 0.011, PI * 1.5, 24), bone, [0, y, -0.1], { rot: [PI / 2, 0, PI * 7 / 4], nl: true, info: 'The rib cage protects the heart and lungs (12 pairs in total).' });
  }
  put(g, 'Sternum (breastbone)', B(0.07, 0.5, 0.03), bone, [0, 0.95, 0.2]);
  put(g, 'Sacrum and coccyx', C(0.09, 0.02, 0.2, 10), dark, [0, -0.2, -0.04]);
  sides((sd, side) => {
    rod(g, 'Clavicle (' + side + ')', [sd * 0.05, 1.3, 0.12], [sd * 0.42, 1.28, 0.06], 0.022, bone, { info: 'Collarbone.' });
    put(g, 'Scapula (' + side + ')', S(0.12), dark, [sd * 0.33, 1.08, -0.2], { s: [1, 1.3, 0.25], info: 'Shoulder blade.' });
    rod(g, 'Humerus (' + side + ')', [sd * 0.46, 1.26, 0], [sd * 0.62, 0.65, 0], 0.035, bone, { info: 'Upper arm bone.' });
    rod(g, 'Radius (' + side + ')', [sd * 0.62, 0.62, 0.03], [sd * 0.76, 0.08, 0.05], 0.022, bone, { info: 'Forearm bone on the thumb side.' });
    rod(g, 'Ulna (' + side + ')', [sd * 0.58, 0.62, -0.02], [sd * 0.72, 0.08, 0], 0.022, bone, { info: 'Forearm bone on the little-finger side.' });
    put(g, 'Hand bones (' + side + ')', B(0.1, 0.26, 0.04), bone, [sd * 0.8, -0.08, 0.05], { info: '27 bones: carpals, metacarpals and phalanges.' });
    put(g, 'Hip bone (' + side + ')', S(0.2), bone, [sd * 0.2, -0.12, 0], { s: [1, 0.85, 0.45], info: 'Part of the pelvis.' });
    rod(g, 'Femur (' + side + ')', [sd * 0.21, -0.2, 0], [sd * 0.27, -1.0, 0.02], 0.045, bone, { info: 'Thigh bone: the longest and strongest bone in the body.' });
    put(g, 'Patella (' + side + ')', S(0.05), dark, [sd * 0.27, -1.03, 0.07], { info: 'Kneecap.' });
    rod(g, 'Tibia (' + side + ')', [sd * 0.27, -1.08, 0.02], [sd * 0.28, -1.85, 0.02], 0.032, bone, { info: 'Shin bone, carries the body weight.' });
    rod(g, 'Fibula (' + side + ')', [sd * 0.33, -1.08, 0], [sd * 0.33, -1.83, 0], 0.017, bone, { info: 'Thin bone beside the tibia.' });
    put(g, 'Foot bones (' + side + ')', B(0.14, 0.06, 0.32), bone, [sd * 0.28, -1.92, 0.1], { info: '26 bones: tarsals, metatarsals and phalanges.' });
  });
  return { group: g };
}

function intestineCoil(g, name, cx, cy, w, h, rows, r, m, z) {
  const pts = [];
  for (let j = 0; j <= rows; j++) pts.push([cx + (j % 2 ? 1 : -1) * w, cy - (j / rows) * h, z + 0.02 * Math.sin(j)]);
  return tube(g, name, pts, r, m, { seg: rows * 6, info: 'Long coiled tube where most digestion and absorption of nutrients happens.' });
}
function largeIntestine(g, cx, cy, w, h, r, m, z) {
  return tube(g, 'Large intestine (colon)', [[cx - w, cy - h, z], [cx - w, cy, z], [cx - w * 0.5, cy + 0.04, z], [cx, cy - 0.03, z], [cx + w * 0.5, cy + 0.04, z],
    [cx + w, cy, z], [cx + w, cy - h, z], [cx + w * 0.55, cy - h - 0.1, z], [cx, cy - h - 0.12, z]], r, m, { seg: 70, info: 'Absorbs water and forms feces.' });
}

function organs() {
  const g = new THREE.Group();
  put(g, 'Body outline', new THREE.CapsuleGeometry(0.5, 1.5, 6, 20), ghost(0x6fb7ff, 0.12), [0, 0.4, 0], { s: [1, 1, 0.6], fixed: true, nl: true });
  put(g, 'Head outline', S(0.32), ghost(0x6fb7ff, 0.12), [0, 2.05, 0], { fixed: true, nl: true });
  put(g, 'Brain', lumpy(S(0.25, 32, 24), 0.12, 9, 1), mat(0xe8a0b0), [0, 2.07, 0], { s: [1, 0.85, 1.1], info: 'Control center of the nervous system.' });
  tube(g, 'Esophagus', [[0, 1.75, 0], [0, 1.4, 0.02], [0, 0.9, 0], [0.12, 0.45, 0.05]], 0.025, mat(0xd98a7a), { info: 'Carries food from the throat to the stomach.' });
  tube(g, 'Trachea', [[0, 1.78, 0.07], [0, 1.1, 0.07]], 0.04, mat(0xbfd9ee), { info: 'Windpipe: carries air to the lungs.' });
  put(g, 'Thyroid gland', B(0.16, 0.05, 0.04), mat(0xb36a5e), [0, 1.5, 0.09], { info: 'Makes hormones that control metabolism.' });
  put(g, 'Right lung', S(0.26), mat(0xf0a9b0), [-0.27, 0.85, 0], { s: [0.8, 1.45, 0.65], info: 'Three lobes. Exchanges oxygen and carbon dioxide.' });
  put(g, 'Left lung', S(0.26), mat(0xf0a9b0), [0.27, 0.85, 0], { s: [0.7, 1.35, 0.65], info: 'Two lobes, smaller to make room for the heart.' });
  put(g, 'Heart', S(0.14), mat(0xc0392b), [0.08, 0.78, 0.1], { s: [1, 1.2, 1], info: 'Muscular pump: beats about 100,000 times a day.' });
  put(g, 'Liver', S(0.22), mat(0x7a2f26), [-0.2, 0.28, 0.06], { s: [1.5, 0.8, 0.85], info: 'Largest internal organ: filters blood, makes bile.' });
  put(g, 'Gallbladder', S(0.05), mat(0x4caf50), [-0.12, 0.15, 0.12], { s: [0.8, 1.3, 0.8], info: 'Stores bile.' });
  put(g, 'Stomach', S(0.14), mat(0xe58a7b), [0.2, 0.3, 0.06], { s: [1.1, 1.5, 0.9], rot: [0, 0, 0.7], info: 'Churns food with acid and enzymes.' });
  put(g, 'Spleen', S(0.07), mat(0x7b3f8c), [0.4, 0.33, -0.08], { s: [0.6, 1.3, 0.6], info: 'Filters blood and supports immunity.' });
  rod(g, 'Pancreas', [-0.15, 0.17, -0.02], [0.3, 0.2, -0.04], 0.035, mat(0xf3c27a), { info: 'Makes digestive enzymes and insulin.' });
  put(g, 'Right kidney', S(0.07), mat(0x8a2f35), [-0.2, 0.08, -0.16], { s: [0.7, 1.3, 0.7], info: 'Filters blood and makes urine.' });
  put(g, 'Left kidney', S(0.07), mat(0x8a2f35), [0.2, 0.08, -0.16], { s: [0.7, 1.3, 0.7], info: 'Filters blood and makes urine.' });
  intestineCoil(g, 'Small intestine', 0, -0.02, 0.19, 0.38, 13, 0.028, mat(0xe6a08a), 0.05);
  largeIntestine(g, 0, 0.02, 0.3, 0.45, 0.032, mat(0xc9776a), 0.02);
  put(g, 'Bladder', S(0.09), mat(0xf2d16b), [0, -0.68, 0.06], { info: 'Stores urine.' });
  return { group: g };
}

function digestive() {
  const g = new THREE.Group();
  put(g, 'Mouth (oral cavity)', S(0.16), mat(0xd96b6b), [0, 1.9, 0.05], { s: [1.2, 0.8, 1], info: 'Teeth chew food; saliva starts digesting starch.' });
  put(g, 'Tongue', S(0.08), mat(0xf08a8a), [0, 1.86, 0.08], { s: [1.2, 0.5, 1.4] });
  sides((sd, side) => put(g, 'Salivary gland (' + side + ')', S(0.06), mat(0xe9c46a), [sd * 0.22, 1.78, 0], { s: [1, 1.3, 0.8], info: 'Makes saliva.' }));
  tube(g, 'Pharynx', [[0, 1.85, 0], [0, 1.6, 0]], 0.05, mat(0xd98a7a));
  tube(g, 'Esophagus', [[0, 1.6, 0], [0, 1.0, 0.02], [0, 0.55, 0.04], [0.1, 0.42, 0.06]], 0.035, mat(0xd98a7a), { info: 'Muscle waves (peristalsis) push food to the stomach.' });
  put(g, 'Stomach', S(0.22), mat(0xe58a7b), [0.22, 0.28, 0.06], { s: [1.1, 1.4, 0.9], rot: [0, 0, 0.8], info: 'Acid and enzymes break food into chyme.' });
  put(g, 'Liver', S(0.3), mat(0x7a2f26), [-0.3, 0.32, 0.04], { s: [1.5, 0.8, 0.85], info: 'Makes bile that helps digest fats.' });
  put(g, 'Gallbladder', S(0.06), mat(0x4caf50), [-0.2, 0.1, 0.12], { s: [0.8, 1.4, 0.8], info: 'Stores bile.' });
  rod(g, 'Pancreas', [-0.12, 0.08, 0], [0.38, 0.14, -0.02], 0.045, mat(0xf3c27a), { info: 'Releases enzymes into the small intestine.' });
  tube(g, 'Duodenum', [[0.1, 0.17, 0.06], [-0.1, 0.1, 0.08], [-0.12, -0.02, 0.08]], 0.03, mat(0xf0b090), { info: 'First part of the small intestine.' });
  intestineCoil(g, 'Small intestine', 0, -0.08, 0.2, 0.5, 15, 0.032, mat(0xe6a08a), 0.05);
  largeIntestine(g, 0, 0.0, 0.32, 0.55, 0.04, mat(0xc9776a), 0.0);
  put(g, 'Appendix', C(0.012, 0.012, 0.12, 8), mat(0xb35a52), [-0.34, -0.62, 0.02], { rot: [0, 0, 0.5], info: 'Small pouch at the start of the large intestine.' });
  put(g, 'Rectum', C(0.04, 0.04, 0.2, 12), mat(0xa85d52), [0, -0.78, 0], { info: 'Stores feces before they leave the body.' });
  put(g, 'Anus', TOR(0.04, 0.015, PI * 2, 16), mat(0x8a4a42), [0, -0.9, 0], { rot: [PI / 2, 0, 0] });
  return { group: g };
}

function circulatory() {
  const g = new THREE.Group(), red = mat(0xd62d2d), blue = mat(0x2f5fd0);
  put(g, 'Right lung (outline)', S(0.26), ghost(0xf0a9b0, 0.18), [-0.38, 0.75, 0], { s: [0.8, 1.45, 0.65], fixed: true, nl: true });
  put(g, 'Left lung (outline)', S(0.26), ghost(0xf0a9b0, 0.18), [0.4, 0.75, 0], { s: [0.7, 1.35, 0.65], fixed: true, nl: true });
  put(g, 'Right atrium', S(0.1), blue, [-0.05, 0.78, 0.04], { info: 'Receives oxygen-poor blood from the body.' });
  put(g, 'Right ventricle', S(0.12), blue, [0.02, 0.62, 0.1], { s: [1, 1.1, 1], info: 'Pumps blood to the lungs.' });
  put(g, 'Left atrium', S(0.09), red, [0.16, 0.8, -0.02], { info: 'Receives oxygen-rich blood from the lungs.' });
  put(g, 'Left ventricle', S(0.14), red, [0.14, 0.6, 0.02], { s: [1, 1.2, 1], info: 'Strongest chamber: pumps blood to the whole body.' });
  tube(g, 'Aorta', [[0.12, 0.7, 0], [0.1, 1.05, 0], [0.0, 1.17, 0], [-0.1, 1.05, 0], [-0.12, 0.3, -0.02], [-0.1, -0.5, -0.02]], 0.04, red, { seg: 60, info: 'Largest artery.' });
  tube(g, 'Carotid arteries (to head)', [[0, 1.15, 0], [0.02, 1.6, 0.02], [0, 1.95, 0.02]], 0.022, red);
  tube(g, 'Arteries to right arm', [[-0.02, 1.15, 0], [-0.4, 1.12, 0], [-0.62, 0.5, 0], [-0.74, -0.05, 0]], 0.02, red);
  tube(g, 'Arteries to left arm', [[0.02, 1.15, 0], [0.4, 1.12, 0], [0.62, 0.5, 0], [0.74, -0.05, 0]], 0.02, red);
  tube(g, 'Iliac and leg arteries (right)', [[-0.1, -0.5, -0.02], [-0.2, -0.7, 0], [-0.26, -1.4, 0], [-0.28, -1.95, 0]], 0.025, red);
  tube(g, 'Iliac and leg arteries (left)', [[-0.1, -0.5, -0.02], [0.18, -0.7, 0], [0.24, -1.4, 0], [0.28, -1.95, 0]], 0.025, red);
  tube(g, 'Superior vena cava', [[-0.07, 0.85, 0.02], [-0.08, 1.2, 0.02]], 0.04, blue, { info: 'Returns blood from the upper body.' });
  tube(g, 'Jugular veins (from head)', [[-0.08, 1.2, 0.02], [-0.06, 1.6, 0.04], [-0.04, 1.9, 0.04]], 0.02, blue);
  tube(g, 'Veins of right arm', [[-0.08, 1.18, 0.02], [-0.45, 1.1, 0.03], [-0.66, 0.5, 0.03], [-0.78, -0.05, 0.03]], 0.017, blue);
  tube(g, 'Veins of left arm', [[-0.08, 1.18, 0.02], [0.45, 1.1, 0.03], [0.66, 0.5, 0.03], [0.78, -0.05, 0.03]], 0.017, blue);
  tube(g, 'Inferior vena cava', [[-0.07, 0.55, 0.02], [-0.12, -0.5, 0.03]], 0.04, blue, { info: 'Returns blood from the lower body.' });
  tube(g, 'Leg veins (right)', [[-0.12, -0.5, 0.03], [-0.22, -0.7, 0.05], [-0.3, -1.4, 0.04], [-0.32, -1.95, 0.04]], 0.022, blue);
  tube(g, 'Leg veins (left)', [[-0.12, -0.5, 0.03], [0.2, -0.7, 0.05], [0.28, -1.4, 0.04], [0.32, -1.95, 0.04]], 0.022, blue);
  tube(g, 'Pulmonary arteries', [[0.0, 0.7, 0.08], [-0.2, 0.95, 0.1], [-0.4, 0.95, 0.08]], 0.025, blue, { info: 'Carry oxygen-poor blood to the lungs.' });
  tube(g, 'Pulmonary artery (left)', [[0.0, 0.7, 0.08], [0.2, 0.98, 0.1], [0.42, 0.95, 0.08]], 0.025, blue);
  tube(g, 'Pulmonary veins', [[-0.4, 0.8, -0.05], [-0.15, 0.82, -0.04], [0.14, 0.82, -0.02]], 0.02, red, { info: 'Carry oxygen-rich blood back to the heart.' });
  tube(g, 'Pulmonary vein (left)', [[0.42, 0.8, -0.05], [0.3, 0.82, -0.04], [0.16, 0.82, -0.02]], 0.02, red);
  return { group: g };
}

function bronchTree(g, origin, dir, len, r, depth, m, rand, side) {
  const end = origin.clone().addScaledVector(dir, len);
  rod(g, 'Bronchiole', [origin.x, origin.y, origin.z], [end.x, end.y, end.z], r, m, { fixed: true, nl: true });
  if (depth <= 0) return;
  for (let k = 0; k < 2; k++) {
    const d = dir.clone();
    d.x += (k ? 1 : -1) * (0.45 + rand() * 0.25) + side * 0.05; d.y -= 0.1 + rand() * 0.2; d.z += (rand() - 0.5) * 0.5;
    bronchTree(g, end, d.normalize(), len * 0.72, r * 0.72, depth - 1, m, rand, side);
  }
}
function lungsCommon(g, scaleBig) {
  const lung = mat(0xf0a9b0, { roughness: 0.7 }), airway = mat(0xbfd9ee);
  put(g, 'Right upper lobe', S(0.3), lung, [-0.5, 0.72, 0], { s: [0.8, 0.8, 0.6], info: 'The right lung has 3 lobes.' });
  put(g, 'Right middle lobe', S(0.3), mat(0xe8979f, { roughness: 0.7 }), [-0.55, 0.3, 0.03], { s: [0.85, 0.5, 0.6] });
  put(g, 'Right lower lobe', S(0.3), mat(0xf4b6bb, { roughness: 0.7 }), [-0.5, -0.12, -0.02], { s: [0.85, 0.85, 0.65] });
  put(g, 'Left upper lobe', S(0.3), lung, [0.5, 0.6, 0], { s: [0.8, 1.05, 0.6], info: 'The left lung has 2 lobes.' });
  put(g, 'Left lower lobe', S(0.3), mat(0xf4b6bb, { roughness: 0.7 }), [0.5, -0.05, -0.02], { s: [0.85, 0.95, 0.65] });
  put(g, 'Trachea', C(0.07, 0.07, 0.8, 16), airway, [0, 1.15, 0.02], { info: 'Windpipe, kept open by C-shaped cartilage rings.' });
  for (let k = 0; k < 9; k++) put(g, 'Tracheal cartilage ring', TOR(0.075, 0.012, PI * 2, 16), mat(0x9fc3e0), [0, 0.8 + k * 0.09, 0.02], { rot: [PI / 2, 0, 0], nl: true, fixed: true });
  tube(g, 'Right main bronchus', [[0, 0.75, 0.02], [-0.2, 0.6, 0.02], [-0.42, 0.45, 0.0]], 0.045, airway, { info: 'Splits the airway toward the right lung.' });
  tube(g, 'Left main bronchus', [[0, 0.75, 0.02], [0.2, 0.6, 0.02], [0.42, 0.45, 0.0]], 0.045, airway);
  const rand = rng(7);
  bronchTree(g, V(-0.42, 0.45, 0), V(-0.4, -0.7, 0).normalize(), 0.3, 0.028, scaleBig ? 4 : 3, airway, rand, -1);
  bronchTree(g, V(0.42, 0.45, 0), V(0.4, -0.7, 0).normalize(), 0.3, 0.028, scaleBig ? 4 : 3, airway, rand, 1);
}
function respiratory() {
  const g = new THREE.Group();
  put(g, 'Nasal cavity', S(0.14), mat(0xe8a0a0), [0, 2.0, 0.1], { s: [0.8, 1.2, 1.3], info: 'Warms, moistens and filters incoming air.' });
  tube(g, 'Pharynx (throat)', [[0, 1.95, 0.05], [0, 1.7, 0]], 0.06, mat(0xd98a7a));
  put(g, 'Larynx (voice box)', C(0.08, 0.07, 0.16, 12), mat(0xcfe3f2), [0, 1.62, 0.04], { info: 'Contains the vocal cords.' });
  put(g, 'Diaphragm', new THREE.SphereGeometry(0.75, 28, 10, 0, PI * 2, 0, PI / 2), mat(0xb5524a, { side: THREE.DoubleSide }), [0, -0.45, 0], { s: [1, 0.35, 0.7], info: 'Main breathing muscle: contracts to pull air in.' });
  const inner = new THREE.Group(); inner.position.set(0, 0.35, 0); inner.scale.setScalar(0.9); g.add(inner);
  lungsCommon(inner, false);
  return { group: g };
}
function lungs() {
  const g = new THREE.Group();
  lungsCommon(g, true);
  // magnified alveoli
  const rand = rng(21);
  put(g, 'Alveolus (magnified)', S(0.28), ghost(0xffb3c0, 0.3), [1.5, 0.2, 0], { info: 'Tiny air sacs where oxygen enters the blood.' });
  for (let i = 0; i < 9; i++) {
    const a = rand() * PI * 2, b = rand() * PI;
    put(g, 'Neighbouring alveolus', S(0.14), ghost(0xffb3c0, 0.35), [1.5 + 0.34 * Math.cos(a) * Math.sin(b), 0.2 + 0.34 * Math.cos(b), 0.34 * Math.sin(a) * Math.sin(b)], { nl: true, fixed: true });
  }
  put(g, 'Capillary network', TOR(0.29, 0.02, PI * 2, 32), mat(0xd62d2d), [1.5, 0.2, 0], { rot: [0.5, 0.3, 0], info: 'Blood vessels wrap the alveolus: O2 in, CO2 out.' });
  put(g, 'Capillary network (oxygen-poor)', TOR(0.29, 0.016, PI * 2, 32), mat(0x2f5fd0), [1.5, 0.2, 0], { rot: [1.5, 0.8, 0.4], nl: true });
  tube(g, 'Bronchiole to alveoli', [[1.0, 0.8, 0], [1.25, 0.5, 0], [1.5, 0.2, 0]], 0.03, mat(0xbfd9ee));
  return { group: g };
}

function skull() {
  const g = new THREE.Group(), bone = mat(0xece4d0, { roughness: 0.8, side: THREE.DoubleSide });
  const R = 0.9;
  put(g, 'Frontal bone', new THREE.SphereGeometry(R, 32, 20, PI / 2 - 1.0, 2.0, 0, 1.45), mat(0xf3e8c8, { roughness: 0.8, side: THREE.DoubleSide }), [0, 0.35, 0], { info: 'Forehead and the roof of the eye sockets.' });
  put(g, 'Parietal bones', new THREE.SphereGeometry(R, 32, 20, PI / 2 + 1.0, PI * 2 - 2.0, 0, 1.2), mat(0xe6d9b6, { roughness: 0.8, side: THREE.DoubleSide }), [0, 0.35, 0], { info: 'Form the top and sides of the skull.' });
  put(g, 'Temporal bones', new THREE.SphereGeometry(R, 32, 20, PI / 2 + 0.6, PI * 2 - 1.2, 1.2, 0.7), mat(0xdccca0, { roughness: 0.8, side: THREE.DoubleSide }), [0, 0.35, 0], { info: 'Sides of the skull; house the ear.' });
  put(g, 'Occipital bone', new THREE.SphereGeometry(R, 32, 20, PI / 2 + 1.3, PI * 2 - 2.6, 1.15, 0.9), mat(0xd2c18e, { roughness: 0.8, side: THREE.DoubleSide }), [0, 0.35, 0], { info: 'Back and base of the skull.' });
  put(g, 'Maxilla (upper jaw)', B(0.6, 0.36, 0.34), bone, [0, -0.38, 0.62], { info: 'Holds the upper teeth.' });
  put(g, 'Nasal bones', B(0.16, 0.22, 0.1), bone, [0, 0.05, 0.84]);
  put(g, 'Nasal cavity', CONE(0.1, 0.22, 3), mat(0x2a2a2a), [0, -0.15, 0.8], { rot: [PI, 0, 0], nl: true });
  sides((sd, side) => {
    put(g, 'Eye socket (' + side + ')', S(0.17), mat(0x2a2a2a), [sd * 0.32, 0.12, 0.72], { s: [1, 1, 0.5], info: 'Orbit: protects the eye.' });
    put(g, 'Zygomatic bone (' + side + ')', S(0.15), bone, [sd * 0.55, -0.12, 0.55], { s: [1, 0.7, 0.7], info: 'Cheekbone.' });
    put(g, 'Mandible ramus (' + side + ')', B(0.1, 0.5, 0.14), bone, [sd * 0.58, -0.42, 0.2], { nl: true });
  });
  put(g, 'Mandible (lower jaw)', TOR(0.55, 0.07, PI, 30), bone, [0, -0.62, 0.15], { rot: [PI / 2, 0, PI], s: [1, 1.1, 1], info: 'The only movable bone of the skull.' });
  for (let i = 0; i < 12; i++) {
    const a = -0.9 + i * 0.164;
    put(g, 'Upper tooth', B(0.07, 0.1, 0.05), mat(0xfffdf5), [Math.sin(a) * 0.36, -0.58, 0.8 - (1 - Math.cos(a)) * 0.35], { nl: true, rot: [0, -a, 0] });
    put(g, 'Lower tooth', B(0.07, 0.1, 0.05), mat(0xfffdf5), [Math.sin(a) * 0.36, -0.7, 0.78 - (1 - Math.cos(a)) * 0.35], { nl: true, rot: [0, -a, 0] });
  }
  return { group: g };
}

function brain() {
  const g = new THREE.Group();
  const lobe = (name, col, pos, sc, seed, info) => put(g, name, lumpy(S(0.55, 40, 30), 0.1, 11, seed), mat(col, { roughness: 0.65 }), pos, { s: sc, info: info });
  lobe('Frontal lobe', 0x5aa9e6, [0, 0.1, 0.55], [1.0, 0.9, 0.75], 1, 'Thinking, planning, personality and voluntary movement.');
  lobe('Parietal lobe', 0xf2d04f, [0, 0.45, -0.1], [1.0, 0.75, 0.85], 2, 'Touch, spatial awareness and coordination.');
  lobe('Occipital lobe', 0xe0605a, [0, 0.1, -0.7], [0.85, 0.75, 0.55], 3, 'Processes vision.');
  put(g, 'Temporal lobe (right)', lumpy(S(0.4, 36, 26), 0.1, 11, 4), mat(0x6cc070, { roughness: 0.65 }), [-0.5, -0.15, 0.05], { s: [0.55, 0.65, 1.3], info: 'Hearing, memory and language.' });
  put(g, 'Temporal lobe (left)', lumpy(S(0.4, 36, 26), 0.1, 11, 5), mat(0x6cc070, { roughness: 0.65 }), [0.5, -0.15, 0.05], { s: [0.55, 0.65, 1.3], info: 'Hearing, memory and language.' });
  put(g, 'Cerebellum', lumpy(S(0.42, 36, 26), 0.14, 22, 6), mat(0xb07be0, { roughness: 0.7 }), [0, -0.5, -0.65], { s: [1.15, 0.6, 0.75], info: 'Balance and fine motor coordination.' });
  put(g, 'Brainstem', C(0.13, 0.1, 0.7, 16), mat(0xc9c9d6), [0, -0.78, -0.2], { rot: [-0.3, 0, 0], info: 'Controls breathing, heartbeat and sleep.' });
  put(g, 'Longitudinal fissure', B(0.02, 0.5, 1.4), mat(0x6b2f40), [0, 0.55, -0.1], { fixed: true, nl: true, info: 'Groove separating the left and right hemispheres.' });
  return { group: g };
}

function maleRepro() {
  const g = new THREE.Group(), tissue = mat(0xe0a98a);
  put(g, 'Urinary bladder', S(0.28), mat(0xf2d16b), [0, 0.9, 0.05], { info: 'Stores urine.' });
  put(g, 'Prostate gland', S(0.13), mat(0xd98a5a), [0, 0.5, 0], { s: [1.2, 0.9, 1], info: 'Adds fluid that nourishes sperm.' });
  sides((sd, side) => {
    rod(g, 'Seminal vesicle (' + side + ')', [sd * 0.1, 0.68, -0.12], [sd * 0.34, 0.8, -0.14], 0.05, mat(0xe9a54a), { info: 'Makes most of the fluid in semen.' });
    tube(g, 'Vas deferens (' + side + ')', [[sd * 0.4, -0.3, 0], [sd * 0.44, 0.3, -0.04], [sd * 0.36, 0.95, -0.02], [sd * 0.18, 0.78, -0.08], [sd * 0.06, 0.52, -0.02]], 0.022, mat(0xd6c37a), { seg: 50, info: 'Carries sperm toward the urethra.' });
    rod(g, 'Epididymis (' + side + ')', [sd * 0.46, -0.38, 0.04], [sd * 0.44, -0.72, 0.02], 0.04, mat(0xc2784a), { info: 'Coiled tube where sperm mature and are stored.' });
    put(g, 'Testis (' + side + ')', S(0.16), mat(0xe6c6a8), [sd * 0.34, -0.55, 0.03], { s: [0.85, 1.2, 0.85], info: 'Makes sperm and testosterone.' });
  });
  put(g, 'Scrotum', S(0.45), ghost(0xe0b090, 0.2), [0, -0.55, 0.02], { s: [1.1, 0.85, 0.7], fixed: true, nl: true });
  tube(g, 'Urethra', [[0, 0.7, 0.05], [0, 0.4, 0.05], [0, -0.1, 0.14], [0, -0.7, 0.3], [0, -1.25, 0.3]], 0.03, mat(0xf2a65a), { info: 'Carries urine and semen out of the body.' });
  put(g, 'Penis (shaft)', C(0.1, 0.1, 0.75, 16), tissue, [0, -0.85, 0.32], { info: 'Contains erectile tissue.' });
  put(g, 'Glans', S(0.11), mat(0xd9857a), [0, -1.25, 0.32], { s: [1, 0.9, 1] });
  return { group: g };
}

function femaleRepro() {
  const g = new THREE.Group();
  put(g, 'Uterus (womb)', LATHE([[0, -0.35], [0.12, -0.3], [0.28, -0.05], [0.36, 0.2], [0.32, 0.42], [0.16, 0.55], [0, 0.58]], 36), mat(0xe9788f, { side: THREE.DoubleSide }), [0, 0, 0], { s: [1, 1, 0.7], info: 'Muscular organ where a fetus develops.' });
  put(g, 'Endometrium (uterine lining)', LATHE([[0, -0.3], [0.1, -0.25], [0.22, -0.02], [0.28, 0.2], [0.24, 0.38], [0.12, 0.48], [0, 0.5]], 30), ghost(0xffb3c0, 0.7), [0, 0, 0], { s: [1, 1, 0.7], info: 'Lining that thickens each month and is shed in menstruation.' });
  put(g, 'Cervix', C(0.09, 0.11, 0.3, 16), mat(0xd05a75), [0, -0.5, 0], { info: 'Narrow lower end of the uterus.' });
  put(g, 'Vagina', C(0.12, 0.14, 0.9, 16), mat(0xc9506b), [0, -1.1, 0.04], { info: 'Birth canal.' });
  sides((sd, side) => {
    tube(g, 'Fallopian tube (' + side + ')', [[sd * 0.24, 0.45, 0], [sd * 0.55, 0.68, 0], [sd * 0.88, 0.58, 0], [sd * 1.0, 0.32, 0]], 0.035, mat(0xf08aa0), { info: 'Carries the egg to the uterus; fertilization happens here.' });
    for (let k = 0; k < 5; k++) put(g, 'Fimbriae (' + side + ')', CONE(0.025, 0.14, 8), mat(0xf5a3b5), [sd * (1.02 + 0.01 * k), 0.24 - k * 0.04, 0], { rot: [0, 0, sd * (PI + 0.3 - k * 0.15)], nl: true, info: 'Finger-like ends that sweep the egg into the tube.' });
    put(g, 'Ovary (' + side + ')', S(0.17), mat(0xf6c2a0), [sd * 1.0, 0.08, 0], { s: [1, 1.3, 0.8], info: 'Makes eggs and the hormones estrogen and progesterone.' });
    put(g, 'Follicle (' + side + ')', S(0.06), ghost(0xfff2d0, 0.8), [sd * 1.04, 0.15, 0.1], { nl: true, info: 'Fluid-filled sac that holds a developing egg.' });
  });
  put(g, 'Urinary bladder', S(0.22), mat(0xf2d16b), [0, -0.35, 0.4], { s: [1, 0.8, 0.8], info: 'Sits in front of the uterus.' });
  return { group: g };
}

// ===================================== CELLS =====================================
function cellTypes() {
  const g = new THREE.Group();
  const cell = (i) => [(i % 3 - 1) * 1.5, (1 - Math.floor(i / 3)) * 1.5, 0];
  let c = cell(0);
  put(g, 'Red blood cell (erythrocyte)', LATHE([[0, 0.07], [0.18, 0.1], [0.34, 0.08], [0.4, 0], [0.34, -0.08], [0.18, -0.1], [0, -0.07]], 32), mat(0xd62d2d), c, { rot: [1.0, 0.3, 0], info: 'Biconcave disc, no nucleus. Carries oxygen using hemoglobin.' });
  c = cell(1);
  put(g, 'White blood cell (leukocyte)', S(0.34), ghost(0xcfd8f0, 0.55), c, { info: 'Part of the immune system; destroys germs.' });
  for (let k = 0; k < 3; k++) put(g, 'Lobed nucleus', S(0.1), mat(0x6a4fb0), [c[0] + (k - 1) * 0.15, c[1] + (k % 2 ? 0.08 : -0.06), 0.05], { nl: true });
  c = cell(2);
  for (let k = 0; k < 3; k++) put(g, 'Platelet (thrombocyte)', S(0.12), mat(0xe9a8d8), [c[0] + (k - 1) * 0.28, c[1] + (k % 2 ? 0.12 : -0.1), 0], { s: [1.4, 0.55, 0.9], info: 'Cell fragments that help blood clot.', nl: k > 0 });
  c = cell(3);
  put(g, 'Neuron cell body (soma)', S(0.17), mat(0xf0c44a), [c[0] - 0.3, c[1], 0], { info: 'Nerve cell: contains the nucleus.' });
  put(g, 'Neuron nucleus', S(0.07), mat(0x6a4fb0), [c[0] - 0.3, c[1], 0.05], { nl: true });
  for (let k = 0; k < 5; k++) { const a = 1.8 + k * 0.5; rod(g, 'Dendrite', [c[0] - 0.3, c[1], 0], [c[0] - 0.3 + Math.cos(a) * 0.45, c[1] + Math.sin(a) * 0.45, 0], 0.016, mat(0xf0c44a), { nl: k > 0, info: 'Receives signals from other neurons.' }); }
  tube(g, 'Axon', [[c[0] - 0.14, c[1], 0], [c[0] + 0.3, c[1] - 0.1, 0], [c[0] + 0.7, c[1] - 0.3, 0]], 0.02, mat(0xf0c44a), { info: 'Carries the electrical signal away from the cell body.' });
  for (let k = 0; k < 3; k++) put(g, 'Myelin sheath', S(0.07), mat(0xf6f0d0), [c[0] + 0.0 + k * 0.28, c[1] - 0.03 - k * 0.07, 0], { s: [1.6, 0.8, 0.8], nl: k > 0, info: 'Insulates the axon and speeds up signals.' });
  put(g, 'Axon terminals', S(0.06), mat(0xf0a44a), [c[0] + 0.72, c[1] - 0.3, 0], { info: 'Release neurotransmitters to the next cell.' });
  c = cell(4);
  for (let k = 0; k < 8; k++) put(g, 'Muscle fiber (striated)', C(0.13, 0.13, 0.12, 14), mat(k % 2 ? 0xb5403a : 0x8a2a2f), [c[0] - 0.5 + k * 0.143, c[1], 0], { rot: [0, 0, PI / 2], nl: k > 0, info: 'Long cell with stripes (sarcomeres) that contracts.' });
  for (let k = 0; k < 3; k++) put(g, 'Muscle cell nucleus', S(0.04), mat(0x6a4fb0), [c[0] - 0.3 + k * 0.3, c[1] + 0.12, 0.05], { nl: true });
  c = cell(5);
  put(g, 'Epithelial cell', C(0.3, 0.3, 0.5, 6), ghost(0x8fd0c0, 0.5), [c[0], c[1], 0], { rot: [0.5, 0.4, 0], info: 'Lines surfaces such as skin and the gut.' });
  put(g, 'Epithelial nucleus', S(0.1), mat(0x6a4fb0), [c[0], c[1], 0], { nl: true });
  c = cell(6);
  put(g, 'Bacterium (rod-shaped)', new THREE.CapsuleGeometry(0.1, 0.4, 4, 12), mat(0x7cc46a), [c[0] - 0.15, c[1], 0], { rot: [0, 0, PI / 2], info: 'Single-celled prokaryote: no nucleus.' });
  tube(g, 'Flagellum', [[c[0] + 0.25, c[1], 0], [c[0] + 0.45, c[1] + 0.1, 0], [c[0] + 0.62, c[1] - 0.08, 0], [c[0] + 0.8, c[1] + 0.06, 0]], 0.012, mat(0x4f8f45), { info: 'Whip-like tail used to swim.' });
  c = cell(7);
  put(g, 'Fat cell (adipocyte)', S(0.4), ghost(0xf6e08a, 0.4), [c[0], c[1], 0], { info: 'Stores energy as fat.' });
  put(g, 'Lipid droplet', S(0.33), mat(0xf2cf4a), [c[0], c[1], 0], { nl: true });
  put(g, 'Adipocyte nucleus', S(0.07), mat(0x6a4fb0), [c[0] + 0.34, c[1] + 0.1, 0.1], { s: [0.6, 1.2, 1], nl: true });
  c = cell(8);
  put(g, 'Guard cell (plant)', TOR(0.22, 0.08, PI, 24), mat(0x5fb85a), [c[0] - 0.02, c[1], 0], { rot: [0, 0, PI / 2], info: 'Pair of cells that open and close a leaf pore (stoma).' });
  put(g, 'Guard cell (plant, pair)', TOR(0.22, 0.08, PI, 24), mat(0x5fb85a), [c[0] + 0.02, c[1], 0], { rot: [0, 0, -PI / 2], nl: true });
  return { group: g };
}

function organelleScatter(g, rand, n, rx, ry, rz, minR, build) {
  for (let i = 0; i < n; i++) {
    let x, y, z, tries = 0;
    do { x = (rand() * 2 - 1) * rx; y = (rand() * 2 - 1) * ry; z = (rand() * 2 - 1) * rz; tries++; }
    while ((x * x) / (rx * rx) + (y * y) / (ry * ry) + (z * z) / (rz * rz) > 1 || (Math.hypot(x + 0.15, y - 0.1, z) < minR && tries < 20));
    build(x, y, z, i);
  }
}
function animalCell() {
  const g = new THREE.Group(), rand = rng(5);
  put(g, 'Cell membrane', S(1.35), ghost(0xf6c177, 0.22), [0, 0, 0], { s: [1.1, 1, 0.9], fixed: true, info: 'Controls what enters and leaves the cell.' });
  put(g, 'Nucleus', S(0.42), mat(0x7b5fc8), [-0.2, 0.1, 0], { info: 'Contains DNA: the control center of the cell.' });
  put(g, 'Nucleolus', S(0.14), mat(0x3d2a80), [-0.12, 0.15, 0.22], { info: 'Builds ribosomes.' });
  put(g, 'Nuclear envelope', S(0.47), ghost(0xb7a4f0, 0.2), [-0.2, 0.1, 0], { fixed: true, nl: true });
  [[0.7, 0.5, 0.2], [-0.75, -0.45, 0.3], [0.6, -0.55, -0.3], [-0.6, 0.6, -0.35], [0.1, -0.8, 0.45]].forEach((p, i) => {
    put(g, 'Mitochondrion', new THREE.CapsuleGeometry(0.09, 0.22, 4, 12), mat(0xf08a3c), p, { rot: [rand() * 3, rand() * 3, rand() * 3], nl: i > 0, info: 'Powerhouse: makes ATP energy.' });
  });
  tube(g, 'Rough endoplasmic reticulum', [[0.2, 0.5, 0.1], [0.45, 0.2, 0.2], [0.3, -0.1, 0.1], [0.5, -0.3, 0.2]], 0.05, mat(0x4fb3a5), { info: 'Studded with ribosomes; makes proteins.' });
  tube(g, 'Smooth endoplasmic reticulum', [[-0.7, 0.1, 0.3], [-0.85, -0.1, 0.1], [-0.7, -0.3, 0.2]], 0.045, mat(0x8fd0c0), { info: 'Makes lipids and detoxifies.' });
  for (let k = 0; k < 5; k++) put(g, 'Golgi apparatus', S(0.3), mat(0xe86f9a), [0.62 + k * 0.03, -0.1 + k * 0.07, 0.4], { s: [1, 0.1, 0.55], rot: [0, 0, 0.4], nl: k > 0, info: 'Packages and ships proteins.' });
  for (let k = 0; k < 4; k++) put(g, 'Lysosome', S(0.07), mat(0x6cc070), [-0.5 + k * 0.35, -0.75 + (k % 2) * 0.1, -0.35], { nl: k > 0, info: 'Digests waste and worn-out parts.' });
  put(g, 'Centrioles', C(0.03, 0.03, 0.16, 10), mat(0x2f5fd0), [0.15, 0.7, 0.2], { info: 'Organize the spindle when the cell divides.' });
  put(g, 'Centriole (pair)', C(0.03, 0.03, 0.16, 10), mat(0x2f5fd0), [0.15, 0.7, 0.2], { rot: [0, 0, PI / 2], nl: true });
  put(g, 'Vacuole', S(0.1), ghost(0x9fd0f0, 0.6), [0.9, -0.15, -0.2], { info: 'Small storage sac in animal cells.' });
  organelleScatter(g, rand, 24, 1.1, 0.9, 0.7, 0.55, (x, y, z) => put(g, 'Ribosome', S(0.028, 8, 6), mat(0x8a3a2a), [x, y, z], { nl: true, info: 'Builds proteins.' }));
  return { group: g };
}
function plantCell() {
  const g = new THREE.Group(), rand = rng(11);
  put(g, 'Cell wall', B(2.7, 1.8, 1.6), ghost(0x6cc070, 0.2), [0, 0, 0], { fixed: true, info: 'Rigid layer of cellulose that gives the cell its shape.' });
  put(g, 'Cell membrane', B(2.55, 1.65, 1.45), ghost(0xf6c177, 0.15), [0, 0, 0], { fixed: true, info: 'Controls what enters and leaves.' });
  put(g, 'Large central vacuole', B(1.2, 1.05, 1.0), ghost(0x6fb7ff, 0.5), [0.3, 0, 0], { info: 'Stores water and keeps the cell firm.' });
  put(g, 'Nucleus', S(0.3), mat(0x7b5fc8), [-0.85, 0.25, 0.1], { info: 'Contains DNA.' });
  put(g, 'Nucleolus', S(0.1), mat(0x3d2a80), [-0.8, 0.3, 0.3], { nl: true });
  [[-0.2, 0.6, 0.5], [0.8, 0.62, 0.4], [1.0, -0.2, 0.3], [0.4, -0.62, 0.45], [-0.5, -0.5, 0.4], [0.9, 0.3, -0.5], [-0.3, 0.55, -0.5]].forEach((p, i) => {
    put(g, 'Chloroplast', S(0.15), mat(0x2fa84f), p, { s: [1.3, 0.65, 0.8], nl: i > 0, info: 'Photosynthesis: turns light into sugar.' });
  });
  [[-0.9, -0.45, 0.2], [0.1, 0.6, -0.3], [1.0, -0.5, -0.3], [-0.2, -0.6, -0.4]].forEach((p, i) => {
    put(g, 'Mitochondrion', new THREE.CapsuleGeometry(0.07, 0.16, 4, 10), mat(0xf08a3c), p, { rot: [rand() * 3, rand() * 3, 0], nl: i > 0, info: 'Makes ATP energy.' });
  });
  tube(g, 'Endoplasmic reticulum', [[-0.6, 0.0, 0.3], [-0.45, -0.2, 0.4], [-0.3, 0.05, 0.3]], 0.04, mat(0x4fb3a5), { info: 'Network that makes proteins and lipids.' });
  for (let k = 0; k < 4; k++) put(g, 'Golgi apparatus', S(0.2), mat(0xe86f9a), [-0.95, -0.1 + k * 0.05, -0.4], { s: [1, 0.1, 0.5], nl: k > 0, info: 'Packages and ships proteins.' });
  organelleScatter(g, rand, 16, 1.2, 0.75, 0.65, 0.4, (x, y, z) => put(g, 'Ribosome', S(0.025, 8, 6), mat(0x8a3a2a), [x, y, z], { nl: true }));
  return { group: g };
}
function spermCell() {
  const g = new THREE.Group(), ups = [];
  put(g, 'Head', S(0.2), mat(0xe8dcc8), [-1.2, 0, 0], { s: [1.2, 0.75, 0.5], info: 'Carries the father\'s DNA.' });
  put(g, 'Nucleus (DNA)', S(0.14), mat(0x7b5fc8), [-1.15, 0, 0], { s: [1.1, 0.7, 0.45], info: 'Tightly packed DNA (23 chromosomes).' });
  put(g, 'Acrosome', S(0.17), mat(0xf2b45a), [-1.36, 0, 0], { s: [0.6, 0.75, 0.5], info: 'Cap with enzymes that help the sperm enter the egg.' });
  put(g, 'Neck', C(0.04, 0.045, 0.1, 12), mat(0xd7c9a8), [-0.93, 0, 0], { rot: [0, 0, PI / 2] });
  put(g, 'Midpiece', C(0.05, 0.05, 0.5, 14), mat(0xf0a44a), [-0.65, 0, 0], { rot: [0, 0, PI / 2], info: 'Packed with mitochondria that power the tail.' });
  const hp = []; for (let i = 0; i <= 40; i++) { const a = i * 0.7; hp.push([-0.9 + i * 0.0125, 0.058 * Math.sin(a), 0.058 * Math.cos(a)]); }
  tube(g, 'Mitochondrial spiral', hp, 0.011, mat(0xe0602a), { seg: 120, fixed: true, nl: true });
  const N = 14, segLen = 0.18, chain = [];
  let parent = new THREE.Group(); parent.position.set(-0.4, 0, 0); g.add(parent);
  for (let i = 0; i < N; i++) {
    const r = 0.034 - i * 0.0018;
    const m = put(parent, i === 0 ? 'Tail (flagellum)' : 'Tail segment', C(r, r - 0.002, segLen, 10), mat(0xd9ccb0), [segLen / 2, 0, 0], { rot: [0, 0, PI / 2], fixed: true, nl: i > 0, info: 'Whips side to side to propel the sperm.' });
    const next = new THREE.Group(); next.position.set(segLen, 0, 0); parent.add(next);
    chain.push(parent); parent = next;
  }
  const first = chain[0]; // keep the first pivot still so the head stays put
  ups.push((t) => { chain.forEach((p, i) => { if (i > 0) p.rotation.z = 0.32 * Math.sin(t * 5 - i * 0.55) * (0.4 + i / N); }); });
  return { group: g, update: (t, dt) => ups.forEach(f => f(t, dt)) };
}
function ovumCell() {
  const g = new THREE.Group(), rand = rng(3);
  put(g, 'Zona pellucida', S(1.15), ghost(0xf6e6a8, 0.25), [0, 0, 0], { fixed: true, info: 'Protective glycoprotein shell around the egg.' });
  put(g, 'Cell membrane', S(0.95), ghost(0xffd9a8, 0.3), [0, 0, 0], { fixed: true, nl: true });
  put(g, 'Cytoplasm (ooplasm)', S(0.92), mat(0xfde8b0, { transparent: true, opacity: 0.6, depthWrite: false }), [0, 0, 0], { fixed: true, info: 'Nutrient-rich fluid that feeds the early embryo.' });
  put(g, 'Nucleus', S(0.3), mat(0x7b5fc8), [0.1, 0.05, 0.1], { info: 'Contains the mother\'s DNA (23 chromosomes).' });
  put(g, 'Nucleolus', S(0.1), mat(0x3d2a80), [0.15, 0.1, 0.35], { nl: true });
  put(g, 'Polar body', S(0.13), mat(0xe0c88a), [-0.85, 0.5, 0.2], { info: 'Small cell cast off during egg formation.' });
  for (let i = 0; i < 40; i++) {
    const a = rand() * PI * 2, b = Math.acos(rand() * 2 - 1), R = 1.27;
    put(g, 'Corona radiata cell', S(0.1), mat(0xf4a6b8), [R * Math.sin(b) * Math.cos(a), R * Math.cos(b), R * Math.sin(b) * Math.sin(a)], { nl: i > 0, info: 'Follicle cells that surround the egg.' });
  }
  for (let i = 0; i < 18; i++) {
    const a = rand() * PI * 2, b = Math.acos(rand() * 2 - 1), R = 0.88;
    put(g, 'Cortical granule', S(0.03, 8, 6), mat(0xe8a54a), [R * Math.sin(b) * Math.cos(a), R * Math.cos(b), R * Math.sin(b) * Math.sin(a)], { nl: true, fixed: true, info: 'Release enzymes after fertilization to block other sperm.' });
  }
  return { group: g };
}

// ===================================== PHYSICS =====================================
function atom() {
  const g = new THREE.Group(), ups = [], rand = rng(2);
  for (let i = 0; i < 12; i++) {
    const y = 1 - (i / 11) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    put(g, i % 2 ? 'Neutron' : 'Proton', S(0.1, 16, 12), mat(i % 2 ? 0x9aa3ad : 0xe0443a), [Math.cos(a) * r * 0.17, y * 0.17, Math.sin(a) * r * 0.17], { nl: i > 1, info: i % 2 ? 'No charge. Mass about 1 u.' : 'Positive charge (+1). Defines the element: 6 = carbon.' });
  }
  const orbit = (R, tx, tz, n, speed, nm) => {
    const orb = new THREE.Group(); orb.rotation.set(tx, 0, tz); g.add(orb);
    put(orb, nm, TOR(R, 0.008, PI * 2, 80), mat(0x8fd3ff, { emissive: 0x2a6f9f, emissiveIntensity: 0.8 }), [0, 0, 0], { rot: [PI / 2, 0, 0], fixed: true, nl: true, info: 'Energy level (electron shell).' });
    const spin = new THREE.Group(); orb.add(spin);
    for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; put(spin, 'Electron', S(0.07, 14, 10), glow(0x4aa8ff), [R * Math.cos(a), 0, R * Math.sin(a)], { fixed: true, nl: k > 0, info: 'Negative charge (-1), tiny mass. Orbits in an energy level.' }); }
    ups.push((t) => { spin.rotation.y = t * speed; });
  };
  orbit(0.85, 0.2, 0.0, 2, 1.6, 'Shell 1 (K)');
  orbit(1.5, 0.9, 0.3, 2, 1.0, 'Shell 2 (L)');
  orbit(1.5, -0.7, -0.4, 2, 1.2, 'Shell 2 (L), second path');
  return { group: g, update: (t, dt) => ups.forEach(f => f(t, dt)) };
}

function pendulum() {
  const g = new THREE.Group(), metal = mat(0x8a97a8, { metalness: 0.6, roughness: 0.35 });
  put(g, 'Base', B(1.8, 0.12, 1.0), mat(0x2f3a4a), [0, -1.9, 0], { info: 'Heavy base keeps the stand stable.' });
  put(g, 'Vertical stand', C(0.05, 0.05, 3.6, 16), metal, [-0.7, -0.1, 0], { info: 'Support rod.' });
  put(g, 'Horizontal arm', B(1.5, 0.06, 0.08), metal, [0.05, 1.7, 0], { info: 'Holds the pendulum at a fixed pivot.' });
  put(g, 'Pivot (fixed point)', S(0.06), mat(0xe8c15a), [0.5, 1.7, 0], { info: 'The pendulum swings about this point.' });
  const swing = new THREE.Group(); swing.position.set(0.5, 1.7, 0); g.add(swing);
  put(swing, 'String (length L)', C(0.012, 0.012, 2.6, 8), mat(0xf0ead8), [0, -1.3, 0], { fixed: true, info: 'Light, inextensible string of length L.' });
  put(swing, 'Bob (mass m)', S(0.22), mat(0xd9453a, { metalness: 0.5, roughness: 0.3 }), [0, -2.72, 0], { fixed: true, info: 'Period T = 2π√(L/g). It does not depend on the mass.' });
  put(g, 'Angular scale', TOR(1.3, 0.008, PI / 2, 40), mat(0x8fd3ff), [0.5, 1.7, 0], { rot: [0, 0, -3 * PI / 4], fixed: true, info: 'Shows the angle of swing.' });
  put(g, 'Equilibrium position', B(0.012, 2.9, 0.012), ghost(0xffffff, 0.5), [0.5, 0.25, 0], { fixed: true, info: 'Where the bob rests when still.' });
  return { group: g, update: (t) => { swing.rotation.z = 0.6 * Math.cos(t * 2.4); } };
}

function microscope() {
  const g = new THREE.Group(), body = mat(0x2f3a4a, { metalness: 0.5, roughness: 0.4 }), metal = mat(0xb7c0cc, { metalness: 0.7, roughness: 0.3 });
  put(g, 'Base', B(1.6, 0.18, 1.1), body, [0.1, -1.9, 0], { info: 'Heavy base supports the microscope.' });
  tube(g, 'Arm', [[0.65, -1.8, 0], [0.85, -1.0, 0], [0.85, 0, 0], [0.6, 0.9, 0], [0.15, 1.3, 0]], 0.13, body, { seg: 50, info: 'Holds the tube above the stage. Carry the microscope by this.' });
  put(g, 'Body tube', C(0.11, 0.11, 1.0, 18), metal, [-0.15, 1.05, 0], { info: 'Carries light from the objective to the eyepiece.' });
  put(g, 'Eyepiece (ocular lens)', C(0.08, 0.1, 0.45, 18), body, [-0.15, 1.78, 0], { info: 'Magnifies the image (usually 10x).' });
  put(g, 'Revolving nosepiece', C(0.27, 0.27, 0.12, 20), metal, [-0.15, 0.5, 0], { info: 'Turns to switch between objective lenses.' });
  [[0, 0.15, '4x scanning'], [2.1, 0.22, '10x low power'], [4.2, 0.3, '40x high power']].forEach((o, i) => {
    const a = o[0]; put(g, 'Objective lens (' + o[2] + ')', C(0.045 + i * 0.01, 0.07 + i * 0.01, 0.2 + i * 0.12, 14), mat(0xe0c050, { metalness: 0.6, roughness: 0.3 }), [-0.15 + 0.17 * Math.cos(a), 0.3 - i * 0.05, 0.17 * Math.sin(a)], { info: 'Main magnifying lens near the specimen.' });
  });
  put(g, 'Stage', B(1.1, 0.07, 0.9), body, [-0.15, -0.25, 0], { info: 'Platform that holds the slide.' });
  put(g, 'Microscope slide', B(0.5, 0.03, 0.2), ghost(0x9fd0f0, 0.7), [-0.15, -0.2, 0], { info: 'Glass slide with the specimen.' });
  put(g, 'Stage clips', B(0.08, 0.04, 0.05), metal, [0.1, -0.2, 0.12], { info: 'Hold the slide in place.' });
  put(g, 'Condenser and diaphragm', C(0.16, 0.12, 0.22, 16), metal, [-0.15, -0.55, 0], { info: 'Focuses and controls the amount of light.' });
  put(g, 'Illuminator (light source)', S(0.12), glow(0xfff2a0), [-0.15, -1.0, 0], { info: 'Lamp that lights the specimen from below.' });
  put(g, 'Lamp housing', C(0.1, 0.16, 0.7, 14), body, [-0.15, -1.45, 0]);
  put(g, 'Coarse focus knob', C(0.22, 0.22, 0.16, 20), metal, [0.85, -0.5, 0.15], { rot: [PI / 2, 0, 0], info: 'Quick focusing: use with low power only.' });
  put(g, 'Fine focus knob', C(0.13, 0.13, 0.16, 18), mat(0xd9453a, { metalness: 0.4 }), [0.85, -0.5, 0.31], { rot: [PI / 2, 0, 0], info: 'Small adjustments for a sharp image.' });
  return { group: g };
}

// ===================================== SPACE & EARTH =====================================
function planetModel(o) {
  const g = new THREE.Group(), ups = [];
  const tilt = new THREE.Group(); tilt.rotation.z = o.tilt || 0; g.add(tilt);
  const planet = put(tilt, o.name, new THREE.SphereGeometry(o.radius, 48, 32), mat(0xffffff, { map: paint(512, 256, o.tex), roughness: o.rough || 0.9 }), [0, 0, 0], { fixed: true, info: o.info });
  ups.push((t) => { planet.rotation.y = t * (o.spin || 0.3); });
  if (o.rings) {
    const rt = paint(256, 256, o.rings.tex);
    const rm = new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    put(tilt, o.rings.name || 'Rings', new THREE.RingGeometry(o.rings.inner, o.rings.outer, 96), rm, [0, 0, 0], { rot: [PI / 2, 0, 0], fixed: true, info: o.rings.info });
  }
  (o.moons || []).forEach((m, i) => {
    const pivot = new THREE.Group(); pivot.rotation.x = 0.1 * i; g.add(pivot);
    put(pivot, m.name, S(m.r, 20, 14), mat(m.color, { roughness: 1 }), [m.dist, 0, 0], { fixed: true, info: m.info });
    ups.push((t) => { pivot.rotation.y = t * m.speed; });
  });
  return { group: g, update: (t, dt) => ups.forEach(f => f(t, dt)) };
}
const T_MERCURY = (u, v) => { const n = nz(u, v, 6, 5), c = nz(u + 0.3, v, 18, 3); let col = mix([110, 105, 100], [175, 168, 158], n); if (c > 0.64) col = mix(col, [65, 62, 60], (c - 0.64) * 7); return col; };
const T_VENUS = (u, v) => { const n = nz(u, v, 3, 5) + 0.12 * Math.sin(v * PI * 9 + nz(u, v, 2, 3) * 7); return mix([205, 160, 80], [252, 232, 175], n); };
const T_EARTH = (u, v) => {
  const n = nz(u, v, 2.4, 5), lat = Math.abs(v - 0.5) * 2;
  if (lat > 0.9) return mix([225, 235, 245], [255, 255, 255], nz(u, v, 8, 3));
  if (n > 0.52) { const h = (n - 0.52) * 4; return h > 0.9 ? mix([150, 125, 90], [235, 235, 235], h - 0.9) : mix(lat < 0.45 ? [70, 135, 60] : [60, 120, 80], [150, 130, 80], h); }
  return mix([8, 35, 105], [28, 95, 175], (n - 0.2) * 3 + nz(u, v, 20, 2) * 0.2);
};
const T_CLOUDS = (u, v) => { const a = Math.min(1, Math.max(0, (nz(u + 0.5, v, 4, 5) - 0.5) * 4)); return [255, 255, 255, a * 235]; };
const T_MARS = (u, v) => { const n = nz(u, v, 5, 5), d = nz(u + 0.4, v, 3, 4), lat = Math.abs(v - 0.5) * 2; let col = mix([190, 100, 60], [215, 140, 90], n); if (d > 0.55) col = mix(col, [100, 55, 40], (d - 0.55) * 4); if (lat > 0.93) col = [245, 245, 250]; return col; };
const T_JUPITER = (u, v) => {
  const w = nz(u, v, 3, 4), b = Math.sin(v * PI * 14 + w * 4) * 0.5 + 0.5; let col = mix([150, 100, 65], [232, 214, 180], b);
  const dx = (u - 0.3) / 0.075, dy = (v - 0.64) / 0.04; if (dx * dx + dy * dy < 1) col = mix(col, [190, 70, 45], 1 - (dx * dx + dy * dy)); return col;
};
const T_SATURN = (u, v) => { const w = nz(u, v, 2, 3), b = Math.sin(v * PI * 11 + w * 3) * 0.5 + 0.5; return mix([190, 160, 110], [236, 218, 170], b); };
const T_URANUS = (u, v) => mix([150, 218, 226], [190, 238, 240], Math.sin(v * PI * 6) * 0.3 + 0.5 + nz(u, v, 2, 3) * 0.2);
const T_NEPTUNE = (u, v) => { let col = mix([40, 75, 200], [70, 120, 235], nz(u, v, 3, 4) + 0.1 * Math.sin(v * PI * 8)); const c = nz(u + 0.2, v, 9, 3); if (c > 0.68) col = mix(col, [220, 235, 255], (c - 0.68) * 5);
  const dx = (u - 0.6) / 0.07, dy = (v - 0.6) / 0.04; if (dx * dx + dy * dy < 1) col = mix(col, [20, 40, 120], 0.8); return col; };
const T_SUN = (u, v) => { const n = nz(u, v, 12, 5), s = nz(u + 0.2, v, 5, 3); let col = mix([255, 120, 20], [255, 235, 130], n); if (s > 0.7) col = mix(col, [130, 45, 10], (s - 0.7) * 6); return col; };

const mercury = () => planetModel({ name: 'Mercury', radius: 1.2, tex: T_MERCURY, spin: 0.15, info: 'Smallest planet, closest to the Sun. Day: 59 Earth days. No moons, almost no atmosphere. Surface from -180 to 430 C.' });
const venus = () => planetModel({ name: 'Venus', radius: 1.5, tex: T_VENUS, tilt: 3.09, spin: -0.1, info: 'Hottest planet (465 C) because of a thick CO2 atmosphere. Spins backwards. Day: 243 Earth days.' });
const mars = () => planetModel({ name: 'Mars', radius: 1.3, tex: T_MARS, tilt: 0.44, spin: 0.3, info: 'The Red Planet: iron oxide dust. Has the tallest volcano, Olympus Mons. Day: 24.6 h.',
  moons: [{ name: 'Phobos', r: 0.12, dist: 1.9, speed: 1.4, color: 0x8a7f74, info: 'Larger, closer moon of Mars.' }, { name: 'Deimos', r: 0.08, dist: 2.5, speed: 0.8, color: 0x9a8f84, info: 'Smaller, outer moon of Mars.' }] });
const jupiter = () => planetModel({ name: 'Jupiter', radius: 1.7, tex: T_JUPITER, tilt: 0.05, spin: 0.7, info: 'Largest planet: over 1,300 Earths would fit inside. Great Red Spot is a giant storm. 95 known moons. Day: 10 h.',
  moons: [{ name: 'Io', r: 0.1, dist: 2.3, speed: 1.6, color: 0xe8d070, info: 'Most volcanic body in the solar system.' }, { name: 'Europa', r: 0.09, dist: 2.7, speed: 1.1, color: 0xe6dcc8, info: 'Icy moon with a hidden ocean.' },
    { name: 'Ganymede', r: 0.14, dist: 3.15, speed: 0.75, color: 0xa89888, info: 'Largest moon in the solar system.' }, { name: 'Callisto', r: 0.13, dist: 3.6, speed: 0.5, color: 0x6a5f55, info: 'Heavily cratered ancient moon.' }] });
const saturn = () => planetModel({ name: 'Saturn', radius: 1.3, tex: T_SATURN, tilt: 0.47, spin: 0.65, info: 'Famous for its rings of ice and rock. Less dense than water. 146 known moons. Day: 10.7 h.',
  rings: { name: 'Saturn\'s rings', inner: 1.6, outer: 2.9, info: 'Thin rings of ice and rock; the gap is the Cassini Division.', tex: (u, v) => {
    const d = Math.hypot(u - 0.5, v - 0.5) * 2, di = 1.6 / 2.9; if (d < di || d > 1) return [0, 0, 0, 0];
    const t = (d - di) / (1 - di); if (t > 0.62 && t < 0.67) return [0, 0, 0, 0];
    const a = 0.55 + 0.4 * Math.sin(t * 60) * Math.sin(t * 17); return [215, 195, 155, 255 * Math.max(0.15, Math.min(0.95, a))]; } },
  moons: [{ name: 'Titan', r: 0.16, dist: 3.6, speed: 0.4, color: 0xd9a64a, info: 'Largest moon of Saturn, with a thick atmosphere.' }] });
const uranus = () => planetModel({ name: 'Uranus', radius: 1.35, tex: T_URANUS, tilt: 1.71, spin: -0.35, info: 'Ice giant tipped on its side (98 degrees). Methane makes it blue-green. Year: 84 Earth years.',
  rings: { name: 'Rings of Uranus', inner: 1.75, outer: 1.95, info: 'Faint, narrow, dark rings.', tex: (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2, di = 1.75 / 1.95; return d < di || d > 1 ? [0, 0, 0, 0] : [150, 170, 180, 200]; } } });
const neptune = () => planetModel({ name: 'Neptune', radius: 1.3, tex: T_NEPTUNE, tilt: 0.49, spin: 0.4, info: 'Farthest planet, with the fastest winds (about 2,000 km/h). Year: 165 Earth years.',
  moons: [{ name: 'Triton', r: 0.12, dist: 2.2, speed: -0.9, color: 0xd8c8c0, info: 'Largest moon of Neptune; orbits backwards.' }] });

function sun() {
  const g = new THREE.Group(), tex = paint(512, 256, T_SUN), ups = [];
  const body = put(g, 'Sun (photosphere)', new THREE.SphereGeometry(1.2, 48, 32), mat(0xffffff, { map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.1, roughness: 1 }), [0, 0, 0], { fixed: true, info: 'Visible surface: about 5,500 C. Dark patches are cooler sunspots.' });
  put(g, 'Corona (outer atmosphere)', new THREE.SphereGeometry(1.55, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false }), [0, 0, 0], { fixed: true, info: 'Million-degree outer atmosphere seen in eclipses.' });
  put(g, 'Chromosphere', new THREE.SphereGeometry(1.28, 32, 24), new THREE.MeshBasicMaterial({ color: 0xff5a30, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false }), [0, 0, 0], { fixed: true, nl: true });
  [0.4, 2.2, 3.9].forEach((a, i) => put(g, 'Solar prominence', TOR(0.3 + i * 0.05, 0.035, PI, 24), glow(0xff6a2a), [1.2 * Math.cos(a), 1.2 * Math.sin(a), 0], { rot: [0, 0, a - PI / 2], fixed: true, nl: i > 0, info: 'Giant loops of plasma held up by magnetic fields.' }));
  ups.push((t) => { body.rotation.y = t * 0.1; });
  return { group: g, update: (t, dt) => ups.forEach(f => f(t, dt)) };
}

function earth() {
  const g = new THREE.Group(), ups = [], R = 1.5;
  const tilt = new THREE.Group(); tilt.rotation.z = -0.408; g.add(tilt);
  const globe = put(tilt, 'Earth', new THREE.SphereGeometry(R, 56, 40), mat(0xffffff, { map: paint(512, 256, T_EARTH), roughness: 0.8 }), [0, 0, 0], { fixed: true, info: '71% water. Diameter 12,742 km. Rotates once in 24 h; orbits the Sun in 365.25 days.' });
  const clouds = put(tilt, 'Clouds', new THREE.SphereGeometry(R * 1.02, 48, 32), new THREE.MeshStandardMaterial({ map: paint(512, 256, T_CLOUDS), transparent: true, depthWrite: false, roughness: 1 }), [0, 0, 0], { fixed: true, info: 'Water vapor condensed into droplets.' });
  put(tilt, 'Atmosphere', new THREE.SphereGeometry(R * 1.09, 40, 28), new THREE.MeshBasicMaterial({ color: 0x5aa8ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false }), [0, 0, 0], { fixed: true, info: 'Thin layer of gases: 78% nitrogen, 21% oxygen.' });
  put(tilt, 'Axis of rotation', C(0.012, 0.012, R * 2.7, 8), mat(0xff5a5a), [0, 0, 0], { fixed: true, info: 'Tilted 23.4 degrees: this causes the seasons.' });
  const ring = (lat, col, nm, info) => put(tilt, nm, TOR(R * 1.01 * Math.cos(lat), 0.007, PI * 2, 90), mat(col, { emissive: col, emissiveIntensity: 0.6 }), [0, R * 1.01 * Math.sin(lat), 0], { rot: [PI / 2, 0, 0], fixed: true, info: info });
  ring(0, 0xff4a4a, 'Equator', 'Latitude 0: divides the Northern and Southern hemispheres.');
  ring(0.408, 0xffa040, 'Tropic of Cancer (23.4 N)', 'Northernmost latitude where the Sun can be directly overhead.');
  ring(-0.408, 0xffa040, 'Tropic of Capricorn (23.4 S)', 'Southernmost latitude where the Sun can be directly overhead.');
  ring(1.16, 0x5ad0ff, 'Arctic Circle (66.5 N)', 'Inside it, the Sun can stay up or down for 24 h.');
  ring(-1.16, 0x5ad0ff, 'Antarctic Circle (66.5 S)', 'Inside it, the Sun can stay up or down for 24 h.');
  const moonPivot = new THREE.Group(); moonPivot.rotation.x = 0.09; g.add(moonPivot);
  put(moonPivot, 'Moon', S(0.4, 28, 20), mat(0xb8b4ac, { roughness: 1 }), [2.7, 0, 0], { fixed: true, info: 'Earth\'s only natural satellite: 384,400 km away, orbits in 27.3 days.' });
  ups.push((t) => { globe.rotation.y = t * 0.35; clouds.rotation.y = t * 0.42; moonPivot.rotation.y = t * 0.12; });
  return { group: g, update: (t, dt) => ups.forEach(f => f(t, dt)) };
}

function insideEarth() {
  const g = new THREE.Group();
  const wedge = new THREE.Group(); wedge.rotation.set(0.35, PI, 0); g.add(wedge); // cut-away quarter faces the viewer
  const layers = [
    ['Crust', 2.0, 1.94, 0x6b8f4a, 'Thin rocky shell we live on: 5-70 km thick, up to about 870 C at the base.'],
    ['Upper mantle', 1.94, 1.6, 0xd2693a, 'Solid but slowly flowing rock to a depth of about 660 km. Plates move on its top layer (asthenosphere).'],
    ['Lower mantle', 1.6, 1.2, 0xb23a2a, 'Hot, dense rock from 660 to 2,900 km deep. About 84% of Earth\'s volume is mantle.'],
    ['Outer core (liquid)', 1.2, 0.65, 0xf0a020, 'Liquid iron and nickel, 2,900-5,150 km deep, about 4,500 C. Its motion creates Earth\'s magnetic field.'],
    ['Inner core (solid)', 0.65, 0, 0xfff0a0, 'Solid iron-nickel ball, radius about 1,220 km, about 5,500 C. Solid because of the huge pressure.']
  ];
  layers.forEach(L => {
    const m = mat(L[3], { side: THREE.DoubleSide, roughness: 0.85 });
    put(wedge, L[0], new THREE.SphereGeometry(L[1], 48, 32, 0, PI * 1.5), m, [0, 0, 0], { fixed: true, info: L[4] });
    const face = L[2] > 0 ? new THREE.RingGeometry(L[2], L[1], 48, 1, -PI / 2, PI) : new THREE.CircleGeometry(L[1], 48, -PI / 2, PI);
    [PI, PI / 2].forEach(r => put(wedge, L[0] + ' (cut face)', face, m, [0, 0, 0], { rot: [0, r, 0], fixed: true, nl: true }));
  });
  return { group: g };
}

function waterCycle() {
  const g = new THREE.Group(), ups = [], rand = rng(9), drops = [];
  put(g, 'Land', B(2.4, 0.5, 2.0), mat(0x6b8f3a), [-1.2, -0.75, 0], { fixed: true, info: 'Soil that soaks up rain.' });
  put(g, 'Groundwater (underground)', B(2.4, 0.18, 2.0), mat(0x3a78b8, { transparent: true, opacity: 0.85 }), [-1.2, -1.09, 0], { fixed: true, info: 'Infiltration: water seeps into soil and rock and is stored as groundwater.' });
  put(g, 'Ocean (collection)', B(2.4, 0.5, 2.0), mat(0x1e6fd0, { transparent: true, opacity: 0.85, roughness: 0.2 }), [1.2, -0.75, 0], { fixed: true, info: 'Collection: oceans hold about 97% of Earth\'s water.' });
  put(g, 'Mountain', CONE(0.8, 1.5, 7), mat(0x8a8a8a), [-1.5, 0.25, -0.3], { fixed: true, info: 'Air rises over mountains, cools and forms clouds.' });
  put(g, 'Snow cap', CONE(0.22, 0.4, 7), mat(0xffffff), [-1.5, 0.8, -0.3], { fixed: true, nl: true });
  [[-0.55, 0.45], [-0.35, -0.5], [-0.8, 0.7], [-0.25, 0.1]].forEach((p, i) => {
    put(g, 'Tree trunk', C(0.04, 0.05, 0.3, 8), mat(0x6b4a2a), [p[0], -0.35, p[1]], { fixed: true, nl: true });
    put(g, 'Tree (transpiration)', S(0.18, 16, 12), mat(0x2f8f3a), [p[0], -0.1, p[1]], { nl: i > 0, info: 'Transpiration: plants release water vapor from their leaves.' });
  });
  tube(g, 'Runoff (river)', [[-1.25, 0.0, 0.15], [-1.0, -0.3, 0.45], [-0.6, -0.47, 0.55], [-0.1, -0.47, 0.6], [0.3, -0.5, 0.62]], 0.04, mat(0x3a9ae0, { emissive: 0x1a5a9a, emissiveIntensity: 0.4 }), { fixed: false, info: 'Runoff: water flows over land back to the ocean.' });
  put(g, 'Sun', S(0.3), glow(0xffd23a), [1.8, 1.55, -0.2], { info: 'Heats the ocean surface, driving evaporation.' });
  for (let k = 0; k < 8; k++) { const a = k * PI / 4; put(g, 'Sun ray', CONE(0.04, 0.2, 6), glow(0xffd23a), [1.8 + Math.cos(a) * 0.45, 1.55 + Math.sin(a) * 0.45, -0.2], { rot: [0, 0, a - PI / 2], fixed: true, nl: true }); }
  [[-1.15, 1.28, 0.05], [-0.9, 1.4, 0], [-0.65, 1.3, 0], [-0.9, 1.25, 0.12], [-1.4, 1.32, 0]].forEach((p, i) => put(g, 'Cloud (condensation)', S(0.24 - i * 0.012, 20, 14), mat(0xf4f8ff, { roughness: 1 }), p, { nl: i > 0, info: 'Condensation: water vapor cools and turns into tiny droplets.' }));
  [0.4, 0.85, 1.35].forEach((x, i) => put(g, 'Evaporation', CONE(0.07, 0.3, 8), glow(0xbfe3ff), [x, 0.0 + i * 0.05, 0.3], { nl: i > 0, info: 'Evaporation: the Sun turns liquid water into water vapor.' }));
  tube(g, 'Water vapor transport (wind)', [[1.0, 0.45, 0.35], [0.3, 1.0, 0.35], [-0.5, 1.3, 0.35]], 0.018, glow(0xbfe3ff), { info: 'Wind carries water vapor over the land.' });
  put(g, 'Wind arrow head', CONE(0.06, 0.16, 8), glow(0xbfe3ff), [-0.5, 1.3, 0.35], { rot: [0, 0, PI / 2 + 0.3], nl: true, fixed: true });
  [[-0.5, 0.2], [-0.95, -0.2]].forEach((p, i) => put(g, 'Infiltration', CONE(0.06, 0.2, 8), glow(0x8fd0ff), [p[0], -0.62, p[1]], { rot: [PI, 0, 0], nl: i > 0, info: 'Infiltration: rain soaks down into the ground.' }));
  for (let k = 0; k < 14; k++) {
    const d = put(g, 'Precipitation (rain)', C(0.012, 0.012, 0.14, 6), mat(0x4fa8ff), [-1.4 + rand() * 0.9, -0.3 + rand() * 1.4, (rand() - 0.5) * 0.4], { fixed: true, nl: k > 0, info: 'Precipitation: water falls as rain, snow or hail.' });
    drops.push(d);
  }
  ups.push((t, dt) => drops.forEach(d => { d.position.y -= dt * 0.8; if (d.position.y < -0.35) d.position.y = 1.15; }));
  return { group: g, update: (t, dt) => ups.forEach(f => f(t, dt || 0.016)) };
}

function oceanRelief() {
  const g = new THREE.Group(), W = 4.4, D = 2.4;
  const pts = [[0, 0.35], [0.1, 0.3], [0.16, -0.1], [0.3, -0.2], [0.4, -0.9], [0.48, -1.1], [0.55, -0.9], [0.6, -0.6], [0.65, -0.9], [0.72, -1.1], [0.8, -1.1], [0.84, -1.9], [0.88, -1.2], [0.92, -0.2], [0.96, 0.15], [1, -0.4]];
  const sm = (t) => t * t * (3 - 2 * t);
  const prof = (u) => { for (let i = 0; i < pts.length - 1; i++) if (u <= pts[i + 1][0]) { const t = (u - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * sm(t); } return pts[pts.length - 1][1]; };
  const bumps = [[1.14, 0.4, 0.75, 0.2], [0.8, -0.5, 0.55, 0.16], [1.3, -0.45, 0.5, 0.14]];
  const height = (x, z) => { let y = prof((x + W / 2) / W) + 0.05 * (noise2(x * 3, z * 3) - 0.5); bumps.forEach(b => { y += b[2] * Math.exp(-((x - b[0]) ** 2 + (z - b[1]) ** 2) / (2 * b[3] * b[3])); }); return y; };
  const geo = new THREE.PlaneGeometry(W, D, 160, 60); geo.rotateX(-PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = height(pos.getX(i), pos.getZ(i)); pos.setY(i, y);
    let c;
    if (y >= 0.2) c = [0.5, 0.42, 0.32]; else if (y >= 0.0) c = [0.32, 0.56, 0.26];
    else { const t = Math.pow(Math.min(1, -y / 1.9), 0.6); c = [lerp(0.8, 0.03, t), lerp(0.8, 0.08, t), lerp(0.55, 0.3, t)]; }
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  put(g, 'Land and sea floor', geo, mat(0xffffff, { vertexColors: true, roughness: 0.9 }), [0, 0, 0], { fixed: true, nl: true, info: 'Cross-section of land and the ocean floor.' });
  put(g, 'Ocean water', B(W, 2.1, D), ghost(0x2a7fe0, 0.16), [0, -1.05, 0], { fixed: true, nl: true });
  const marks = [
    ['Continental shelf', 0.22, 0, 'Gently sloping, shallow edge of a continent (to about 200 m). Rich in life.'],
    ['Continental slope', 0.35, 0, 'Steep drop from the shelf toward the deep ocean.'],
    ['Abyssal plain', 0.46, 0, 'Flat deep-sea floor, 3,000-6,000 m deep, covered in fine mud.'],
    ['Mid-ocean ridge', 0.6, 0, 'Underwater mountain chain where new crust forms.'],
    ['Seamount (underwater volcano)', 0.76, 0.4, 'Extinct underwater volcano rising from the sea floor.'],
    ['Ocean trench', 0.84, 0, 'Deepest part of the ocean, where one plate sinks under another. Mariana Trench: about 11,000 m.'],
    ['Volcanic island arc', 0.96, 0, 'Chain of volcanic islands above a trench.']
  ];
  marks.forEach(m => { const x = m[1] * W - W / 2, z = m[2] * 1; put(g, m[0], S(0.07), glow(0xffe36a), [x, height(x, z) + 0.14, z], { fixed: true, info: m[3] }); });
  const sub = new THREE.Group(); sub.position.set(-0.4, -0.55, 0.75); sub.scale.setScalar(1.1); g.add(sub);
  const hull = mat(0xf0b030, { metalness: 0.4, roughness: 0.4 });
  put(sub, 'Submarine hull', new THREE.CapsuleGeometry(0.12, 0.5, 6, 14), hull, [0, 0, 0], { rot: [0, 0, PI / 2], info: 'Pressure hull; ballast tanks let it dive and surface.' });
  put(sub, 'Conning tower', C(0.05, 0.06, 0.16, 12), hull, [0.05, 0.16, 0]);
  tube(sub, 'Periscope', [[0.05, 0.22, 0], [0.05, 0.36, 0], [0.12, 0.36, 0]], 0.012, mat(0x555d66), { info: 'Lets the crew see above the surface.' });
  put(sub, 'Propeller', B(0.02, 0.2, 0.02), mat(0x555d66), [-0.43, 0, 0]);
  put(sub, 'Tail fin', B(0.1, 0.14, 0.02), hull, [-0.36, 0.08, 0]);
  return { group: g };
}

function waveLandforms() {
  const g = new THREE.Group(), rock = mat(0x8a7a66, { roughness: 0.95 }), sand = mat(0xe6d3a0, { roughness: 1 });
  put(g, 'Coastal land', B(4.4, 0.5, 1.0), mat(0x5f8f4a), [0, -0.2, -1.0], { fixed: true, nl: true });
  put(g, 'Headland (cliff)', B(1.5, 1.0, 0.9), rock, [-1.4, 0.05, -0.55], { info: 'Hard rock jutting into the sea; waves focus their energy on it.' });
  put(g, 'Wave-cut notch', B(1.5, 0.12, 0.08), mat(0x4a3f33), [-1.4, -0.28, -0.08], { info: 'Waves undercut the base of the cliff, cutting a notch.' });
  put(g, 'Sea cave', S(0.24), mat(0x16120f), [-1.8, -0.08, -0.1], { s: [1, 1.1, 0.2], info: 'Waves hollow out weak rock along cracks to make a cave.' });
  put(g, 'Wave-cut platform', B(1.6, 0.05, 0.7), mat(0x9a8c78), [-1.4, -0.4, 0.28], { info: 'Flat rock shelf left behind as the cliff retreats.' });
  put(g, 'Arch pillar (left)', B(0.28, 0.85, 0.5), rock, [0.15, 0.0, -0.35], { nl: true });
  put(g, 'Arch pillar (right)', B(0.28, 0.85, 0.5), rock, [0.95, 0.0, -0.35], { nl: true });
  put(g, 'Sea arch', B(1.1, 0.22, 0.5), rock, [0.55, 0.4, -0.35], { info: 'A cave worn right through a headland. The roof will collapse one day.' });
  put(g, 'Sea stack', C(0.2, 0.28, 1.0, 12), rock, [1.8, 0.05, 0.1], { info: 'Pillar of rock left when an arch collapses.' });
  put(g, 'Sea stump', C(0.18, 0.24, 0.35, 12), rock, [2.15, -0.27, 0.55], { info: 'Stack worn down further by waves.' });
  put(g, 'Beach', B(0.65, 0.1, 0.55), sand, [-0.33, -0.4, -0.25], { info: 'Sand deposited by waves in sheltered bays.' });
  put(g, 'Sand spit', B(1.3, 0.06, 0.2), sand, [0.2, -0.4, 0.8], { info: 'Long ridge of sand built out by longshore drift.' });
  [-0.7, 0.2, 1.1].forEach((x, i) => put(g, 'Wave direction', CONE(0.07, 0.3, 8), glow(0xffffff), [x, -0.38, 1.25], { rot: [-PI / 2, 0, 0], fixed: true, nl: i > 0, info: 'Direction the waves travel.' }));
  const geo = new THREE.PlaneGeometry(4.4, 2.6, 60, 36); geo.rotateX(-PI / 2);
  const sea = put(g, 'Sea (waves)', geo, mat(0x1f8fd8, { transparent: true, opacity: 0.8, roughness: 0.2 }), [0, -0.42, 0.2], { fixed: true, nl: true, info: 'Waves wear away the coast by hydraulic action and abrasion.' });
  const p = geo.attributes.position;
  return { group: g, update: (t) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.035 * Math.sin(x * 3 - t * 2) + 0.025 * Math.sin(z * 4 - t * 1.5)); } p.needsUpdate = true; geo.computeVertexNormals(); } };
}

// ===================================== HERITAGE =====================================
function dioramaBase(g, radius) { put(g, 'Base platform', C(radius, radius + 0.1, 0.12, 48), mat(0x3a4656, { roughness: 0.8 }), [0, -0.06, 0], { fixed: true, nl: true }); }
function monumentGroup(g, i, n, r) { const a = (i / n) * PI * 2 - PI / 2, m = new THREE.Group(); m.position.set(r * Math.cos(a), 0, r * Math.sin(a) * 0.9); m.rotation.y = -a + PI / 2 + PI; g.add(m); return m; }

function sevenWonders() {
  const g = new THREE.Group(); dioramaBase(g, 2.7);
  const N = 7, R = 1.65;
  // 1. Great Wall of China
  let m = monumentGroup(g, 0, N, R);
  put(m, 'Great Wall: hill', S(0.7), mat(0x6b8f3a), [0, 0, 0], { s: [1.2, 0.4, 0.9], nl: true });
  for (let k = 0; k < 6; k++) put(m, 'Great Wall of China (wall)', B(0.3, 0.1, 0.07), mat(0xb8a58a), [-0.62 + k * 0.25, 0.26 + 0.07 * Math.sin(k * 1.3), 0], { rot: [0, 0, 0.12 * Math.sin(k * 1.3)], nl: k > 0, info: 'Great Wall of China: about 21,000 km of walls built over many centuries.' });
  [0, 2, 4].forEach(k => put(m, 'Great Wall watchtower', B(0.1, 0.17, 0.1), mat(0xa8957a), [-0.62 + k * 0.25, 0.38 + 0.07 * Math.sin(k * 1.3), 0], { nl: true }));
  // 2. Petra
  m = monumentGroup(g, 1, N, R);
  put(m, 'Petra: rock cliff', B(1.0, 1.15, 0.3), mat(0xb87a5a, { roughness: 1 }), [0, 0.57, -0.2], { nl: true });
  put(m, 'Petra (Al-Khazneh, the Treasury)', B(0.7, 0.9, 0.2), mat(0xd9906e), [0, 0.45, 0], { info: 'Petra, Jordan: city carved into rose-red rock by the Nabataeans.' });
  [-0.27, -0.09, 0.09, 0.27].forEach(x => put(m, 'Petra column', C(0.04, 0.04, 0.35, 10), mat(0xe8b090), [x, 0.2, 0.12], { nl: true }));
  put(m, 'Petra tholos (upper tomb)', C(0.15, 0.15, 0.3, 16), mat(0xe0a07e), [0, 1.0, 0.04], { nl: true });
  put(m, 'Petra roof', CONE(0.17, 0.15, 16), mat(0xe0a07e), [0, 1.24, 0.04], { nl: true });
  put(m, 'Petra doorway', B(0.16, 0.25, 0.05), mat(0x2a1a14), [0, 0.13, 0.11], { nl: true });
  // 3. Christ the Redeemer
  m = monumentGroup(g, 2, N, R);
  put(m, 'Corcovado mountain', CONE(0.55, 0.7, 8), mat(0x5a7f4a), [0, 0.35, 0], { nl: true });
  put(m, 'Christ the Redeemer (pedestal)', B(0.18, 0.22, 0.18), mat(0xf2efe8), [0, 0.8, 0], { info: 'Rio de Janeiro, Brazil: 30 m statue (38 m with pedestal) finished in 1931.' });
  put(m, 'Christ the Redeemer (body)', C(0.04, 0.075, 0.4, 10), mat(0xf2efe8), [0, 1.1, 0]);
  put(m, 'Christ the Redeemer (arms)', B(0.52, 0.05, 0.05), mat(0xf2efe8), [0, 1.24, 0], { nl: true });
  put(m, 'Christ the Redeemer (head)', S(0.045), mat(0xf2efe8), [0, 1.36, 0], { nl: true });
  // 4. Machu Picchu
  m = monumentGroup(g, 3, N, R);
  put(m, 'Huayna Picchu peak', CONE(0.3, 0.9, 6), mat(0x3f6a3a), [0, 0.45, -0.35], { nl: true });
  [0.6, 0.5, 0.4, 0.3].forEach((r, k) => put(m, 'Machu Picchu terrace', C(r, r + 0.02, 0.1, 20), mat(k % 2 ? 0x6aa045 : 0x7fb050), [0, 0.05 + k * 0.1, 0], { nl: k > 0, info: 'Machu Picchu, Peru: 15th-century Inca citadel high in the Andes.' }));
  [[-0.1, 0.1], [0.12, 0.05], [0, -0.1]].forEach(p => put(m, 'Inca stone house', B(0.14, 0.09, 0.1), mat(0xa8a496), [p[0], 0.46, p[1]], { nl: true }));
  // 5. Chichen Itza
  m = monumentGroup(g, 4, N, R);
  for (let k = 0; k < 9; k++) put(m, 'Chichen Itza (El Castillo pyramid)', B(0.9 - 0.09 * k, 0.09, 0.9 - 0.09 * k), mat(0xc9b88a), [0, 0.045 + 0.09 * k, 0], { nl: k > 0, info: 'Chichen Itza, Mexico: Maya pyramid with 91 steps on each side (365 with the top platform).' });
  put(m, 'Temple of Kukulkan', B(0.3, 0.16, 0.3), mat(0xb8a778), [0, 0.89, 0], { nl: true });
  // 6. Colosseum
  m = monumentGroup(g, 5, N, R);
  put(m, 'Colosseum (outer wall)', new THREE.CylinderGeometry(0.62, 0.62, 0.55, 48, 1, true, 0, 5.4), mat(0xd8c7a0, { side: THREE.DoubleSide }), [0, 0.275, 0], { s: [1.15, 1, 1], info: 'Rome, Italy: amphitheatre opened in AD 80; seated about 50,000 people.' });
  put(m, 'Colosseum (seating)', new THREE.CylinderGeometry(0.46, 0.58, 0.36, 48, 1, true, 0, 5.4), mat(0xc2b088, { side: THREE.DoubleSide }), [0, 0.18, 0], { s: [1.15, 1, 1], nl: true });
  put(m, 'Colosseum (arena floor)', C(0.4, 0.4, 0.02, 32), mat(0xd9c48a), [0, 0.01, 0], { s: [1.15, 1, 1], nl: true });
  for (let t = 0; t < 3; t++) for (let k = 0; k < 16; k++) { const th = (k / 15) * 5.3; put(m, 'Colosseum arch', B(0.05, 0.1, 0.02), mat(0x3a3026), [0.628 * 1.15 * Math.sin(th), 0.1 + t * 0.17, 0.628 * Math.cos(th)], { rot: [0, th, 0], nl: true, fixed: true }); }
  // 7. Taj Mahal
  m = monumentGroup(g, 6, N, R);
  const white = mat(0xf7f3ea, { roughness: 0.5 });
  put(m, 'Taj Mahal (platform)', B(1.0, 0.1, 1.0), white, [0, 0.05, 0], { nl: true });
  put(m, 'Taj Mahal (main mausoleum)', B(0.5, 0.35, 0.5), white, [0, 0.275, 0], { info: 'Agra, India: white marble mausoleum built by Shah Jahan (1632-1653).' });
  put(m, 'Taj Mahal (central dome)', new THREE.SphereGeometry(0.22, 28, 18, 0, PI * 2, 0, PI / 2), white, [0, 0.45, 0], { s: [1, 1.25, 1], info: 'The famous onion-shaped dome, 35 m high.' });
  put(m, 'Taj Mahal (finial)', C(0.01, 0.01, 0.16, 8), mat(0xe0b030, { metalness: 0.8 }), [0, 0.8, 0], { nl: true });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c, k) => {
    put(m, 'Taj Mahal (chhatri dome)', new THREE.SphereGeometry(0.07, 14, 10, 0, PI * 2, 0, PI / 2), white, [c[0] * 0.2, 0.45, c[1] * 0.2], { nl: true });
    put(m, 'Taj Mahal (minaret)', C(0.04, 0.045, 0.62, 12), white, [c[0] * 0.46, 0.41, c[1] * 0.46], { nl: k > 0, info: 'Four minarets frame the tomb.' });
  });
  put(m, 'Taj Mahal (arched doorway)', B(0.14, 0.22, 0.02), mat(0x3a4a5a), [0, 0.25, 0.26], { nl: true });
  put(m, 'Taj Mahal (reflecting pool)', B(0.2, 0.012, 0.5), ghost(0x4aa8e0, 0.7), [0, 0.006, 0.78], { nl: true });
  return { group: g };
}

function famousTemples() {
  const g = new THREE.Group(); dioramaBase(g, 2.7);
  const N = 7, R = 1.65, gold = mat(0xe0b030, { metalness: 0.8, roughness: 0.3 });
  // 1. Angkor Wat
  let m = monumentGroup(g, 0, N, R); const sand = mat(0xb59a72);
  [[1.0, 0.1, 0.05], [0.78, 0.1, 0.15], [0.56, 0.12, 0.26]].forEach((t, k) => put(m, 'Angkor Wat (terrace ' + (k + 1) + ')', B(t[0], t[1], t[0]), sand, [0, t[2], 0], { nl: k > 0, info: 'Cambodia: largest religious monument in the world, built by Suryavarman II in the 12th century.' }));
  put(m, 'Angkor Wat (central tower)', C(0.1, 0.12, 0.25, 8), sand, [0, 0.45, 0], { info: 'Central tower represents Mount Meru, home of the Hindu gods.' });
  put(m, 'Angkor Wat (tower, upper)', C(0.07, 0.1, 0.2, 8), sand, [0, 0.67, 0], { nl: true });
  put(m, 'Angkor Wat (tower spire)', CONE(0.06, 0.25, 8), sand, [0, 0.9, 0], { nl: true });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => { put(m, 'Angkor Wat (corner tower)', C(0.05, 0.06, 0.2, 8), sand, [c[0] * 0.2, 0.42, c[1] * 0.2], { nl: true }); put(m, 'Angkor Wat (corner spire)', CONE(0.04, 0.15, 8), sand, [c[0] * 0.2, 0.6, c[1] * 0.2], { nl: true }); });
  // 2. Borobudur
  m = monumentGroup(g, 1, N, R); const stone = mat(0x8a8780);
  for (let k = 0; k < 5; k++) put(m, 'Borobudur (square terrace ' + (k + 1) + ')', B(1.0 - 0.14 * k, 0.1, 1.0 - 0.14 * k), stone, [0, 0.05 + k * 0.1, 0], { nl: k > 0, info: 'Java, Indonesia: 9th-century Buddhist temple, a mandala in stone with 504 Buddha statues.' });
  [[0.3, 0.55, 8, 0.27], [0.22, 0.63, 5, 0.18], [0.14, 0.71, 1, 0]].forEach((t, k) => {
    put(m, 'Borobudur (round terrace)', C(t[0], t[0] + 0.02, 0.08, 24), stone, [0, t[1], 0], { nl: k > 0 });
    for (let s = 0; s < t[2]; s++) { const a = (s / t[2]) * PI * 2; put(m, 'Borobudur (stupa)', new THREE.SphereGeometry(k === 2 ? 0.1 : 0.04, 14, 10, 0, PI * 2, 0, PI / 2), mat(0x9a968c), [t[3] * Math.cos(a), t[1] + 0.04, t[3] * Math.sin(a)], { nl: s > 0 || k > 0, info: 'Bell-shaped stupa; the central stupa is the largest.' }); }
  });
  // 3. Parthenon
  m = monumentGroup(g, 2, N, R); const marble = mat(0xeee6d8);
  put(m, 'Parthenon (steps)', B(1.0, 0.06, 0.6), marble, [0, 0.03, 0], { nl: true });
  put(m, 'Parthenon (stylobate)', B(0.92, 0.06, 0.52), marble, [0, 0.09, 0], { nl: true });
  for (let k = 0; k < 8; k++) { const x = -0.4 + k * (0.8 / 7); [-0.22, 0.22].forEach(z => put(m, 'Parthenon (Doric column)', C(0.025, 0.03, 0.4, 10), marble, [x, 0.32, z], { nl: true, info: 'Athens, Greece: temple of Athena built 447-432 BC.' })); }
  [-0.4, 0.4].forEach(x => [-0.07, 0.07].forEach(z => put(m, 'Parthenon (side column)', C(0.025, 0.03, 0.4, 10), marble, [x, 0.32, z], { nl: true })));
  put(m, 'Parthenon (entablature)', B(0.9, 0.06, 0.5), marble, [0, 0.55, 0], { nl: true });
  put(m, 'Parthenon (roof)', CONE(0.42, 0.26, 4), marble, [0, 0.71, 0], { rot: [0, PI / 4, 0], s: [1.2, 1, 0.75], info: 'Classic Greek temple with Doric columns.' });
  // 4. Golden Temple
  m = monumentGroup(g, 3, N, R);
  put(m, 'Golden Temple (Amrit Sarovar pool)', B(1.2, 0.03, 1.2), ghost(0x4aa8e0, 0.8), [0, 0.015, 0], { nl: true, info: 'The sacred pool surrounding the temple.' });
  put(m, 'Golden Temple (causeway)', B(0.12, 0.04, 0.45), mat(0xf2efe8), [0, 0.03, 0.38], { nl: true });
  put(m, 'Golden Temple (base)', B(0.42, 0.12, 0.42), mat(0xf2efe8), [0, 0.09, 0], { nl: true });
  put(m, 'Golden Temple (Harmandir Sahib)', B(0.36, 0.2, 0.36), mat(0xf2efe8), [0, 0.25, 0], { info: 'Amritsar, India: holiest shrine of Sikhism, gilded in gold.' });
  put(m, 'Golden Temple (gold upper storey)', B(0.3, 0.16, 0.3), gold, [0, 0.43, 0], { nl: true });
  put(m, 'Golden Temple (gold dome)', new THREE.SphereGeometry(0.15, 24, 16, 0, PI * 2, 0, PI / 2), gold, [0, 0.51, 0], { s: [1, 1.1, 1], nl: true });
  put(m, 'Golden Temple (finial)', C(0.01, 0.01, 0.14, 8), gold, [0, 0.76, 0], { nl: true });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => put(m, 'Golden Temple (chhatri)', new THREE.SphereGeometry(0.04, 12, 8, 0, PI * 2, 0, PI / 2), gold, [c[0] * 0.15, 0.43, c[1] * 0.15], { nl: true }));
  // 5. Meenakshi gopuram
  m = monumentGroup(g, 4, N, R);
  for (let k = 0; k < 7; k++) put(m, 'Gopuram (tier ' + (k + 1) + ')', B(0.9 - 0.1 * k, 0.12, 0.45 - 0.04 * k), mat(k % 2 ? 0xe8c9a0 : 0xd9724a), [0, 0.06 + 0.13 * k, 0], { nl: k > 0, info: 'Meenakshi Temple, Madurai, India: towering gateways (gopurams) covered in colourful sculptures.' });
  put(m, 'Gopuram (barrel roof)', S(0.3), mat(0xc96a40), [0, 1.0, 0], { s: [0.9, 0.5, 0.4], nl: true });
  [-0.22, 0, 0.22].forEach(x => put(m, 'Gopuram (kalasam finial)', C(0.015, 0.02, 0.12, 8), gold, [x, 1.14, 0], { nl: true, info: 'Golden pots crowning the tower.' }));
  // 6. Lotus Temple
  m = monumentGroup(g, 5, N, R);
  put(m, 'Lotus Temple (pool)', C(0.7, 0.7, 0.03, 40), ghost(0x4aa8e0, 0.8), [0, 0.015, 0], { nl: true });
  put(m, 'Lotus Temple (platform)', C(0.42, 0.45, 0.08, 36), mat(0xe8e4da), [0, 0.06, 0], { nl: true });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2; put(m, 'Lotus Temple (outer petal)', S(0.3), mat(0xf8f5ee, { roughness: 0.4 }), [0.28 * Math.cos(a), 0.45, 0.28 * Math.sin(a)], { rot: [0, -a, 0.3], s: [0.45, 1.3, 0.28], nl: k > 0, info: 'New Delhi, India: Bahai House of Worship (1986) shaped like a lotus flower with 27 marble petals.' }); }
  for (let k = 0; k < 9; k++) { const a = ((k + 0.5) / 9) * PI * 2; put(m, 'Lotus Temple (inner petal)', S(0.24), mat(0xfffdf8, { roughness: 0.4 }), [0.14 * Math.cos(a), 0.48, 0.14 * Math.sin(a)], { rot: [0, -a, 0.15], s: [0.4, 1.4, 0.25], nl: true }); }
  // 7. Konark Sun Temple
  m = monumentGroup(g, 6, N, R); const red = mat(0xb5683a);
  put(m, 'Konark (platform)', B(1.0, 0.25, 0.6), red, [0, 0.125, 0], { info: 'Odisha, India: 13th-century temple built as a giant chariot of the Sun god with 24 carved wheels.' });
  for (let k = 0; k < 6; k++) { put(m, 'Konark (chariot wheel)', TOR(0.1, 0.015, PI * 2, 24), mat(0x8a4a28), [-0.4 + k * 0.16, 0.14, 0.31], { nl: k > 0, info: 'Each wheel works as a sundial.' }); put(m, 'Konark (wheel hub)', S(0.03), mat(0x8a4a28), [-0.4 + k * 0.16, 0.14, 0.31], { nl: true }); }
  put(m, 'Konark (sanctum ruin)', B(0.25, 0.5, 0.25), red, [-0.25, 0.5, 0], { nl: true });
  [0, 1, 2, 3].forEach(k => put(m, 'Konark (Jagamohana porch)', B(0.4 - k * 0.07, 0.1, 0.4 - k * 0.07), red, [0.25, 0.3 + k * 0.1, 0], { nl: k > 0 }));
  return { group: g };
}

// ===================================== LIBRARY REGISTRY =====================================
export const MODEL_LIBRARY = [
  { id: 'skeleton', num: 1, name: 'Human Skeleton System', cat: 'Human body', icon: '🦴', desc: 'Realistic adult skeleton: skull, spine, ribs, limbs, hands and feet. Hover over any bone to read its name; Explode pulls the bones apart.', build: buildSkeleton },
  { id: 'heart', num: 34, name: 'Human Heart', cat: 'Human body', icon: '🫀', desc: 'Beating heart with four chambers, valves, great vessels and coronary arteries. Hover to identify each part.', build: buildHeart },
  { id: 'eye', num: 35, name: 'Human Eye (cross-section)', cat: 'Human body', icon: '👁️', desc: 'Cut-away eyeball: cornea, iris, lens, retina, optic nerve and eye muscles.', build: buildEye },
  { id: 'organs', num: 2, name: 'Human Organs', cat: 'Human body', icon: '🫀', desc: 'Realistic organs inside a body outline: brain, heart, lungs, liver, stomach, intestines, kidneys, bladder and more. Hover over any organ to read its name.', build: buildOrgans },
  { id: 'digestive', num: 3, name: 'Digestive System', cat: 'Human body', icon: '🍽️', desc: 'Mouth and salivary glands, esophagus, stomach, liver, gallbladder, pancreas, small and large intestine to the anus. Hover to identify each part.', build: buildDigestive },
  { id: 'circulatory', num: 4, name: 'Circulatory System', cat: 'Human body', icon: '❤️', desc: 'Heart with the main arteries (red) and veins (blue) running to the head, arms and legs. Hover over a vessel to see what it supplies.', build: buildCirculatory },
  { id: 'respiratory', num: 5, name: 'Respiratory System', cat: 'Human body', icon: '🌬️', desc: 'Nose, throat, larynx, trachea, bronchi, lobes of both lungs and diaphragm, plus a magnified alveolus with its blood capillaries.', build: buildRespiratory },
  { id: 'skull', num: 6, name: 'Human Skull', cat: 'Human body', icon: '💀', desc: 'Realistic human skull with sutures, orbits, jaw and teeth. Hover to see each bone and tooth group.', build: buildSkull },
  { id: 'lungs', num: 7, name: 'Lungs', cat: 'Human body', icon: '🫁', desc: 'Lung lobes with fissures, trachea with cartilage rings, bronchial tree and diaphragm. Hover over a part for its name.', build: buildLungs },
  { id: 'brain', num: 8, name: 'Human Brain', cat: 'Human body', icon: '🧠', desc: 'Cerebral cortex with folds: frontal, parietal, temporal and occipital lobes, corpus callosum, cerebellum and brainstem.', build: buildBrain },
  { id: 'male', num: 15, name: 'Male Reproductive System', cat: 'Human body', icon: '♂️', desc: 'Testes, epididymis, vas deferens, seminal vesicles, prostate and urethra (schematic).', build: maleRepro },
  { id: 'female', num: 16, name: 'Female Reproductive System', cat: 'Human body', icon: '♀️', desc: 'Uterus with its lining, cervix, vagina, fallopian tubes with fimbriae, ovaries with follicles and ligaments.', build: buildFemale },
  { id: 'celltypes', num: 9, name: 'All Types of Cells', cat: 'Cells', icon: '🔬', desc: 'Nine cell types: red and white blood cells, platelet, neuron, muscle, epithelial, bacterium, fat and plant guard cells.', build: cellTypes },
  { id: 'animalcell', num: 12, name: 'Animal Cell', cat: 'Cells', icon: '🧫', desc: 'Nucleus, mitochondria, ER, Golgi, lysosomes, ribosomes and centrioles inside the cell membrane.', build: animalCell },
  { id: 'plantcell', num: 13, name: 'Plant Cell', cat: 'Cells', icon: '🌿', desc: 'Cell wall, large central vacuole, chloroplasts and other organelles.', build: plantCell },
  { id: 'sperm', num: 17, name: 'Sperm Cell', cat: 'Cells', icon: '🧬', desc: 'Head with acrosome and nucleus, midpiece with mitochondria, and a swimming tail.', build: spermCell },
  { id: 'ovum', num: 18, name: 'Ovum (Egg Cell)', cat: 'Cells', icon: '🥚', desc: 'Zona pellucida, corona radiata, cytoplasm, nucleus and polar body.', build: ovumCell },
  { id: 'pendulum', num: 10, name: 'Simple Pendulum', cat: 'Physics & tools', icon: '⏱️', desc: 'A bob on a string swings about a pivot. Period T = 2π√(L/g) does not depend on the mass.', build: pendulum },
  { id: 'microscope', num: 11, name: 'Compound Microscope', cat: 'Physics & tools', icon: '🔭', desc: 'Eyepiece, objectives, stage, condenser, light source and focus knobs.', build: microscope },
  { id: 'atom', num: 14, name: 'Structure of an Atom', cat: 'Physics & tools', icon: '⚛️', desc: 'Carbon atom: 6 protons + 6 neutrons in the nucleus, 6 electrons orbiting in two shells.', build: atom },
  { id: 'sun', num: 21, name: 'The Sun', cat: 'Space', icon: '☀️', desc: 'Our star: a ball of hot plasma. Photosphere, chromosphere, corona and prominences.', build: sun },
  { id: 'mercury', num: 22, name: 'Mercury', cat: 'Space', icon: '☿️', desc: 'Smallest planet, closest to the Sun.', build: mercury },
  { id: 'venus', num: 23, name: 'Venus', cat: 'Space', icon: '♀️', desc: 'Hottest planet, wrapped in thick clouds.', build: venus },
  { id: 'earth', num: 19, name: 'Earth', cat: 'Space', icon: '🌍', desc: 'Rotating Earth with clouds, atmosphere, Moon, axis tilt and the main latitude circles.', build: earth },
  { id: 'mars', num: 24, name: 'Mars', cat: 'Space', icon: '🔴', desc: 'The Red Planet with its two small moons.', build: mars },
  { id: 'jupiter', num: 25, name: 'Jupiter', cat: 'Space', icon: '🪐', desc: 'Giant planet with the Great Red Spot and four large moons.', build: jupiter },
  { id: 'saturn', num: 26, name: 'Saturn', cat: 'Space', icon: '🪐', desc: 'Ringed planet with its moon Titan.', build: saturn },
  { id: 'uranus', num: 27, name: 'Uranus', cat: 'Space', icon: '🔵', desc: 'Ice giant tipped on its side, with faint rings.', build: uranus },
  { id: 'neptune', num: 28, name: 'Neptune', cat: 'Space', icon: '🔷', desc: 'Windy deep-blue ice giant with the moon Triton.', build: neptune },
  { id: 'insideearth', num: 33, name: 'Inside the Earth', cat: 'Earth science', icon: '🌋', desc: 'Cut-away of the crust, mantle, outer core and inner core. Hold a part to read its facts.', build: insideEarth },
  { id: 'watercycle', num: 20, name: 'Water Cycle', cat: 'Earth science', icon: '🌧️', desc: 'Evaporation, condensation, precipitation, runoff, infiltration and collection.', build: waterCycle },
  { id: 'oceanrelief', num: 29, name: 'Ocean Relief & Submarine', cat: 'Earth science', icon: '🌊', desc: 'Cross-section of the ocean floor: continental shelf, slope, rise, abyssal plain, mid-ocean ridge, seamount, trench and volcanic islands, plus a submarine.', build: buildOcean },
  { id: 'waves', num: 30, name: 'Landforms Made by Waves', cat: 'Earth science', icon: '🏖️', desc: 'Coast shaped by waves: headland, notch, sea cave, wave-cut platform, arch, stack, stump, beach and sand spit.', build: buildCoast },
  { id: 'wonders', num: 31, name: '7 Wonders of the World', cat: 'Heritage', icon: '🏛️', desc: 'New 7 Wonders: Great Wall, Petra, Christ the Redeemer, Machu Picchu, Chichen Itza, Colosseum and Taj Mahal.', build: sevenWonders },
  { id: 'temples', num: 32, name: 'Famous Temples', cat: 'Heritage', icon: '🛕', desc: 'Angkor Wat, Borobudur, Parthenon, Golden Temple, Meenakshi gopuram, Lotus Temple and Konark Sun Temple.', build: famousTemples },
  { id: 'acgen', num: 36, name: 'AC Generator', cat: 'Physics & tools', icon: '⚡', desc: 'Rotating coil in a magnetic field with slip rings, brushes and a lamp. Hover over any part; the coil turns.', build: buildAcGenerator },
  { id: 'dcmotor', num: 37, name: 'DC Electric Motor', cat: 'Physics & tools', icon: '🔌', desc: "Current-carrying coil, split-ring commutator, brushes, battery and force arrows (Fleming's left-hand rule).", build: buildDcMotor },
  { id: 'optics', num: 38, name: 'Optical Ray Tracing Bench', cat: 'Physics & tools', icon: '🔍', desc: 'Convex lens on an optical bench with principal rays, focal points, real image on a screen, and a prism that splits white light.', build: buildOptics },
  { id: 'atomexp', num: 39, name: "Rutherford's Gold Foil & Bohr Model", cat: 'Physics & tools', icon: '⚛️', desc: 'Alpha-particle scattering from gold foil, and the Bohr model of sodium with orbiting electrons and a photon.', build: buildAtomExperiment },
  { id: 'vsepr', num: 40, name: 'VSEPR Molecular Shapes', cat: 'Chemistry', icon: '🧪', desc: 'Twelve molecules from linear to octahedral, with bonds, lone pairs, bond angles and AXE notation.', build: buildVsepr },
  { id: 'lattice', num: 41, name: 'Crystal Lattices & Carbon Allotropes', cat: 'Chemistry', icon: '💎', desc: 'NaCl, copper (FCC), diamond, graphite, C60 fullerene and a carbon nanotube.', build: buildLattice },
  { id: 'dna', num: 42, name: 'DNA Double Helix & Replication Fork', cat: 'Cells', icon: '🧬', desc: 'Base pairs, helicase, polymerase, primase, leading strand and Okazaki fragments, ligase.', build: buildDna },
  { id: 'nephron', num: 43, name: 'Nephron & Alveoli', cat: 'Human body', icon: '🫘', desc: 'Kidney nephron (glomerulus to collecting duct) and cut-open alveoli with capillary networks.', build: buildNephron },
  { id: 'tectonic', num: 44, name: 'Plate Boundaries & Fault Lines', cat: 'Earth science', icon: '🌐', desc: 'Divergent, subduction, collision, transform, normal and reverse fault blocks with quake foci.', build: buildTectonic },
  { id: 'interior', num: 45, name: "Earth's Interior & Volcano", cat: 'Earth science', icon: '🌋', desc: 'Layered cut-away Earth with convection currents, plus a volcano cross-section with magma chamber, conduit, lava and ash.', build: buildInterior },
  { id: 'river', num: 46, name: 'River Course & Drainage Basin', cat: 'Earth science', icon: '🏞️', desc: 'Source to delta: V-valley, waterfall, tributaries, meanders, oxbow lake, floodplain, delta and watershed divide.', build: buildRiver },
  { id: 'atmosphere', num: 47, name: 'Atmosphere Layers & Wind Belts', cat: 'Earth science', icon: '🌬️', desc: 'Globe with trade winds, westerlies, polar easterlies, ITCZ and jet streams, beside a layered atmosphere column.', build: buildAtmosphere },
  { id: 'harappa', num: 48, name: 'Harappan Seals', cat: 'Heritage', icon: '🦄', desc: 'Steatite seals (unicorn bull, Pashupati, elephant) with Indus script, and their clay impressions.', build: buildHarappa },
  { id: 'ashoka', num: 49, name: 'Ashokan Pillar & Sanchi Stupa', cat: 'Heritage', icon: '🛕', desc: 'Sarnath lion capital pillar and the Great Stupa with dome, harmika, chhatras, railing and four toranas.', build: buildAshoka },
  { id: 'leaf', num: 50, name: "Photosynthesis in a Leaf", cat: 'Plant biology', icon: '🍃', desc: "Cut-away leaf: cuticle, epidermis, stomata and guard cells, palisade and spongy mesophyll, xylem, phloem and a chloroplast zoom. Animated sunlight, CO₂, O₂, water and sugar.", build: buildLeaf },
  { id: 'mitosis', num: 51, name: "Mitosis & Meiosis Stages", cat: 'Cells', icon: '🔬', desc: "Interphase to telophase of mitosis, then meiosis I (with crossing over) and meiosis II to four gametes. Explode to see each stage.", build: buildMitosis },
  { id: 'states', num: 52, name: "States of Matter & Heating Curve", cat: 'Chemistry', icon: '🧊', desc: "Water as solid, liquid and gas with particle motion, change-of-state arrows and a heating curve.", build: buildStates },
  { id: 'periodic', num: 53, name: "Periodic Table (3D Wall)", cat: 'Chemistry', icon: '🧱', desc: "All 118 elements as a tilted wall coloured by group, block height = relative size. Hold any element for its facts.", build: buildPeriodic },
  { id: 'circuit', num: 54, name: "Series & Parallel Circuits", cat: 'Physics & tools', icon: '💡', desc: "Battery, switch, bulbs, resistor, ammeter and voltmeter with animated current in series and parallel loops.", build: buildCircuit },
  { id: 'moonphases', num: 55, name: "Moon Phases & Eclipses", cat: 'Space', icon: '🌗', desc: "Eight phases around Earth with the view from Earth, plus solar and lunar eclipse geometry with umbra and penumbra.", build: buildMoonPhases }
];
export const MODEL_CATEGORIES = ['Human body', 'Cells', 'Physics & tools', 'Chemistry', 'Plant biology', 'Space', 'Earth science', 'Heritage'];

export function buildLibraryModel(id) {
  const entry = MODEL_LIBRARY.find(e => e.id === id);
  if (!entry) return null;
  const r = entry.build();
  return { group: r.group, update: r.update || null, entry: entry };
}
