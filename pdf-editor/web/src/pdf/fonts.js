// Fuentes de edición. Se usan los mismos TTF (Liberation, métricamente
// compatibles con Arial / Times / Courier) en pantalla y al incrustar en el
// PDF, de modo que lo que se ve es exactamente lo que se guarda.

const BASE = new URL('fonts/', document.baseURI).href;

export const FAMILIES = {
  sans: { label: 'Sans', css: 'PliegoSans', file: 'LiberationSans' },
  serif: { label: 'Serif', css: 'PliegoSerif', file: 'LiberationSerif' },
  mono: { label: 'Mono', css: 'PliegoMono', file: 'LiberationMono' },
};

export const LINE_HEIGHT = 1.2;

const styleSuffix = (bold, italic) =>
  bold && italic ? 'BoldItalic' : bold ? 'Bold' : italic ? 'Italic' : 'Regular';

export const fontKey = (family, bold, italic) =>
  `${FAMILIES[family] ? family : 'sans'}-${styleSuffix(bold, italic)}`;

const fileUrl = (family, bold, italic) =>
  `${BASE}${(FAMILIES[family] || FAMILIES.sans).file}-${styleSuffix(bold, italic)}.ttf`;

let facesReady = null;

/** Registra y carga las 12 variantes. Son ficheros locales, tarda décimas de segundo. */
export function loadFonts() {
  if (!facesReady) {
    const loads = [];
    for (const family of Object.keys(FAMILIES)) {
      for (const bold of [false, true]) {
        for (const italic of [false, true]) {
          const face = new FontFace(FAMILIES[family].css, `url("${fileUrl(family, bold, italic)}")`, {
            weight: bold ? '700' : '400',
            style: italic ? 'italic' : 'normal',
          });
          document.fonts.add(face);
          loads.push(face.load());
        }
      }
    }
    facesReady = Promise.all(loads);
  }
  return facesReady;
}

const bytesCache = new Map();

/** Bytes del TTF para incrustarlo en el PDF. */
export function fontBytes(key) {
  if (!bytesCache.has(key)) {
    const [family, suffix] = key.split('-');
    const url = `${BASE}${FAMILIES[family].file}-${suffix}.ttf`;
    bytesCache.set(key, fetch(url).then((r) => {
      if (!r.ok) throw new Error(`font ${key}`);
      return r.arrayBuffer();
    }));
  }
  return bytesCache.get(key);
}

/** Valor CSS `font` para un objeto de texto (sin interlineado). */
export function cssFont({ family, bold, italic, size }) {
  const css = (FAMILIES[family] || FAMILIES.sans).css;
  return `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${size}px "${css}"`;
}

let measureCtx = null;
const ctx = () => (measureCtx ||= document.createElement('canvas').getContext('2d'));

/** Ancho de una línea con avances ideales (sin kerning), igual que al escribir el PDF. */
export function textWidth(text, style) {
  const c = ctx();
  c.font = cssFont({ ...style, size: 100 });
  c.fontKerning = 'none';
  return (c.measureText(text).width * style.size) / 100;
}

// Posición de la línea base medida en el propio motor de maquetación del
// navegador: es la que se usa tanto para pintar como para exportar, y evita
// desajustes por el redondeo interno de las métricas.
const baselineCache = new Map();
let probeHost = null;

export function baselineOffset(style) {
  const key = `${fontKey(style.family, style.bold, style.italic)}@${style.size}`;
  let value = baselineCache.get(key);
  if (value === undefined) {
    if (!probeHost) {
      probeHost = document.createElement('div');
      probeHost.style.cssText =
        'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;contain:layout';
      document.body.append(probeHost);
    }
    const box = document.createElement('div');
    box.className = 'text-metrics';
    box.style.font = cssFont(style);
    box.style.lineHeight = `${style.size * LINE_HEIGHT}px`;
    const mark = document.createElement('span');
    mark.style.cssText = 'display:inline-block;width:0;height:0';
    box.append(mark, 'Hxg');
    probeHost.append(box);
    value = mark.getBoundingClientRect().bottom - box.getBoundingClientRect().top;
    box.remove();
    baselineCache.set(key, value);
  }
  return value;
}

/** Caja que ocupa un objeto de texto (en puntos, sin escala horizontal aplicada). */
export function measureTextObject(obj) {
  const lines = String(obj.text || '').split('\n');
  let w = 0;
  for (const line of lines) w = Math.max(w, textWidth(line, obj));
  return {
    w: Math.max(w, obj.size * 0.3) * (obj.hscale || 1),
    h: lines.length * obj.size * LINE_HEIGHT,
    lines,
  };
}
