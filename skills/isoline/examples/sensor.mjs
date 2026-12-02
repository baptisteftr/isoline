// LoRa soil sensor in 6 parts, for the exploded view.
// Part order = draw order (bottom to top). offset = position at full gap.
import { box, cylinder, prism, circle, decal } from 'isoline';

const C = 0.6 - 0.6 * Math.SQRT1_2; // right-most point of an r=0.6 rounded corner

export function build() {
  // 1. Probe: head + two pointed electrodes
  const head = box({ at: [0.9, 1.7, -0.32], size: [2.2, 0.6, 0.32], r: 0.12 });
  const prong = (x) => prism({ axis: 'y', at: [x, 1.94, -2.5], length: 0.12, profile: [[0, 0.35], [0.13, 0], [0.26, 0.35], [0.26, 2.18], [0, 2.18]] });
  const probe = [prong(1.15), prong(2.59), head];

  // 2. Enclosure (bottom)
  const tray = box({ at: [0, 0, 0], size: [4, 4, 0.45], r: 0.6 });
  const bosses = [[0.6, 0.6], [3.4, 0.6], [3.4, 3.4], [0.6, 3.4]].flatMap(([x, y]) => [
    { type: 'circle', c: [x, y], r: 0.17 }, { type: 'circle', c: [x, y], r: 0.06, stroke: 'dim' },
  ]);
  const trayTop = decal({ o: [0, 0, 0.45], u: [1, 0, 0], v: [0, 1, 0], after: [tray], items: [
    { type: 'rect', x: 0.22, y: 0.22, w: 3.56, h: 3.56, r: 0.42, stroke: 'dim', width: 0.8 },
    ...bosses,
    { type: 'text', text: 'SOL-01', at: [1.35, 3.3], size: 0.24, color: 'dim' },
  ] });

  // 3. Battery: holder + 2 cells lying down
  const holder = box({ at: [0.55, 0.75, 0.45], size: [2.9, 2.5, 0.1], r: 0.1 });
  const cell = (y) => prism({ axis: 'x', at: [0.75, 0, 0], length: 2.5, profile: circle(y, 0.97, 0.42, 40) });
  const nub = (y) => prism({ axis: 'x', at: [3.25, 0, 0], length: 0.08, profile: circle(y, 0.97, 0.15, 24) });
  const c1 = cell(1.45), c2 = cell(2.55), n1 = nub(1.45), n2 = nub(2.55);
  n1.after = [c1]; n2.after = [c2];
  const battery = [holder, c1, n1, c2, n2];

  // 4. Radio board (accent) + components
  const pcb = box({ at: [0.3, 0.3, 1.5], size: [3.4, 3.4, 0.08], r: 0.2, material: 'accent' });
  const zig = [];
  for (let k = 0; k <= 10; k++) zig.push([0.6 + k * 0.15, k % 2 ? 3.22 : 3.42]);
  const pcbTop = decal({ o: [0, 0, 1.58], u: [1, 0, 0], v: [0, 1, 0], after: [pcb], items: [
    { type: 'line', pts: zig, stroke: 'accent', width: 1.1 },
    ...[[0.55, 0.55], [3.45, 0.55], [3.45, 3.45], [0.55, 3.45]].map(([x, y]) => ({ type: 'circle', c: [x, y], r: 0.11, stroke: 'accent' })),
    { type: 'line', pts: [[1.9, 1.45], [2.2, 1.45], [2.2, 1.05]], stroke: 'accent', width: 0.8, opacity: 0.7 },
    { type: 'line', pts: [[1.35, 2.0], [1.35, 2.45]], stroke: 'accent', width: 0.8, opacity: 0.7 },
  ] });
  const mcu = box({ at: [0.8, 0.9, 1.58], size: [1.1, 1.1, 0.16], r: 0.04 });
  const radio = box({ at: [2.2, 0.65, 1.58], size: [1.05, 0.75, 0.12], r: 0.03 });
  const conn = box({ at: [2.35, 2.45, 1.58], size: [0.9, 0.55, 0.28], r: 0.03 });
  const xtal = cylinder({ center: [1.25, 2.65, 1.58], r: 0.15, h: 0.1 });
  const caps = [[1.75, 2.6], [1.95, 2.95]].map(([x, y]) => cylinder({ center: [x, y, 1.58], r: 0.09, h: 0.14, seg: 20 }));
  const mcuTop = decal({ o: [0, 0, 1.74], u: [1, 0, 0], v: [0, 1, 0], after: [mcu], items: [
    { type: 'text', text: 'NRF52', at: [0.95, 1.5], size: 0.2, color: 'dim' },
    { type: 'circle', c: [0.95, 1.05], r: 0.05, stroke: 'dim' },
  ] });
  const board = [pcb, pcbTop, mcu, mcuTop, radio, conn, xtal, ...caps];

  // 5. Lid: e-ink screen, LED, vents
  const lid = box({ at: [0, 0, 0.45], size: [4, 4, 1.6], r: 0.6 });
  const lidTop = decal({ o: [0, 0, 2.05], u: [1, 0, 0], v: [0, 1, 0], after: [lid], items: [
    { type: 'rect', x: 0.75, y: 1.0, w: 2.5, h: 1.55, r: 0.12 },
    { type: 'text', text: 'MOISTURE', at: [1.0, 1.42], size: 0.18, color: 'dim' },
    { type: 'text', text: '42 %', at: [1.0, 2.25], size: 0.55, color: 'accent', weight: 600, cls: 'iso-glow' },
    { type: 'circle', c: [3.25, 3.25], r: 0.09, stroke: 'accent', fill: 'accent', cls: 'iso-blink' },
  ] });
  const lidSide = decal({ o: [0, 4, 2.05], u: [1, 0, 0], v: [0, 0, -1], after: [lid], items:
    [0, 1, 2, 3, 4].map((k) => ({ type: 'line', pts: [[1.4 + k * 0.3, 0.45], [1.4 + k * 0.3, 1.05]], stroke: 'dim', width: 0.9 })) });
  const lidRight = decal({ o: [4, 4, 2.05], u: [0, -1, 0], v: [0, 0, -1], after: [lid], items: [
    { type: 'circle', c: [2.0, 0.8], r: 0.2 }, { type: 'circle', c: [2.0, 0.8], r: 0.08, stroke: 'dim' },
  ] });

  // 6. Antenna + waves
  const mast = cylinder({ center: [3.1, 0.9, 2.05], r: 0.16, h: 1.3 });
  const tip = cylinder({ center: [3.1, 0.9, 3.35], r: 0.22, h: 0.12, material: 'accent' });
  const R = Math.SQRT1_2;
  const waves = decal({ o: [3.1, 0.9, 3.75], u: [R, -R, 0], v: [0, 0, -1], layer: 1, items:
    [0.4, 0.7, 1.0].map((r, i) => ({ type: 'arc', c: [0, 0], r, from: 215, to: 325, stroke: 'accent', width: 1.1, opacity: [1, 0.65, 0.35][i], cls: 'iso-wave', delay: i * 0.3 })) });

  const parts = [
    { id: 'probe', name: 'Capacitive probe', spec: '2 stainless electrodes', offset: [0, 0, -2.4], items: probe, anchor: [3.1 - 0.12 + 0.12 * R, 1.7 + 0.12 - 0.12 * R, -0.16] },
    { id: 'tray', name: 'Enclosure', spec: 'PC/ABS · IP67', offset: [0, 0, 0], items: [tray, trayTop], anchor: [4 - C, C, 0.22] },
    { id: 'battery', name: 'Battery', spec: '2 × AA lithium · 5 years', offset: [0, 0, 2.2], items: battery, anchor: [3.33, 1.45, 0.97] },
    { id: 'board', name: 'Radio board', spec: 'nRF52 + LoRa 868 MHz', offset: [0, 0, 4.4], items: board, anchor: [3.7 - 0.06, 0.36, 1.54] },
    { id: 'lid', name: 'Lid', spec: '1.5″ e-ink display', offset: [0, 0, 8.3], items: [lid, lidTop, lidSide, lidRight], anchor: [4 - C, C, 1.25] },
    { id: 'antenna', name: 'Antenna', spec: 'Helical · +2 dBi', offset: [0, 0, 9.6], items: [mast, tip, waves], anchor: [3.1 + 0.16 * R, 0.9 - 0.16 * R, 2.7] },
  ];
  const guides = [
    { from: { part: 'tray', at: [C, 4 - C, 0.45] }, to: { part: 'lid', at: [C, 4 - C, 0.45] } },
    { from: { part: 'tray', at: [4 - C, C, 0.45] }, to: { part: 'lid', at: [4 - C, C, 0.45] } },
    { from: { part: 'probe', at: [2, 2, 0] }, to: { part: 'lid', at: [2, 2, 2.05] } },
    { from: { part: 'lid', at: [3.1, 0.9, 2.05] }, to: { part: 'antenna', at: [3.1, 0.9, 2.05] } },
  ];
  return { parts, guides };
}

export const meta = { title: 'Soil sensor', meta: 'Exploded view', kpi: '6', unit: 'parts', sub: 'LoRa 868 MHz · 5-year battery life' };
