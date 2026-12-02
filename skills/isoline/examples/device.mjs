// IoT gateway + two ground sensors, radio link.
import { Scene, box, cylinder, decal, path3, plate, tag } from 'isoline';

export function build(unit) {
  const s = new Scene({ unit });
  const P = plate({ size: [10, 7.2], labels: [{ text: 'GATEWAY · LORA', at: [0.9, 6.55] }, { text: '868 MHZ', at: [7.2, 6.55] }] });
  s.add(P.items);
  const G = P.top;

  // Enclosure
  const dx = 1.6, dy = 1.4, dw = 4.6, dd = 3.0, dh = 1.3;
  const dev = box({ at: [dx, dy, G], size: [dw, dd, dh], r: 0.45 });
  s.add(dev);
  const ticks = [];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    ticks.push({ type: 'line', pts: [[3.0 + 0.66 * Math.cos(a), 2.9 + 0.66 * Math.sin(a)], [3.0 + 0.76 * Math.cos(a), 2.9 + 0.76 * Math.sin(a)]], stroke: 'dim', width: 0.7 });
  }
  s.add(decal({
    o: [0, 0, G + dh], u: [1, 0, 0], v: [0, 1, 0], after: [dev],
    items: [
      { type: 'circle', c: [3.0, 2.9], r: 0.95 },
      { type: 'circle', c: [3.0, 2.9], r: 0.5, stroke: 'dim' },
      ...ticks,
      { type: 'arc', c: [3.0, 2.9], r: 0.95, from: 150, to: 330, stroke: 'accent', width: 1.8, cls: 'iso-draw' },
      { type: 'rect', x: 4.25, y: 1.85, w: 1.55, h: 0.85, r: 0.08, stroke: 'accent' },
      { type: 'text', text: 'ZONE 3', at: [4.42, 2.17], size: 0.2, color: 'accent' },
      { type: 'text', text: '12:40', at: [4.42, 2.52], size: 0.3, color: 'accent', weight: 600 },
      { type: 'circle', c: [4.45, 3.65], r: 0.14 },
      { type: 'circle', c: [4.95, 3.65], r: 0.14 },
      { type: 'circle', c: [5.45, 3.65], r: 0.14 },
    ],
  }));
  // Front face (+y): LEDs + model number
  s.add(decal({
    o: [dx, dy + dd, G + dh], u: [1, 0, 0], v: [0, 0, -1], after: [dev],
    items: [
      { type: 'circle', c: [0.75, 0.62], r: 0.08, stroke: 'accent', fill: 'accent' },
      { type: 'circle', c: [1.1, 0.62], r: 0.08, stroke: 'accent', fill: 'accent', cls: 'iso-blink' },
      { type: 'circle', c: [1.45, 0.62], r: 0.08, stroke: 'dim' },
      { type: 'text', text: 'GW-01', at: [3.2, 0.72], size: 0.24, color: 'dim' },
    ],
  }));
  // Right face (+x): connectors
  s.add(decal({
    o: [dx + dw, dy + dd, G + dh], u: [0, -1, 0], v: [0, 0, -1], after: [dev],
    items: [
      { type: 'rect', x: 0.7, y: 0.45, w: 0.55, h: 0.3, r: 0.06 },
      { type: 'rect', x: 1.45, y: 0.45, w: 0.55, h: 0.3, r: 0.06 },
      { type: 'circle', c: [2.35, 0.6], r: 0.12, stroke: 'dim' },
    ],
  }));

  // Antenna + waves
  const ant = cylinder({ center: [5.55, 1.95, G + dh], r: 0.12, h: 1.9, after: [dev] });
  const tip = cylinder({ center: [5.55, 1.95, G + dh + 1.9], r: 0.19, h: 0.16, material: 'accent' });
  s.add(ant, tip);
  const R = Math.SQRT1_2;
  s.add(decal({
    o: [5.55, 1.95, G + dh + 2.2], u: [R, -R, 0], v: [0, 0, -1], layer: 1,
    items: [0.45, 0.8, 1.15].map((r, i) => ({ type: 'arc', c: [0, 0], r, from: 215, to: 325, stroke: 'accent', width: 1.1, opacity: [1, 0.65, 0.35][i], cls: 'iso-wave', delay: i * 0.3 })),
  }));

  // Sensors
  const a = cylinder({ center: [1.9, 5.75, G], r: 0.55, h: 0.35, material: 'accent' });
  const b = cylinder({ center: [7.9, 5.45, G], r: 0.55, h: 0.35 });
  s.add(a, b);
  s.add(decal({ o: [0, 0, G], u: [1, 0, 0], v: [0, 1, 0], items: [0, 1.2].map((d) => ({ type: 'circle', c: [1.9, 5.75], r: 0.6, stroke: 'accent', opacity: 0, cls: 'iso-ping', delay: d })) }));
  s.add(decal({ o: [0, 0, G + 0.35], u: [1, 0, 0], v: [0, 1, 0], after: [a], items: [{ type: 'circle', c: [1.9, 5.75], r: 0.3, stroke: 'accent' }, { type: 'circle', c: [1.9, 5.75], r: 0.08, stroke: 'accent', fill: 'accent' }] }));
  s.add(decal({ o: [0, 0, G + 0.35], u: [1, 0, 0], v: [0, 1, 0], after: [b], items: [{ type: 'circle', c: [7.9, 5.45], r: 0.3, stroke: 'dim' }, { type: 'circle', c: [7.9, 5.45], r: 0.06 }] }));

  // Ground links
  s.add(path3({ pts: [[1.9, dy + dd, G], [1.9, 5.2, G]], channel: 4, flow: true }));
  s.add(path3({ pts: [[dx + dw, 3.3, G], [7.9, 3.3, G], [7.9, 4.9, G]], round: 0.6, stroke: 'dim', width: 1, dash: '2 3', march: true }));

  s.add(tag({ at: [0.85, 5.69, G + 1.8], w: 2.0, lines: ['VALVE 3', 'OPEN'], target: [1.9, 5.76, G + 0.36] }));
  return s;
}

export const meta = {
  title: 'Gateway', meta: 'Online', kpi: '24', unit: 'sensors', sub: 'Last sync 2 min ago',
  rows: [
    { label: 'Open valves', value: '3', mark: true },
    { label: 'Signal', value: '−62 dBm', mark: false },
    { label: 'Firmware', value: '4.2.1', mark: false },
  ],
};
