---
name: isoline
description: Draws isometric line-art illustrations — thin light strokes on near-black, one teal accent — as animated SVG/PNG, from code. Use when the user wants an isometric illustration, a dashboard card with a 3D-looking illustration, a product or IoT device drawn in line art, an exploded view of a device with a gap slider, a 3D bar chart or other data drawn in iso, or a scene such as a house with solar panels, a battery and an EV with animated energy flows.
---

# isoline — isometric line-art illustrations

You describe a scene in 3D units with a small JS engine; the scripts project it, sort it, and write SVG (animated), PNG and HTML. Never hand-write SVG coordinates: the engine does the projection and the depth sorting.

Paths below are relative to this skill's directory (`<skill>`). Scene files can live anywhere (usually in the user's project, e.g. `illustrations/`); they import the engine as `'isoline'`, which the scripts resolve.

## Workflow

0. **Plate or no plate?** A card or bare scene can sit on a `plate()` (rounded slab, screws, faint grid) or stand alone on empty ground. If the user has not said so (« sans socle », "no base", "on a plate", "standalone"…), ask before writing the scene — one short question with two choices: **with a plate** (the usual isoline look) or **without** (objects only). Use your question tool if you have one; otherwise ask in one sentence and wait for the answer. Ask once per request, not once per card: the choice applies to every scene of the deliverable. Exploded views never have a plate: do not ask for them.
1. **Pick the output.** Dashboard card(s) → card scene. Device you want to take apart → exploded scene. Illustration alone → card scene rendered with `--bare`.
2. **Sketch in units before coding.** 1 unit ≈ one grid cell. With a plate, lay everything on it; without, everything stands on z = 0. Decide which ONE element carries the message: it alone gets `material: 'accent'` / `stroke: 'accent'`.
3. **Write the scene file** (skeletons below; start from the closest file in `<skill>/examples/`).
4. **Preview and look at it:** `node <skill>/scripts/preview.mjs scene.mjs --out <dir>` then open `<dir>/<name>-preview.png` with the Read tool. Fix what you see — wrong overlaps, labels colliding, a tag covering something, parts touching in an exploded view — and preview again. Do not skip this loop: most problems are only visible in the image.
5. **Render the deliverable:**
   - cards: `node <skill>/scripts/render.mjs a.mjs b.mjs c.mjs --name board --out <dir>` → `board.svg` (animated), `board.png`, `board.html`
   - bare: `node <skill>/scripts/render.mjs scene.mjs --bare --out <dir>`
   - exploded: `node <skill>/scripts/explode.mjs scene.mjs --out <dir>` → interactive `name.html`, `name-loop.svg` (self-playing), `name.png`
6. If a script prints `PNG skipped`, run the `npm install --prefix …` command it prints (one-time, installs the optional rasterizer). SVG and HTML never need it.

## Style rules (keep them — they are the look)

- Near-black opaque fills, light 1px strokes, a single teal accent. No gradients, glows, drop shadows or extra colours.
- With a plate (step 0), the whole scene sits on one `plate()`. Without a plate, the ground is z = 0: objects, ground sensors and conduits start there. Do not draw a substitute floor, grid or shadow. Text that would have gone on the plate goes on an object with `decal`, or is dropped. Exploded views always float.
- Technical text is UPPERCASE monospace laid on surfaces with `decal` (it follows the plane's perspective). Keep it short: `HOME · 9 KWP`, `VALVE 3`.
- At most one floating `tag()` per scene, with a dashed leader to what it describes.
- Motion carries meaning (energy flowing, a signal, a level filling) and stays subtle. Never rotate 3D objects: screen rotation breaks the projection.
- Data in a card must be consistent: rows add up to the KPI, the accent bar is the max, and so on.

## Card scene skeleton

```js
import { Scene, plate, box, cylinder, prism, decal, path3, tag, morph } from 'isoline';

export function build(unit) {
  const s = new Scene({ unit });
  const P = plate({ size: [10, 7], labels: [{ text: 'GATEWAY · LORA', at: [0.9, 6.4] }] });
  s.add(P.items);
  const G = P.top;                                   // z of the plate's top surface
  // Without a plate (step 0): drop the three lines above and use `const G = 0;`
  const dev = box({ at: [2, 1.5, G], size: [4.5, 3, 1.3], r: 0.45 });
  s.add(dev);
  s.add(decal({ o: [0, 0, G + 1.3], u: [1, 0, 0], v: [0, 1, 0], after: [dev], items: [
    { type: 'rect', x: 4.2, y: 2, w: 1.5, h: 0.8, r: 0.08, stroke: 'accent' },
  ] }));
  return s;
}

export const meta = {                                // card text (omit for --bare only)
  title: 'Gateway', meta: 'Online', kpi: '24', unit: 'sensors', sub: 'Last sync 2 min ago',
  rows: [{ label: 'Open valves', value: '3', mark: true }, { label: 'Signal', value: '−62 dBm', mark: false }],
};
```

## Exploded scene skeleton

```js
import { box, cylinder, decal } from 'isoline';

export function build() {
  const tray = box({ at: [0, 0, 0], size: [4, 4, 0.45], r: 0.6 });
  const pcb  = box({ at: [0.3, 0.3, 1.5], size: [3.4, 3.4, 0.08], r: 0.2, material: 'accent' });
  const lid  = box({ at: [0, 0, 0.45], size: [4, 4, 1.6], r: 0.6 });
  return {
    parts: [                                          // bottom → top = draw order
      { id: 'tray', name: 'Enclosure', spec: 'PC/ABS · IP67', offset: [0, 0, 0],   items: [tray], anchor: [3.82, 0.18, 0.22] },
      { id: 'pcb',  name: 'Radio board', spec: 'LoRa 868 MHz', offset: [0, 0, 2.6], items: [pcb],  anchor: [3.64, 0.36, 1.54] },
      { id: 'lid',  name: 'Lid', spec: 'e-ink display',     offset: [0, 0, 5.2], items: [lid],  anchor: [3.82, 0.18, 1.25] },
    ],
    guides: [{ from: { part: 'tray', at: [0.18, 3.82, 0.45] }, to: { part: 'lid', at: [0.18, 3.82, 0.45] } }],
  };
}
export const meta = { title: 'Soil sensor', meta: 'Exploded view', kpi: '3', unit: 'parts', sub: '' };
```

Exploded-view rules:
- Parts are listed bottom to top. A part that encloses others (a lid) comes after them, so it covers them when assembled.
- `offset` is the displacement at 100 % gap. A flat 4 × 4 part covers about 4 units of screen height, so leave about 2.5 units of empty z between consecutive parts or they overlap when exploded.
- `anchor` is the part's right-most point (its label line starts there).
- Explode along a single axis (z). Parts moving in several directions can end up drawn in the wrong order.

## Depth sorting gotchas

The engine sorts automatically: bounding-box separation, then separating planes, then centre depth. When something is drawn in the wrong order:
- put the item that should be in front after the other with `after: [otherItem]` (e.g. a panel on a roof, wheels next to a car body);
- or use `layer: 1` (or 2) for things that must always be on top (overhead wires, signal waves, tags).
- A decal must be `after:` the surface it sits on when it is coplanar with it.
- Keep wall-mounted items and cables ending exactly on surfaces, not inside them.

## Reference

The full API (primitives, decal item types, animation classes, `morph`, cards, theme) is in `references/api.md`. Read it before using something not shown above. The four files in `examples/` cover most patterns: house, roof, panels and car (`energy`); device with screen, antenna and waves (`device`); data-driven bars with morph (`chart`); exploded device (`sensor`).
