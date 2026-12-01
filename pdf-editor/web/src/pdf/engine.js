// Envoltorio de pdf.js: abrir documentos, dibujar páginas y extraer texto.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const VENDOR = new URL('vendor/pdfjs/', document.baseURI).href;

export { pdfjs };

export class PasswordError extends Error {
  constructor(wrong) {
    super('password');
    this.name = 'PasswordError';
    this.wrong = wrong;
  }
}

/**
 * Abre un PDF. Si está cifrado y no se da contraseña (o es incorrecta) lanza
 * PasswordError para que la interfaz la pida.
 */
export async function openPdf(bytes, password) {
  const task = pdfjs.getDocument({
    data: bytes.slice(), // pdf.js se queda con el buffer; conservamos el original para exportar
    password,
    cMapUrl: `${VENDOR}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${VENDOR}standard_fonts/`,
    wasmUrl: `${VENDOR}wasm/`,
    iccUrl: `${VENDOR}iccs/`,
    isEvalSupported: false,
  });
  try {
    return await task.promise;
  } catch (err) {
    if (err?.name === 'PasswordException') {
      throw new PasswordError(err.code === pdfjs.PasswordResponses.INCORRECT_PASSWORD);
    }
    throw err;
  }
}

/** Dibuja una página en un canvas a la escala dada (px por punto). Devuelve la tarea para poder cancelarla. */
export function renderPage(pdfPage, canvas, scale, rotation) {
  const viewport = pdfPage.getViewport({ scale, rotation });
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const task = pdfPage.render({
    canvas,
    canvasContext: canvas.getContext('2d', { alpha: false }),
    viewport,
    background: '#ffffff',
  });
  return task;
}

export const isRenderCancelled = (err) => err?.name === 'RenderingCancelledException';
