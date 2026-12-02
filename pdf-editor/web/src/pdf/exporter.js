// Genera el PDF final a partir del modelo (fuentes + páginas + objetos).
import {
  PDFDocument, PDFName, PDFRef, PDFDict, PDFArray, PDFStream, rgb, degrees, BlendMode,
  pushGraphicsState, popGraphicsState, concatTransformationMatrix,
  setTextRenderingMode, TextRenderingMode, setGraphicsState,
  setLineCap, setLineJoin, LineCapStyle, LineJoinStyle, setLineWidth,
  setStrokingColor, setFillingColor, moveTo, lineTo, appendQuadraticCurve,
  closePath, stroke, fill,
} from '@cantoo/pdf-lib';
import fontkit from '@cantoo/fontkit';
import { fontBytes, fontKey, baselineOffset, measureTextObject, LINE_HEIGHT } from './fonts.js';
import { renderPage } from './engine.js';
import { inkCommands, arrowHead } from './shapes.js';
import { stripCoveredText } from './textremove.js';
import { hexToRgb, invertMatrix } from '../util.js';

const color = (hex) => {
  const { r, g, b } = hexToRgb(hex);
  return rgb(r / 255, g / 255, b / 255);
};

// Sin ligaduras ni kerning: igual que el texto en pantalla (ver styles.css).
const FONT_FEATURES = { liga: false, clig: false, dlig: false, calt: false, kern: false };

/**
 * @param {import('./doc.js').Doc} doc
 * @param {{pages?: any[], onProgress?: (done:number,total:number)=>void, details?: object}} [opts]
 *   `details` (opcional) recibe `rasterized`: fuentes exportadas en modo de compatibilidad.
 * @returns {Promise<Uint8Array>}
 */
export async function exportPdf(doc, opts = {}) {
  const pages = opts.pages || doc.pages;
  if (!pages.length) throw new Error('empty');

  // La fuente con más páginas se modifica "en sitio": así se conservan
  // marcadores, formularios y metadatos del original.
  const usage = new Map();
  for (const p of pages) usage.set(p.src, (usage.get(p.src) || 0) + 1);
  const primaryId = [...usage.entries()].sort((a, b) => b[1] - a[1])[0][0];

  const rasterized = new Set();
  if (opts.details) opts.details.rasterized = rasterized;
  const loadLib = async (srcId) => {
    const src = doc.sources.get(srcId);
    try {
      return await PDFDocument.load(src.bytes, { password: src.password ?? '', updateMetadata: false });
    } catch (err) {
      // PDF que pdf-lib no entiende (dañado o cifrado exótico): modo de
      // compatibilidad, se sustituye por sus páginas convertidas en imagen.
      console.warn('exportPdf: modo compatibilidad para la fuente', srcId, err);
      rasterized.add(srcId);
      return PDFDocument.load(await rasterizeSource(src));
    }
  };

  const out = await loadLib(primaryId);
  out.registerFontkit(fontkit);
  const original = out.getPages();
  const taken = new Set();
  const plan = pages.map((p) => {
    if (p.src === primaryId && !taken.has(p.index)) {
      taken.add(p.index);
      return { p, page: original[p.index], inPlace: true };
    }
    return { p, page: null, inPlace: false };
  });

  // Páginas duplicadas o que vienen de otras fuentes: se copian.
  const pending = new Map();
  for (const entry of plan) {
    if (entry.page) continue;
    if (!pending.has(entry.p.src)) pending.set(entry.p.src, []);
    pending.get(entry.p.src).push(entry);
  }
  for (const [srcId, entries] of pending) {
    const lib = await loadLib(srcId);
    const copies = await out.copyPages(lib, entries.map((e) => e.p.index));
    entries.forEach((e, i) => { e.page = copies[i]; });
  }

  const untouchedOrder = plan.length === original.length && plan.every((e, i) => e.inPlace && e.p.index === i);
  if (!untouchedOrder) rebuildPageTree(out, plan.map((e) => e.page), original);

  const fonts = new Map();
  const getFont = async (key) => {
    if (!fonts.has(key)) {
      const embedded = await out.embedFont(await fontBytes(key), { subset: true, features: FONT_FEATURES });
      fonts.set(key, { font: embedded, chars: new Set(embedded.getCharacterSet()) });
    }
    return fonts.get(key);
  };
  const images = new Map();
  const getImage = async (assetId) => {
    if (!images.has(assetId)) {
      const asset = doc.assets.get(assetId);
      images.set(assetId, asset.mime === 'image/png' ? await out.embedPng(asset.bytes) : await out.embedJpg(asset.bytes));
    }
    return images.get(assetId);
  };

  let done = 0;
  let stripped = 0;
  for (const { p, page } of plan) {
    if (p.rot) page.setRotation(degrees((page.getRotation().angle + p.rot) % 360));
    const ocr = doc.ocr.get(doc.ocrKey(p));
    if (p.objects.length || ocr?.lines?.length) {
      const info = doc.info(p);
      // Zonas tapadas: texto sustituido y rectángulos de «Tapar».
      const hidden = p.objects
        .map((o) => (o.type === 'cover' ? o : o.type === 'text' ? o.cover : null))
        .filter(Boolean);
      if (hidden.length && !rasterized.has(p.src)) {
        // El texto original que queda debajo se elimina del contenido de la
        // página (no solo se tapa). Debe hacerse antes de dibujar nada encima.
        try {
          stripped += await stripCoveredText(page, await doc.pdfPage(p), hidden, info.transform);
        } catch (err) {
          console.warn('exportPdf: no se pudo eliminar el texto tapado', err);
        }
      }
      // Matriz vista-base → espacio de usuario del PDF.
      const toPdf = rasterized.has(p.src) ? [1, 0, 0, -1, 0, info.h] : invertMatrix(info.transform);
      page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...toPdf));
      if (ocr?.lines?.length) {
        // Las líneas reconocidas que el usuario ha tapado o sustituido ya no cuentan.
        const visible = ocr.lines.filter((line) => {
          const cx = line.x + line.w / 2;
          const cy = line.y + line.h / 2;
          return !hidden.some((c) => cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h);
        });
        await drawOcrLayer(page, visible, getFont);
      }
      for (const obj of p.objects) {
        if (obj.type === 'text' && obj.cover) drawCover(page, obj.cover);
      }
      for (const obj of p.objects) await drawObject(page, obj, { getFont, getImage });
      page.pushOperators(popGraphicsState());
    }
    opts.onProgress?.(++done, plan.length);
    if (done % 8 === 0) await new Promise((r) => setTimeout(r));
  }

  // Los flujos de contenido antiguos (con el texto ya eliminado) no deben quedar huérfanos en el archivo.
  if (stripped) collectGarbage(out.context);
  out.setProducer('Pliego PDF');
  out.setModificationDate(new Date());
  return out.save({ useObjectStreams: true });
}

/**
 * Sustituye el árbol de páginas por una lista plana con `pages` en ese orden.
 * Las páginas originales que ya no se usan se eliminan de verdad del archivo
 * (junto con su contenido), no solo del índice.
 */
function rebuildPageTree(out, pages, original) {
  const { context } = out;
  const keep = new Set(pages);
  const rootRef = out.catalog.get(PDFName.of('Pages'));
  const root = out.catalog.Pages();
  for (const page of pages) {
    // Lo que la página heredaba de su nodo padre se le fija antes de moverla.
    for (const key of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) {
      const name = PDFName.of(key);
      if (page.node.get(name) === undefined) {
        const inherited = page.node.getInheritableAttribute(name);
        if (inherited !== undefined) page.node.set(name, inherited);
      }
    }
  }
  for (const page of pages) page.node.set(PDFName.of('Parent'), rootRef);
  root.set(PDFName.of('Kids'), context.obj(pages.map((page) => page.ref)));
  root.set(PDFName.of('Count'), context.obj(pages.length));
  for (const page of original) if (!keep.has(page)) context.delete(page.ref);
  out.pageCache?.invalidate?.();
  out.pageCount = undefined;
  collectGarbage(context);
}

/** Borra los objetos a los que ya no se llega desde la raíz del documento. */
function collectGarbage(context) {
  const reachable = new Set();
  const stack = [];
  const visit = (value) => {
    if (value instanceof PDFRef) {
      if (!reachable.has(value)) {
        reachable.add(value);
        stack.push(context.lookup(value));
      }
    } else if (value) {
      stack.push(value);
    }
  };
  const { Root, Info, Encrypt } = context.trailerInfo;
  [Root, Info, Encrypt].forEach(visit);
  while (stack.length) {
    const obj = stack.pop();
    if (obj instanceof PDFDict) for (const [, v] of obj.entries()) visit(v);
    else if (obj instanceof PDFArray) for (let i = 0; i < obj.size(); i++) visit(obj.get(i));
    else if (obj instanceof PDFStream) visit(obj.dict);
  }
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!reachable.has(ref)) context.delete(ref);
  }
}

function drawCover(page, cover) {
  page.drawRectangle({ x: cover.x, y: cover.y, width: cover.w, height: cover.h, color: color(cover.color) });
}

function extGState(page, values) {
  return page.node.newExtGState('PlGS', page.doc.context.obj({ Type: 'ExtGState', ...values }));
}

function cleanText(text, chars) {
  let out = '';
  for (const ch of text.replace(/\t/g, '    ')) {
    const cp = ch.codePointAt(0);
    if (chars.has(cp)) out += ch;
    else if (cp === 0xa0 || cp === 0x202f || cp === 0x2009) out += ' ';
  }
  return out;
}

async function drawObject(page, obj, { getFont, getImage }) {
  switch (obj.type) {
    case 'text': {
      const { font, chars } = await getFont(fontKey(obj.family, obj.bold, obj.italic));
      const lines = String(obj.text || '').split('\n');
      const lh = obj.size * LINE_HEIGHT;
      // Marco local: origen en la primera línea base, eje Y hacia arriba.
      page.pushOperators(
        pushGraphicsState(),
        concatTransformationMatrix(obj.hscale || 1, 0, 0, -1, obj.x, obj.y + baselineOffset(obj)),
      );
      lines.forEach((line, i) => {
        const text = cleanText(line, chars);
        if (text.trim()) page.drawText(text, { x: 0, y: -i * lh, size: obj.size, font, color: color(obj.color) });
      });
      page.pushOperators(popGraphicsState());
      break;
    }
    case 'cover':
      page.drawRectangle({ x: obj.x, y: obj.y, width: obj.w, height: obj.h, color: color(obj.color) });
      break;
    case 'mark':
      for (const r of obj.rects) {
        if (obj.kind === 'highlight') {
          page.drawRectangle({
            x: r.x, y: r.y, width: r.w, height: r.h,
            color: color(obj.color), opacity: 0.42, blendMode: BlendMode.Multiply,
          });
        } else {
          const t = Math.max(0.7, r.h * 0.07);
          const y = obj.kind === 'underline' ? r.y + r.h * 0.9 : r.y + r.h * 0.55;
          page.drawRectangle({ x: r.x, y: y - t / 2, width: r.w, height: t, color: color(obj.color) });
        }
      }
      break;
    case 'ink': {
      const ops = [
        pushGraphicsState(),
        setLineCap(LineCapStyle.Round), setLineJoin(LineJoinStyle.Round),
        setLineWidth(obj.width), setStrokingColor(color(obj.color)),
      ];
      if (obj.opacity != null && obj.opacity < 1) {
        ops.push(setGraphicsState(extGState(page, { CA: obj.opacity, ca: obj.opacity })));
      }
      for (const path of obj.paths) {
        for (const c of inkCommands(path)) {
          if (c[0] === 'M') ops.push(moveTo(c[1], c[2]));
          else if (c[0] === 'L') ops.push(lineTo(c[1], c[2]));
          else ops.push(appendQuadraticCurve(c[1], c[2], c[3], c[4]));
        }
        ops.push(stroke());
      }
      ops.push(popGraphicsState());
      page.pushOperators(...ops);
      break;
    }
    case 'shape': {
      const stroked = color(obj.color);
      if (obj.kind === 'rect') {
        page.drawRectangle({
          x: obj.x, y: obj.y, width: obj.w, height: obj.h,
          borderColor: stroked, borderWidth: obj.width,
          color: obj.fill ? color(obj.fill) : undefined,
        });
      } else if (obj.kind === 'ellipse') {
        page.drawEllipse({
          x: obj.x + obj.w / 2, y: obj.y + obj.h / 2, xScale: obj.w / 2, yScale: obj.h / 2,
          borderColor: stroked, borderWidth: obj.width,
          color: obj.fill ? color(obj.fill) : undefined,
        });
      } else {
        let { x2, y2 } = obj;
        const ops = [pushGraphicsState()];
        if (obj.kind === 'arrow') {
          const head = arrowHead(obj.x1, obj.y1, obj.x2, obj.y2, obj.width);
          [x2, y2] = head.base;
          ops.push(
            setFillingColor(stroked),
            moveTo(...head.tip), lineTo(...head.left), lineTo(...head.right), closePath(), fill(),
          );
        }
        ops.push(
          setLineCap(LineCapStyle.Round), setLineWidth(obj.width), setStrokingColor(stroked),
          moveTo(obj.x1, obj.y1), lineTo(x2, y2), stroke(), popGraphicsState(),
        );
        page.pushOperators(...ops);
      }
      break;
    }
    case 'image': {
      const image = await getImage(obj.asset);
      page.pushOperators(pushGraphicsState(), concatTransformationMatrix(1, 0, 0, -1, obj.x, obj.y + obj.h));
      page.drawImage(image, { x: 0, y: 0, width: obj.w, height: obj.h });
      page.pushOperators(popGraphicsState());
      break;
    }
    default:
      break;
  }
}

/** Capa de texto invisible con lo reconocido por OCR: hace el PDF buscable y copiable. */
async function drawOcrLayer(page, lines, getFont) {
  const { font, chars } = await getFont('sans-Regular');
  page.pushOperators(pushGraphicsState(), setTextRenderingMode(TextRenderingMode.Invisible));
  for (const line of lines) {
    const size = Math.max(2, line.size);
    line.words.forEach((word, i) => {
      const text = cleanText(word.text, chars);
      if (!text) return;
      const natural = font.widthOfTextAtSize(text, size);
      if (!(natural > 0)) return;
      page.pushOperators(
        pushGraphicsState(),
        concatTransformationMatrix(word.w / natural, 0, 0, -1, word.x, line.base),
      );
      page.drawText(i < line.words.length - 1 ? `${text} ` : text, { x: 0, y: 0, size, font });
      page.pushOperators(popGraphicsState());
    });
  }
  page.pushOperators(popGraphicsState());
}

/** Convierte todas las páginas de una fuente en imágenes dentro de un PDF nuevo. */
async function rasterizeSource(src) {
  const pdf = await PDFDocument.create();
  const canvas = document.createElement('canvas');
  for (let i = 0; i < src.pages.length; i++) {
    const info = src.pages[i];
    const pdfPage = await src.pdf.getPage(i + 1);
    const scale = Math.min(2.2, 3200 / Math.max(info.w, info.h));
    await renderPage(pdfPage, canvas, scale).promise;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    const image = await pdf.embedJpg(await blob.arrayBuffer());
    const page = pdf.addPage([info.w, info.h]);
    page.drawImage(image, { x: 0, y: 0, width: info.w, height: info.h });
  }
  canvas.width = canvas.height = 0;
  return pdf.save();
}

// ---- Creación de PDF nuevos (fuentes) --------------------------------------

export async function blankPdf(width = 595.28, height = 841.89) {
  const pdf = await PDFDocument.create();
  pdf.addPage([width, height]);
  return pdf.save();
}

/**
 * Convierte imágenes (fotos, escaneos) en un PDF, una por página.
 * Las fotos grandes se reducen para que el archivo no se dispare.
 */
export async function imagesToPdf(files, onProgress) {
  const pdf = await PDFDocument.create();
  let done = 0;
  for (const file of files) {
    const { bytes, width, height } = await normalizeImage(file, 2600, false);
    const image = await pdf.embedJpg(bytes);
    const landscape = width > height;
    const pageW = landscape ? 841.89 : 595.28;
    const pageH = (pageW * height) / width;
    const page = pdf.addPage([pageW, pageH]);
    page.drawImage(image, { x: 0, y: 0, width: pageW, height: pageH });
    onProgress?.(++done, files.length);
  }
  return pdf.save();
}

/**
 * Decodifica una imagen respetando la orientación EXIF y la reduce a
 * `maxSide` px. Devuelve PNG si se pide conservar transparencia, si no JPEG.
 */
export async function normalizeImage(blob, maxSide, keepAlpha) {
  const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!keepAlpha) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const mime = keepAlpha ? 'image/png' : 'image/jpeg';
  const out = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.86));
  canvas.width = canvas.height = 0;
  return { bytes: new Uint8Array(await out.arrayBuffer()), width, height, mime };
}
