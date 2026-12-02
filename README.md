# isoline

**Isometric line-art illustrations, from code.** Thin light strokes on near-black, one teal accent, animated SVG. Made for dashboards, product pages and docs: IoT devices, energy scenes, 3D charts and interactive exploded views.

It ships as a **Claude Code skill** (ask *"draw an isometric card of our gateway"* and Claude builds and checks the scene) and works as a **zero-dependency JS library** too.

**[Live demos](https://baptisteftr.github.io/isoline/)** · [Français](README.fr.md)

<p align="center"><img src="docs/cards.svg" alt="Three dashboard cards: a house with solar panels, battery and electric car; an IoT gateway with sensors; a 3D bar chart" width="100%"></p>

<p align="center"><img src="docs/sensor-loop.svg" alt="Exploded view of a soil sensor: probe, enclosure, battery, radio board, lid and antenna separating and coming back together" width="420"></p>

<p align="center"><a href="https://baptisteftr.github.io/isoline/sensor.html">Try the interactive exploded view →</a></p>

## What you get

- **Real 3D, flat look.** Scenes are described in 3D units (boxes, cylinders, extruded profiles, sloped slabs). The engine projects them, culls hidden faces, strokes only real edges and silhouettes, and sorts depth for you.
- **Surfaces that carry detail.** Screens, LEDs, doors, labels and grids are drawn *on* faces and follow their perspective, monospace text included.
- **Motion that means something.** Energy flowing through cables, radio waves, blinking LEDs, a battery charging, bars growing on load. It is pure CSS/SMIL inside the SVG, so it plays in an `<img>` tag and on GitHub, and it respects `prefers-reduced-motion`.
- **Exploded views.** List a device's parts bottom to top and get an interactive page (Assembled / Open / Exploded, gap slider, labels, assembly guides, auto-framing) plus a self-playing loop SVG.
- **Dashboard cards.** Title, KPI, illustration and rows, laid out like the cards above.

## Use it with Claude Code

```text
/plugin marketplace add baptisteftr/isoline
/plugin install isoline@isoline
```

Then just ask, for example:

> Draw an isometric card showing a heat pump connected to a house, with the energy flow animated.
>
> Make an exploded view of our smart plug: shell, relay board, button, LED ring.

Claude writes the scene file, renders a preview, **looks at it** and fixes overlaps before giving you the SVG/PNG/HTML. PNG export uses an optional dependency; the first time, Claude will offer to install it.

## Use it without Claude

```bash
git clone https://github.com/baptisteftr/isoline.git
cd isoline/skills/isoline && npm install   # optional, only for PNG export
npm run demo                               # renders the examples into ./out
```

A scene is a module that returns a `Scene`:

```js
import { Scene, plate, box, cylinder, decal } from 'isoline';

export function build(unit) {
  const s = new Scene({ unit });
  const P = plate({ size: [8, 6], labels: [{ text: 'HUB · ZIGBEE', at: [0.9, 5.4] }] });
  s.add(P.items);
  const hub = box({ at: [2, 1.5, P.top], size: [4, 3, 1.1], r: 0.5 });
  s.add(hub, decal({ o: [0, 0, P.top + 1.1], u: [1, 0, 0], v: [0, 1, 0], after: [hub], items: [
    { type: 'circle', c: [4, 3], r: 0.6, stroke: 'accent', cls: 'iso-glow' },
  ] }));
  s.add(cylinder({ center: [6.8, 4.6, P.top], r: 0.5, h: 0.3, material: 'accent' }));
  return s;
}
```

| command (from `skills/isoline`) | output |
|---|---|
| `node scripts/render.mjs a.mjs b.mjs --name board` | dashboard cards → `board.svg` / `.png` / `.html` |
| `node scripts/render.mjs scene.mjs --bare` | the illustration alone |
| `node scripts/explode.mjs scene.mjs` | interactive exploded view + loop SVG + PNG |
| `node scripts/preview.mjs scene.mjs` | big PNG preview for reviewing a scene |

Scene files can live anywhere: the scripts resolve `import … from 'isoline'` for you. The full API is in [`skills/isoline/references/api.md`](skills/isoline/references/api.md); [`examples/`](skills/isoline/examples) has a house with a car, a gateway, a bar chart and an exploded sensor.

## How it works

1. **Projection:** `(x, y, z) → ((x − y)·cos 30°, (x + y)·sin 30° − z)`. A 3D offset is a 2D translation, which is why exploded views are cheap to animate.
2. **Solids** are extruded profiles. A face is drawn only if it faces the viewer. Edges are stroked only at sharp corners and silhouettes, so cylinders and rounded corners stay clean.
3. **Depth sorting:** a topological sort over the pairs that really overlap on screen (convex hulls), using bounding-box separation, then separating planes, then centre depth. `after` and `layer` cover the rare edge cases.
4. **Decals** are 2D drawings mapped onto a 3D plane with one affine transform.
5. **Animation:** CSS classes for loops; for geometry that changes, `morph` builds the item at two states and interpolates every path with SMIL.

## Limitations

- No transparency: fills are opaque, so there are no glass parts yet.
- Exploded views move along one axis. Parts flying off in several directions can be drawn in the wrong order.
- Text uses system fonts (Helvetica Neue / Menlo with fallbacks). For pixel-identical renders everywhere, embed your own font.

## Credits

The visual style is inspired by the isometric dashboard cards shared by [illos.dev](https://illos.dev). This project is an independent implementation: all code and scenes are original.

## License

[MIT](LICENSE)
