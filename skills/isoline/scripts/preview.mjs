#!/usr/bin/env node
// Large preview of a single scene, for visual review (open the PNG and look at it).
//   node preview.mjs scene.mjs [--unit 55] [--gap 1] [--out dir]
// Works for card scenes (build(unit) → Scene) and exploded scenes (build() → { parts, guides }).
import { parseArgs, loadScene, outPath, write, writePng } from './_shared.mjs';
import { THEME, ANIM_CSS } from '../engine/iso.mjs';
import { explodedView } from '../engine/explode.mjs';

const args = parseArgs();
if (!args._[0]) { console.error('usage: node preview.mjs <scene.mjs> [--unit 55] [--gap 1] [--out dir]'); process.exit(1); }
const s = await loadScene(args._[0]);
const unit = Number(args.unit ?? 55);
const probe = s.build(unit);
const r = probe.parts
  ? explodedView({ ...probe, unit, gap: Number(args.gap ?? 1) })
  : probe.render();
const [x0, y0, x1, y1] = r.bounds, p = 20;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0 - p} ${y0 - p} ${x1 - x0 + 2 * p} ${y1 - y0 + 2 * p}" width="${Math.round(x1 - x0 + 2 * p)}" height="${Math.round(y1 - y0 + 2 * p)}"><style>${ANIM_CSS}</style><rect x="${x0 - p}" y="${y0 - p}" width="100%" height="100%" fill="${THEME.card}"/>${r.body}</svg>`;
const out = args.out ?? 'out';
write(outPath(out, `${s.name}-preview.svg`), svg);
await writePng(svg, outPath(out, `${s.name}-preview.png`), 1);
