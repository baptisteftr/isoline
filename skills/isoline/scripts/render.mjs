#!/usr/bin/env node
// Render one or more scenes.
//   node render.mjs scene.mjs [more.mjs…] [--out dir] [--name board] [--cols 3] [--footer "A|B|C"]
//     → dashboard cards (each scene exports `meta`): <name>.svg (animated), <name>.png, <name>.html
//   node render.mjs scene.mjs --bare [--unit 24] [--transparent]
//     → the illustration alone, no card: <name>.svg + <name>.png
import { parseArgs, loadScene, outPath, write, writePng } from './_shared.mjs';
import { THEME, ANIM_CSS } from '../engine/iso.mjs';
import { board } from '../engine/card.mjs';

const args = parseArgs();
if (!args._.length) {
  console.error('usage: node render.mjs <scene.mjs> [more scenes…] [--out dir] [--name name] [--bare] [--cols n] [--footer "A|B|C"]');
  process.exit(1);
}
const out = args.out ?? 'out';
const scenes = await Promise.all(args._.map(loadScene));
const name = args.name ?? (scenes.length === 1 ? scenes[0].name : 'board');

if (args.bare) {
  for (const s of scenes) {
    const r = s.build(Number(args.unit ?? 24)).render();
    const pad = 16, [x0, y0, x1, y1] = r.bounds;
    const w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad;
    const bg = args.transparent ? '' : `<rect x="${x0 - pad}" y="${y0 - pad}" width="${w}" height="${h}" fill="${THEME.card}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0 - pad} ${y0 - pad} ${w} ${h}" width="${Math.round(w)}" height="${Math.round(h)}"><style>${ANIM_CSS}</style>${bg}${r.body}</svg>`;
    const n = scenes.length === 1 ? name : s.name;
    write(outPath(out, `${n}.svg`), svg);
    await writePng(svg, outPath(out, `${n}.png`));
  }
} else {
  const missing = scenes.filter((s) => !s.meta);
  if (missing.length) throw new Error(`card mode needs \`export const meta = { title, kpi, … }\` in: ${missing.map((s) => s.file).join(', ')} (or use --bare)`);
  const cols = Number(args.cols ?? Math.min(3, scenes.length));
  const footer = typeof args.footer === 'string' ? args.footer.split('|') : [];
  const svg = board({ cards: scenes.map((s) => ({ ...s.meta, build: s.build })), cols, footer });
  write(outPath(out, `${name}.svg`), svg);
  await writePng(svg, outPath(out, `${name}.png`));
  write(outPath(out, `${name}.html`), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title><style>body{margin:0;background:${THEME.bg};display:grid;place-items:center;min-height:100vh}svg{max-width:100%;height:auto}button{position:fixed;top:16px;right:16px;font:500 13px -apple-system,system-ui,sans-serif;color:#ededed;background:#262626;border:1px solid #3a3a3a;border-radius:6px;padding:8px 12px;cursor:pointer}button:hover{background:#2f2f2f}</style><button type="button" onclick="const s=document.querySelector('svg');s.replaceWith(s.cloneNode(true))">Replay</button>${svg}</html>`);
}
