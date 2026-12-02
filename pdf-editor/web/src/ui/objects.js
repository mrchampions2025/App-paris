// Pinta los objetos del usuario (texto, trazos, formas…) sobre cada página.
// Todo se posiciona en puntos de la vista base; el zoom lo pone el contenedor.
import { h } from '../util.js';
import { cssFont, measureTextObject, baselineOffset, LINE_HEIGHT } from '../pdf/fonts.js';
import { stampLayout } from '../pdf/sign.js';
import { inkCommands, commandsToSvg, arrowHead, objectBounds } from '../pdf/shapes.js';

const SVG = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null) el.setAttribute(k, v);
  return el;
};

export const bounds = (obj) => objectBounds(obj, measureTextObject);

const place = (el, r) => {
  el.style.left = `${r.x}px`;
  el.style.top = `${r.y}px`;
  el.style.width = `${r.w}px`;
  el.style.height = `${r.h}px`;
};

export function applyTextStyle(el, obj) {
  el.style.left = `${obj.x}px`;
  el.style.top = `${obj.y}px`;
  el.style.font = cssFont(obj);
  el.style.lineHeight = `${obj.size * LINE_HEIGHT}px`;
  el.style.color = obj.color;
  el.style.transform = obj.hscale && obj.hscale !== 1 ? `scaleX(${obj.hscale})` : '';
}

/** Crea el elemento DOM de un objeto. `doc` solo hace falta para las imágenes. */
export function createObjectElement(obj, doc) {
  let el;
  switch (obj.type) {
    case 'text':
      el = h('div', { class: 'obj obj-text' });
      el.textContent = obj.text;
      applyTextStyle(el, obj);
      break;
    case 'cover':
      el = h('div', { class: 'obj obj-cover' });
      place(el, obj);
      el.style.background = obj.color;
      break;
    case 'image': {
      el = h('div', { class: 'obj obj-image' });
      place(el, obj);
      const asset = doc.assets.get(obj.asset);
      if (asset) el.append(h('img', { src: asset.url, draggable: false, alt: '' }));
      break;
    }
    case 'mark': {
      const b = bounds(obj);
      el = h('div', { class: `obj obj-mark mark-${obj.kind}` });
      place(el, b);
      for (const r of obj.rects) {
        const piece = h('i');
        if (obj.kind === 'highlight') {
          place(piece, { x: r.x - b.x, y: r.y - b.y, w: r.w, h: r.h });
        } else {
          const t = Math.max(0.7, r.h * 0.07);
          const y = (obj.kind === 'underline' ? r.y + r.h * 0.9 : r.y + r.h * 0.55) - t / 2;
          place(piece, { x: r.x - b.x, y: y - b.y, w: r.w, h: t });
        }
        piece.style.background = obj.color;
        el.append(piece);
      }
      break;
    }
    case 'ink': {
      const b = bounds(obj);
      el = h('div', { class: 'obj obj-ink' });
      place(el, b);
      const svg = svgEl('svg', { viewBox: `0 0 ${b.w} ${b.h}`, width: b.w, height: b.h });
      for (const path of obj.paths) {
        const d = commandsToSvg(inkCommands(path), b.x, b.y);
        svg.append(
          svgEl('path', { d, class: 'hit', 'stroke-width': Math.max(obj.width, 14) }),
          svgEl('path', { d, stroke: obj.color, 'stroke-width': obj.width, 'stroke-opacity': obj.opacity ?? 1, class: 'ink' }),
        );
      }
      el.append(svg);
      break;
    }
    case 'shape': {
      const b = bounds(obj);
      el = h('div', { class: 'obj obj-shape' });
      place(el, b);
      const svg = svgEl('svg', { viewBox: `0 0 ${b.w} ${b.h}`, width: b.w, height: b.h });
      const common = { stroke: obj.color, 'stroke-width': obj.width, fill: obj.fill || 'none' };
      const fat = { class: 'hit', 'stroke-width': Math.max(obj.width, 16) };
      if (obj.kind === 'rect') {
        const geo = { x: 0, y: 0, width: obj.w, height: obj.h };
        svg.append(svgEl('rect', { ...geo, ...fat }), svgEl('rect', { ...geo, ...common, class: 'solid' }));
      } else if (obj.kind === 'ellipse') {
        const geo = { cx: obj.w / 2, cy: obj.h / 2, rx: obj.w / 2, ry: obj.h / 2 };
        svg.append(svgEl('ellipse', { ...geo, ...fat }), svgEl('ellipse', { ...geo, ...common, class: 'solid' }));
      } else {
        let x2 = obj.x2;
        let y2 = obj.y2;
        if (obj.kind === 'arrow') {
          const head = arrowHead(obj.x1, obj.y1, obj.x2, obj.y2, obj.width);
          [x2, y2] = head.base;
          const pts = [head.tip, head.left, head.right].map(([x, y]) => `${x - b.x},${y - b.y}`).join(' ');
          svg.append(svgEl('polygon', { points: pts, fill: obj.color, class: 'solid' }));
        }
        const line = { x1: obj.x1 - b.x, y1: obj.y1 - b.y, x2: x2 - b.x, y2: y2 - b.y };
        svg.append(
          svgEl('line', { ...line, class: 'hit', 'stroke-width': Math.max(obj.width, 16) }),
          svgEl('line', { ...line, stroke: obj.color, 'stroke-width': obj.width, 'stroke-linecap': 'round', class: 'solid' }),
        );
      }
      el.append(svg);
      break;
    }
    case 'sigfield': {
      el = h('div', { class: 'obj obj-sigfield' });
      place(el, obj);
      // Mismo reparto de texto que se escribirá en el PDF al firmar.
      for (const row of stampLayout(obj.w, obj.h, obj.lines)) {
        const style = { family: 'sans', bold: row.bold, italic: false, size: row.size };
        const line = h('span', { class: 'text-metrics' }, row.text);
        line.style.font = cssFont(style);
        line.style.lineHeight = `${row.size * LINE_HEIGHT}px`;
        line.style.left = `${row.x}px`;
        line.style.top = `${row.y - baselineOffset(style)}px`;
        el.append(line);
      }
      break;
    }
    default:
      el = h('div', { class: 'obj' });
  }
  el.dataset.id = obj.id;
  el.dataset.type = obj.type;
  return el;
}

/** Reconstruye la capa de objetos de una página. Las ayudas (selección, pistas) van aparte. */
export function renderObjects(view, doc) {
  const layer = view.overlay;
  for (const el of [...layer.querySelectorAll(':scope > .obj, :scope > .text-cover')]) el.remove();
  view.marks.replaceChildren();
  const frag = document.createDocumentFragment();
  // Los tapados del texto sustituido van debajo de todo lo demás.
  for (const obj of view.page.objects) {
    if (obj.type === 'text' && obj.cover) {
      const cover = h('div', { class: 'text-cover' });
      place(cover, obj.cover);
      cover.style.background = obj.cover.color;
      frag.append(cover);
    }
  }
  for (const obj of view.page.objects) {
    const el = createObjectElement(obj, doc);
    if (isHighlight(obj)) view.marks.append(el);
    else frag.append(el);
  }
  layer.prepend(frag);
}

export const isHighlight = (obj) => obj.type === 'mark' && obj.kind === 'highlight';

/** Qué tiradores de tamaño tiene cada tipo de objeto. */
export function handlesFor(obj) {
  if (obj.type === 'text') return ['se'];
  if (obj.type === 'image' || obj.type === 'cover' || obj.type === 'sigfield') return ['nw', 'ne', 'sw', 'se'];
  if (obj.type === 'shape') return obj.kind === 'line' || obj.kind === 'arrow' ? ['p1', 'p2'] : ['nw', 'ne', 'sw', 'se'];
  return [];
}

export const isMovable = (obj) => obj.type !== 'mark';
