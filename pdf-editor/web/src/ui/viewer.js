// Visor: páginas apiladas con scroll nativo, zoom con dos dedos y render
// perezoso (solo se dibujan las páginas cercanas a la pantalla).
import { h, clamp, debounce } from '../util.js';
import { renderPage, isRenderCancelled } from '../pdf/engine.js';

const MAX_CANVAS_PIXELS = 14e6;
const PAGE_GAP = 12;
const KEEP_AROUND = 2; // páginas a cada lado de las visibles que conservan su bitmap

export class Viewer {
  /**
   * @param {HTMLElement} root contenedor con scroll
   * @param {import('../pdf/doc.js').Doc} doc
   * @param {{onOverlay:(view:any)=>void, onPageChange:(index:number)=>void, onZoom?:()=>void}} hooks
   */
  constructor(root, doc, hooks) {
    this.root = root;
    this.doc = doc;
    this.hooks = hooks;
    this.pagesEl = h('div', { class: 'pages' });
    root.append(this.pagesEl);
    /** @type {Map<string, any>} */
    this.views = new Map();
    this.order = [];
    this.zoom = 1;
    this.scale = 1;
    this.current = 0;
    this.visible = new Set();
    this.renderSoon = debounce(() => this.renderVisible(), 140);

    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const view = this.views.get(entry.target.dataset.id);
        if (!view) continue;
        if (entry.isIntersecting) this.visible.add(view);
        else this.visible.delete(view);
      }
      this.renderSoon();
    }, { root, rootMargin: '60% 0px' });

    this.onScroll = () => this.updateCurrent();
    root.addEventListener('scroll', this.onScroll, { passive: true });
    this.resizeObserver = new ResizeObserver(() => this.applyScale());
    this.resizeObserver.observe(root);
    this.bindPinch();
  }

  destroy() {
    this.observer.disconnect();
    this.resizeObserver.disconnect();
    this.root.removeEventListener('scroll', this.onScroll);
    for (const view of this.views.values()) this.releaseCanvas(view);
    this.pagesEl.remove();
  }

  /** Dimensiones de la página tal como se ve (con la rotación extra aplicada). */
  viewSize(page) {
    const info = this.doc.info(page);
    return page.rot % 180 ? { w: info.h, h: info.w } : { w: info.w, h: info.h };
  }

  /** Sincroniza el DOM con doc.pages (tras abrir, deshacer, reordenar…). */
  layout() {
    const seen = new Set();
    this.order = [];
    let prev = null;
    for (const page of this.doc.pages) {
      let view = this.views.get(page.id);
      if (!view) {
        view = this.createView(page);
        this.views.set(page.id, view);
        this.observer.observe(view.el);
      }
      const changed = view.page.rot !== page.rot || view.page.src !== page.src || view.page.index !== page.index;
      view.page = page;
      if (changed) {
        view.renderedScale = 0;
        this.releaseCanvas(view);
      }
      this.sizeView(view);
      if (prev ? prev.el.nextSibling !== view.el : this.pagesEl.firstChild !== view.el) {
        if (prev) prev.el.after(view.el);
        else this.pagesEl.prepend(view.el);
      }
      prev = view;
      seen.add(page.id);
      this.order.push(view);
      this.hooks.onOverlay(view);
    }
    for (const [id, view] of this.views) {
      if (!seen.has(id)) {
        this.observer.unobserve(view.el);
        this.visible.delete(view);
        this.releaseCanvas(view);
        view.el.remove();
        this.views.delete(id);
      }
    }
    this.applyScale();
    this.updateCurrent();
  }

  createView(page) {
    const canvas = h('canvas', { class: 'page-canvas' });
    // Los resaltados van en su propia capa para poder fundirse (multiplicar)
    // con la página y no aclarar el texto que tienen debajo.
    const marks = h('div', { class: 'overlay marks' });
    const overlay = h('div', { class: 'overlay' });
    const el = h('div', { class: 'page', dataset: { id: page.id } }, canvas, marks, overlay);
    return { page, el, canvas, marks, overlay, renderedScale: 0, task: null, token: 0 };
  }

  sizeView(view) {
    const info = this.doc.info(view.page);
    const size = this.viewSize(view.page);
    const { el, overlay, marks } = view;
    el.style.setProperty('--w', size.w);
    el.style.setProperty('--h', size.h);
    for (const layer of [overlay, marks]) {
      layer.style.width = `${info.w}px`;
      layer.style.height = `${info.h}px`;
    }
    // La capa de objetos trabaja siempre en puntos de la vista base; el giro
    // extra del usuario y el zoom se aplican con una transformación CSS.
    const s = 'var(--s)';
    const px = (v) => `calc(${v} * ${s} * 1px)`;
    const transforms = {
      0: `scale(${s})`,
      90: `translate(${px(info.h)}, 0) rotate(90deg) scale(${s})`,
      180: `translate(${px(info.w)}, ${px(info.h)}) rotate(180deg) scale(${s})`,
      270: `translate(0, ${px(info.w)}) rotate(270deg) scale(${s})`,
    };
    overlay.style.transform = marks.style.transform = transforms[view.page.rot] || transforms[0];
  }

  /** Escala a la que la página más ancha ocupa todo el ancho disponible. */
  fitScale() {
    let maxW = 1;
    for (const page of this.doc.pages) maxW = Math.max(maxW, this.viewSize(page).w);
    const available = Math.max(120, this.root.clientWidth - PAGE_GAP * 2);
    return available / maxW;
  }

  applyScale() {
    this.scale = this.fitScale() * this.zoom;
    this.pagesEl.style.setProperty('--s', this.scale);
    this.pagesEl.style.setProperty('--inv', 1 / this.scale);
    this.renderSoon();
  }

  setZoom(zoom, anchor) {
    const next = clamp(zoom, 0.5, 6);
    if (next === this.zoom) return;
    const hold = anchor && this.anchorAt(anchor.x, anchor.y);
    this.zoom = next;
    this.applyScale();
    if (hold) this.restoreAnchor(hold, anchor.x, anchor.y);
    this.hooks.onZoom?.();
  }

  // Punto del documento bajo unas coordenadas de pantalla, para mantenerlo fijo al hacer zoom.
  anchorAt(clientX, clientY) {
    const view = this.viewAt(clientX, clientY) || this.order[this.current];
    if (!view) return null;
    const rect = view.el.getBoundingClientRect();
    return { view, fx: (clientX - rect.left) / rect.width, fy: (clientY - rect.top) / rect.height };
  }

  restoreAnchor(anchor, clientX, clientY) {
    const rect = anchor.view.el.getBoundingClientRect();
    this.root.scrollLeft += rect.left + anchor.fx * rect.width - clientX;
    this.root.scrollTop += rect.top + anchor.fy * rect.height - clientY;
  }

  bindPinch() {
    let pinch = null;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const mid = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });

    this.root.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        if (e.cancelable) e.preventDefault();
        const m = mid(e.touches);
        pinch = { startDist: dist(e.touches), startZoom: this.zoom, anchor: this.anchorAt(m.x, m.y) };
        this.pinching = true;
        this.hooks.onPinchStart?.();
      }
    }, { passive: false });

    this.root.addEventListener('touchmove', (e) => {
      if (!pinch || e.touches.length !== 2) return;
      if (!e.cancelable) return; // el navegador ya está desplazando: no competir con él
      e.preventDefault();
      const m = mid(e.touches);
      this.zoom = clamp(pinch.startZoom * (dist(e.touches) / pinch.startDist), 0.5, 6);
      this.scale = this.fitScale() * this.zoom;
      this.pagesEl.style.setProperty('--s', this.scale);
      this.pagesEl.style.setProperty('--inv', 1 / this.scale);
      if (pinch.anchor) this.restoreAnchor(pinch.anchor, m.x, m.y);
    }, { passive: false });

    const end = (e) => {
      if (pinch && e.touches.length < 2) {
        pinch = null;
        // Un instante de margen para que el dedo que queda no se interprete como toque.
        setTimeout(() => { this.pinching = false; }, 250);
        this.renderSoon();
        this.hooks.onZoom?.();
      }
    };
    this.root.addEventListener('touchend', end);
    this.root.addEventListener('touchcancel', end);
  }

  viewAt(clientX, clientY) {
    const el = document.elementFromPoint(clientX, clientY)?.closest?.('.page');
    return el ? this.views.get(el.dataset.id) : null;
  }

  /** Convierte coordenadas de pantalla en puntos de la vista base de una página. */
  toPage(view, clientX, clientY) {
    const rect = view.el.getBoundingClientRect();
    const u = (clientX - rect.left) / this.scale;
    const v = (clientY - rect.top) / this.scale;
    const { w, h: height } = this.doc.info(view.page);
    switch (view.page.rot) {
      case 90: return { x: v, y: height - u };
      case 180: return { x: w - u, y: height - v };
      case 270: return { x: w - v, y: u };
      default: return { x: u, y: v };
    }
  }

  /** Rectángulo en px del canvas ya dibujado que corresponde a un rect en puntos de vista base. */
  toCanvasRect(view, rect) {
    if (!view.renderedScale) return null;
    const { w, h: height } = this.doc.info(view.page);
    const map = (x, y) => {
      switch (view.page.rot) {
        case 90: return [height - y, x];
        case 180: return [w - x, height - y];
        case 270: return [y, w - x];
        default: return [x, y];
      }
    };
    const [ax, ay] = map(rect.x, rect.y);
    const [bx, by] = map(rect.x + rect.w, rect.y + rect.h);
    const k = view.renderedScale;
    return { x: Math.min(ax, bx) * k, y: Math.min(ay, by) * k, w: Math.abs(bx - ax) * k, h: Math.abs(by - ay) * k };
  }

  updateCurrent() {
    const top = this.root.getBoundingClientRect().top + this.root.clientHeight * 0.35;
    let best = 0;
    // Búsqueda binaria por posición vertical: las páginas están apiladas en orden.
    let lo = 0;
    let hi = this.order.length - 1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      const rect = this.order[m].el.getBoundingClientRect();
      if (rect.top <= top) {
        best = m;
        lo = m + 1;
      } else hi = m - 1;
    }
    if (best !== this.current || !this.reported) {
      this.current = best;
      this.reported = true;
      this.hooks.onPageChange(best);
    }
  }

  currentView() {
    return this.order[this.current] || this.order[0] || null;
  }

  scrollToPage(index, offsetPt = 0) {
    const view = this.order[clamp(index, 0, this.order.length - 1)];
    if (!view) return;
    const delta = view.el.getBoundingClientRect().top - this.root.getBoundingClientRect().top;
    this.root.scrollTop += delta + offsetPt * this.scale - 8;
  }

  /** Lleva un rectángulo (puntos de vista base) de una página a la zona visible. */
  reveal(view, rect) {
    const c = this.toClientRect(view, rect);
    const vp = this.root.getBoundingClientRect();
    const margin = 56;
    if (c.top < vp.top + margin) this.root.scrollTop += c.top - vp.top - margin;
    else if (c.bottom > vp.bottom - margin) this.root.scrollTop += c.bottom - vp.bottom + margin;
    if (c.left < vp.left + 12) this.root.scrollLeft += c.left - vp.left - 12;
    else if (c.right > vp.right - 12) this.root.scrollLeft += c.right - vp.right + 12;
  }

  toClientRect(view, rect) {
    const pageRect = view.el.getBoundingClientRect();
    const { w, h: height } = this.doc.info(view.page);
    const map = (x, y) => {
      switch (view.page.rot) {
        case 90: return [height - y, x];
        case 180: return [w - x, height - y];
        case 270: return [y, w - x];
        default: return [x, y];
      }
    };
    const [ax, ay] = map(rect.x, rect.y);
    const [bx, by] = map(rect.x + rect.w, rect.y + rect.h);
    const left = pageRect.left + Math.min(ax, bx) * this.scale;
    const top = pageRect.top + Math.min(ay, by) * this.scale;
    return { left, top, right: left + Math.abs(bx - ax) * this.scale, bottom: top + Math.abs(by - ay) * this.scale };
  }

  // ---- render

  releaseCanvas(view) {
    view.task?.cancel();
    view.task = null;
    view.token++;
    view.canvas.width = 0;
    view.canvas.height = 0;
    view.renderedScale = 0;
    view.el.classList.remove('rendered');
  }

  renderVisible() {
    if (!this.order.length) return;
    const indexOf = new Map(this.order.map((v, i) => [v, i]));
    const visibleIdx = [...this.visible].map((v) => indexOf.get(v)).filter((i) => i != null);
    if (!visibleIdx.length) visibleIdx.push(this.current);
    const lo = Math.min(...visibleIdx) - KEEP_AROUND;
    const hi = Math.max(...visibleIdx) + KEEP_AROUND;
    this.order.forEach((view, i) => {
      if (i < lo || i > hi) {
        if (view.renderedScale || view.task) this.releaseCanvas(view);
      }
    });
    // Primero las visibles, después las vecinas.
    const queue = [...visibleIdx.sort((a, b) => Math.abs(a - this.current) - Math.abs(b - this.current))];
    for (let i = lo; i <= hi; i++) if (i >= 0 && i < this.order.length && !queue.includes(i)) queue.push(i);
    for (const i of queue) this.renderView(this.order[i]);
  }

  targetScale(view) {
    const size = this.viewSize(view.page);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    return Math.min(this.scale * dpr, Math.sqrt(MAX_CANVAS_PIXELS / (size.w * size.h)));
  }

  async renderView(view) {
    const target = this.targetScale(view);
    if (view.renderedScale && Math.abs(view.renderedScale - target) / target < 0.08) return;
    if (view.pendingScale && Math.abs(view.pendingScale - target) / target < 0.08) return;
    view.task?.cancel();
    const token = ++view.token;
    view.pendingScale = target;
    try {
      const pdfPage = await this.doc.pdfPage(view.page);
      if (token !== view.token) return;
      // Se dibuja en un canvas aparte y se intercambia al terminar: nunca se ve a medias.
      const buffer = document.createElement('canvas');
      const info = this.doc.info(view.page);
      const intrinsic = pdfPage.rotate || 0;
      view.task = renderPage(pdfPage, buffer, target, (intrinsic + view.page.rot) % 360);
      await view.task.promise;
      if (token !== view.token) return;
      view.canvas.width = buffer.width;
      view.canvas.height = buffer.height;
      view.canvas.getContext('2d', { alpha: false }).drawImage(buffer, 0, 0);
      buffer.width = buffer.height = 0;
      view.renderedScale = target;
      view.canvasBase = { w: info.w, h: info.h };
      view.el.classList.add('rendered');
      this.hooks.onRendered?.(view);
    } catch (err) {
      if (!isRenderCancelled(err)) console.error('render', err);
    } finally {
      if (token === view.token) {
        view.task = null;
        view.pendingScale = 0;
      }
    }
  }

  /** Miniatura (data URL JPEG) de la primera página, para la lista de recientes. */
  async thumbnail(maxSide = 220) {
    const page = this.doc.pages[0];
    if (!page) return null;
    try {
      const size = this.viewSize(page);
      const pdfPage = await this.doc.pdfPage(page);
      const canvas = document.createElement('canvas');
      await renderPage(pdfPage, canvas, maxSide / Math.max(size.w, size.h), ((pdfPage.rotate || 0) + page.rot) % 360).promise;
      const url = canvas.toDataURL('image/jpeg', 0.72);
      canvas.width = canvas.height = 0;
      return url;
    } catch {
      return null;
    }
  }
}
