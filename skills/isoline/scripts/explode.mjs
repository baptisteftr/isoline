#!/usr/bin/env node
// Exploded view of a scene whose build() returns { parts, guides } (and optionally exports `meta`).
//   node explode.mjs scene.mjs [--out dir] [--name name]
// → <name>.html      interactive: Assembled / Open / Exploded buttons + gap slider, auto-framing, hover highlight
//   <name>-loop.svg  self-playing loop (assembled ↔ exploded), works in an <img> or a GitHub README
//   <name>.png       still of the exploded state
import { parseArgs, loadScene, outPath, write, writePng } from './_shared.mjs';
import { THEME, ANIM_CSS } from '../engine/iso.mjs';
import { fitExploded } from '../engine/explode.mjs';

const args = parseArgs();
if (!args._[0]) { console.error('usage: node explode.mjs <scene.mjs> [--out dir] [--name name]'); process.exit(1); }
const scene = await loadScene(args._[0]);
const meta = scene.meta ?? { title: scene.name, meta: 'Exploded view', kpi: String(scene.build().parts.length), unit: 'parts', sub: '' };
const out = args.out ?? 'out', name = args.name ?? scene.name;
const W = 472, H = 560;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const c = THEME.colors;
const svgOf = (gap, attrs = '', bg = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${attrs}><style>${ANIM_CSS}</style>${bg ? `<rect width="${W}" height="${H}" fill="${THEME.card}"/>` : ''}${fitExploded(scene.build, { w: W, h: H, gap })}</svg>`;

// --- still (exploded) ---
await writePng(svgOf(1, '', true), outPath(out, `${name}.png`));

// --- self-playing loop: CSS moves the parts, SMIL stretches the guides ---
{
  const T = 7, KT = [0, 0.12, 0.42, 0.72, 0.96, 1], EASE = 'cubic-bezier(.65,0,.35,1)';
  let svg = svgOf(0, `width="${W}" height="${H}"`, true);
  const vecs = [...svg.matchAll(/class="xv-part" data-id="([^"]+)" data-vx="([^"]+)" data-vy="([^"]+)"/g)].map((m) => ({ id: m[1], vx: +m[2], vy: +m[3] }));
  let css = `.xv-part,.xv-label{animation-duration:${T}s;animation-iteration-count:infinite;animation-timing-function:${EASE}}`;
  css += '.xv-label{animation-name:xv-label}@keyframes xv-label{0%,34%{opacity:0}46%,68%{opacity:1}80%,100%{opacity:0}}';
  for (const v of vecs) {
    const k = `xv-${v.id.replace(/[^a-z0-9_-]/gi, '')}`;
    css += `.xv-part[data-id="${v.id}"]{animation-name:${k}}@keyframes ${k}{0%,12%{transform:translate(0,0)}42%,72%{transform:translate(${v.vx}px,${v.vy}px)}96%,100%{transform:translate(0,0)}}`;
  }
  css += '@media (prefers-reduced-motion:reduce){.xv-part,.xv-label{animation:none}}';
  svg = svg.replace('</style>', css + '</style>');
  svg = svg.replace(/<path d="([^"]*)" data-g="([^"]*)"([^>]*)\/>/g, (m, d, g, rest) => {
    const [ax, ay, avx, avy, bx, by, bvx, bvy] = g.split(' ').map(Number);
    const dAt = (t) => `M${ax + avx * t} ${ay + avy * t}L${bx + bvx * t} ${by + bvy * t}`;
    const vals = [0, 0, 1, 1, 0, 0].map(dAt).join(';');
    return `<path d="${d}"${rest}><animate attributeName="d" values="${vals}" keyTimes="${KT.join(';')}" calcMode="spline" keySplines="${Array(5).fill('.65 0 .35 1').join(';')}" dur="${T}s" repeatCount="indefinite"/></path>`;
  });
  write(outPath(out, `${name}-loop.svg`), svg);
}

// --- interactive page ---
const page = (await import('node:fs')).readFileSync(new URL('./explode-page.html', import.meta.url), 'utf8');
const fill = { W, H, BG: THEME.bg, CARD: THEME.card, TEXT: c.text, MUTED: c.muted, ACCENT: c.accent, FONT: THEME.font, MONO: THEME.mono,
  TITLE: esc(meta.title), META: esc(meta.meta), KPI: esc(meta.kpi), UNIT: esc(meta.unit), SUB: esc(meta.sub),
  SVG: svgOf(0, `id="xv" role="img" aria-label="${esc(meta.title)}, exploded view"`) };
write(outPath(out, `${name}.html`), page.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in fill ? String(fill[k]) : m)));
