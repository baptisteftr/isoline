#!/usr/bin/env node
// Builds the plugin icon (.claude-plugin/icon.png, 512×512) with the engine itself.
import { writePng } from './_shared.mjs';
import { Scene, THEME, plate, box, decal } from '../engine/iso.mjs';
import { fileURLToPath } from 'node:url';

const build = (unit) => {
  const s = new Scene({ unit, theme: { ...THEME, stroke: 2.4 } });
  const P = plate({ size: [6, 6], r: 0.6, grid: 1.5, ticks: false });
  s.add(P.items);
  const c = box({ at: [1.7, 1.7, P.top], size: [2.6, 2.6, 2.6], r: 0.35, material: 'accent' });
  s.add(c, decal({ o: [0, 0, P.top + 2.6], u: [1, 0, 0], v: [0, 1, 0], after: [c], items: [{ type: 'rect', x: 2.3, y: 2.3, w: 1.4, h: 1.4, r: 0.15, stroke: 'accent' }] }));
  return s;
};
const S = 512, pad = 64;
const r0 = build(20).render(), k = (S - 2 * pad) / Math.max(r0.bounds[2] - r0.bounds[0], r0.bounds[3] - r0.bounds[1]);
const r = build(20 * k).render(), [x0, y0, x1, y1] = r.bounds;
const tx = (S - (x1 - x0)) / 2 - x0, ty = (S - (y1 - y0)) / 2 - y0;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" rx="96" fill="${THEME.card}"/><g transform="translate(${tx} ${ty})">${r.body}</g></svg>`;
await writePng(svg, fileURLToPath(new URL('../../../.claude-plugin/icon.png', import.meta.url)), 1);
