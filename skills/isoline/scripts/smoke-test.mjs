#!/usr/bin/env node
// Renders every example and checks the output is well-formed (no NaN / Infinity / undefined).
import './_shared.mjs';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { board } from '../engine/card.mjs';
import { explodedView } from '../engine/explode.mjs';

const dir = fileURLToPath(new URL('../examples/', import.meta.url));
let failed = 0;
for (const f of readdirSync(dir).filter((f) => f.endsWith('.mjs'))) {
  const m = await import(new URL(`../examples/${f}`, import.meta.url).href);
  const probe = m.build(20);
  const svg = probe.parts ? explodedView({ ...probe, unit: 20, gap: 1 }).body : board({ cards: [{ ...m.meta, build: m.build }] });
  const bad = svg.match(/NaN|Infinity|undefined/);
  console.log(`${bad ? '✗' : '✓'} ${f} (${(svg.length / 1024).toFixed(0)} KB)${bad ? `  → found "${bad[0]}"` : ''}`);
  if (bad) failed++;
}
process.exit(failed ? 1 : 0);
