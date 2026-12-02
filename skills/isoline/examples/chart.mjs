// Data-driven 3D bar chart: 7 bars, graduated back wall, the highest bar in accent.
import { Scene, box, decal, path3, plate, tag, morph } from 'isoline';

export const data = [
  { day: 'MON', v: 18 }, { day: 'TUE', v: 22 }, { day: 'WED', v: 19 }, { day: 'THU', v: 27 },
  { day: 'FRI', v: 24 }, { day: 'SAT', v: 16 }, { day: 'SUN', v: 16 },
];

export function build(unit) {
  const s = new Scene({ unit });
  const P = plate({ size: [13, 5.6], labels: [{ text: '7 DAYS', at: [0.9, 4.95] }, { text: 'KWH / DAY', at: [8.6, 4.95] }] });
  s.add(P.items);
  const G = P.top;
  const max = 30, H = 4.0, k = H / max;
  const top = Math.max(...data.map((d) => d.v));

  // Graduated wall
  const wall = box({ at: [0.6, 0.55, G], size: [11.8, 0.16, H + 0.6] });
  s.add(wall);
  const g = [];
  for (const lv of [10, 20, 30]) {
    const b = H + 0.6 - lv * k;
    g.push({ type: 'line', pts: [[0.95, b], [11.5, b]], stroke: 'dim', width: 0.7, dash: '3 4' });
    g.push({ type: 'text', text: String(lv), at: [0.22, b + 0.09], size: 0.24, color: 'dim' });
  }
  s.add(decal({ o: [0.6, 0.71, G + H + 0.6], u: [1, 0, 0], v: [0, 0, -1], items: g, after: [wall] }));

  // Bars + day labels
  const labels = [];
  data.forEach((d, i) => {
    const x = 1.35 + i * 1.55, h = d.v * k, hi = d.v === top;
    // Each bar grows on load, staggered.
    s.add(morph((t) => box({ at: [x, 1.6, G], size: [0.9, 0.9, Math.max(0.05, h * t)], r: 0.1, material: hi ? 'accent' : 'base' }), { delay: 0.15 + i * 0.1, dur: 0.9 }));
    labels.push({ type: 'text', text: d.day, at: [x + 0.45, 3.4], size: 0.32, anchor: 'middle', color: hi ? 'accent' : 'dim' });
    if (hi) {
      s.add(path3({ pts: [[x + 0.45, 1.6, G + h], [x + 0.45, 0.72, G + h]], stroke: 'accent', width: 0.9, dash: '2 3', march: true, cls: 'iso-fadein', delay: 1.6 }));
      s.add(tag({ at: [x - 0.55, 2.0, G + h + 1.0], w: 2.0, lines: [d.day, `${d.v} KWH`], target: [x + 0.45, 2.05, G + h], cls: 'iso-fadein', delay: 1.6 }));
    }
  });
  s.add(decal({ o: [0, 0, G], u: [1, 0, 0], v: [0, 1, 0], items: labels }));
  return s;
}

export const meta = {
  title: 'Consumption', meta: 'Past 7 days', kpi: '142', unit: 'kWh', sub: '8% less than the week before',
  rows: [
    { label: 'Heating', value: '61 kWh', mark: true },
    { label: 'Hot water', value: '38 kWh', mark: false },
    { label: 'Other', value: '43 kWh', mark: false },
  ],
};
