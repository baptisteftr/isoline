# isoline API reference

All imports come from `'isoline'` (engine), `'isoline/card'` and `'isoline/explode'`.

## Coordinates

- `x` goes down-right on screen, `y` goes down-left, `z` goes up. Units are abstract; `Scene({ unit })` sets the pixel size of one unit.
- Faces facing the viewer: top (+z), right (+x), left (+y). Put details (screens, doors, LEDs) on those faces.
- Point-on-face decal planes (`o`, `u`, `v`) that read correctly:
  - top face at height z: `o: [0, 0, z], u: [1, 0, 0], v: [0, 1, 0]` → local coordinates = world x, y; text reads down-right.
  - +y face (left) at y = Y: `o: [x0, Y, zTop], u: [1, 0, 0], v: [0, 0, -1]` → a = along x, b = down from zTop.
  - +x face (right) at x = X: `o: [X, yMax, zTop], u: [0, -1, 0], v: [0, 0, -1]`.
  - screen-facing plane (signal waves): `u: [Math.SQRT1_2, -Math.SQRT1_2, 0], v: [0, 0, -1]`.

## Scene

```js
const s = new Scene({ unit = 20, theme = THEME });
s.add(item | [items] …);            // nested arrays are flattened
s.render() → { body: '<g>…</g>', bounds: [x0, y0, x1, y1] }
```

Every item accepts `{ layer = 0, after = [], cls, delay }`:
- `layer`: higher layers are always drawn on top.
- `after`: items this one must be drawn after.
- `cls`, `delay`: CSS animation class for the whole item (e.g. `cls: 'iso-fadein', delay: 1.6`).

## Solids

| function | meaning |
|---|---|
| `box({ at, size: [w, d, h], r = 0, material })` | box; `r` rounds the corners in plan view |
| `cylinder({ center: [x, y, z], r, h, seg = 48, material })` | vertical cylinder, base at z |
| `prism({ profile, axis = 'x', at, length, material })` | extrudes a 2D profile; axis x → profile in (y, z), y → (x, z), z → (x, y). House = pentagon along x, car = side profile along y, wheel = circle along y |
| `extrude({ profile, o, u, v, w, material })` | general case: profile in plane (o, u, v), extruded along vector w (sloped roofs, solar panels) |

`material`: `'base'` (default), `'soft'` (dimmer strokes), `'accent'` (teal), or `{ top, left, right, stroke }`.

Profiles: `rect(w, d, x0, y0)`, `roundRect(w, d, r, { x0, y0, seg, cornerLines })`, `circle(cx, cy, r, seg)`, `roundPolygon(points, r | r[], { seg, cornerLines })`. A profile point can be `[a, b]` (sharp corner, its edge is stroked) or `{ p: [a, b], sharp: false }` (smooth: only drawn when it is a silhouette). `cornerLines` draws one edge line in the middle of each rounded corner, as illustrators do.

## Decals

```js
decal({ o, u, v, items, after, layer })
```
Local point `[a, b]` → world `o + a·u + b·v`. Item types:

| type | fields |
|---|---|
| `line` | `pts` (open polyline) |
| `poly` | `pts` (closed) |
| `rect` | `x, y, w, h, r` |
| `circle` | `c: [a, b], r` |
| `arc` | `c, r, from, to` (degrees) |
| `text` | `text, at: [a, b], size` (in units), `anchor`, `color`, `weight`, `spacing`, `mono = true` |

Shared fields: `stroke` (`'line'` default, `'dim'`, `'grid'`, `'accent'`, any CSS colour, or `null`), `fill` (`'accentFill'`, `'accent'`, …), `width`, `dash`, `opacity`, `cls`, `delay`.

## Paths, cables, tags

| function | meaning |
|---|---|
| `path3({ pts, round, stroke, width, dash, flow, flowDelay, channel, march, dot, ping })` | 3D polyline. `round` rounds the corners. `channel: 5` = outlined ground conduit. `flow: true` = animated teal dashes. `march: true` = dashes walking along the path. `dot: 'accent'` = end dot; `ping: true` adds a ripple on it |
| `sag(a, b, amount = 0.5)` | points of a sagging cable from a to b (feed it to `path3`) |
| `roundPolyline(pts, r)` | rounded polyline |
| `plate({ at, size: [w, d], r, h, lip, grid, labels: [{ text, at }], ticks })` | base plate → `{ items, top }`; `top` is the z of its top surface |
| `tag({ at, lines: [small, big], w = 2, h = 0.8, target, cls, delay })` | floating accent tag with a dashed leader to `target` |

## Animation

CSS classes (set them with `cls` on decal items, paths or whole items). They are disabled under `prefers-reduced-motion`.

| class | effect |
|---|---|
| `iso-flow` | dashes flow along a path (same as `flow: true`) |
| `iso-march` | dashes walk along a dashed line (same as `march: true`) |
| `iso-wave` | fades in and out; stagger with `delay` for radio waves |
| `iso-blink` | LED blink |
| `iso-ping` | ring growing and fading; set `opacity: 0` so the still PNG doesn't show it |
| `iso-glow` | slow breathing (screens, solar cells) |
| `iso-draw` | an arc or line drawing itself in a loop |
| `iso-ch0` … `iso-ch4` | cumulative fill of a 5-segment gauge (bottom segment = `iso-ch0`) |
| `iso-fadein` | appears once, after `delay` |

Geometry that changes (bar growing, tank filling) uses `morph`:

```js
s.add(morph((t) => box({ at, size: [0.9, 0.9, Math.max(0.05, h * t)] }), { delay: 0.2, dur: 0.9 }));
```
It builds the item at t = 0 and t = 1 and interpolates each SVG path (SMIL). Keep t = 0 slightly above zero so both states have the same structure. The PNG shows t = 1.

## Cards and boards (`isoline/card`)

- `card({ x, y, w = 380, h = 560, title, meta, kpi, unit, sub, build, rows, grid })`: `rows: [{ label, value, mark }]` (`mark: true` = accent dash, `false` = grey dash, omitted = none); `grid: [{ label, value, accent }]` for 2–3 columns instead of rows.
- `board({ cards, cols, footer: [left, centre, right] })` → a complete `<svg>` with the animation CSS.
- `fitScene(build, { x, y, w, h })` renders a scene scaled to fit a box, with constant stroke width.

## Exploded views (`isoline/explode`)

- `explodedView({ parts, guides, unit, gap, labelW })` → `{ body, bounds, colX, labelW }`.
- `fitExploded(build, { w, h, gap })` → fitted `<g>`.
- In the generated HTML, `window.isoline.set(g)` sets the gap (0 to 1) and `window.isoline.to(g)` animates to it.

## Theme

`THEME` holds `bg`, `card`, `stroke` (width), `font`, `mono`, `colors` (`line`, `dim`, `grid`, `accent`, `accentFill`, `text`, `muted`, `card`, `channel`) and `materials`. To restyle, copy it, change it and pass `theme` to `Scene`, `card` and `board`. Keep the single-accent rule.
