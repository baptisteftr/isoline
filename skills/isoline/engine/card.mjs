// card.mjs — dashboard-style card layout (title, KPI, illustration, rows) around an iso scene.
import { THEME, ANIM_CSS } from './iso.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Builds the scene twice: once to measure, once at the right scale (so strokes stay constant in px).
export function fitScene(build, box, unit0 = 20) {
  const r0 = build(unit0).render();
  const k = Math.min(box.w / (r0.bounds[2] - r0.bounds[0]), box.h / (r0.bounds[3] - r0.bounds[1]));
  const r = build(unit0 * k).render();
  const [x0, y0, x1, y1] = r.bounds;
  const tx = box.x + (box.w - (x1 - x0)) / 2 - x0;
  const ty = box.y + (box.h - (y1 - y0)) / 2 - y0;
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)})">${r.body}</g>`;
}

export function card({ x = 0, y = 0, w = 380, h = 560, title, meta, kpi, unit, sub, build, rows = [], grid, theme = THEME }) {
  const c = theme.colors, pad = 24;
  let s = `<g transform="translate(${x} ${y})" font-family="${theme.font}">`;
  s += `<rect width="${w}" height="${h}" fill="${theme.card}"/>`;
  s += `<text x="${pad}" y="40" font-size="13" font-weight="600" fill="${c.text}">${esc(title)}</text>`;
  if (meta) s += `<text x="${w - pad}" y="40" font-size="13" fill="${c.muted}" text-anchor="end">${esc(meta)}</text>`;
  s += `<text x="${pad}" y="94" font-size="44" font-weight="400" letter-spacing="-1.2" fill="${c.text}">${esc(kpi)}${unit ? `<tspan font-size="15" letter-spacing="0" fill="${c.muted}" dx="8">${esc(unit)}</tspan>` : ''}</text>`;
  if (sub) s += `<text x="${pad}" y="120" font-size="12.5" fill="${c.muted}">${esc(sub)}</text>`;

  const rowH = 34;
  const footH = grid ? 76 : rows.length * rowH;
  const artTop = sub ? 136 : 118;
  const artBottom = h - footH - 22;
  s += fitScene(build, { x: pad - 6, y: artTop, w: w - 2 * pad + 12, h: artBottom - artTop });

  if (grid) {
    const top = h - footH - 6;
    s += `<line x1="${pad}" x2="${w - pad}" y1="${top}" y2="${top}" stroke="#262626"/>`;
    const cw = (w - 2 * pad) / grid.length;
    grid.forEach((g, i) => {
      s += `<text x="${pad + i * cw}" y="${top + 30}" font-size="12.5" fill="${c.muted}">${esc(g.label)}</text>`;
      s += `<text x="${pad + i * cw}" y="${top + 56}" font-size="20" fill="${c.text}">${g.accent ? `<tspan fill="${c.accent}" font-size="10" dy="-4">■ </tspan><tspan dy="4">` : '<tspan>'}${esc(g.value)}</tspan></text>`;
    });
  } else {
    rows.forEach((r, i) => {
      const top = h - footH - 6 + i * rowH;
      s += `<line x1="${pad}" x2="${w - pad}" y1="${top}" y2="${top}" stroke="#262626"/>`;
      let lx = pad;
      if (r.mark !== undefined) {
        s += `<line x1="${pad}" x2="${pad + 10}" y1="${top + 21.5}" y2="${top + 21.5}" stroke="${r.mark ? c.accent : '#6a6a6a'}" stroke-width="2" stroke-linecap="round"/>`;
        lx += 22;
      }
      s += `<text x="${lx}" y="${top + 26}" font-size="13" fill="${r.mark ? c.text : '#a5a5a5'}">${esc(r.label)}</text>`;
      s += `<text x="${w - pad}" y="${top + 26}" font-size="13" fill="${c.text}" text-anchor="end">${esc(r.value)}</text>`;
    });
  }
  return s + '</g>';
}

export function board({ cards, cols = 3, cw = 380, ch = 560, gap = 20, pad = 48, footer = [], theme = THEME }) {
  const rowsN = Math.ceil(cards.length / cols);
  const W = pad * 2 + cols * cw + (cols - 1) * gap;
  const H = pad + rowsN * ch + (rowsN - 1) * gap + 86;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
  s += `<style>${ANIM_CSS}</style><rect width="${W}" height="${H}" fill="${theme.bg}"/>`;
  cards.forEach((c, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, cards.length - row * cols);
    const off = ((cols - inRow) * (cw + gap)) / 2;
    s += card({ ...c, x: pad + off + (i % cols) * (cw + gap), y: pad + row * (ch + gap), w: cw, h: ch, theme });
  });
  const fy = H - 36;
  const pos = [[pad, 'start'], [W / 2, 'middle'], [W - pad, 'end']];
  footer.forEach((t, i) => { s += `<text x="${pos[i][0]}" y="${fy}" font-family="${theme.font}" font-size="11" letter-spacing="1.8" fill="#8a8a8a" text-anchor="${pos[i][1]}">${esc(t)}</text>`; });
  return s + '</svg>';
}
