// =====================================================================================
// HOLOSENSE physics models, wave 2: series and parallel electric circuits with animated current.
// =====================================================================================
import { P, MAT, flat, boxMesh, sphere, cyl, cone, ring, arrow, fit, PI, TAU, add, sub, mul, norm, len, lerp, clamp, mixc, paint, blob, sweep, merge, rng } from './kit.js';

const glowM = (c, k, o) => MAT.glowing(c, k, o);
function fitS(parts, size) { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const seen = new Set(); parts.forEach(p => { const a = p.mesh.pos; if (seen.has(a)) return; seen.add(a); for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[i + k]); hi[k] = Math.max(hi[k], a[i + k]); } }); const k = size / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); fit(parts, size); parts.forEach(p => { if (p.flow) p.flow.dist *= k; if (p.vib) p.vib.amp *= k; }); return parts; }

export function circuitParts() {
  const parts = [];
  const Z = 0.0;
  // a point in a component's local frame (u along the wire, v across it, w out of the board)
  const mk = (c, vert) => (u, v, w) => vert ? [c[0] + v, c[1] + u, w || 0] : [c[0] + u, c[1] + v, w || 0];

  function bulb(pre, c, vert, k) {
    const T = mk(c, vert);
    parts.push(P(pre + ': brass cap and base', paint(merge([cyl(T(-0.25, 0), T(-0.04, 0), 0.075, 14), cyl(T(-0.2, 0.05), T(-0.2, 0.05), 0.001, 3)]), () => [0.85, 0.65, 0.25]), MAT.metal, 'The metal screw cap holds the bulb and carries current to the filament through its two contacts.'));
    parts.push(P(pre + ': glass bulb', paint(blob({ c: T(0.07, 0), rx: 0.17, ry: 0.17, rz: 0.17, nu: 20, nv: 14 }), () => [1, 0.95, 0.8]), Object.assign({}, MAT.glass, { opacity: 0.28 }), 'The glass envelope keeps air away from the hot filament. It is filled with an inert gas such as argon so the tungsten does not burn.'));
    const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(T(-0.02 + t * 0.2, 0.05 * Math.sin(t * TAU * 4), 0.05 * Math.cos(t * TAU * 4))); }
    parts.push(P(pre + ': tungsten filament', paint(sweep(pts, { r: () => 0.007, seg: 40, around: 5 }), () => [1, 0.85, 0.5]), glowM([1, 0.7, 0.25], k, {}), 'A thin coiled tungsten wire. Its resistance makes it heat to about 2,500°C so it glows white. ' + (k < 1.2 ? 'In series the voltage is shared, so each bulb gets less current and glows dimmer.' : 'In parallel each bulb gets the full battery voltage, so each glows at full brightness.')));
    parts.push(P(pre + ': support wires', paint(merge([cyl(T(-0.04, 0.03), T(0.0, 0.05), 0.006, 5), cyl(T(-0.04, -0.03), T(0.17, 0.0, 0.05), 0.006, 5)]), () => [0.7, 0.7, 0.7]), MAT.metal, 'Thin wires that hold the filament in the middle of the bulb and bring in the current.'));
    parts.push(P(pre + ': glow', paint(blob({ c: T(0.07, 0), rx: 0.32, ry: 0.32, rz: 0.32, nu: 16, nv: 10 }), () => [1, 0.9, 0.5]), Object.assign({}, glowM([1, 0.8, 0.3], 0.8), { opacity: 0.12 * k, side: 'double' }), 'The light and heat given out by the bulb: electrical energy converted to light (about 5%) and heat (about 95%) in a filament lamp.', { nl: true }));
  }
  function resistor(pre, c, vert) {
    const T = mk(c, vert), body = cyl(T(-0.3, 0), T(0.3, 0), 0.075, 16);
    const bands = [[-0.17, [0.5, 0.25, 0.1]], [-0.09, [0.05, 0.05, 0.05]], [0.0, [0.9, 0.15, 0.1]], [0.17, [0.95, 0.8, 0.3]]];
    paint(body, (x, y, z) => { const u = vert ? y - c[1] : x - c[0]; for (const b of bands) if (Math.abs(u - b[0]) < 0.025) return b[1]; return [0.85, 0.75, 0.55]; });
    parts.push(P(pre + ': resistor (1 kΩ)', body, MAT.plastic, 'A resistor limits current. The colour bands give its value: brown-black-red = 1 0 × 100 = 1 kilohm, gold = ±5%. Ohm’s law: V = I × R.'));
  }
  function sw(pre, c, vert) {
    const T = mk(c, vert);
    parts.push(P(pre + ': switch base', paint(boxMesh(T(0, 0, -0.03), vert ? [0.07, 0.3, 0.03] : [0.3, 0.07, 0.03]), () => [0.2, 0.2, 0.25]), MAT.plastic, 'The insulating base of the switch.'));
    parts.push(P(pre + ': switch contacts', paint(merge([cyl(T(-0.22, 0, 0), T(-0.22, 0, 0.1), 0.045, 10), cyl(T(0.22, 0, 0), T(0.22, 0, 0.1), 0.045, 10)]), () => [0.85, 0.65, 0.25]), MAT.metal, 'The two metal terminals. When the lever touches both, the circuit is complete.'));
    parts.push(P(pre + ': switch lever (closed)', paint(merge([boxMesh(T(0, 0, 0.1), vert ? [0.015, 0.22, 0.015] : [0.22, 0.015, 0.015]), sphere(T(0, 0, 0.15), 0.035, 10, 8)]), () => [0.8, 0.8, 0.85]), MAT.metal, 'A closed switch connects the circuit so current can flow. When open, there is a gap (an insulator: air) and no current flows.'));
  }
  function battery(pre, c, k, plusTop) {
    const T = mk(c, true), y0 = -0.35, y1 = 0.35;
    parts.push(P(pre + ': battery cells', paint(merge([cyl(T(y0, 0), T(-0.02, 0), 0.14, 18), cyl(T(0.02, 0), T(y1 - 0.05, 0), 0.14, 18)]), () => [0.15, 0.4, 0.2]), MAT.plastic, 'Two chemical cells in series, each about 1.5 V, giving a 3 V battery. A cell uses a chemical reaction to push charges round the circuit.'));
    parts.push(P(pre + ': positive terminal (+)', paint(cyl(T(y1 - 0.05, 0), T(y1 + 0.05, 0), 0.06, 12), () => [0.9, 0.7, 0.3]), MAT.metal, 'The positive terminal (longer line in the circuit symbol). Conventional current leaves from here.', { label: { text: '+', color: '#c00', n: [0, 0, 1] } }));
    parts.push(P(pre + ': negative terminal (−)', paint(cyl(T(y0 - 0.05, 0), T(y0, 0), 0.1, 12), () => [0.7, 0.7, 0.75]), MAT.metal, 'The negative terminal. Electrons leave from here and travel round the circuit towards the positive terminal.'));
    parts.push(P(pre + ': cell marking plates', paint(merge([boxMesh(T(0.22, 0, 0.145), [0.09, 0.09, 0.005]), boxMesh(T(-0.24, 0, 0.145), [0.09, 0.09, 0.005])]), () => [0.95, 0.95, 0.95]), MAT.matte, 'The + and − markings on the battery.', { nl: true, label: { text: '+', color: '#c00', n: [0, 0, 1] } }));
  }
  function meter(pre, c, letter, col, info) {
    const m = boxMesh([c[0], c[1], 0.05], [0.33, 0.33, 0.06]); paint(m, () => [0.15, 0.17, 0.2]);
    parts.push(P(pre + ': ' + letter + ' meter case', m, MAT.plastic, info, { label: { text: letter, color: col, n: [0, 0, 1] } }));
    const dial = []; for (let i = 0; i <= 8; i++) { const a = PI * (0.1 + 0.8 * i / 8); dial.push(cyl([c[0] + 0.22 * Math.cos(a), c[1] - 0.05 + 0.22 * Math.sin(a), 0.11], [c[0] + 0.27 * Math.cos(a), c[1] - 0.05 + 0.27 * Math.sin(a), 0.11], 0.006, 4)); }
    parts.push(P(pre + ': ' + letter + ' meter scale ticks', paint(merge(dial), () => [1, 1, 1]), MAT.matte, 'The scale of the meter. The needle swings across it to show the reading.', { nl: true }));
    parts.push(P(pre + ': ' + letter + ' meter needle', paint(cyl([c[0], c[1] - 0.12, 0.12], [c[0] + 0.12, c[1] + 0.12, 0.12], 0.01, 5), () => [1, 0.2, 0.2]), MAT.matte, 'The needle shows the measured value.'));
    parts.push(P(pre + ': ' + letter + ' meter terminals', paint(merge([cyl([c[0] - 0.33, c[1] - 0.12, 0.05], [c[0] - 0.4, c[1] - 0.12, 0.05], 0.035, 8), cyl([c[0] + 0.33, c[1] - 0.12, 0.05], [c[0] + 0.4, c[1] - 0.12, 0.05], 0.035, 8)]), () => [0.85, 0.65, 0.25]), MAT.metal, 'Connection terminals.'));
  }
  // ---- wires ----
  const dots = {}, wires = { red: [], black: [] }, junction = [];
  const wire = (a, b, col, dir) => {
    const L = len(sub(b, a)); if (L < 0.05) return;
    wires[col].push(cyl([a[0], a[1], Z], [b[0], b[1], Z], 0.032, 8));
    const d = norm(sub(b, a)), n = Math.floor((L - 0.02) / 0.2), key = d.map(q => q.toFixed(1)).join(',');
    dots[key] = dots[key] || { d: d, m: [] };
    for (let i = 0; i < n; i++) dots[key].m.push(sphere([a[0] + d[0] * (0.1 + i * 0.2), a[1] + d[1] * (0.1 + i * 0.2), 0.06], 0.036, 8, 6));
  };
  // ---- SERIES (left) ----
  const sx = -3.4, ex = -0.5, by = -0.2, ty = 1.6;
  battery('Series circuit', [sx, 0.7], 1, true);
  sw('Series circuit: switch', [-2.4, ty], false); resistor('Series circuit', [-1.2, ty], false);
  bulb('Series circuit: bulb 1', [-2.4, by], false, 0.9); bulb('Series circuit: bulb 2', [-1.3, by], false, 0.9);
  meter('Series circuit: ammeter', [ex, 0.7], 'A', '#0a8', 'The ammeter measures current in amperes (A). It is connected in series (in the line of the circuit) and has a very low resistance so it doesn’t change the current. In a series circuit it reads the same wherever you put it.');
  meter('Series circuit: voltmeter', [-2.4, -1.5], 'V', '#c40', 'The voltmeter measures the potential difference (voltage) across a component in volts (V). It is connected in parallel with the component and has a very high resistance so almost no current goes through it. Here it reads the voltage across bulb 1, about half the battery voltage.');
  wire([-2.65, by], [sx, by], 'black'); wire([-1.55, by], [-2.15, by], 'black'); wire([ex, by], [-1.05, by], 'black');
  wire([sx, by], [sx, 0.35], 'black'); wire([sx, 1.05], [sx, ty], 'red');
  wire([sx, ty], [-2.7, ty], 'red'); wire([-2.1, ty], [-1.5, ty], 'red'); wire([-0.9, ty], [ex, ty], 'red');
  wire([ex, ty], [ex, 1.03], 'red'); wire([ex, 0.37], [ex, by], 'black');
  // reverse the direction of the dots on the bottom and right wires (conventional current runs + to - round the circuit)
  const flip = (k) => { };
  // voltmeter leads
  wires.black.push(cyl([-2.65, by, Z], [-2.65, -0.8, Z], 0.02, 6), cyl([-2.65, -0.8, Z], [-2.73, -1.38, Z], 0.02, 6), cyl([-2.15, by, Z], [-2.15, -0.8, Z], 0.02, 6), cyl([-2.15, -0.8, Z], [-2.07, -1.38, Z], 0.02, 6));
  // ---- PARALLEL (right) ----
  const px0 = 0.7, px1 = 3.9, pxa = 2.4;
  battery('Parallel circuit', [px0, 0.7], 1, true);
  sw('Parallel circuit: switch', [1.4, ty], false);
  bulb('Parallel circuit: bulb A', [pxa, 0.7], true, 1.7); bulb('Parallel circuit: bulb B', [px1, 0.7], true, 1.7);
  meter('Parallel circuit: ammeter', [1.4, by], 'A', '#0a8', 'In a parallel circuit this ammeter on the main line measures the total current, which is the sum of the currents in the branches: I = I₁ + I₂.');
  wire([1.0, by], [px0, by], 'black'); wire([px1, by], [1.8, by], 'black');
  wire([px0, by], [px0, 0.35], 'black'); wire([px0, 1.05], [px0, ty], 'red');
  wire([px0, ty], [1.1, ty], 'red'); wire([1.7, ty], [px1, ty], 'red');
  wire([pxa, ty], [pxa, 1.0], 'red'); wire([pxa, 0.4], [pxa, by], 'black');
  wire([px1, ty], [px1, 1.0], 'red'); wire([px1, 0.4], [px1, by], 'black');
  [[pxa, ty], [pxa, by], [px1, ty], [px1, by]].forEach(p => junction.push(sphere([p[0], p[1], Z], 0.055, 10, 8)));
  parts.push(P('Wires: red (connected to +)', paint(merge(wires.red), () => [0.85, 0.12, 0.12]), MAT.plastic, 'Insulated copper wires. Copper is a good conductor because it has many free (delocalised) electrons. Red is used here for the wires on the positive side.'));
  parts.push(P('Wires: black (connected to −)', paint(merge(wires.black), () => [0.1, 0.1, 0.12]), MAT.plastic, 'Insulated copper wires on the negative side (including the voltmeter leads).'));
  parts.push(P('Parallel circuit: junctions', paint(merge(junction), () => [0.85, 0.65, 0.25]), MAT.metal, 'A junction is where the current splits into branches or recombines. The total current going in equals the total coming out (Kirchhoff’s current law).'));
  // moving charge dots: the wire() direction goes in the drawn order; correct to conventional current: red wires carry + to -, so left/bottom wires drawn bottom to top are fine; right/bottom reversed below
  Object.keys(dots).forEach(k => { const g = dots[k]; parts.push(Object.assign(P('Current flow (' + (g.d[0] > 0.5 ? 'rightwards' : g.d[0] < -0.5 ? 'leftwards' : g.d[1] > 0.5 ? 'upwards' : 'downwards') + ')', paint(merge(g.m), () => [1, 0.85, 0.2]), glowM([1, 0.6, 0.05], 1.6), 'Moving charge. The dots show conventional current, which flows from the positive terminal round the circuit to the negative. The electrons actually drift the opposite way. Current (I) = charge flowing per second, measured in amperes.'), { flow: { dir: g.d, dist: 0.2, speed: 0.7, phase: 0 } })); });
  // boards
  const brd = (x0, x1, nm, info) => parts.push(P(nm, paint(boxMesh([(x0 + x1) / 2, 0.7, -0.1], [(x1 - x0) / 2 + 0.4, 1.15, 0.05]), () => [0.55, 0.42, 0.28]), MAT.matte, info, { fixed: true }));
  brd(sx, ex, 'Series circuit: wooden board', 'SERIES: one path for the current. The current is the same everywhere (I = I₁ = I₂). The voltages across components add up to the battery voltage. Total resistance R = R₁ + R₂ + … If one component breaks, the whole circuit stops.');
  brd(px0, px1, 'Parallel circuit: wooden board', 'PARALLEL: the current splits into several paths. Each branch has the full battery voltage. The branch currents add up to the total current. Total resistance is less than the smallest branch: 1/R = 1/R₁ + 1/R₂. If one branch breaks, the others keep working, which is why houses are wired in parallel.');
  return fitS(parts, 11.0);
}
