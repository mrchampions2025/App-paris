// Agrupa el texto de una página en líneas editables y estima su estilo.
import { multiplyMatrix, rgbToHex, rectsIntersect } from '../util.js';

/**
 * Líneas de texto nativas de una página PDF, en espacio de vista base.
 * Cada línea: {x, y, w, h, base, size, text, font, cssFamily, items:[{str,x,w}]}
 */
export async function extractLines(pdfPage) {
  const vp = pdfPage.getViewport({ scale: 1 });
  const content = await pdfPage.getTextContent();
  const items = [];
  for (const it of content.items) {
    if (typeof it.str !== 'string' || !it.str.length) continue;
    const m = multiplyMatrix(vp.transform, it.transform);
    const size = Math.hypot(m[2], m[3]);
    if (!(size > 0.5)) continue;
    if (Math.abs(Math.atan2(m[1], m[0])) > 0.03) continue; // solo texto horizontal
    const style = content.styles[it.fontName] || {};
    let asc = style.ascent;
    let desc = style.descent;
    if (!Number.isFinite(asc) || asc <= 0.3 || asc > 1.4) asc = 0.9;
    if (!Number.isFinite(desc) || desc >= 0 || desc < -0.8) desc = -0.22;
    items.push({
      str: it.str,
      x: m[4],
      base: m[5],
      w: it.width,
      size,
      top: m[5] - asc * size,
      bottom: m[5] - desc * size,
      font: it.fontName,
      cssFamily: style.fontFamily || '',
    });
  }

  // 1) Filas: elementos que comparten línea base.
  items.sort((a, b) => a.base - b.base);
  const rows = [];
  for (const item of items) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(item.base - row.base) <= 0.3 * Math.min(item.size, row.size)) row.items.push(item);
    else rows.push({ base: item.base, size: item.size, items: [item] });
  }

  // 2) Dentro de cada fila, tramos separados por huecos grandes (columnas, celdas).
  const lines = [];
  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    let cur = null;
    const flush = () => {
      if (cur && cur.text.trim()) {
        cur.text = cur.text.replace(/\s+$/, '');
        lines.push(finishLine(cur));
      }
      cur = null;
    };
    for (const item of row.items) {
      const blank = !item.str.trim();
      if (cur) {
        const gap = item.x - cur.right;
        const ratio = item.size / cur.size;
        const joins = gap <= 1.6 * cur.size && gap > -0.8 * cur.size && ratio > 0.75 && ratio < 1.33;
        if (!joins) flush();
      }
      if (!cur) {
        if (blank) continue;
        cur = { text: '', right: item.x, size: item.size, base: item.base, parts: [] };
      }
      const gap = item.x - cur.right;
      if (cur.text && gap > 0.17 * cur.size && !/\s$/.test(cur.text) && !/^\s/.test(item.str)) cur.text += ' ';
      cur.parts.push({ str: item.str, x: item.x, w: item.w, start: cur.text.length });
      cur.text += item.str;
      // Los elementos que son solo espacio no alargan la línea: así un hueco
      // grande entre dos textos (columnas, tablas) los mantiene separados.
      if (!blank) {
        cur.right = Math.max(cur.right, item.x + item.w);
        cur.top = Math.min(cur.top ?? Infinity, item.top);
        cur.bottom = Math.max(cur.bottom ?? -Infinity, item.bottom);
        cur.left = Math.min(cur.left ?? Infinity, item.x);
        cur.font ||= item.font;
        cur.cssFamily ||= item.cssFamily;
      }
    }
    flush();
  }
  lines.sort((a, b) => a.y - b.y || a.x - b.x);
  return lines;
}

function finishLine(cur) {
  // El ancho se recorta al último elemento con tinta.
  let right = cur.left;
  for (const p of cur.parts) if (p.str.trim()) right = Math.max(right, p.x + p.w);
  return {
    x: cur.left,
    y: cur.top,
    w: right - cur.left,
    h: cur.bottom - cur.top,
    base: cur.base,
    size: cur.size,
    text: cur.text,
    font: cur.font,
    cssFamily: cur.cssFamily,
    items: cur.parts,
  };
}

/** Familia / negrita / cursiva más probables para una línea nativa. */
export function lineStyle(pdfPage, line) {
  let name = '';
  let bold = false;
  let italic = false;
  let mono = false;
  let serif = false;
  try {
    if (line.font && pdfPage.commonObjs.has(line.font)) {
      const font = pdfPage.commonObjs.get(line.font);
      name = font?.name || font?.loadedName || '';
      bold = !!font?.bold || !!font?.black;
      italic = !!font?.italic;
      mono = !!font?.isMonospace;
      serif = !!font?.isSerifFont;
    }
  } catch {
    // fuente aún no cargada: se decide por el nombre genérico
  }
  bold ||= /bold|black|heavy|semibold|demi/i.test(name);
  italic ||= /ital|obliq/i.test(name);
  const css = line.cssFamily || '';
  let family = 'sans';
  if (mono || /mono|courier|consol|menlo/i.test(name) || css === 'monospace') family = 'mono';
  else if (!/sans|arial|helvet|calibri|verdana|tahoma|roboto/i.test(name) &&
    (serif || css === 'serif' || /times|serif|georgia|garamond|roman|minion|cambria|palatino|book/i.test(name))) family = 'serif';
  return { family, bold, italic };
}

/**
 * Estima color de fondo y de tinta dentro de un rectángulo (px de canvas).
 * Fondo = color más repetido en el borde; tinta = media de los píxeles más
 * alejados del fondo.
 */
export function sampleColors(canvas, rect) {
  const fallback = { bg: '#ffffff', fg: '#000000' };
  const x0 = Math.max(0, Math.floor(rect.x) - 2);
  const y0 = Math.max(0, Math.floor(rect.y) - 2);
  const x1 = Math.min(canvas.width, Math.ceil(rect.x + rect.w) + 2);
  const y1 = Math.min(canvas.height, Math.ceil(rect.y + rect.h) + 2);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w < 3 || h < 3) return fallback;
  let data;
  try {
    data = canvas.getContext('2d').getImageData(x0, y0, w, h).data;
  } catch {
    return fallback;
  }
  const counts = new Map();
  const ring = 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (y >= ring && y < h - ring && x >= ring && x < w - ring) continue;
      const i = (y * w + x) * 4;
      const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
      const entry = counts.get(key) || [0, 0, 0, 0];
      entry[0]++; entry[1] += data[i]; entry[2] += data[i + 1]; entry[3] += data[i + 2];
      counts.set(key, entry);
    }
  }
  let best = null;
  for (const entry of counts.values()) if (!best || entry[0] > best[0]) best = entry;
  if (!best) return fallback;
  let bg = [best[1] / best[0], best[2] / best[0], best[3] / best[0]];
  if (bg.every((v) => v > 250)) bg = [255, 255, 255];

  let maxDist = 0;
  const dist = new Float32Array(w * h);
  for (let p = 0, i = 0; p < w * h; p++, i += 4) {
    const d = Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
    dist[p] = d;
    if (d > maxDist) maxDist = d;
  }
  const bgHex = rgbToHex(bg[0], bg[1], bg[2]);
  if (maxDist < 60) {
    const light = bg[0] * 0.299 + bg[1] * 0.587 + bg[2] * 0.114 > 140;
    return { bg: bgHex, fg: light ? '#000000' : '#ffffff' };
  }
  let n = 0, r = 0, g = 0, b = 0;
  for (let p = 0, i = 0; p < w * h; p++, i += 4) {
    if (dist[p] >= maxDist * 0.8) { n++; r += data[i]; g += data[i + 1]; b += data[i + 2]; }
  }
  // El suavizado de bordes deja el negro en "casi negro": se redondea al color puro.
  let fg = [r / n, g / n, b / n];
  if (fg.every((v) => v < 30)) fg = [0, 0, 0];
  else if (fg.every((v) => v > 238)) fg = [255, 255, 255];
  return { bg: bgHex, fg: rgbToHex(...fg) };
}

/** Quita de `ocrLines` las que pisan texto nativo, para no duplicar. */
export function mergeLines(nativeLines, ocrLines) {
  if (!ocrLines?.length) return nativeLines;
  const extra = ocrLines.filter((o) => !nativeLines.some((n) => {
    if (!rectsIntersect(n, o)) return false;
    const ix = Math.min(n.x + n.w, o.x + o.w) - Math.max(n.x, o.x);
    const iy = Math.min(n.y + n.h, o.y + o.h) - Math.max(n.y, o.y);
    return ix * iy > 0.3 * Math.min(n.w * n.h, o.w * o.h);
  }));
  return [...nativeLines, ...extra].sort((a, b) => a.y - b.y || a.x - b.x);
}
