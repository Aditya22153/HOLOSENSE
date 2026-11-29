// =====================================================================================
// HOLOSENSE space models, wave 2: Moon phases and eclipses.
// =====================================================================================
import { P, MAT, flat, boxMesh, sphere, cyl, cone, ring, arrow, fit, PI, TAU, add, sub, mul, dot, norm, len, lerp, clamp, smooth, mixc, fbm3, paint, blob, sweep, merge, circlePts, rng } from './kit.js';

const glowM = (c, k, o) => MAT.glowing(c, k, o);
const ss = smooth;
function fitS(parts, size) { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const seen = new Set(); parts.forEach(p => { const a = p.mesh.pos; if (seen.has(a)) return; seen.add(a); for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[i + k]); hi[k] = Math.max(hi[k], a[i + k]); } }); const k = size / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); fit(parts, size); parts.forEach(p => { if (p.flow) p.flow.dist *= k; if (p.vib) p.vib.amp *= k; }); return parts; }

// Moon surface colour: grey with darker maria, lit by a light direction
const moonCol = (c, R, L, amb) => (x, y, z, nx, ny, nz) => {
  const dx = (x - c[0]) / R, dy = (y - c[1]) / R, dz = (z - c[2]) / R, n = fbm3(dx * 2.2 + 7, dy * 2.2, dz * 2.2, 4), mare = ss(0.5, 0.58, n), base = mixc([0.82, 0.8, 0.76], [0.38, 0.38, 0.4], mare * 0.8);
  const l = Math.max(0, dx * L[0] + dy * L[1] + dz * L[2]), k = amb + (1 - amb) * ss(0.0, 0.18, l);
  return [base[0] * k, base[1] * k, base[2] * k];
};
const earthCol = (c, R, L) => (x, y, z) => {
  const dx = (x - c[0]) / R, dy = (y - c[1]) / R, dz = (z - c[2]) / R, n = fbm3(dx * 1.9 + 4, dy * 1.9, dz * 1.9, 5);
  let base = Math.abs(dy) > 0.9 ? [0.95, 0.97, 1] : n > 0.52 ? mixc([0.3, 0.5, 0.2], [0.6, 0.5, 0.3], clamp((n - 0.52) * 5, 0, 1)) : mixc([0.05, 0.15, 0.4], [0.12, 0.35, 0.65], clamp((0.52 - n) * 4, 0, 1));
  const l = L ? dx * L[0] + dy * L[1] + dz * L[2] : 1, k = 0.25 + 0.75 * ss(-0.05, 0.2, l); return [base[0] * k, base[1] * k, base[2] * k];
};
const PH = [
  ['New moon', 'The Moon is between Earth and the Sun, so the side facing us is in shadow and we cannot see it. It rises at about sunrise and sets at about sunset. A solar eclipse can only happen at new moon.'],
  ['Waxing crescent', 'A thin sliver on the right (in the northern hemisphere) is lit. “Waxing” means growing. It rises mid-morning and sets in the evening, so it can be seen in the western sky after sunset.'],
  ['First quarter', 'Half the Moon’s face is lit (the right half), a quarter of the way round its orbit. It rises about noon and sets about midnight, and is high in the sky at sunset.'],
  ['Waxing gibbous', 'More than half is lit and the lit part is still growing. It rises in the afternoon and sets after midnight.'],
  ['Full moon', 'Earth is between the Moon and the Sun, so the whole face we see is lit. It rises at sunset and sets at sunrise. A lunar eclipse can only happen at full moon.'],
  ['Waning gibbous', 'More than half is lit but the lit part is shrinking (“waning”). It rises in the evening and sets in the morning.'],
  ['Third (last) quarter', 'The left half is lit. It rises about midnight and sets about noon, and is high in the sky at sunrise.'],
  ['Waning crescent', 'A thin sliver on the left is lit before the new moon. It rises before dawn and is seen in the eastern sky just before sunrise.']
];
export function moonParts() {
  const parts = [], RO = 2.6, RM = 0.38, RE = 0.8, CY = 0.0;
  const L = [-1, 0, 0]; // direction towards the Sun (the Sun is on the left)
  // --- Sun ---
  const SC = [-6.2, CY, 0];
  parts.push(P('Sun', flat(sphere(SC, 1.5, 36, 24), [1, 0.82, 0.3]), glowM([1, 0.6, 0.1], 1.6), 'The Sun lights half of the Earth and half of the Moon at all times. The Moon shines only by reflecting sunlight. (Sizes and distances are not to scale.)'));
  parts.push(P('Sun: corona glow', flat(sphere(SC, 1.85, 28, 18), [1, 0.7, 0.2]), Object.assign({}, glowM([1, 0.5, 0.1], 1.2), { opacity: 0.18 }), 'The glowing outer atmosphere of the Sun.', { nl: true }));
  const rays = []; for (let i = -2; i <= 2; i++) rays.push(arrow([-4.4, CY + i * 0.95, 0.0], [-3.2, CY + i * 0.95, 0.0], 0.03, 0.14, 0.09));
  parts.push(P('Sunlight rays (parallel)', paint(merge(rays), () => [1, 0.9, 0.3]), glowM([0.8, 0.6, 0.1], 1.4), 'Because the Sun is so far away, its rays reach Earth and the Moon as almost parallel beams. Half of each is always lit.'));
  // --- Earth at centre ---
  const E = [0, CY, 0];
  parts.push(P('Earth (seen from above the North Pole)', paint(sphere(E, RE, 36, 24), earthCol(E, RE, L)), MAT.matte, 'Earth at the centre. In this view we look down on the North Pole. Earth turns anticlockwise once a day, and the Moon orbits anticlockwise once in about 27.3 days (the phase cycle, or synodic month, takes 29.5 days).'));
  parts.push(P('Earth: night side shadow', paint(sphere(E, RE * 1.001, 4, 3), () => [0, 0, 0]), Object.assign({}, MAT.matte, { opacity: 0.0001 }), 'Night side.', { nl: true }));
  // --- orbit ring ---
  parts.push(P('Moon’s orbit', paint(ring(E, [0, 0, 1], RO, 0.012, 100), () => [0.6, 0.7, 0.9]), glowM([0.2, 0.3, 0.5], 1), 'The Moon orbits Earth every 27.3 days at an average distance of about 384,000 km. The orbit is tilted about 5° to Earth’s orbit around the Sun, which is why we do not have an eclipse every month.'));
  // --- eight moons in orbit, lit from the left ---
  PH.forEach((ph, k) => {
    const a = PI + k * PI / 4, c = [RO * Math.cos(a), RO * Math.sin(a), 0];
    parts.push(P('Moon in orbit: ' + ph[0], paint(sphere(c, RM, 28, 18), moonCol(c, RM, L, 0.12)), Object.assign({}, MAT.matte, { rough: 0.95 }), 'Position in orbit: ' + ph[0] + '. Half of the Moon is always lit by the Sun, but from Earth we see different amounts of the lit half. ' + ph[1]));
    // as seen from Earth (disc facing the viewer), phase angle f = k*45deg
    const f = k * PI / 4, s = [Math.sin(f), 0, -Math.cos(f)], R2 = 3.9, cc = [R2 * Math.cos(a), R2 * Math.sin(a), 0];
    parts.push(P('As seen from Earth: ' + ph[0], paint(sphere(cc, 0.46, 28, 18), moonCol(cc, 0.46, s, 0.05)), Object.assign({}, MAT.matte, { rough: 0.95 }), 'What the ' + ph[0].toLowerCase() + ' looks like from Earth in the northern hemisphere. ' + ph[1]));
  });
  // --- terminator and lit/dark halves marks on Earth ---
  parts.push(P('Terminator line (day/night boundary) on Earth', paint(ring(E, [1, 0, 0], RE * 1.012, 0.01, 40), () => [1, 0.5, 0.2]), glowM([0.6, 0.2, 0.05], 1), 'The terminator is the line that separates the lit half from the dark half of a world. Sunrise and sunset happen along it. On the Moon it moves across the surface as the phases change.'));
  // --- eclipses ---
  const EY = -6.3;
  // solar eclipse
  { const S0 = [-5.5, EY, 0], M0 = [-0.9, EY, 0], E0 = [1.0, EY, 0], SR = 0.95, MR = 0.2, ER = 0.55;
    parts.push(P('Solar eclipse: Sun', flat(sphere(S0, SR, 28, 18), [1, 0.82, 0.3]), glowM([1, 0.6, 0.1], 1.5), 'In a solar eclipse the Moon passes directly between the Sun and Earth. (Not to scale: the Sun is 400 times wider than the Moon but also 400 times farther away, so they look the same size in our sky.)'));
    parts.push(P('Solar eclipse: Moon (new moon)', paint(sphere(M0, MR, 22, 14), moonCol(M0, MR, [-1, 0, 0], 0.15)), MAT.matte, 'The Moon at new moon, lined up exactly with the Sun and Earth.'));
    parts.push(P('Solar eclipse: Earth', paint(sphere(E0, ER, 28, 18), earthCol(E0, ER, [-1, 0, 0])), MAT.matte, 'Earth: a small dark spot of shadow falls on it.'));
    const um = sweep([add(M0, [0.2, 0, 0]), [E0[0] - ER * 0.8, EY, 0]], { r: t => lerp(0.2, 0.04, t), seg: 4, around: 20 });
    parts.push(P('Solar eclipse: umbra (total eclipse)', paint(um, () => [0.05, 0.05, 0.08]), Object.assign({}, MAT.matte, { opacity: 0.8 }), 'The umbra is the darkest part of the shadow. Standing inside it you see a total solar eclipse: the Sun is completely covered. It is only about 100-250 km wide on Earth.'));
    const pm = sweep([add(M0, [0.1, 0, 0]), [E0[0] + 0.2, EY, 0]], { r: t => lerp(0.2, 0.7, t), seg: 4, around: 24 });
    parts.push(P('Solar eclipse: penumbra (partial eclipse)', paint(pm, () => [0.3, 0.3, 0.4]), Object.assign({}, MAT.matte, { opacity: 0.2, side: 'double' }), 'The penumbra is the lighter part of the shadow. Inside it only part of the Sun is hidden, so you see a partial solar eclipse.'));
    const sr = []; [-0.7, 0.7].forEach(y => sr.push(cyl([S0[0] + 0.9, EY + y * 0.8, 0], [M0[0] - 0.3, EY + y * 0.3, 0], 0.01, 5))); [-0.7, 0.7].forEach(y => sr.push(cyl([S0[0] + 0.9, EY + y * 0.8, 0], [E0[0] - 0.2, EY + y * 0.62, 0], 0.01, 5)));
    parts.push(P('Solar eclipse: sunlight edges', paint(merge(sr), () => [1, 0.9, 0.4]), glowM([0.8, 0.6, 0.1], 1), 'Light rays from the edges of the Sun are blocked by the Moon.'));
  }
  // lunar eclipse
  { const S0 = [3.8, EY, 0], E0 = [6.8, EY, 0], M0 = [8.9, EY, 0], SR = 0.95, ER = 0.55, MR = 0.2;
    parts.push(P('Lunar eclipse: Sun', flat(sphere(S0, SR, 28, 18), [1, 0.82, 0.3]), glowM([1, 0.6, 0.1], 1.5), 'In a lunar eclipse Earth is between the Sun and the Moon. It can only happen at full moon, when the Moon moves into Earth’s shadow.'));
    parts.push(P('Lunar eclipse: Earth', paint(sphere(E0, ER, 28, 18), earthCol(E0, ER, [-1, 0, 0])), MAT.matte, 'Earth casts a long shadow into space.'));
    parts.push(P('Lunar eclipse: Moon (blood moon)', paint(sphere(M0, MR * 1.2, 22, 14), (x, y, z) => { const b = moonCol(M0, MR * 1.2, [-1, 0, 0], 0.4)(x, y, z); return [b[0] * 0.9 + 0.35, b[1] * 0.4, b[2] * 0.25]; }), MAT.matte, 'During a total lunar eclipse the Moon turns coppery red. Sunlight bent by Earth’s atmosphere (all the sunsets and sunrises at once) still reaches it, but only the red light gets through. It is called a blood moon.'));
    const um = sweep([[E0[0] + 0.1, EY, 0], [E0[0] + 2.5, EY, 0], [E0[0] + 3.2, EY, 0]], { r: t => lerp(0.5, 0.1, t), seg: 6, around: 20 });
    parts.push(P('Lunar eclipse: Earth’s umbra', paint(um, () => [0.05, 0.05, 0.08]), Object.assign({}, MAT.matte, { opacity: 0.7 }), 'The umbra of Earth: the Moon completely inside it is in a total lunar eclipse. Unlike solar eclipses, a lunar eclipse can be seen from anywhere on the night side of Earth, and lasts for hours.'));
    const pm = sweep([[E0[0] + 0.1, EY, 0], [E0[0] + 3.2, EY, 0]], { r: t => lerp(0.55, 0.9, t), seg: 4, around: 24 });
    parts.push(P('Lunar eclipse: Earth’s penumbra', paint(pm, () => [0.3, 0.3, 0.4]), Object.assign({}, MAT.matte, { opacity: 0.18, side: 'double' }), 'In the penumbra the Moon only dims slightly (penumbral eclipse).'));
  }
  return fitS(parts.filter(p => p.name !== 'Earth: night side shadow'), 12.0);
}
