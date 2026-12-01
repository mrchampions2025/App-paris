// Reconocimiento de texto (OCR) con Tesseract, totalmente en el dispositivo.
import { createWorker, OEM } from 'tesseract.js';
import { renderPage } from './engine.js';
import { extractLines, mergeLines } from './textlines.js';

const BASE = new URL('vendor/tesseract/', document.baseURI).href;

export const OCR_LANGS = [
  { code: 'spa', label: 'Español' },
  { code: 'eng', label: 'English' },
  { code: 'cat', label: 'Català' },
  { code: 'por', label: 'Português' },
  { code: 'fra', label: 'Français' },
  { code: 'ita', label: 'Italiano' },
  { code: 'deu', label: 'Deutsch' },
];

let worker = null;
let workerKey = '';
let progressCb = null;

async function getWorker(langs) {
  const key = langs.join('+');
  if (worker && workerKey === key) return worker;
  if (worker) {
    await worker.terminate().catch(() => {});
    worker = null;
  }
  worker = await createWorker(langs, OEM.LSTM_ONLY, {
    workerPath: `${BASE}worker.min.js`,
    corePath: `${BASE}core`,
    langPath: `${BASE}lang`,
    gzip: true,
    workerBlobURL: false,
    cacheMethod: 'none',
    legacyCore: false,
    legacyLang: false,
    logger: (m) => {
      if (m.status === 'recognizing text') progressCb?.(m.progress);
    },
  });
  workerKey = key;
  return worker;
}

export async function releaseOcr() {
  if (worker) await worker.terminate().catch(() => {});
  worker = null;
  workerKey = '';
}

/**
 * Reconoce una imagen (canvas). `scale` = px de imagen por punto de página.
 * Devuelve líneas en puntos: {x,y,w,h,base,size,text,ocr:true,words:[{text,x,y,w,h}]}.
 */
export async function recognize(canvas, scale, langs, onProgress) {
  const w = await getWorker(langs);
  progressCb = onProgress;
  let data;
  try {
    ({ data } = await w.recognize(canvas, {}, { text: false, blocks: true }));
  } finally {
    progressCb = null;
  }
  const lines = [];
  let para = 0;
  for (const block of data.blocks || []) {
    for (const paragraph of block.paragraphs || []) {
      para++;
      for (const line of paragraph.lines || []) {
        const words = [];
        for (const word of line.words || []) {
          const text = (word.text || '').trim();
          if (!text || word.confidence < 25) continue;
          const b = word.bbox;
          words.push({ text, x: b.x0 / scale, y: b.y0 / scale, w: (b.x1 - b.x0) / scale, h: (b.y1 - b.y0) / scale });
        }
        if (!words.length) continue;
        const x0 = Math.min(...words.map((v) => v.x));
        const x1 = Math.max(...words.map((v) => v.x + v.w));
        const y0 = Math.min(...words.map((v) => v.y));
        const y1 = Math.max(...words.map((v) => v.y + v.h));
        let base = line.baseline ? (line.baseline.y0 + line.baseline.y1) / 2 / scale : y1;
        if (!(base > y0 && base <= y1 + (y1 - y0) * 0.2)) base = y0 + (y1 - y0) * 0.8;
        // Cuerpo de letra: altura de fila de Tesseract (ascendente + descendente)
        // o, si no es fiable, la altura sobre la línea base.
        const rowH = line.rowAttributes?.rowHeight / scale;
        let size = (base - y0) / 0.73;
        if (rowH && rowH > (y1 - y0) * 0.6 && rowH < (y1 - y0) * 1.6) size = rowH / 0.95;
        size = Math.max(4, Math.round(size * 2) / 2);
        lines.push({
          x: x0, y: y0, w: x1 - x0, h: y1 - y0, base, size,
          text: words.map((v) => v.text).join(' '),
          words, ocr: true, para,
        });
      }
    }
  }
  return lines;
}

/** Ejecuta OCR sobre una página del documento y guarda el resultado en doc.ocr. */
export async function ocrPage(doc, page, langs, onProgress) {
  const info = doc.info(page);
  const pdfPage = await doc.pdfPage(page);
  const scale = Math.max(1.5, Math.min(4.2, 2400 / Math.max(info.w, info.h)));
  const canvas = document.createElement('canvas');
  await renderPage(pdfPage, canvas, scale).promise;
  try {
    const recognized = await recognize(canvas, scale, langs, onProgress);
    // Lo que ya es texto real en el PDF no se duplica en la capa OCR.
    const native = await extractLines(pdfPage);
    const lines = mergeLines(native, recognized).filter((l) => l.ocr);
    doc.ocr.set(doc.ocrKey(page), { langs, lines });
    return lines;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

/** Texto plano de unas líneas OCR / nativas, con saltos entre párrafos. */
export function linesToText(lines) {
  let out = '';
  let prev = null;
  for (const line of lines) {
    if (prev) {
      const gap = line.y - (prev.y + prev.h);
      out += (line.para && prev.para && line.para !== prev.para) || gap > prev.h * 0.9 ? '\n\n' : '\n';
    }
    out += line.text;
    prev = line;
  }
  return out;
}
