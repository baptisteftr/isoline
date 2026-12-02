// House + solar panels + inverter + battery + charger + EV + grid connection.
import { Scene, box, prism, extrude, decal, path3, plate, roundPolygon, circle, sag, tag, add, mul } from 'isoline';

export function build(unit) {
  const s = new Scene({ unit });
  const P = plate({
    size: [14.6, 8.5],
    labels: [
      { text: 'HOME · 9 KWP', at: [1.0, 7.75] },
      { text: 'EV · 62%', at: [9.6, 7.75] },
    ],
  });
  s.add(P.items);
  const G = P.top;

  // --- House: pentagonal prism along x ---
  const hx0 = 1.2, hx1 = 6.8, hy0 = 1.0, hy1 = 5.0, wall = 2.6, ridge = 1.7, ym = (hy0 + hy1) / 2;
  const house = prism({ axis: 'x', at: [hx0, 0, G], length: hx1 - hx0, profile: [[hy0, 0], [hy1, 0], [hy1, wall], [ym, wall + ridge], [hy0, wall]] });
  s.add(house);

  // Roof: two sloped slabs with overhang
  const L = Math.hypot(hy1 - ym, ridge);
  const vF = [0, (ym - hy1) / L, ridge / L], nF = [0, ridge / L, (hy1 - ym) / L]; // front slope (+y)
  const vB = [0, (ym - hy0) / L, ridge / L], nB = [0, -ridge / L, (ym - hy0) / L]; // back slope
  const len = hx1 - hx0, th = 0.14;
  const eaveF = [hx0, hy1, G + wall], eaveB = [hx0, hy0, G + wall];
  const roofB = extrude({ profile: [[-0.3, -0.35], [len + 0.3, -0.35], [len + 0.3, L], [-0.3, L]], o: eaveB, u: [1, 0, 0], v: vB, w: mul(nB, th) });
  const roofF = extrude({ profile: [[-0.3, -0.35], [len + 0.3, -0.35], [len + 0.3, L + 0.02], [-0.3, L + 0.02]], o: eaveF, u: [1, 0, 0], v: vF, w: mul(nF, th), after: [roofB, house] });
  roofB.after = [house];
  s.add(roofB, roofF);

  // Solar panels on the front slope
  const panels = [];
  for (let i = 0; i < 3; i++) {
    const a0 = 0.25 + i * 1.75, b0 = 0.2, pw = 1.6, ph = 2.05;
    const o = add(eaveF, mul(nF, th + 0.05));
    const panel = extrude({ profile: [[a0, b0], [a0 + pw, b0], [a0 + pw, b0 + ph], [a0, b0 + ph]], o, u: [1, 0, 0], v: vF, w: mul(nF, 0.1), material: 'accent', after: [roofF] });
    const cells = [];
    for (let k = 1; k < 4; k++) cells.push({ type: 'line', pts: [[a0 + (pw * k) / 4, b0 + 0.08], [a0 + (pw * k) / 4, b0 + ph - 0.08]], stroke: 'accent', width: 0.7, opacity: 0.55, cls: 'iso-glow', delay: i * 0.5 });
    for (let k = 1; k < 4; k++) cells.push({ type: 'line', pts: [[a0 + 0.08, b0 + (ph * k) / 4], [a0 + pw - 0.08, b0 + (ph * k) / 4]], stroke: 'accent', width: 0.7, opacity: 0.55, cls: 'iso-glow', delay: i * 0.5 });
    const grid = decal({ o: add(o, mul(nF, 0.1)), u: [1, 0, 0], v: vF, items: cells, after: [panel] });
    panels.push(panel);
    s.add(panel, grid);
  }

  // Gable wall (+x): door, window, round vent
  s.add(decal({
    o: [hx1, hy1, G + wall], u: [0, -1, 0], v: [0, 0, -1], after: [house],
    items: [
      { type: 'rect', x: 0.55, y: 1.05, w: 0.95, h: 1.55, r: 0.04 },
      { type: 'circle', c: [1.32, 1.85], r: 0.04 },
      { type: 'rect', x: 2.2, y: 0.55, w: 1.2, h: 0.95, r: 0.04 },
      { type: 'line', pts: [[2.8, 0.55], [2.8, 1.5]], stroke: 'dim', width: 0.8 },
      { type: 'circle', c: [2.0, -0.75], r: 0.26 },
    ],
  }));
  // Long wall (+y): window
  s.add(decal({
    o: [hx0, hy1, G + wall], u: [1, 0, 0], v: [0, 0, -1], after: [house],
    items: [
      { type: 'rect', x: 0.6, y: 0.55, w: 1.3, h: 1.0, r: 0.04 },
      { type: 'line', pts: [[1.25, 0.55], [1.25, 1.55]], stroke: 'dim', width: 0.8 },
    ],
  }));

  // Inverter + wall battery
  const inv = box({ at: [2.55, hy1, G + 0.95], size: [0.9, 0.28, 0.95], r: 0.08 });
  const bat = box({ at: [4.6, hy1, G], size: [1.15, 0.6, 1.95], r: 0.1 });
  s.add(inv, bat);
  s.add(decal({
    o: [2.55, hy1 + 0.28, G + 1.9], u: [1, 0, 0], v: [0, 0, -1], after: [inv],
    items: [
      { type: 'rect', x: 0.18, y: 0.2, w: 0.54, h: 0.3, r: 0.03, stroke: 'accent', width: 0.9, cls: 'iso-glow' },
      { type: 'line', pts: [[0.18, 0.68], [0.5, 0.68]], stroke: 'dim', width: 0.8 },
    ],
  }));
  const lv = [];
  for (let k = 0; k < 5; k++) lv.push({ type: 'rect', x: 0.36, y: 0.32 + k * 0.24, w: 0.43, h: 0.15, r: 0.03, stroke: 'accent', fill: 'accentFill', width: 0.8, opacity: k === 0 ? 0.2 : 1, cls: `iso-ch${4 - k}` });
  lv.push({ type: 'text', text: 'BAT', at: [0.575, 1.72], size: 0.16, anchor: 'middle', color: 'dim' });
  s.add(decal({ o: [4.6, hy1 + 0.6, G + 1.95], u: [1, 0, 0], v: [0, 0, -1], items: lv, after: [bat] }));

  // Wall conduits: roof → inverter → battery
  s.add(path3({ pts: [[3.0, hy1 + 0.06, G + wall - 0.1], [3.0, hy1 + 0.06, G + 1.9]], stroke: 'line', width: 1.2, flow: true, after: [house] }));
  s.add(path3({ pts: [[3.45, hy1 + 0.14, G + 1.3], [4.6, hy1 + 0.14, G + 1.3]], stroke: 'line', width: 1.2, flow: true, after: [inv] }));

  // EV charger
  const post = box({ at: [8.05, 4.6, G], size: [0.4, 0.38, 1.45], r: 0.06 });
  const head = box({ at: [7.95, 4.5, G + 1.45], size: [0.6, 0.58, 0.8], r: 0.1 });
  s.add(post, head);
  s.add(decal({
    o: [8.55, 5.08, G + 2.25], u: [0, -1, 0], v: [0, 0, -1], after: [head],
    items: [
      { type: 'rect', x: 0.12, y: 0.14, w: 0.34, h: 0.22, r: 0.03, stroke: 'accent', width: 0.9 },
      { type: 'circle', c: [0.29, 0.56], r: 0.07, stroke: 'accent', fill: 'accent', width: 0.8, cls: 'iso-blink' },
    ],
  }));

  // Ground conduit: battery → charger
  s.add(path3({ pts: [[5.18, hy1 + 0.6, G], [5.18, 6.6, G], [8.25, 6.6, G], [8.25, 4.98, G]], round: 0.6, channel: 5, flow: true }));

  // Car: side profile extruded along y
  const cx0 = 9.3, cy0 = 2.3, cw = 2.0;
  const body = prism({
    axis: 'y', at: [cx0, cy0, G], length: cw,
    profile: roundPolygon([[0, 0.35], [4.2, 0.35], [4.2, 0.9], [3.05, 1.12], [2.25, 1.72], [0.8, 1.72], [0.08, 1.15], [0, 0.95]], [0.12, 0.12, 0.22, 0.3, 0.25, 0.3, 0.18, 0.1]),
  });
  const wheel = (cx, y) => prism({ axis: 'y', at: [cx0, y, G], length: 0.32, profile: circle(cx, 0.42, 0.42, 40) });
  const farW = [wheel(0.95, cy0 - 0.15), wheel(3.25, cy0 - 0.15)];
  const nearW = [wheel(0.95, cy0 + cw - 0.17), wheel(3.25, cy0 + cw - 0.17)];
  body.after = farW;
  nearW.forEach((wh) => (wh.after = [body]));
  s.add(farW, body, nearW);
  const side = cy0 + cw;
  s.add(decal({
    o: [cx0, side, G], u: [1, 0, 0], v: [0, 0, -1], after: [body],
    items: [
      { type: 'poly', pts: [[0.42, -1.18], [0.95, -1.58], [2.18, -1.58], [2.78, -1.16]] },
      { type: 'line', pts: [[1.6, -1.58], [1.6, -1.17]] },
      { type: 'line', pts: [[1.62, -0.55], [1.62, -1.1]], stroke: 'dim', width: 0.8 },
      { type: 'line', pts: [[2.85, -0.55], [2.85, -1.1]], stroke: 'dim', width: 0.8 },
      { type: 'line', pts: [[1.85, -0.98], [2.1, -0.98]], stroke: 'dim', width: 0.8 },
      { type: 'arc', c: [0.95, -0.42], r: 0.56, from: 180, to: 360, stroke: 'dim', width: 0.8 },
      { type: 'arc', c: [3.25, -0.42], r: 0.56, from: 180, to: 360, stroke: 'dim', width: 0.8 },
      { type: 'rect', x: 0.2, y: -1.02, w: 0.26, h: 0.18, r: 0.03, stroke: 'accent', fill: 'accentFill', width: 0.9, cls: 'iso-blink', delay: 0.7 },
    ],
  }));
  nearW.forEach((wh, i) => s.add(decal({
    o: [cx0, side + 0.15, G], u: [1, 0, 0], v: [0, 0, -1], after: [wh],
    items: [{ type: 'circle', c: [[0.95, 3.25][i], -0.42], r: 0.24 }, { type: 'circle', c: [[0.95, 3.25][i], -0.42], r: 0.07, stroke: 'dim' }],
  })));

  // Charging cable charger → EV
  s.add(path3({ pts: sag([8.55, 4.85, G + 1.75], [cx0 + 0.33, side + 0.02, G + 0.93], 0.55), stroke: 'line', width: 1.3, flow: true, after: [head, body] }));

  // Grid connection: pole + two wires to the gable
  const pole = box({ at: [13.3, 0.95, G], size: [0.26, 0.26, 4.9] });
  const arm = box({ at: [13.3, 0.4, G + 4.5], size: [0.26, 1.4, 0.16], after: [pole] });
  const ins = [0.6, 1.6].map((yy) => box({ at: [13.36, yy - 0.07, G + 4.66], size: [0.14, 0.14, 0.22], r: 0.07, after: [arm] }));
  s.add(pole, arm, ins);
  s.add(path3({ pts: sag([13.43, 0.6, G + 4.88], [hx1 + 0.02, 1.9, G + 3.35], 0.7), stroke: 'dim', width: 0.9, layer: 1 }));
  s.add(path3({ pts: sag([13.43, 1.6, G + 4.88], [hx1 + 0.02, 2.9, G + 3.35], 0.7), stroke: 'dim', width: 0.9, layer: 1 }));

  // Floating tag
  s.add(tag({ at: [3.5, 4.1, G + 6.0], w: 2.0, lines: ['SOLAR', '+4.2 KW'], target: [4.5, 4.2, G + 3.62] }));
  return s;
}

export const meta = {
  title: 'Energy', meta: 'Today', kpi: '18.6', unit: 'kWh produced', sub: '4.2 kW right now · 100% self-consumed',
  rows: [
    { label: 'Home', value: '9.4 kWh', mark: true },
    { label: 'Vehicle', value: '6.2 kWh', mark: false },
    { label: 'Battery', value: '3.0 kWh', mark: false },
  ],
};
