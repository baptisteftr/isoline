// Shared helpers for the CLI scripts.
// 1. Maps the bare specifiers `isoline`, `isoline/card`, `isoline/explode` to the engine,
//    so scene files can live anywhere and still `import { box } from 'isoline'`.
// 2. Optional PNG export through @resvg/resvg-js (SVG/HTML output never needs it).
import * as mod from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, basename, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ALIASES = { isoline: '../engine/iso.mjs', 'isoline/card': '../engine/card.mjs', 'isoline/explode': '../engine/explode.mjs' };
const urls = Object.fromEntries(Object.entries(ALIASES).map(([k, v]) => [k, new URL(v, import.meta.url).href]));
if (mod.registerHooks) {
  mod.registerHooks({ resolve: (spec, ctx, next) => (urls[spec] ? { url: urls[spec], shortCircuit: true } : next(spec, ctx)) });
} else {
  mod.register('data:text/javascript,' + encodeURIComponent(`const u=${JSON.stringify(urls)};export async function resolve(s,c,n){return u[s]?{url:u[s],shortCircuit:true}:n(s,c)}`));
}

export const SKILL_DIR = fileURLToPath(new URL('..', import.meta.url));

// Minimal argv parser: positional args + --flag value / --flag.
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2), v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) out[k] = true; else { out[k] = v; i++; }
    } else out._.push(a);
  }
  return out;
}

export async function loadScene(file) {
  const m = await import(pathToFileURL(resolve(file)).href);
  if (typeof m.build !== 'function') throw new Error(`${file} must export a build() function`);
  return { ...m, file, name: basename(file).replace(/\.m?js$/, '') };
}

export function outPath(dir, file) {
  mkdirSync(dir, { recursive: true });
  return join(dir, file);
}

export function write(file, content) {
  writeFileSync(file, content);
  console.log('  wrote', file);
}

let resvg;
export async function writePng(svg, file, zoom = 2) {
  if (resvg === undefined) {
    resvg = null;
    for (const from of [import.meta.url, pathToFileURL(join(process.cwd(), 'noop.js')).href]) {
      try { resvg = mod.createRequire(from)('@resvg/resvg-js'); break; } catch {}
    }
  }
  if (!resvg) {
    console.warn(`  PNG skipped (@resvg/resvg-js not installed). Run: npm install --prefix "${SKILL_DIR}"`);
    return false;
  }
  const png = new resvg.Resvg(svg, { fitTo: { mode: 'zoom', value: zoom }, font: { loadSystemFonts: true, defaultFontFamily: 'Helvetica Neue' } }).render().asPng();
  write(file, png);
  return true;
}
