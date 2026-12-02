// explode.mjs — exploded view: each part is drawn once in its own group, then translated on screen
// (in isometric projection a 3D offset is a plain 2D translation).
// Draw order follows the order of `parts` (bottom to top along the explode axis).
import { Scene, THEME } from './iso.mjs';

const f = (n) => String(Math.round(n * 100) / 100);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const labelOpacity = (g) => Math.max(0, Math.min(1, (g - 0.55) / 0.3));

// parts:  [{ id, name, spec, offset: [dx,dy,dz] (offset at gap = 1), items, anchor: [x,y,z] }]
// guides: [{ from: { part, at }, to: { part, at } }] — dashed assembly lines that stretch with the gap.
export function explodedView({ parts, guides = [], unit = 20, gap = 0, labelW = 150, theme = THEME }) {
  const base = new Scene({ unit, theme });
  const R = parts.map((p) => {
    const sc = new Scene({ unit, theme });
    sc.add(p.items);
    return { p, r: sc.render(), v: base.P(p.offset ?? [0, 0, 0]), a: p.anchor ? base.P(p.anchor) : null };
  });
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { r, v } of R) for (const g of [0, 1]) {
    b[0] = Math.min(b[0], r.bounds[0] + v[0] * g); b[1] = Math.min(b[1], r.bounds[1] + v[1] * g);
    b[2] = Math.max(b[2], r.bounds[2] + v[0] * g); b[3] = Math.max(b[3], r.bounds[3] + v[1] * g);
  }
  const colX = b[2] + 28;
  const byId = new Map(R.map((x) => [x.p.id, x]));
  const c = theme.colors;

  let s = '<g class="xv-guides">';
  for (const gd of guides) {
    const A = base.P(gd.from.at), B = base.P(gd.to.at), va = byId.get(gd.from.part).v, vb = byId.get(gd.to.part).v;
    const d = `M${f(A[0] + va[0] * gap)} ${f(A[1] + va[1] * gap)}L${f(B[0] + vb[0] * gap)} ${f(B[1] + vb[1] * gap)}`;
    s += `<path d="${d}" data-g="${[A[0], A[1], va[0], va[1], B[0], B[1], vb[0], vb[1]].map(f).join(' ')}" fill="none" stroke="${c.dim}" stroke-width="0.8" stroke-dasharray="2 3"/>`;
  }
  s += '</g>';
  for (const { p, r, v, a } of R) {
    s += `<g class="xv-part" data-id="${p.id}" data-vx="${f(v[0])}" data-vy="${f(v[1])}" data-b="${r.bounds.map(f).join(' ')}" transform="translate(${f(v[0] * gap)} ${f(v[1] * gap)})">${r.body}`;
    if (a && p.name) {
      s += `<g class="xv-label" opacity="${labelOpacity(gap)}">`;
      s += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(colX - 8)}" y2="${f(a[1])}" stroke="${c.dim}" stroke-width="0.8"/>`;
      s += `<circle cx="${f(a[0])}" cy="${f(a[1])}" r="2.2" fill="${c.card}" stroke="${c.line}" stroke-width="1"/>`;
      s += `<text x="${f(colX)}" y="${f(a[1] - 1)}" font-family="${theme.mono}" font-size="10" font-weight="600" letter-spacing="0.8" fill="${c.text}">${esc(p.name.toUpperCase())}</text>`;
      if (p.spec) s += `<text x="${f(colX)}" y="${f(a[1] + 12)}" font-family="${theme.font}" font-size="10.5" fill="${c.muted}">${esc(p.spec)}</text>`;
      s += '</g>';
    }
    s += '</g>';
  }
  return { body: s, bounds: [b[0], b[1], colX + labelW, b[3]], colX, labelW };
}

// Scales the view so that it fits w × h at full gap, labels included.
export function fitExploded(build, { w, h, gap = 0, labelW = 150 }) {
  const m0 = build();
  const r0 = explodedView({ ...m0, unit: 20, labelW });
  const span = r0.bounds[2] - r0.bounds[0] - labelW - 28;
  const k = Math.min((w - labelW - 28) / span, h / (r0.bounds[3] - r0.bounds[1]));
  const r = explodedView({ ...build(), unit: 20 * k, gap, labelW });
  const [x0, y0, x1, y1] = r.bounds;
  const tx = (w - (x1 - x0)) / 2 - x0, ty = (h - (y1 - y0)) / 2 - y0;
  return `<g class="xv-wrap" data-t="${f(tx)} ${f(ty)}" data-col="${f(r.colX)} ${r.labelW}" transform="translate(${f(tx)} ${f(ty)})">${r.body}</g>`;
}
