// Modelo del documento en edición.
//
// Un documento es una lista ordenada de páginas; cada página apunta a una
// página de un PDF "fuente" (el original, otro PDF insertado, imágenes
// convertidas…) y lleva encima una lista de objetos añadidos por el usuario.
// Las fuentes nunca se modifican: todo se aplica al exportar. Eso hace que
// deshacer/rehacer sea barato (solo se copia la lista de páginas).
//
// Coordenadas de los objetos: puntos PDF en el "espacio de vista base" de la
// página (origen arriba-izquierda, eje Y hacia abajo, con la rotación propia
// del PDF ya aplicada pero sin la rotación extra que añada el usuario).
import { openPdf } from './engine.js';
import { uid } from '../util.js';

const MAX_HISTORY = 80;

export class Doc {
  constructor(name) {
    this.id = uid();
    this.name = name || 'Documento';
    /** @type {Map<string, {id:string, bytes:Uint8Array, password?:string, pdf:any, pages:{w:number,h:number,transform:number[]}[]}>} */
    this.sources = new Map();
    /** @type {{id:string, src:string, index:number, rot:number, objects:any[]}[]} */
    this.pages = [];
    /** Imágenes insertadas: id → {id, mime, bytes, url, w, h} */
    this.assets = new Map();
    /** Resultado de OCR por página fuente: "src:index" → {langs, lines} */
    this.ocr = new Map();
    this.undoStack = [];
    this.redoStack = [];
    this.dirty = false;
    this.listeners = new Set();
    this.baseline = [];
  }

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(type) {
    for (const fn of this.listeners) fn(type);
  }

  /** Registra un PDF como fuente y precalcula el tamaño de sus páginas. */
  async addSource(bytes, password, id = uid()) {
    const pdf = await openPdf(bytes, password);
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      pages.push({ w: vp.width, h: vp.height, transform: vp.transform.slice() });
    }
    const source = { id, bytes, password, pdf, pages };
    this.sources.set(id, source);
    return source;
  }

  /** Crea entradas de página para todas (o algunas) páginas de una fuente. */
  makePages(source, indices) {
    const list = indices || source.pages.map((_, i) => i);
    return list.map((index) => ({ id: uid(), src: source.id, index, rot: 0, objects: [] }));
  }

  /** Tamaño y transformación de la página fuente a la que apunta `page`. */
  info(page) {
    return this.sources.get(page.src).pages[page.index];
  }

  pdfPage(page) {
    return this.sources.get(page.src).pdf.getPage(page.index + 1);
  }

  ocrKey(page) {
    return `${page.src}:${page.index}`;
  }

  findObject(id) {
    for (const page of this.pages) {
      const obj = page.objects.find((o) => o.id === id);
      if (obj) return { page, obj };
    }
    return null;
  }

  addAsset(bytes, mime, w, h, id = uid()) {
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const asset = { id, bytes, mime, url, w, h };
    this.assets.set(id, asset);
    return asset;
  }

  // ---- historial

  snapshot() {
    return structuredClone(this.pages);
  }

  /** Fija el estado actual como punto de partida (sin cambios pendientes). */
  resetHistory() {
    this.undoStack = [];
    this.redoStack = [];
    this.baseline = this.snapshot();
    this.dirty = false;
  }

  /** Llamar después de cada cambio completo del usuario. */
  commit() {
    this.undoStack.push(this.baseline);
    if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
    this.redoStack = [];
    this.baseline = this.snapshot();
    this.dirty = true;
    this.emit('change');
  }

  get canUndo() {
    return this.undoStack.length > 0;
  }

  get canRedo() {
    return this.redoStack.length > 0;
  }

  undo() {
    if (!this.canUndo) return;
    this.redoStack.push(this.baseline);
    this.baseline = this.undoStack.pop();
    this.pages = structuredClone(this.baseline);
    this.dirty = true;
    this.emit('restore');
  }

  redo() {
    if (!this.canRedo) return;
    this.undoStack.push(this.baseline);
    this.baseline = this.redoStack.pop();
    this.pages = structuredClone(this.baseline);
    this.dirty = true;
    this.emit('restore');
  }

  destroy() {
    for (const source of this.sources.values()) source.pdf.destroy?.();
    for (const asset of this.assets.values()) URL.revokeObjectURL(asset.url);
    this.listeners.clear();
  }
}
