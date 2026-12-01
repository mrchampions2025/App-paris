// Elimina de verdad, del contenido de una página, los glifos de texto que
// quedan bajo las zonas tapadas (texto sustituido o herramienta «Tapar»).
//
// Sin esto el texto original seguiría dentro del archivo, oculto bajo un
// rectángulo: se podría copiar o encontrar al buscar. El método:
//   1. pdf.js da, operador a operador, los glifos que pinta y sus anchos; con
//      ellos se simula el estado de texto y se sabe dónde cae cada glifo.
//   2. Se localizan los mismos operadores (Tj, TJ, ', ") en el flujo de
//      contenido original y se reescriben sin los glifos tapados, dejando en
//      su lugar un desplazamiento equivalente para que el resto del texto no
//      se mueva ni un punto.
// Ante cualquier duda (recuentos que no cuadran, fuentes verticales o Type3…)
// no se toca nada y la página queda solo tapada, como antes.
import { PDFName, PDFArray, PDFStream, decodePDFRawStream } from '@cantoo/pdf-lib';
import { pdfjs } from './engine.js';
import { applyMatrix, multiplyMatrix } from '../util.js';

const WHITESPACE = new Set([0, 9, 10, 12, 13, 32]);
const DELIMITERS = new Set([40, 41, 60, 62, 91, 93, 123, 125, 47, 37]); // ( ) < > [ ] { } / %
const SHOW_OPS = new Set(['Tj', 'TJ', "'", '"']);

/**
 * @param libPage página de pdf-lib (aún sin dibujar nada encima)
 * @param pdfPage la misma página en pdf.js
 * @param covers rectángulos tapados en espacio de vista base [{x,y,w,h}]
 * @param viewTransform matriz PDF → vista base de la página
 * @returns {Promise<number>} número de glifos eliminados
 */
export async function stripCoveredText(libPage, pdfPage, covers, viewTransform) {
  if (!covers.length) return 0;
  const shows = await locateGlyphs(pdfPage, covers, viewTransform);
  if (!shows || !shows.some((s) => s.remove.some(Boolean))) return 0;

  const { context } = libPage.doc;
  const source = readContents(libPage, context);
  if (!source) return 0;
  const ops = scanShowOperators(source);
  if (!ops || ops.length !== shows.length) return 0;

  // Comprobación cruzada: en cada operador, bytes y glifos deben cuadrar.
  const plans = [];
  for (let i = 0; i < ops.length; i++) {
    const plan = planRewrite(ops[i], shows[i]);
    if (plan === null) return 0;
    plans.push(plan);
  }

  let out = '';
  let cursor = 0;
  let removed = 0;
  for (let i = 0; i < ops.length; i++) {
    if (!plans[i]) continue;
    out += source.slice(cursor, ops[i].start) + plans[i].code;
    cursor = ops[i].end;
    removed += plans[i].removed;
  }
  if (!removed) return 0;
  out += source.slice(cursor);

  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  const ref = context.register(context.flateStream(bytes));
  libPage.node.set(PDFName.of('Contents'), context.obj([ref]));
  return removed;
}

// ---------------------------------------------------------------------- pdf.js

/**
 * Recorre la lista de operadores de pdf.js simulando el estado de texto.
 * Devuelve, por cada operador de texto del nivel de página, sus elementos
 * (glifos y números), cuáles hay que quitar y el estado necesario para
 * calcular desplazamientos. null si la página usa algo no soportado.
 */
async function locateGlyphs(pdfPage, covers, viewTransform) {
  const list = await pdfPage.getOperatorList({ annotationMode: pdfjs.AnnotationMode.DISABLE });
  const { OPS } = pdfjs;
  const fresh = () => ({
    ctm: [1, 0, 0, 1, 0, 0], tm: [1, 0, 0, 1, 0, 0], x: 0, y: 0, lineX: 0, lineY: 0,
    font: null, size: 0, dir: 1, charSpacing: 0, wordSpacing: 0, hScale: 1, leading: 0, rise: 0,
  });
  let st = fresh();
  const stack = [];
  let formDepth = 0;
  const shows = [];
  const inCover = (px, py) => covers.some((c) => px >= c.x - 0.3 && px <= c.x + c.w + 0.3 && py >= c.y - 0.3 && py <= c.y + c.h + 0.3);

  for (let i = 0; i < list.fnArray.length; i++) {
    const fn = list.fnArray[i];
    const args = list.argsArray[i];
    switch (fn) {
      case OPS.save: stack.push({ ...st }); break;
      case OPS.restore: if (stack.length) st = stack.pop(); break;
      case OPS.transform: st.ctm = multiplyMatrix(st.ctm, args); break;
      case OPS.paintFormXObjectBegin:
        stack.push({ ...st });
        if (args?.[0]) st.ctm = multiplyMatrix(st.ctm, args[0]);
        formDepth++;
        break;
      case OPS.paintFormXObjectEnd:
        if (stack.length) st = stack.pop();
        formDepth--;
        break;
      case OPS.beginText:
        st.tm = [1, 0, 0, 1, 0, 0];
        st.x = st.y = st.lineX = st.lineY = 0;
        break;
      case OPS.setFont: {
        st.font = args[0];
        st.dir = args[1] < 0 ? -1 : 1;
        st.size = Math.abs(args[1]);
        break;
      }
      case OPS.setCharSpacing: st.charSpacing = args[0]; break;
      case OPS.setWordSpacing: st.wordSpacing = args[0]; break;
      case OPS.setHScale: st.hScale = args[0] / 100; break;
      case OPS.setLeading: st.leading = -args[0]; break;
      case OPS.setTextRise: st.rise = args[0]; break;
      case OPS.moveText:
        st.x = st.lineX += args[0];
        st.y = st.lineY += args[1];
        break;
      case OPS.setLeadingMoveText:
        st.leading = args[1];
        st.x = st.lineX += args[0];
        st.y = st.lineY += args[1];
        break;
      case OPS.setTextMatrix:
        st.tm = Array.from(Array.isArray(args[0]) || ArrayBuffer.isView(args[0]) ? args[0] : args);
        st.x = st.y = st.lineX = st.lineY = 0;
        break;
      case OPS.nextLine:
        st.x = st.lineX;
        st.y = st.lineY += st.leading;
        break;
      case OPS.showText: {
        const glyphs = args[0];
        let font = null;
        try {
          font = st.font && pdfPage.commonObjs.has(st.font) ? pdfPage.commonObjs.get(st.font) : null;
        } catch {
          font = null;
        }
        const unsupported = !font || font.vertical || font.isType3Font || !(st.size > 0);
        if (unsupported && formDepth === 0) return null;
        // Unidades de glifo → espacio de texto (0.001 salvo fuentes con matriz propia).
        const unit = font?.fontMatrix?.[0] || 0.001;
        const hs = st.hScale * st.dir;
        const toView = multiplyMatrix(viewTransform, multiplyMatrix(st.ctm, st.tm));
        const remove = new Array(glyphs.length).fill(false);
        let x = 0;
        for (let g = 0; g < glyphs.length; g++) {
          const glyph = glyphs[g];
          if (typeof glyph === 'number') {
            x += (-glyph * st.size) / 1000;
            continue;
          }
          const spacing = (glyph.isSpace ? st.wordSpacing : 0) + st.charSpacing;
          const advance = glyph.width * st.size * unit + spacing * st.dir;
          if (formDepth === 0) {
            const cx = st.x + (x + advance / 2) * hs;
            const cy = st.y + st.rise + st.size * 0.28;
            const [vx, vy] = applyMatrix(toView, cx, cy);
            remove[g] = inCover(vx, vy);
          }
          x += advance;
        }
        st.x += x * hs;
        if (formDepth === 0) {
          shows.push({ glyphs, remove, unit, size: st.size, dir: st.dir, charSpacing: st.charSpacing, wordSpacing: st.wordSpacing });
        }
        break;
      }
      default:
        break;
    }
  }
  return shows;
}

// ---------------------------------------------------------------------- flujo de contenido

function readContents(libPage, context) {
  const contents = libPage.node.Contents();
  const streams = [];
  if (contents instanceof PDFArray) {
    for (let i = 0; i < contents.size(); i++) streams.push(context.lookup(contents.get(i)));
  } else if (contents instanceof PDFStream) {
    streams.push(contents);
  } else {
    return null;
  }
  let source = '';
  for (const stream of streams) {
    if (!(stream instanceof PDFStream)) return null;
    const bytes = decodePDFRawStream(stream).decode();
    let part = '';
    for (let i = 0; i < bytes.length; i += 0x8000) part += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    source += `${part}\n`;
  }
  return source;
}

/**
 * Analiza el flujo de contenido y devuelve los operadores que pintan texto:
 * {op, start, end, operands:[…]} con start/end abarcando operandos + operador.
 * Los operandos cadena llevan sus bytes ya decodificados.
 */
function scanShowOperators(src) {
  const n = src.length;
  const code = (i) => src.charCodeAt(i);
  const found = [];
  let operands = [];
  let i = 0;

  const readLiteral = (start) => {
    const bytes = [];
    let depth = 1;
    let p = start + 1;
    while (p < n && depth > 0) {
      let c = code(p++);
      if (c === 92) { // barra invertida
        c = code(p++);
        if (c === 110) bytes.push(10);
        else if (c === 114) bytes.push(13);
        else if (c === 116) bytes.push(9);
        else if (c === 98) bytes.push(8);
        else if (c === 102) bytes.push(12);
        else if (c >= 48 && c <= 55) {
          let v = c - 48;
          for (let k = 0; k < 2 && code(p) >= 48 && code(p) <= 55; k++) v = v * 8 + (code(p++) - 48);
          bytes.push(v & 0xff);
        } else if (c === 13) { if (code(p) === 10) p++; } else if (c === 10) { /* continuación de línea */ } else bytes.push(c);
      } else if (c === 40) { depth++; bytes.push(c); } else if (c === 41) { depth--; if (depth > 0) bytes.push(c); } else if (c === 13) {
        if (code(p) === 10) p++;
        bytes.push(10);
      } else bytes.push(c);
    }
    return { kind: 'str', bytes, start, end: p };
  };

  const readHex = (start) => {
    const bytes = [];
    let p = start + 1;
    let hi = -1;
    while (p < n && code(p) !== 62) {
      const c = code(p++);
      const v = c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1;
      if (v < 0) continue;
      if (hi < 0) hi = v;
      else { bytes.push(hi * 16 + v); hi = -1; }
    }
    if (hi >= 0) bytes.push(hi * 16);
    return { kind: 'str', bytes, start, end: p + 1 };
  };

  const readRegular = (start) => {
    let p = start;
    while (p < n && !WHITESPACE.has(code(p)) && !DELIMITERS.has(code(p))) p++;
    return p;
  };

  /** Lee un valor (no operador) empezando en i; devuelve el operando o null si es palabra clave. */
  const readValue = () => {
    const c = code(i);
    if (c === 40) return readLiteral(i);
    if (c === 60) {
      if (code(i + 1) === 60) { // diccionario: se salta entero
        const start = i;
        let depth = 0;
        while (i < n) {
          if (code(i) === 60 && code(i + 1) === 60) { depth++; i += 2; } else if (code(i) === 62 && code(i + 1) === 62) {
            depth--; i += 2;
            if (depth === 0) break;
          } else if (code(i) === 40) i = readLiteral(i).end;
          else i++;
        }
        return { kind: 'other', start, end: i };
      }
      return readHex(i);
    }
    if (c === 91) { // matriz
      const start = i;
      const items = [];
      i++;
      while (i < n && code(i) !== 93) {
        if (WHITESPACE.has(code(i))) { i++; continue; }
        if (code(i) === 37) { while (i < n && code(i) !== 10 && code(i) !== 13) i++; continue; }
        const item = readValue();
        if (!item) return { kind: 'bad', start, end: i };
        items.push(item);
        i = item.end;
      }
      return { kind: 'arr', items, start, end: i + 1 };
    }
    if (c === 47) return { kind: 'other', start: i, end: readRegular(i + 1) };
    const end = readRegular(i);
    if (end === i) return { kind: 'other', start: i, end: i + 1 }; // delimitador suelto
    const word = src.slice(i, end);
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(word)) return { kind: 'num', value: Number(word), text: word, start: i, end };
    if (word === 'true' || word === 'false' || word === 'null') return { kind: 'other', start: i, end };
    return { kind: 'op', word, start: i, end };
  };

  while (i < n) {
    const c = code(i);
    if (WHITESPACE.has(c)) { i++; continue; }
    if (c === 37) { while (i < n && code(i) !== 10 && code(i) !== 13) i++; continue; }
    const token = readValue();
    if (!token) return null;
    if (token.kind === 'bad') return null;
    if (token.kind !== 'op') {
      operands.push(token);
      i = token.end;
      continue;
    }
    i = token.end;
    if (token.word === 'BI') {
      // Imagen incrustada: saltar hasta "ID", luego los datos binarios hasta "EI".
      const id = /[\s]ID[\s]/.exec(src.slice(i - 1));
      if (!id) return null;
      let p = i - 1 + id.index + id[0].length;
      for (;;) {
        const e = src.indexOf('EI', p);
        if (e < 0) return null;
        const before = code(e - 1);
        const after = e + 2 < n ? code(e + 2) : 32;
        if (WHITESPACE.has(before) && (WHITESPACE.has(after) || DELIMITERS.has(after))) { i = e + 2; break; }
        p = e + 2;
      }
      operands = [];
      continue;
    }
    if (SHOW_OPS.has(token.word)) {
      found.push({ op: token.word, start: operands.length ? operands[0].start : token.start, end: token.end, operands });
    }
    operands = [];
  }
  return found;
}

// ---------------------------------------------------------------------- reescritura

const fmt = (v) => {
  const s = (Math.round(v * 1000) / 1000).toString();
  return s === '-0' ? '0' : s;
};

const hex = (bytes) => {
  let out = '<';
  for (const b of bytes) out += (b < 16 ? '0' : '') + b.toString(16);
  return `${out}>`;
};

/**
 * Plan para un operador: false = no cambia; null = no cuadra con pdf.js
 * (hay que abandonar la página); o {code, removed}.
 */
function planRewrite(op, show) {
  // Elementos originales: cadenas y números.
  let items;
  let prefix = '';
  const last = op.operands[op.operands.length - 1];
  if (op.op === 'TJ') {
    if (!last || last.kind !== 'arr') return null;
    items = last.items;
    if (items.some((it) => it.kind !== 'str' && it.kind !== 'num')) return null;
  } else {
    if (!last || last.kind !== 'str') return null;
    items = [last];
    if (op.op === "'") prefix = 'T* ';
    else if (op.op === '"') {
      const [aw, ac] = op.operands;
      if (op.operands.length !== 3 || aw.kind !== 'num' || ac.kind !== 'num') return null;
      prefix = `${aw.text} Tw ${ac.text} Tc T* `;
    }
  }
  const totalBytes = items.reduce((sum, it) => sum + (it.kind === 'str' ? it.bytes.length : 0), 0);
  const glyphCount = show.glyphs.reduce((sum, g) => sum + (typeof g === 'number' ? 0 : 1), 0);
  if (glyphCount === 0) return totalBytes === 0 ? false : null;
  const width = totalBytes / glyphCount; // bytes por glifo: 1 (fuentes simples) o 2+ (compuestas)
  if (!Number.isInteger(width) || width < 1 || width > 4) return null;

  const out = [];
  const pushShift = (value) => {
    if (typeof out[out.length - 1] === 'number') out[out.length - 1] += value;
    else out.push(value);
  };
  let g = 0;
  let removed = 0;
  for (const item of items) {
    if (item.kind === 'num') {
      if (typeof show.glyphs[g] !== 'number') return null;
      pushShift(item.value);
      g++;
      continue;
    }
    if (item.bytes.length % width) return null;
    const count = item.bytes.length / width;
    let run = [];
    for (let k = 0; k < count; k++, g++) {
      const glyph = show.glyphs[g];
      if (glyph === undefined || typeof glyph === 'number') return null;
      if (show.remove[g]) {
        if (run.length) { out.push(run); run = []; }
        const spacing = (glyph.isSpace ? show.wordSpacing : 0) + show.charSpacing;
        // Desplazamiento TJ equivalente al avance del glifo que se quita.
        pushShift(-(glyph.width * show.unit * 1000 + (1000 * spacing * show.dir) / show.size));
        removed++;
      } else {
        for (let b = 0; b < width; b++) run.push(item.bytes[k * width + b]);
      }
    }
    if (run.length) out.push(run);
  }
  if (g !== show.glyphs.length) return null;
  if (!removed) return false;
  const body = out.map((part) => (typeof part === 'number' ? fmt(part) : hex(part))).join(' ');
  return { code: `${prefix}[${body}] TJ`, removed };
}
