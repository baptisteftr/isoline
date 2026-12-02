// iso.mjs — minimal isometric engine → SVG (thin strokes, opaque fills, one accent colour).
// Axes: x goes down-right, y goes down-left, z goes up. 1 unit = `unit` px.

const COS30 = Math.cos(Math.PI / 6);
const VIEW = [1, 1, 1]; // direction towards the camera
const EPS = 1e-6;

// ---------- vectors ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return l < EPS ? [0, 0, 0] : [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const f = (n) => String(Math.round(n * 100) / 100);
const ptsD = (pts, close) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + (close ? 'Z' : '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- theme ----------
export const THEME = {
  bg: '#1c1c1c',
  card: '#131313',
  stroke: 1,
  font: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  mono: "Menlo, 'SF Mono', monospace",
  colors: {
    line: '#e3e3e3', dim: '#8e8e8e', faint: '#2c2c2c', grid: '#333333',
    accent: '#56d9bb', accentFill: '#1f4a40', text: '#ededed', muted: '#8a8a8a',
    card: '#131313', channel: '#bdbdbd',
  },
  materials: {
    base:   { top: '#1e1e1e', left: '#181818', right: '#131313', stroke: '#e3e3e3' },
    soft:   { top: '#1a1a1a', left: '#161616', right: '#121212', stroke: '#8e8e8e' },
    accent: { top: '#1f433b', left: '#1a3832', right: '#162f2a', stroke: '#5ddcc0' },
  },
};

// ---------- 2D profiles ----------
export function rect(w, d, x0 = 0, y0 = 0) {
  return [[x0, y0], [x0 + w, y0], [x0 + w, y0 + d], [x0, y0 + d]];
}

export function roundRect(w, d, r = 0, { x0 = 0, y0 = 0, seg = 8, cornerLines = true } = {}) {
  if (r <= 0) return rect(w, d, x0, y0);
  r = Math.min(r, w / 2, d / 2);
  const out = [];
  const corners = [[x0 + w - r, y0 + r, -90], [x0 + w - r, y0 + d - r, 0], [x0 + r, y0 + d - r, 90], [x0 + r, y0 + r, 180]];
  for (const [cx, cy, a0] of corners) {
    for (let k = 0; k <= seg; k++) {
      const a = ((a0 + (90 * k) / seg) * Math.PI) / 180;
      out.push({ p: [cx + r * Math.cos(a), cy + r * Math.sin(a)], sharp: cornerLines && k === seg / 2 });
    }
  }
  return out;
}

export function circle(cx, cy, r, seg = 48) {
  const out = [];
  for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2;
    out.push({ p: [cx + r * Math.cos(a), cy + r * Math.sin(a)], sharp: false });
  }
  return out;
}

// Rounds the corners of a polygon (r: number or per-vertex array; 0 = sharp corner).
export function roundPolygon(pts, r, { seg = 6, cornerLines = true } = {}) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const ri = Array.isArray(r) ? r[i] : r;
    const A = pts[(i - 1 + n) % n], B = pts[i], C = pts[(i + 1) % n];
    if (!ri) { out.push({ p: B, sharp: true }); continue; }
    const dA = Math.hypot(A[0] - B[0], A[1] - B[1]), dC = Math.hypot(C[0] - B[0], C[1] - B[1]);
    const t1 = Math.min(ri, dA / 2) / dA, t2 = Math.min(ri, dC / 2) / dC;
    const P1 = [B[0] + (A[0] - B[0]) * t1, B[1] + (A[1] - B[1]) * t1];
    const P2 = [B[0] + (C[0] - B[0]) * t2, B[1] + (C[1] - B[1]) * t2];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, u = 1 - t;
      out.push({
        p: [u * u * P1[0] + 2 * u * t * B[0] + t * t * P2[0], u * u * P1[1] + 2 * u * t * B[1] + t * t * P2[1]],
        sharp: cornerLines && k === seg / 2,
      });
    }
  }
  return out;
}

function signedArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}

function bboxOf(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of points) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
  return { min, max };
}

// ---------- items ----------
class Item {
  // cls / delay: CSS animation class applied to the whole item (e.g. 'iso-fadein').
  constructor(opts = {}) { this.layer = opts.layer ?? 0; this.after = opts.after ?? []; this.cls = opts.cls; this.delay = opts.delay; }
}

// Solid: planar faces, back faces culled, only feature edges and silhouettes are stroked.
export class Solid extends Item {
  constructor(faces, material = 'base', opts = {}) {
    super(opts);
    this.faces = faces; this.material = material; this.width = opts.width;
    this.points = faces.flatMap((fc) => fc.pts);
    this.bbox = bboxOf(this.points);
    this.planes = faces.map((fc) => ({ p: fc.pts[0], n: fc.n, twoSided: false }));
  }
  draw(sc) {
    const m = typeof this.material === 'string' ? sc.theme.materials[this.material] : this.material;
    const vis = this.faces.map((fc) => dot(fc.n, VIEW) > EPS);
    let fills = '';
    const segs = new Map();
    this.faces.forEach((fc, i) => {
      if (!vis[i]) return;
      const pts = fc.pts.map((p) => sc.P(p));
      const n = fc.n;
      const tone = n[2] > 0.55 ? m.top : n[0] >= n[1] ? m.right : m.left;
      fills += `<path d="${ptsD(pts, true)}" fill="${tone}" stroke="${tone}" stroke-width="0.6" stroke-linejoin="round"/>`;
      fc.edges.forEach((flag, k) => {
        const on = flag === true || (flag === 'auto' && !vis[fc.nb[k]]);
        if (!on) return;
        const a = pts[k], b = pts[(k + 1) % pts.length];
        const ka = `${f(a[0])},${f(a[1])}`, kb = `${f(b[0])},${f(b[1])}`;
        segs.set(ka < kb ? ka + '|' + kb : kb + '|' + ka, [a, b]);
      });
    });
    const d = [...segs.values()].map(([a, b]) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`).join('');
    return `<g>${fills}<path d="${d}" fill="none" stroke="${m.stroke}" stroke-width="${this.width ?? sc.theme.stroke}" stroke-linecap="round"/></g>`;
  }
}

// Extrudes a 2D profile lying in the plane (o, u, v) along w.
export function extrude({ profile, o = [0, 0, 0], u = [1, 0, 0], v = [0, 1, 0], w = [0, 0, 1], material = 'base', ...opts }) {
  let pts = profile.map((q) => (Array.isArray(q) ? { p: q, sharp: true } : q));
  pts = pts.filter((q, i) => { const nx = pts[(i + 1) % pts.length]; return Math.hypot(q.p[0] - nx.p[0], q.p[1] - nx.p[1]) > 1e-5; });
  if (signedArea(pts.map((q) => q.p)) < 0) pts.reverse();
  const n = pts.length;
  const P = pts.map((q) => add(o, add(mul(u, q.p[0]), mul(v, q.p[1]))));
  const Q = P.map((p) => add(p, w));
  const nPlane = norm(cross(u, v));
  const sgn = dot(nPlane, w) >= 0 ? 1 : -1;
  const flag = (k) => (pts[k].sharp ? true : 'auto');
  const faces = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push({
      pts: [P[i], P[j], Q[j], Q[i]],
      n: norm(cross(sub(P[j], P[i]), nPlane)),
      edges: [true, flag(j), true, flag(i)],
      nb: [-1, j, -1, (i - 1 + n) % n],
    });
  }
  faces.push({ pts: P, n: mul(nPlane, -sgn), edges: P.map(() => true) });
  faces.push({ pts: Q, n: mul(nPlane, sgn), edges: Q.map(() => true) });
  return new Solid(faces, material, opts);
}

// Box (rounded corners in plan view) at `at`, size [w, d, h].
export function box({ at = [0, 0, 0], size = [1, 1, 1], r = 0, ...opts }) {
  const [w, d, h] = size;
  return extrude({ profile: roundRect(w, d, r), o: at, u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, h], ...opts });
}

// Vertical cylinder centred on (x, y), base at z.
export function cylinder({ center, r, h, seg = 48, ...opts }) {
  return extrude({ profile: circle(0, 0, r, seg), o: center, u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, h], ...opts });
}

// Prism: profile in the plane perpendicular to `axis`, extruded by `length`.
// axis x → profile (y, z); axis y → profile (x, z); axis z → profile (x, y).
export function prism({ profile, axis = 'x', at = [0, 0, 0], length = 1, ...opts }) {
  const U = { x: [0, 1, 0], y: [1, 0, 0], z: [1, 0, 0] }[axis];
  const V = { x: [0, 0, 1], y: [0, 0, 1], z: [0, 1, 0] }[axis];
  const W = { x: [length, 0, 0], y: [0, length, 0], z: [0, 0, length] }[axis];
  return extrude({ profile, o: at, u: U, v: V, w: W, ...opts });
}

// Decal: 2D drawing laid on a 3D plane (o + a·u + b·v). Text follows the plane's perspective.
export class Decal extends Item {
  constructor({ o, u, v, items, ...opts }) {
    super(opts);
    this.o = o; this.u = u; this.v = v; this.items = items;
    const loc = [];
    for (const it of items) {
      if (it.type === 'text') { const len = String(it.text).length * it.size * 0.62; loc.push(it.at, [it.at[0] + len, it.at[1]], [it.at[0] - len, it.at[1]]); }
      else for (const p of localPts(it)) loc.push(p);
    }
    this.points = loc.map(([a, b]) => this.at(a, b));
    this.bbox = bboxOf(this.points);
    this.planes = [{ p: o, n: norm(cross(u, v)), twoSided: true }];
  }
  at(a, b) { return add(this.o, add(mul(this.u, a), mul(this.v, b))); }
  draw(sc) {
    const Pu = sc.P(this.u), Pv = sc.P(this.v), Po = sc.P(this.o);
    const map = ([a, b]) => [Pu[0] * a + Pv[0] * b + Po[0], Pu[1] * a + Pv[1] * b + Po[1]];
    let out = '';
    for (const it of this.items) {
      if (it.type === 'text') {
        const k = sc.unit;
        const fam = it.mono === false ? sc.theme.font : sc.theme.mono;
        const m4 = (x) => (Math.round(x * 1e4) / 1e4).toString();
        out += `<text transform="matrix(${m4(Pu[0] / k)} ${m4(Pu[1] / k)} ${m4(Pv[0] / k)} ${m4(Pv[1] / k)} ${f(Po[0])} ${f(Po[1])})" x="${f(it.at[0] * k)}" y="${f(it.at[1] * k)}" font-size="${f(it.size * k)}" font-family="${fam}" font-weight="${it.weight ?? 500}" letter-spacing="${f((it.spacing ?? 0.08) * it.size * k)}" text-anchor="${it.anchor ?? 'start'}" fill="${sc.color(it.color ?? 'dim')}"${it.opacity !== undefined ? ` opacity="${it.opacity}"` : ''}${animAttrs([it.cls], it.delay)}>${esc(it.text)}</text>`;
        continue;
      }
      const pts = localPts(it).map(map);
      const closed = it.type !== 'line' && it.type !== 'arc';
      out += `<path d="${ptsD(pts, closed)}" ${strokeAttrs(sc, it)}/>`;
    }
    return `<g>${out}</g>`;
  }
}
export const decal = (opts) => new Decal(opts);

function localPts(it) {
  switch (it.type) {
    case 'line': case 'poly': return it.pts;
    case 'circle': return circle(it.c[0], it.c[1], it.r, it.seg ?? 36).map((q) => q.p);
    case 'rect': return roundRect(it.w, it.h, it.r ?? 0, { x0: it.x, y0: it.y }).map((q) => (Array.isArray(q) ? q : q.p));
    case 'arc': {
      const out = [], seg = it.seg ?? 24;
      for (let k = 0; k <= seg; k++) { const a = ((it.from + ((it.to - it.from) * k) / seg) * Math.PI) / 180; out.push([it.c[0] + it.r * Math.cos(a), it.c[1] + it.r * Math.sin(a)]); }
      return out;
    }
    default: return [];
  }
}

function strokeAttrs(sc, it) {
  const s = it.stroke === null ? 'none' : sc.color(it.stroke ?? 'line');
  const fill = it.fill ? sc.color(it.fill) : 'none';
  let a = `fill="${fill}" stroke="${s}" stroke-width="${it.width ?? sc.theme.stroke}" stroke-linecap="round" stroke-linejoin="round"`;
  if (it.dash) a += ` stroke-dasharray="${it.dash}"`;
  if (it.opacity !== undefined && it.opacity !== null) a += ` opacity="${it.opacity}"`;
  a += animAttrs(it.flow ? ['iso-flow', it.cls] : [it.cls], it.delay);
  if (it.cls && it.cls.includes('iso-draw')) a += ' pathLength="100"';
  return a;
}

function animAttrs(classes, delay) {
  const c = classes.filter(Boolean).join(' ');
  return (c ? ` class="${c}"` : '') + (delay ? ` style="animation-delay:${delay}s"` : '');
}

// 3D path: cables, ground conduits (channel), leader lines. flow = animated accent dashes.
export class Path3 extends Item {
  constructor({ pts, round = 0, stroke = 'line', width, dash, flow = false, flowDelay, channel = 0, opacity, dot: endDot, march = false, ping = false, ...opts }) {
    super(opts);
    this.pts = round ? roundPolyline(pts, round) : pts;
    Object.assign(this, { stroke, width, dash, flow, flowDelay, channel, opacity, endDot, march, ping });
    this.points = this.pts;
    this.bbox = bboxOf(this.pts);
    this.planes = [];
  }
  draw(sc) {
    const pts = this.pts.map((p) => sc.P(p));
    const d = ptsD(pts, false);
    let out = '';
    if (this.channel) {
      out += `<path d="${d}" fill="none" stroke="${sc.color('channel')}" stroke-width="${this.channel + 2}" stroke-linecap="round" stroke-linejoin="round"/>`;
      out += `<path d="${d}" fill="none" stroke="${sc.color('card')}" stroke-width="${this.channel}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (this.stroke) {
      out += `<path d="${d}" ${strokeAttrs(sc, { stroke: this.stroke, width: this.width, dash: this.dash, opacity: this.opacity, cls: this.march && 'iso-march' })}/>`;
    }
    if (this.flow) out += `<path d="${d}" fill="none" stroke="${sc.color('accent')}" stroke-width="${this.channel ? 1.6 : 1.4}" stroke-linecap="round" stroke-dasharray="2.5 5.5"${animAttrs(['iso-flow'], this.flowDelay)}/>`;
    if (this.endDot && this.ping) { const e = pts[pts.length - 1]; out += `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="3" fill="none" stroke="${sc.color(this.endDot)}" stroke-width="1" opacity="0" class="iso-ping"/>`; }
    if (this.endDot) { const e = pts[pts.length - 1]; out += `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="2" fill="${sc.color('card')}" stroke="${sc.color(this.endDot)}" stroke-width="1"/>`; }
    return `<g>${out}</g>`;
  }
}
export const path3 = (opts) => new Path3(opts);

export function roundPolyline(pts, r, seg = 8) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1], B = pts[i], C = pts[i + 1];
    const dA = Math.hypot(...sub(A, B)), dC = Math.hypot(...sub(C, B));
    const P1 = lerp(B, A, Math.min(r, dA / 2) / dA), P2 = lerp(B, C, Math.min(r, dC / 2) / dC);
    for (let k = 0; k <= seg; k++) { const t = k / seg; out.push(add(add(mul(P1, (1 - t) ** 2), mul(B, 2 * (1 - t) * t)), mul(P2, t * t))); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Cable sagging between a and b.
export function sag(a, b, amount = 0.5, seg = 24) {
  const out = [];
  for (let k = 0; k <= seg; k++) { const t = k / seg; const p = lerp(a, b, t); p[2] -= amount * 4 * t * (1 - t); out.push(p); }
  return out;
}

// ---------- composites ----------
// Base plate: rounded slab + inner step + grid + screws + ticks. Returns { items, top }.
export function plate({ at = [0, 0, 0], size, r = 0.7, h = 0.35, lip = 0.3, grid = 1.25, labels = [], ticks = true }) {
  const [x, y, z] = at, [w, d] = size;
  const items = [];
  items.push(box({ at, size: [w, d, h], r }));
  items.push(box({ at: [x + lip, y + lip, z + h], size: [w - 2 * lip, d - 2 * lip, 0.08], r: Math.max(r - lip, 0.15) }));
  const top = z + h + 0.08;
  const g = [];
  const m = lip + 0.55;
  for (let gx = x + m + grid * 0.6; gx < x + w - m; gx += grid) g.push({ type: 'line', pts: [[gx, y + m], [gx, y + d - m]], stroke: 'grid', width: 0.8 });
  for (let gy = y + m + grid * 0.6; gy < y + d - m; gy += grid) g.push({ type: 'line', pts: [[x + m, gy], [x + w - m, gy]], stroke: 'grid', width: 0.8 });
  for (const [cx, cy] of [[x + lip + 0.32, y + lip + 0.32], [x + w - lip - 0.32, y + lip + 0.32], [x + w - lip - 0.32, y + d - lip - 0.32], [x + lip + 0.32, y + d - lip - 0.32]]) {
    g.push({ type: 'circle', c: [cx, cy], r: 0.13, stroke: 'line', width: 0.9 });
    g.push({ type: 'circle', c: [cx, cy], r: 0.03, stroke: 'line', width: 0.9 });
  }
  for (const l of labels) g.push({ type: 'text', size: 0.36, color: 'dim', ...l });
  items.push(decal({ o: [0, 0, top], u: [1, 0, 0], v: [0, 1, 0], items: g }));
  if (ticks) {
    const t = [];
    for (let k = 0; k < 4; k++) t.push({ type: 'line', pts: [[w - 2.2 + k * 0.22, 0.09], [w - 2.2 + k * 0.22, h - 0.09]], stroke: 'dim', width: 0.8 });
    items.push(decal({ o: [x, y + d, z + h], u: [1, 0, 0], v: [0, 0, -1], items: t }));
  }
  return { items, top };
}

// Floating tag (accent panel + mono text + dashed leader line to `target`).
export function tag({ at, lines, w = 2, h = 0.8, target, cls, delay }) {
  const [x, y, z] = at;
  const panel = box({ at: [x, y, z], size: [w, 0.12, h], material: 'accent', layer: 2, cls, delay });
  const txt = lines.map((s, i) => ({ type: 'text', text: s, at: [0.18, 0.3 + i * 0.3], size: i === 0 ? 0.2 : 0.24, color: 'accent', weight: 600 }));
  const label = decal({ o: [x, y + 0.12, z + h], u: [1, 0, 0], v: [0, 0, -1], items: txt, layer: 2, after: [panel], cls, delay });
  const items = [panel, label];
  if (target) items.push(path3({ pts: [[x + w / 2, y + 0.06, z], target], stroke: 'accent', width: 0.9, dash: '2 3', dot: 'accent', layer: 2, march: true, ping: true, cls, delay }));
  return items;
}

// ---------- scene ----------
export class Scene {
  constructor({ unit = 20, theme = THEME } = {}) { this.unit = unit; this.theme = theme; this.items = []; }
  P(p) { const u = this.unit; return [(p[0] - p[1]) * COS30 * u, (p[0] + p[1]) * 0.5 * u - p[2] * u]; }
  color(c) { return this.theme.colors[c] ?? c; }
  add(...items) { for (const it of items.flat(Infinity)) this.items.push(it); return this; }

  // Painter's sort: topological order over pairs that overlap on screen, using bounding-box axis
  // separation, then separating planes, then centre depth. `after` forces an order.
  sorted() {
    const out = [];
    const layers = [...new Set(this.items.map((i) => i.layer))].sort((a, b) => a - b);
    for (const L of layers) out.push(...this.topo(this.items.filter((i) => i.layer === L)));
    return out;
  }
  topo(items) {
    const n = items.length;
    const idx = new Map(items.map((it, i) => [it, i]));
    const sb = items.map((it) => this.screenBox(it.bbox));
    const hulls = items.map((it) => hull(it.points.map((q) => this.P(q))));
    const depth = items.map(({ bbox: { min, max } }) => (min[0] + max[0] + min[1] + max[1] + min[2] + max[2]) / 2);
    const succ = items.map(() => new Set()), indeg = new Array(n).fill(0);
    const link = (a, b) => { if (!succ[a].has(b)) { succ[a].add(b); indeg[b]++; } };
    const forced = new Set();
    items.forEach((it, i) => it.after.forEach((o) => { const j = idx.get(o); if (j !== undefined) { link(j, i); forced.add(Math.min(i, j) + ':' + Math.max(i, j)); } }));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (forced.has(i + ':' + j)) continue;
      const A = sb[i], B = sb[j];
      if (A[2] <= B[0] + 0.5 || B[2] <= A[0] + 0.5 || A[3] <= B[1] + 0.5 || B[3] <= A[1] + 0.5) continue;
      if (!hullsOverlap(hulls[i], hulls[j])) continue;
      let c = cmpBox(items[i].bbox, items[j].bbox) || cmpPlanes(items[i], items[j]) || -cmpPlanes(items[j], items[i]);
      if (c === 0) c = depth[i] <= depth[j] ? -1 : 1;
      if (c < 0) link(i, j); else link(j, i);
    }
    const done = new Array(n).fill(false), order = [];
    for (let step = 0; step < n; step++) {
      let best = -1;
      for (let i = 0; i < n; i++) if (!done[i] && indeg[i] === 0 && (best < 0 || depth[i] < depth[best])) best = i;
      if (best < 0) for (let i = 0; i < n; i++) if (!done[i] && (best < 0 || indeg[i] < indeg[best] || (indeg[i] === indeg[best] && depth[i] < depth[best]))) best = i;
      done[best] = true; order.push(items[best]);
      for (const s of succ[best]) indeg[s]--;
    }
    return order;
  }
  screenBox({ min, max }) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
      const [sx, sy] = this.P([x, y, z]);
      b[0] = Math.min(b[0], sx); b[1] = Math.min(b[1], sy); b[2] = Math.max(b[2], sx); b[3] = Math.max(b[3], sy);
    }
    return b;
  }
  render() {
    const body = this.sorted().map((it) => (it.cls ? `<g${animAttrs([it.cls], it.delay)}>${it.draw(this)}</g>` : it.draw(this))).join('\n');
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const it of this.items) { const s = this.screenBox(it.bbox); b[0] = Math.min(b[0], s[0]); b[1] = Math.min(b[1], s[1]); b[2] = Math.max(b[2], s[2]); b[3] = Math.max(b[3], s[3]); }
    return { body, bounds: b };
  }
}

// 2D convex hull (monotone chain) and separating-axis overlap test.
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function hullsOverlap(A, B, margin = 0.75) {
  for (const H of [A, B]) {
    const n = H.length;
    if (n < 2) continue;
    for (let i = 0; i < n; i++) {
      const a = H[i], b = H[(i + 1) % n];
      const ax = -(b[1] - a[1]), ay = b[0] - a[0];
      const l = Math.hypot(ax, ay); if (l < 1e-9) continue;
      const pr = (P) => { let mn = Infinity, mx = -Infinity; for (const q of P) { const d = (q[0] * ax + q[1] * ay) / l; mn = Math.min(mn, d); mx = Math.max(mx, d); } return [mn, mx]; };
      const [a0, a1] = pr(A), [b0, b1] = pr(B);
      if (a1 <= b0 + margin || b1 <= a0 + margin) return false;
    }
  }
  return true;
}

// Does one of A's faces (or its decal plane) separate B? -1 = A first, 1 = B first, 0 = unknown.
function cmpPlanes(A, B) {
  for (const { p, n, twoSided } of A.planes) {
    const vn = dot(n, VIEW);
    if (Math.abs(vn) < EPS) continue;
    let pos = true, neg = true;
    for (const q of B.points) {
      const d = dot(sub(q, p), n);
      if (d < -1e-4) pos = false;
      if (d > 1e-4) neg = false;
      if (!pos && !neg) break;
    }
    if (pos && !neg) return vn > 0 ? -1 : 1;
    if (neg && !pos && twoSided) return vn > 0 ? 1 : -1;
  }
  return 0;
}

function cmpBox(A, B) {
  for (const k of [2, 0, 1]) {
    if (A.max[k] <= B.min[k] + EPS) return -1;
    if (B.max[k] <= A.min[k] + EPS) return 1;
  }
  return 0;
}

// Morph: the item is built at t=0 and t=1; every path interpolates its `d` (SMIL).
// Use it to grow a bar, fill a tank, raise a gauge… The PNG shows the final state.
export class Morph extends Item {
  constructor(make, { dur = 1, delay = 0, ease = '0.2 0.8 0.2 1', ...opts } = {}) {
    super(opts);
    this.a = make(0); this.b = make(1);
    Object.assign(this, { bbox: this.b.bbox, points: this.b.points, planes: this.b.planes, dur, delay, ease });
  }
  draw(sc) {
    const A = this.a.draw(sc), B = this.b.draw(sc);
    const dA = [...A.matchAll(/<path d="([^"]*)"/g)].map((m) => m[1]);
    const nums = (d) => (d.match(/-?[\d.]+/g) || []).length;
    const T = this.delay + this.dur;
    const kt = `0;${(this.delay / T).toFixed(3)};1`;
    let i = 0;
    return B.replace(/<path d="([^"]*)"([^>]*?)\/>/g, (m, d, rest) => {
      const d0 = dA[i++];
      if (!d0 || nums(d0) !== nums(d) || d0.replace(/[\d.-]+/g, '') !== d.replace(/[\d.-]+/g, '')) return m;
      return `<path d="${d}"${rest}><animate attributeName="d" values="${d0};${d0};${d}" keyTimes="${kt}" calcMode="spline" keySplines="0 0 1 1;${this.ease}" dur="${T}s" fill="freeze"/></path>`;
    });
  }
}
export const morph = (make, opts) => new Morph(make, opts);

const charge = [0, 1, 2, 3, 4].map((j) => `.iso-ch${j}{animation:iso-ch${j} 3.2s linear infinite}@keyframes iso-ch${j}{0%,${8 + j * 15}%{opacity:.15}${11 + j * 15}%,90%{opacity:1}100%{opacity:.15}}`).join('');

// Animation library (classes set through `cls`). Disabled when the user prefers reduced motion.
export const ANIM_CSS = [
  '.iso-flow{animation:iso-flow 1.1s linear infinite}@keyframes iso-flow{to{stroke-dashoffset:-16}}',
  '.iso-march{animation:iso-march .9s linear infinite}@keyframes iso-march{to{stroke-dashoffset:-10}}',
  '.iso-wave{animation:iso-wave 1.8s ease-out infinite}@keyframes iso-wave{0%{opacity:0}25%{opacity:1}70%,100%{opacity:0}}',
  '.iso-blink{animation:iso-blink 1.4s steps(1) infinite}@keyframes iso-blink{0%,55%{opacity:1}56%,100%{opacity:.2}}',
  '.iso-ping{transform-box:fill-box;transform-origin:center;animation:iso-ping 2.4s ease-out infinite}@keyframes iso-ping{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(2.6)}}',
  '.iso-glow{animation:iso-glow 3s ease-in-out infinite}@keyframes iso-glow{0%,100%{opacity:.3}50%{opacity:1}}',
  '.iso-draw{animation:iso-draw 4s ease-in-out infinite}@keyframes iso-draw{0%{stroke-dasharray:100;stroke-dashoffset:100}55%,80%{stroke-dasharray:100;stroke-dashoffset:0}100%{stroke-dasharray:100;stroke-dashoffset:-100}}',
  '.iso-fadein{animation:iso-fadein .6s ease-out both}@keyframes iso-fadein{from{opacity:0}to{opacity:1}}',
  charge,
  '@media (prefers-reduced-motion:reduce){[class^=iso-],[class*=" iso-"]{animation:none!important}}',
].join('');
export const FLOW_CSS = ANIM_CSS; // backwards-compatible alias
