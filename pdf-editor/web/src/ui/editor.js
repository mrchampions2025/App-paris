// Pantalla de edición: visor + herramientas + selección + acciones del menú.
import { h, uid, clamp, debounce, fold, fileBaseName, fmtBytes, invertMatrix } from '../util.js';
import { t, locale } from '../i18n.js';
import { icon } from './icons.js';
import { Viewer } from './viewer.js';
import { renderObjects, createObjectElement, applyTextStyle, bounds, handlesFor, isMovable, isHighlight } from './objects.js';
import { toast, sheet, actionSheet, promptDialog, confirmDialog, progress, pickFiles } from './sheets.js';
import { chooseSignature } from './certsign.js';
import { signPdf, countSignatures, stampDate } from '../pdf/sign.js';
import { openOrganizer } from './pages.js';
import { openSignature } from './signature.js';
import { FAMILIES, LINE_HEIGHT, baselineOffset, textWidth } from '../pdf/fonts.js';
import { extractLines, lineStyle, sampleColors, mergeLines } from '../pdf/textlines.js';
import { translateObject } from '../pdf/shapes.js';
import { exportPdf, normalizeImage } from '../pdf/exporter.js';
import { OCR_LANGS, ocrPage, releaseOcr, linesToText } from '../pdf/ocr.js';
import { deliverFile, copyText, shareText, canShareText } from '../native.js';
import { saveDoc } from '../store.js';

const TOOLS = [
  { id: 'edit', icon: 'editText', mode: true },
  { id: 'text', icon: 'addText', mode: true },
  { id: 'mark', icon: 'highlight', mode: true },
  { id: 'ink', icon: 'draw', mode: true },
  { id: 'shape', icon: 'shapes', mode: true },
  { id: 'cover', icon: 'cover', mode: true },
  { id: 'image', icon: 'image' },
  { id: 'sign', icon: 'signature' },
  { id: 'ocr', icon: 'ocr' },
  { id: 'pages', icon: 'pages' },
];
const DRAW_TOOLS = new Set(['mark', 'ink', 'shape', 'cover']);

const COLORS = ['#111111', '#5f6368', '#d32f2f', '#f57c00', '#f9c80e', '#2e7d32', '#1565c0', '#6a1b9a', '#ffffff'];
const MARK_COLORS = ['#ffe14d', '#9cf07a', '#7fd8ff', '#ffa3d1', '#ffb84d'];
const LINE_COLORS = ['#d32f2f', '#111111', '#1565c0', '#2e7d32', '#f57c00'];
const WIDTHS = [1.5, 3, 6];

const DEFAULT_TOOL_STATE = {
  text: { family: 'sans', size: 14, color: '#111111', bold: false, italic: false },
  mark: { kind: 'highlight', color: '#ffe14d' },
  ink: { color: '#1565c0', width: 3 },
  shape: { kind: 'rect', color: '#d32f2f', width: 3, fill: null },
  cover: { color: 'auto' },
  ocr: { langs: null },
};

function loadToolState() {
  try {
    const saved = JSON.parse(localStorage.getItem('pliego.tools') || '{}');
    const state = structuredClone(DEFAULT_TOOL_STATE);
    for (const key of Object.keys(state)) Object.assign(state[key], saved[key] || {});
    return state;
  } catch {
    return structuredClone(DEFAULT_TOOL_STATE);
  }
}

const withPdfExt = (name) => (/\.pdf$/i.test(name) ? name : `${name}.pdf`);

export class Editor {
  constructor(app, doc) {
    this.app = app;
    this.doc = doc;
    this.tool = null;
    this.sel = null;
    this.editing = null;
    this.op = null;
    this.signing = null; // firma digital en curso: {signer, reason, objId}
    this.toolState = loadToolState();
    this.lineCache = new Map();
    this.search = { open: false, query: '', hits: [], index: -1, run: 0 };
    this.scheduleSave = debounce(() => this.persist(), 1200);
    this.build();
    this.unlisten = doc.on((type) => this.onDocEvent(type));
  }

  // ------------------------------------------------------------------ estructura

  build() {
    this.titleName = h('span', { class: 'title-name' }, this.doc.name);
    this.titleSub = h('span', { class: 'title-sub' });
    this.undoBtn = this.iconBtn('undo', t('undo'), () => { this.endEdit(); this.cancelStamp(); this.doc.undo(); });
    this.redoBtn = this.iconBtn('redo', t('redo'), () => { this.endEdit(); this.cancelStamp(); this.doc.redo(); });
    const topbar = h('header', { class: 'topbar' },
      this.iconBtn('back', t('back'), () => this.close()),
      h('button', { class: 'title', onClick: () => this.rename() }, this.titleName, this.titleSub),
      this.undoBtn,
      this.redoBtn,
      this.iconBtn('search', t('search'), () => this.toggleSearch(true)),
      this.iconBtn('more', t('menu'), () => this.openMenu()),
    );

    this.searchInput = h('input', {
      class: 'search-input', type: 'search', placeholder: t('searchPh'), enterkeyhint: 'search',
      autocomplete: 'off', autocapitalize: 'off', spellcheck: false,
      onInput: () => this.runSearchSoon(),
      onKeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.gotoHit(1); } },
    });
    this.searchCount = h('span', { class: 'search-count' });
    this.searchBar = h('div', { class: 'searchbar', hidden: true },
      this.iconBtn('back', t('close'), () => this.toggleSearch(false)),
      this.searchInput,
      this.searchCount,
      this.iconBtn('up', '‹', () => this.gotoHit(-1)),
      this.iconBtn('down', '›', () => this.gotoHit(1)),
    );
    this.runSearchSoon = debounce(() => this.runSearch(), 220);

    this.viewport = h('main', { class: 'viewport' });
    this.ctxbar = h('div', { class: 'ctxbar', hidden: true });
    // Tocar un control no debe quitar el foco (y el teclado) al texto que se está escribiendo.
    this.ctxbar.addEventListener('mousedown', (e) => { if (this.editing) e.preventDefault(); });

    this.toolButtons = new Map();
    const toolbar = h('nav', { class: 'toolbar' }, TOOLS.map((tool) => {
      const btn = h('button', { class: 'tool', dataset: { tool: tool.id }, onClick: () => this.onToolButton(tool) },
        icon(tool.icon), h('span', null, t(`tool_${tool.id}`)));
      this.toolButtons.set(tool.id, btn);
      return btn;
    }));

    this.el = h('div', { class: 'editor' }, topbar, this.searchBar, this.viewport, this.ctxbar, toolbar);
  }

  iconBtn(name, label, onClick) {
    return h('button', { class: 'icon-btn', 'aria-label': label, title: label, onClick }, icon(name));
  }

  mount(container) {
    container.append(this.el);
    this.viewer = new Viewer(this.viewport, this.doc, {
      onOverlay: (view) => this.refreshPage(view),
      onPageChange: (index) => this.onPageChange(index),
      onRendered: (view) => { if (this.tool === 'edit') this.refreshHints(view); },
      onPinchStart: () => this.cancelOp(),
    });
    this.viewer.layout();
    this.bindPointer();
    this.updateHistoryButtons();
    this.persist(true);
    if (this.signatureCount() > 0) toast(t('signedDocNote'), 5200);
  }

  async close() {
    this.endEdit();
    this.cancelStamp();
    await this.persist(true).catch(() => {});
    this.destroy();
    this.app.showHome();
  }

  destroy() {
    this.scheduleSave.cancel();
    this.unlisten();
    this.viewer.destroy();
    this.el.remove();
    this.doc.destroy();
    releaseOcr();
  }

  /** Para el botón Atrás del sistema: devuelve true si ha hecho algo. */
  handleBack() {
    if (this.editing) { this.endEdit(); return true; }
    if (this.signing) { this.cancelStamp(); return true; }
    if (this.search.open) { this.toggleSearch(false); return true; }
    if (this.sel) { this.select(null); return true; }
    if (this.tool) { this.setTool(null); return true; }
    this.close();
    return true;
  }

  // ------------------------------------------------------------------ documento

  onDocEvent(type) {
    if (type === 'restore') {
      if (this.sel && !this.doc.findObject(this.sel)) this.sel = null;
      this.editing = null;
      this.viewer.layout();
      this.renderCtx();
    }
    this.updateHistoryButtons();
    this.scheduleSave();
  }

  updateHistoryButtons() {
    this.undoBtn.disabled = !this.doc.canUndo;
    this.redoBtn.disabled = !this.doc.canRedo;
  }

  async persist(withThumb = false) {
    this.scheduleSave.cancel();
    try {
      const thumb = withThumb ? await this.viewer.thumbnail() : undefined;
      await saveDoc(this.doc, thumb);
    } catch (err) {
      console.warn('autosave', err);
    }
  }

  onPageChange(index) {
    this.titleSub.textContent = `${index + 1} / ${this.doc.pages.length}`;
    if (this.tool === 'edit' && !this.sel) this.renderCtx();
  }

  async rename() {
    this.endEdit();
    const name = await promptDialog({ title: t('rename'), value: this.doc.name, placeholder: t('name') });
    if (name && name.trim()) {
      this.doc.name = name.trim();
      this.titleName.textContent = this.doc.name;
      this.scheduleSave();
    }
  }

  // ------------------------------------------------------------------ líneas de texto

  /** Líneas editables de una página (texto nativo + OCR), con caché. */
  getLines(page) {
    const key = this.doc.ocrKey(page);
    if (!this.lineCache.has(key)) {
      const promise = (async () => {
        const native = await extractLines(await this.doc.pdfPage(page));
        const lines = mergeLines(native, this.doc.ocr.get(key)?.lines);
        promise.value = lines;
        return lines;
      })();
      this.lineCache.set(key, promise);
    }
    return this.lineCache.get(key);
  }

  linesNow(page) {
    return this.lineCache.get(this.doc.ocrKey(page))?.value || null;
  }

  async refreshHints(view) {
    view.overlay.querySelector(':scope > .hints')?.remove();
    if (this.tool !== 'edit') return;
    const page = view.page;
    const lines = await this.getLines(page);
    if (this.tool !== 'edit' || view.page !== page) return;
    view.overlay.querySelector(':scope > .hints')?.remove();
    const layer = h('div', { class: 'hints' });
    const covers = page.objects.filter((o) => o.type === 'text' && o.cover).map((o) => o.cover);
    lines.forEach((line, i) => {
      const cx = line.x + line.w / 2;
      const cy = line.y + line.h / 2;
      if (covers.some((c) => cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h)) return;
      const hint = h('div', { class: `line-hint ${line.ocr ? 'ocr' : ''}`, dataset: { line: i } });
      const pad = 1.5;
      hint.style.left = `${line.x - pad}px`;
      hint.style.top = `${line.y - pad}px`;
      hint.style.width = `${line.w + pad * 2}px`;
      hint.style.height = `${line.h + pad * 2}px`;
      layer.append(hint);
    });
    view.overlay.append(layer);
    if (view === this.viewer.currentView() && !this.sel) this.renderCtx();
  }

  // ------------------------------------------------------------------ pintado

  refreshPage(view) {
    renderObjects(view, this.doc);
    this.refreshHints(view);
    this.renderSelection();
    this.renderHits(view);
  }

  viewOf(page) {
    return this.viewer.views.get(page.id);
  }

  objEl(id) {
    return this.viewer.pagesEl.querySelector(`.obj[data-id="${id}"]`);
  }

  redrawObject(view, obj) {
    const old = view.el.querySelector(`.obj[data-id="${obj.id}"]`);
    const el = createObjectElement(obj, this.doc);
    if (old) old.replaceWith(el);
    else (isHighlight(obj) ? view.marks : view.overlay).prepend(el);
    if (obj.id === this.sel) el.classList.add('selected');
    this.positionSelection();
    return el;
  }

  renderSelection() {
    this.viewer.pagesEl.querySelectorAll('.sel').forEach((el) => el.remove());
    this.viewer.pagesEl.querySelectorAll('.obj.selected').forEach((el) => el.classList.remove('selected'));
    const found = this.sel && this.doc.findObject(this.sel);
    if (!found) return;
    const view = this.viewOf(found.page);
    if (!view) return;
    this.objEl(this.sel)?.classList.add('selected');
    const frame = h('div', { class: `sel ${this.editing ? 'editing' : ''}` });
    if (!this.editing) {
      for (const name of handlesFor(found.obj)) frame.append(h('i', { class: `handle h-${name}`, dataset: { handle: name } }));
    }
    view.overlay.append(frame);
    this.positionSelection();
  }

  positionSelection() {
    const found = this.sel && this.doc.findObject(this.sel);
    const frame = this.viewer.pagesEl.querySelector('.sel');
    if (!found || !frame) return;
    const { obj } = found;
    const b = bounds(obj);
    const pad = obj.type === 'text' ? 2 : 0;
    frame.style.left = `${b.x - pad}px`;
    frame.style.top = `${b.y - pad}px`;
    frame.style.width = `${b.w + pad * 2}px`;
    frame.style.height = `${b.h + pad * 2}px`;
    if (obj.type === 'shape' && (obj.kind === 'line' || obj.kind === 'arrow')) {
      frame.classList.add('line');
      const p1 = frame.querySelector('.h-p1');
      const p2 = frame.querySelector('.h-p2');
      if (p1) { p1.style.left = `${obj.x1 - b.x}px`; p1.style.top = `${obj.y1 - b.y}px`; }
      if (p2) { p2.style.left = `${obj.x2 - b.x}px`; p2.style.top = `${obj.y2 - b.y}px`; }
    }
  }

  select(id) {
    if (this.editing && this.editing !== id) this.endEdit();
    this.sel = id;
    this.renderSelection();
    this.renderCtx();
  }

  // ------------------------------------------------------------------ herramientas

  onToolButton(tool) {
    if (tool.mode) return this.setTool(this.tool === tool.id ? null : tool.id);
    this.endEdit();
    this.cancelStamp();
    if (tool.id === 'image') return this.insertImage();
    if (tool.id === 'sign') return this.openSignChooser();
    if (tool.id === 'ocr') return this.openOcr();
    if (tool.id === 'pages') return openOrganizer(this);
    return null;
  }

  setTool(id) {
    this.endEdit();
    if (id) this.cancelStamp();
    this.sel = null;
    this.tool = id;
    for (const [toolId, btn] of this.toolButtons) btn.classList.toggle('active', toolId === id);
    this.viewer.pagesEl.classList.toggle('drawing', DRAW_TOOLS.has(id));
    this.viewer.pagesEl.dataset.tool = id || '';
    for (const view of this.viewer.order) this.refreshHints(view);
    this.renderSelection();
    this.renderCtx();
    if (id === 'mark') for (const view of this.viewer.visible) this.getLines(view.page);
  }

  saveToolState() {
    try {
      localStorage.setItem('pliego.tools', JSON.stringify(this.toolState));
    } catch {
      // almacenamiento no disponible: se pierden solo las preferencias
    }
  }

  // ------------------------------------------------------------------ barra contextual

  renderCtx() {
    const bar = this.ctxbar;
    bar.replaceChildren();
    const found = this.sel && this.doc.findObject(this.sel);
    this.el.classList.toggle('typing', !!this.editing);

    if (this.signing) {
      // Colocando el sello de la firma digital: solo cabe firmar o cancelar.
      bar.append(
        this.ctxBtn('close', t('cancel'), () => this.cancelStamp()),
        h('span', { class: 'ctx-hint' }, t('signPlaceHint')),
        h('span', { class: 'ctx-gap' }),
        h('button', { class: 'chip primary sign-go', onClick: () => this.finishStamp() }, icon('certificate', 18), t('signNow')),
      );
      bar.hidden = false;
      return;
    }

    if (found) {
      const { obj } = found;
      const apply = (changes, commit = true) => this.updateSelected(changes, commit);
      if (this.editing) bar.append(this.ctxBtn('check', t('done'), () => this.endEdit(), 'primary'));
      else if (obj.type === 'text') bar.append(this.ctxBtn('pencil', t('edit'), () => this.startEdit(obj.id)));
      if (obj.type === 'text') bar.append(...this.textControls(obj, apply));
      else if (obj.type === 'mark') bar.append(this.swatches(MARK_COLORS.concat(LINE_COLORS), obj.color, (color) => apply({ color })));
      else if (obj.type === 'ink') bar.append(this.widthPicker(obj.width, (width) => apply({ width })), this.swatches(COLORS, obj.color, (color) => apply({ color })));
      else if (obj.type === 'shape') {
        if (this.tool === 'shape') {
          // Con la herramienta activa se puede elegir ya la forma siguiente.
          const kinds = [['rect', 'rect'], ['ellipse', 'ellipse'], ['line', 'line'], ['arrow', 'arrow']];
          bar.append(this.segmented(kinds, this.toolState.shape.kind, (kind) => {
            this.toolState.shape.kind = kind;
            this.saveToolState();
            this.select(null);
          }));
        }
        bar.append(...this.shapeControls(obj, apply, false));
      }
      else if (obj.type === 'cover') bar.append(this.swatches(COLORS, obj.color, (color) => apply({ color })));
      if (!this.editing) {
        bar.append(h('span', { class: 'ctx-gap' }));
        if (obj.type !== 'mark') bar.append(this.ctxBtn('copy', t('duplicate'), () => this.duplicateSelected()));
        bar.append(this.ctxBtn('trash', t('delete'), () => this.deleteSelected(), 'danger'));
      }
    } else if (this.tool) {
      const state = this.toolState[this.tool];
      const set = (changes) => { Object.assign(state, changes); this.saveToolState(); this.renderCtx(); };
      if (this.tool === 'edit') {
        const view = this.viewer?.currentView();
        const lines = view && this.linesNow(view.page);
        const empty = lines && lines.length === 0;
        bar.append(h('span', { class: 'ctx-hint' }, empty ? t('hint_edit_none') : t('hint_edit')));
        if (empty) bar.append(h('button', { class: 'chip primary', onClick: () => this.openOcr() }, icon('ocr', 18), t('runOcr')));
      } else if (this.tool === 'text') {
        bar.append(h('span', { class: 'ctx-hint short' }, t('hint_text')), ...this.textControls(state, set));
      } else if (this.tool === 'mark') {
        bar.append(
          this.segmented([['highlight', 'highlight'], ['underline', 'underline'], ['strike', 'strike']], state.kind, (kind) => {
            // Cada tipo arranca con un color que le va: fluorescente o tinta.
            const color = kind === 'highlight' ? MARK_COLORS[0] : LINE_COLORS[0];
            set({ kind, color });
          }),
          this.swatches(state.kind === 'highlight' ? MARK_COLORS : LINE_COLORS, state.color, (color) => set({ color })),
        );
      } else if (this.tool === 'ink') {
        bar.append(this.widthPicker(state.width, (width) => set({ width })), this.swatches(COLORS, state.color, (color) => set({ color })));
      } else if (this.tool === 'shape') {
        bar.append(...this.shapeControls(state, set, true));
      } else if (this.tool === 'cover') {
        bar.append(
          h('button', { class: `chip ${state.color === 'auto' ? 'on' : ''}`, onClick: () => set({ color: 'auto' }) }, t('auto')),
          this.swatches(['#ffffff', '#111111', '#f9c80e'], state.color, (color) => set({ color })),
          h('span', { class: 'ctx-hint' }, t('hint_cover')),
        );
      }
    }
    bar.hidden = !bar.childNodes.length;
  }

  ctxBtn(iconName, label, onClick, kind = '') {
    return h('button', { class: `ctx-btn ${kind}`, 'aria-label': label, title: label, onClick }, icon(iconName, 22));
  }

  swatches(colors, current, onPick) {
    return h('div', { class: 'swatches', role: 'group', 'aria-label': t('color') }, colors.map((color) =>
      h('button', {
        class: `swatch ${String(current).toLowerCase() === color ? 'on' : ''}`,
        style: { '--c': color },
        'aria-label': color,
        onClick: () => onPick(color),
      })));
  }

  segmented(options, current, onPick) {
    return h('div', { class: 'segmented' }, options.map(([value, iconName]) =>
      h('button', { class: value === current ? 'on' : '', 'aria-label': t(value), title: t(value), onClick: () => onPick(value) }, icon(iconName, 20))));
  }

  widthPicker(current, onPick) {
    return h('div', { class: 'segmented', role: 'group', 'aria-label': t('thickness') }, WIDTHS.map((w) =>
      h('button', { class: Math.abs(w - current) < 0.01 ? 'on' : '', 'aria-label': `${t('thickness')} ${w}`, onClick: () => onPick(w) },
        h('i', { class: 'dot', style: { width: `${4 + w * 2}px`, height: `${4 + w * 2}px` } }))));
  }

  textControls(target, apply) {
    const families = Object.keys(FAMILIES);
    const fontBtn = h('button', {
      class: 'chip font-chip', 'aria-label': t('font'), title: t('font'),
      style: { fontFamily: `"${FAMILIES[target.family]?.css}"` },
      onClick: () => apply({ family: families[(families.indexOf(target.family) + 1) % families.length] }),
    }, FAMILIES[target.family]?.label || 'Sans');
    const step = (dir) => {
      const size = target.size;
      const delta = size < 12 ? 1 : size < 28 ? 2 : 4;
      apply({ size: clamp(Math.round((size + dir * delta) * 2) / 2, 4, 300) });
    };
    return [
      fontBtn,
      h('div', { class: 'stepper' },
        h('button', { 'aria-label': t('smaller'), onClick: () => step(-1) }, '−'),
        h('span', null, String(Math.round(target.size * 10) / 10)),
        h('button', { 'aria-label': t('larger'), onClick: () => step(1) }, '+'),
      ),
      h('button', { class: `chip toggle bold ${target.bold ? 'on' : ''}`, 'aria-label': t('bold'), 'aria-pressed': String(!!target.bold), onClick: () => apply({ bold: !target.bold }) }, 'B'),
      h('button', { class: `chip toggle italic ${target.italic ? 'on' : ''}`, 'aria-label': t('italic'), 'aria-pressed': String(!!target.italic), onClick: () => apply({ italic: !target.italic }) }, 'I'),
      this.swatches(COLORS, target.color, (color) => apply({ color })),
    ];
  }

  shapeControls(target, apply, withKind) {
    const out = [];
    if (withKind) {
      out.push(this.segmented([['rect', 'rect'], ['ellipse', 'ellipse'], ['line', 'line'], ['arrow', 'arrow']], target.kind, (kind) => apply({ kind })));
    }
    out.push(this.widthPicker(target.width, (width) => apply({ width })));
    out.push(this.swatches(LINE_COLORS.concat(['#ffffff']), target.color, (color) => apply({ color })));
    if (target.kind === 'rect' || target.kind === 'ellipse') {
      out.push(h('button', {
        class: `chip toggle ${target.fill ? 'on' : ''}`, 'aria-pressed': String(!!target.fill),
        onClick: () => apply({ fill: target.fill ? null : '#fff59d' }),
      }, t('fill')));
    }
    return out;
  }

  // ------------------------------------------------------------------ cambios sobre la selección

  updateSelected(changes, commit) {
    const found = this.doc.findObject(this.sel);
    if (!found) return;
    const { obj, page } = found;
    const view = this.viewOf(page);
    if (obj.type === 'text' && ('family' in changes || 'bold' in changes || 'italic' in changes || 'size' in changes)) {
      // Mantener la línea base: al cambiar de fuente o tamaño el texto no "salta".
      const before = obj.y + baselineOffset(obj);
      Object.assign(obj, changes);
      obj.y = before - baselineOffset(obj);
      if ('family' in changes || 'bold' in changes || 'italic' in changes) obj.hscale = 1;
    } else {
      Object.assign(obj, changes);
    }
    if (this.editing === obj.id) {
      applyTextStyle(this.objEl(obj.id), obj);
      this.positionSelection();
    } else {
      if (view) this.redrawObject(view, obj);
      if (commit) this.doc.commit();
    }
    // Lo último elegido pasa a ser el estilo por defecto de esa herramienta.
    const defaults = { text: 'text', ink: 'ink', shape: 'shape' }[obj.type];
    if (defaults) {
      for (const key of Object.keys(changes)) {
        if (key in this.toolState[defaults] && !(obj.cover && key !== 'color')) this.toolState[defaults][key] = changes[key];
      }
      this.saveToolState();
    }
    this.renderCtx();
  }

  deleteSelected() {
    const found = this.doc.findObject(this.sel);
    if (!found) return;
    const { obj, page } = found;
    const index = page.objects.indexOf(obj);
    // Borrar un texto que sustituye al original deja el original tapado (texto eliminado).
    if (obj.type === 'text' && obj.cover) page.objects[index] = { id: uid(), type: 'cover', ...obj.cover };
    else page.objects.splice(index, 1);
    this.sel = null;
    this.doc.commit();
    this.refreshPage(this.viewOf(page));
    this.renderCtx();
  }

  duplicateSelected() {
    const found = this.doc.findObject(this.sel);
    if (!found) return;
    const copy = structuredClone(found.obj);
    copy.id = uid();
    delete copy.cover;
    translateObject(copy, 12, 12);
    found.page.objects.push(copy);
    this.doc.commit();
    this.sel = copy.id;
    this.refreshPage(this.viewOf(found.page));
    this.renderCtx();
  }

  // ------------------------------------------------------------------ edición de texto

  addTextAt(view, pt) {
    const style = this.toolState.text;
    const info = this.doc.info(view.page);
    const obj = {
      id: uid(), type: 'text', text: '', ...style,
      x: clamp(pt.x, 2, info.w - 20),
      y: clamp(pt.y - (style.size * LINE_HEIGHT) / 2, 0, info.h - style.size),
    };
    view.page.objects.push(obj);
    this.refreshPage(view);
    this.startEdit(obj.id, { fresh: true });
  }

  /** Convierte una línea del PDF en un objeto de texto editable que la tapa y la sustituye. */
  async replaceLine(view, lineIndex) {
    const page = view.page;
    const line = (await this.getLines(page))[lineIndex];
    if (!line) return;
    const pdfPage = await this.doc.pdfPage(page);
    const style = line.ocr ? { family: 'sans', bold: false, italic: false } : lineStyle(pdfPage, line);
    const size = Math.round(line.size * 100) / 100;
    const font = { ...style, size };
    // Caja a tapar: la línea, sin invadir las de arriba y abajo.
    const top = Math.max(line.y, line.base - size * 0.98);
    const bottom = Math.min(line.y + line.h, line.base + size * 0.32);
    const padX = Math.max(1, size * 0.1);
    const box = { x: line.x - padX, y: top - 0.5, w: line.w + padX * 2, h: bottom - top + 1 };
    let colors = { bg: '#ffffff', fg: '#000000' };
    const canvasRect = this.viewer.toCanvasRect(view, box);
    if (canvasRect) colors = sampleColors(view.canvas, canvasRect);
    const natural = textWidth(line.text, font);
    const ratio = natural > 0 ? line.w / natural : 1;
    const [lo, hi] = line.ocr ? [0.7, 1.45] : [0.82, 1.22];
    const obj = {
      id: uid(), type: 'text', text: line.text, ...font, color: colors.fg,
      x: line.x,
      y: line.base - baselineOffset(font),
      hscale: ratio > lo && ratio < hi ? Math.round(ratio * 1000) / 1000 : 1,
      cover: { ...box, color: colors.bg },
    };
    page.objects.push(obj);
    this.refreshPage(view);
    this.startEdit(obj.id, { fresh: true, original: line.text });
  }

  startEdit(id, { fresh = false, original = null } = {}) {
    if (this.editing === id) return;
    this.endEdit();
    const found = this.doc.findObject(id);
    if (!found || found.obj.type !== 'text') return;
    this.sel = id;
    this.editing = id;
    this.editInfo = { fresh, original, before: JSON.stringify(found.obj) };
    this.renderSelection();
    const el = this.objEl(id);
    el.contentEditable = 'plaintext-only';
    if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
    el.spellcheck = false;
    el.setAttribute('autocapitalize', 'sentences');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('enterkeyhint', 'enter');
    el.dataset.ph = t('typeHere');
    el.classList.add('editing');
    el.addEventListener('input', this.onEditInput);
    el.addEventListener('paste', this.onEditPaste);
    el.focus({ preventScroll: true });
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    this.renderCtx();
    // Cuando el teclado termina de abrirse, asegurar que el texto queda a la vista.
    const view = this.viewOf(found.page);
    const reveal = () => { if (this.editing === id) this.viewer.reveal(view, bounds(found.obj)); };
    setTimeout(reveal, 80);
    setTimeout(reveal, 450);
  }

  onEditInput = (e) => {
    const found = this.doc.findObject(this.editing);
    if (!found) return;
    found.obj.text = readEditable(e.currentTarget);
    this.positionSelection();
  };

  onEditPaste = (e) => {
    // Solo texto plano, aunque el navegador no soporte plaintext-only.
    e.preventDefault();
    const text = (e.clipboardData?.getData('text/plain') || '').replace(/\r\n?/g, '\n');
    document.execCommand('insertText', false, text);
  };

  endEdit() {
    const id = this.editing;
    if (!id) return;
    this.editing = null;
    const found = this.doc.findObject(id);
    const el = this.objEl(id);
    const info = this.editInfo || {};
    this.editInfo = null;
    if (el) {
      el.removeEventListener('input', this.onEditInput);
      el.removeEventListener('paste', this.onEditPaste);
      if (found) found.obj.text = readEditable(el).replace(/\s+$/, '');
      el.contentEditable = 'false';
      el.classList.remove('editing');
      el.blur();
    }
    getSelection()?.removeAllRanges();
    if (!found) return;
    const { obj, page } = found;
    const index = page.objects.indexOf(obj);
    let changed = true;
    if (info.fresh && info.original != null && obj.text === info.original) {
      // Se tocó una línea pero no se cambió nada: se deja el PDF como estaba.
      page.objects.splice(index, 1);
      this.sel = null;
      changed = false;
    } else if (!obj.text.trim()) {
      if (obj.cover) page.objects[index] = { id: uid(), type: 'cover', ...obj.cover };
      else page.objects.splice(index, 1);
      this.sel = null;
      changed = !!obj.cover || !info.fresh;
    } else if (!info.fresh && JSON.stringify(obj) === info.before) {
      changed = false;
    }
    if (changed) this.doc.commit();
    this.refreshPage(this.viewOf(page));
    this.renderCtx();
  }

  // ------------------------------------------------------------------ punteros

  bindPointer() {
    const el = this.viewer.pagesEl;
    el.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    el.addEventListener('pointermove', (e) => this.onPointerMove(e));
    el.addEventListener('pointerup', (e) => this.onPointerUp(e));
    el.addEventListener('pointercancel', () => this.cancelOp());
    el.addEventListener('click', (e) => this.onClick(e));
    this.viewport.addEventListener('click', (e) => {
      // Toque en el fondo gris, fuera de cualquier página.
      if (e.target === this.viewport || e.target === el) {
        if (this.editing) this.endEdit();
        else if (this.sel) this.select(null);
      }
    });
  }

  viewFromEvent(e) {
    const pageEl = e.target.closest?.('.page');
    return pageEl ? this.viewer.views.get(pageEl.dataset.id) : null;
  }

  onPointerDown(e) {
    if (this.op || this.viewer.pinching || !e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const view = this.viewFromEvent(e);
    if (!view) return;
    const pt = this.viewer.toPage(view, e.clientX, e.clientY);
    const handle = e.target.closest('.handle');
    let op = null;
    if (handle && this.sel) {
      op = this.resizeOp(view, handle.dataset.handle, pt);
    } else if (!this.editing) {
      const objEl = e.target.closest('.obj');
      const found = objEl && objEl.dataset.id === this.sel ? this.doc.findObject(this.sel) : null;
      if (found && isMovable(found.obj)) op = this.moveOp(view, found.obj, pt);
      else if (DRAW_TOOLS.has(this.tool)) op = this.drawOp(view, pt);
    }
    if (!op) return;
    // El gesto táctil se consume en el propio elemento tocado: aunque se
    // redibuje (y salga del documento) durante el arrastre, sus eventos siguen
    // llegándole a él, y así el navegador no lo convierte en desplazamiento
    // con inercia, que le haría ignorar el toque siguiente.
    const touched = e.target;
    const consume = (ev) => { if (ev.cancelable) ev.preventDefault(); };
    touched.addEventListener('touchmove', consume, { passive: false });
    const release = () => touched.removeEventListener('touchmove', consume);
    this.op = { ...op, release, view, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false };
    try {
      this.viewer.pagesEl.setPointerCapture(e.pointerId);
    } catch {
      // puntero ya liberado
    }
    e.preventDefault();
  }

  onPointerMove(e) {
    const op = this.op;
    if (!op || e.pointerId !== op.pointerId) return;
    if (!op.moved && Math.hypot(e.clientX - op.startX, e.clientY - op.startY) < 4) return;
    op.moved = true;
    const events = e.getCoalescedEvents?.() || [];
    if (op.wantsAllPoints && events.length > 1) {
      for (const ce of events) op.move(this.viewer.toPage(op.view, ce.clientX, ce.clientY));
    } else {
      op.move(this.viewer.toPage(op.view, e.clientX, e.clientY));
    }
  }

  onPointerUp(e) {
    const op = this.op;
    if (!op || e.pointerId !== op.pointerId) return;
    this.op = null;
    op.release();
    if (op.moved) {
      // El "click" que sigue a un arrastre no debe contar como toque.
      this.suppressClick = true;
      setTimeout(() => { this.suppressClick = false; }, 0);
    }
    op.end(op.moved, this.viewer.toPage(op.view, e.clientX, e.clientY));
  }

  cancelOp() {
    const op = this.op;
    if (!op) return;
    this.op = null;
    op.release();
    op.cancel?.();
    this.refreshPage(op.view);
  }

  onClick(e) {
    if (this.suppressClick || this.viewer.pinching) return;
    const view = this.viewFromEvent(e);
    const objEl = e.target.closest('.obj');
    const hint = e.target.closest('.line-hint');
    if (this.editing) {
      if (objEl?.dataset.id === this.editing) return;
      this.endEdit();
      // Seguir solo si el toque va directo a otro texto.
      const next = objEl && this.doc.findObject(objEl.dataset.id);
      if (!hint && !(next && next.obj.type === 'text')) return;
    }
    if (hint && view && this.tool === 'edit') {
      this.replaceLine(view, Number(hint.dataset.line));
      return;
    }
    if (objEl) {
      const found = this.doc.findObject(objEl.dataset.id);
      if (!found) return;
      const textTool = this.tool === 'edit' || this.tool === 'text';
      if (found.obj.type === 'text' && (this.sel === found.obj.id || textTool)) this.startEdit(found.obj.id);
      else this.select(found.obj.id);
      return;
    }
    if (this.tool === 'text' && view) {
      this.addTextAt(view, this.viewer.toPage(view, e.clientX, e.clientY));
      return;
    }
    if (this.sel) this.select(null);
  }

  // ---- operaciones de arrastre: cada una devuelve {move(pt), end(moved, pt), cancel()}

  moveOp(view, obj, start) {
    const original = structuredClone(obj);
    const info = this.doc.info(view.page);
    return {
      move: (pt) => {
        const b0 = bounds(original);
        // El objeto no puede salir del todo de la página.
        const dx = clamp(pt.x - start.x, 8 - b0.x - b0.w, info.w - 8 - b0.x);
        const dy = clamp(pt.y - start.y, 8 - b0.y - b0.h, info.h - 8 - b0.y);
        const next = structuredClone(original);
        translateObject(next, dx, dy);
        Object.assign(obj, next);
        this.redrawObject(view, obj);
      },
      // El sello de firma es provisional: moverlo no entra en el historial.
      end: (moved) => { if (moved && obj.type !== 'sigfield') this.doc.commit(); },
      cancel: () => Object.assign(obj, original),
    };
  }

  resizeOp(view, handle, start) {
    const found = this.doc.findObject(this.sel);
    if (!found) return null;
    const { obj } = found;
    const original = structuredClone(obj);
    const b0 = bounds(original);
    return {
      move: (pt) => {
        if (obj.type === 'text') {
          const factor = Math.max((pt.x - b0.x) / b0.w, (pt.y - b0.y) / b0.h);
          const size = clamp(Math.round(original.size * factor * 2) / 2, 4, 400);
          // La esquina superior izquierda queda fija.
          obj.size = size;
        } else if (handle === 'p1' || handle === 'p2') {
          if (handle === 'p1') { obj.x1 = pt.x; obj.y1 = pt.y; } else { obj.x2 = pt.x; obj.y2 = pt.y; }
        } else {
          const ax = handle.includes('w') ? original.x + original.w : original.x;
          const ay = handle.includes('n') ? original.y + original.h : original.y;
          let w = Math.max(6, Math.abs(pt.x - ax));
          let hgt = Math.max(6, Math.abs(pt.y - ay));
          if (obj.type === 'image') {
            const factor = Math.max(w / original.w, hgt / original.h);
            w = original.w * factor;
            hgt = original.h * factor;
          }
          obj.w = w;
          obj.h = hgt;
          obj.x = handle.includes('w') ? ax - w : ax;
          obj.y = handle.includes('n') ? ay - hgt : ay;
        }
        this.redrawObject(view, obj);
      },
      end: (moved) => {
        if (!moved || obj.type === 'sigfield') return;
        if (obj.type === 'text') { this.toolState.text.size = obj.size; this.saveToolState(); }
        this.doc.commit();
        this.renderCtx();
      },
      cancel: () => Object.assign(obj, original),
    };
  }

  drawOp(view, start) {
    const page = view.page;
    const tool = this.tool;
    const state = this.toolState[tool];
    let draft = null;
    let draftEl = null;
    const show = () => {
      draftEl?.remove();
      draftEl = null;
      if (!draft) return;
      draftEl = createObjectElement(draft, this.doc);
      draftEl.classList.add('draft');
      (isHighlight(draft) ? view.marks : view.overlay).append(draftEl);
    };
    const finish = (obj, selectIt) => {
      draftEl?.remove();
      if (!obj) return;
      page.objects.push(obj);
      this.doc.commit();
      if (selectIt) this.sel = obj.id;
      this.refreshPage(view);
      this.renderCtx();
    };
    const info = this.doc.info(page);
    const inside = (pt) => ({ x: clamp(pt.x, 0, info.w), y: clamp(pt.y, 0, info.h) });

    if (tool === 'ink') {
      const points = [round2(start.x), round2(start.y)];
      draft = { id: uid(), type: 'ink', color: state.color, width: state.width, opacity: 1, paths: [points] };
      return {
        wantsAllPoints: true,
        move: (pt) => {
          const n = points.length;
          if (Math.hypot(pt.x - points[n - 2], pt.y - points[n - 1]) < 0.6) return;
          points.push(round2(pt.x), round2(pt.y));
          show();
        },
        end: () => finish(draft, false),
        cancel: () => draftEl?.remove(),
      };
    }

    if (tool === 'mark') {
      const lines = this.linesNow(page) || [];
      return {
        move: (pt) => {
          const rects = markRects(lines, start, inside(pt), state.kind);
          draft = rects.length ? { id: uid(), type: 'mark', kind: state.kind, color: state.color, rects } : null;
          show();
        },
        end: (moved) => finish(moved ? draft : null, false),
        cancel: () => draftEl?.remove(),
      };
    }

    // Formas y tapado: rectángulo entre el punto inicial y el actual.
    const a = inside(start);
    return {
      move: (raw) => {
        const pt = inside(raw);
        const rect = { x: Math.min(a.x, pt.x), y: Math.min(a.y, pt.y), w: Math.abs(pt.x - a.x), h: Math.abs(pt.y - a.y) };
        if (tool === 'cover') {
          draft = { id: uid(), type: 'cover', ...rect, color: state.color === 'auto' ? '#ffffff' : state.color };
        } else if (state.kind === 'line' || state.kind === 'arrow') {
          draft = { id: uid(), type: 'shape', kind: state.kind, x1: a.x, y1: a.y, x2: pt.x, y2: pt.y, color: state.color, width: state.width };
        } else {
          draft = { id: uid(), type: 'shape', kind: state.kind, ...rect, color: state.color, width: state.width, fill: state.fill };
        }
        show();
        if (tool === 'cover' && state.color === 'auto') draftEl.classList.add('auto');
      },
      end: (moved) => {
        if (!moved || !draft) return finish(null);
        const b = bounds(draft);
        const long = draft.kind === 'line' || draft.kind === 'arrow'
          ? Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1) : Math.max(b.w, b.h);
        if (long < 5) return finish(null);
        if (tool === 'cover' && state.color === 'auto') {
          const canvasRect = this.viewer.toCanvasRect(view, draft);
          if (canvasRect) draft.color = sampleColors(view.canvas, canvasRect).bg;
        }
        return finish(draft, true);
      },
      cancel: () => draftEl?.remove(),
    };
  }

  // ------------------------------------------------------------------ insertar imagen / firma

  /** Punto (en la vista base) del centro de la zona visible de la página actual. */
  visibleCenter() {
    const vp = this.viewport.getBoundingClientRect();
    const cx = vp.left + vp.width / 2;
    const cy = vp.top + vp.height / 2;
    const view = this.viewer.viewAt(cx, cy) || this.viewer.currentView();
    const info = this.doc.info(view.page);
    const pt = this.viewer.toPage(view, cx, cy);
    return { view, info, x: clamp(pt.x, 0, info.w), y: clamp(pt.y, 0, info.h) };
  }

  placeImage(asset, maxWidthPt) {
    const { view, info, x, y } = this.visibleCenter();
    const w = Math.min(maxWidthPt, info.w * 0.8, (info.h * 0.8 * asset.w) / asset.h);
    const hgt = (w * asset.h) / asset.w;
    const obj = {
      id: uid(), type: 'image', asset: asset.id, w, h: hgt,
      x: clamp(x - w / 2, 0, Math.max(0, info.w - w)),
      y: clamp(y - hgt / 2, 0, Math.max(0, info.h - hgt)),
    };
    view.page.objects.push(obj);
    this.doc.commit();
    this.setTool(null);
    this.sel = obj.id;
    this.refreshPage(view);
    this.renderCtx();
  }

  async insertImage() {
    const [file] = await pickFiles({ accept: 'image/*' });
    if (!file) return;
    try {
      const keepAlpha = /png|webp|gif/i.test(file.type);
      const image = await normalizeImage(file, 2000, keepAlpha);
      const asset = this.doc.addAsset(image.bytes, image.mime, image.width, image.height);
      this.placeImage(asset, Math.min(320, image.width * 0.75));
    } catch {
      toast(t('notSupported'));
    }
  }

  async insertSignature() {
    const result = await openSignature();
    if (!result) return;
    const asset = this.doc.addAsset(result.bytes, 'image/png', result.width, result.height);
    this.placeImage(asset, 170);
  }

  // ------------------------------------------------------------------ firma digital

  /** Firmas digitales que ya traía el documento abierto. */
  signatureCount() {
    let count = 0;
    for (const source of this.doc.sources.values()) {
      source.signatures ??= countSignatures(source.bytes);
      count += source.signatures;
    }
    return count;
  }

  /** ¿El documento es exactamente el archivo original, sin ningún cambio? */
  isPristine() {
    const { doc } = this;
    if (doc.sources.size !== 1) return false;
    const [source] = doc.sources.values();
    if (source.password || doc.pages.length !== source.pages.length) return false;
    return doc.pages.every((page, i) => page.index === i && !page.rot &&
      !page.objects.some((o) => o.type !== 'sigfield') && !doc.ocr.get(doc.ocrKey(page))?.lines?.length);
  }

  async openSignChooser() {
    const choice = await actionSheet(t('signChoose'), [
      { icon: 'signature', label: t('signDraw'), sub: t('signDrawSub'), value: 'draw' },
      { icon: 'certificate', label: t('signCert'), sub: t('signCertSub'), value: 'cert' },
    ]);
    if (choice === 'draw') this.insertSignature();
    else if (choice === 'cert') this.startCertSign();
  }

  async startCertSign() {
    this.endEdit();
    this.cancelStamp();
    this.setTool(null);
    const chosen = await chooseSignature();
    if (!chosen) return;
    if (!this.isPristine() && this.signatureCount() > 0) {
      const go = await confirmDialog({ title: t('signInvalidatesQ'), body: t('signInvalidatesBody'), okLabel: t('signContinue') });
      if (!go) return;
    }
    if (chosen.visible) this.beginStamp(chosen);
    else this.signAndDeliver(chosen, null);
  }

  stampLines(signer, reason, date) {
    return {
      title: t('signStampTitle'),
      name: signer.info.name,
      date: t('signStampDate', stampDate(date)),
      reason: reason ? t('signStampReason', reason) : '',
    };
  }

  /** Pone un sello provisional en la página visible para que el usuario lo coloque. */
  beginStamp({ signer, reason }) {
    const { view, info, x, y } = this.visibleCenter();
    const w = Math.min(210, info.w * 0.7);
    const hgt = Math.min(w * (reason ? 0.4 : 0.32), info.h * 0.3);
    const obj = {
      id: uid(), type: 'sigfield', w, h: hgt,
      x: clamp(x - w / 2, 4, Math.max(4, info.w - w - 4)),
      y: clamp(y - hgt / 2, 4, Math.max(4, info.h - hgt - 4)),
      lines: this.stampLines(signer, reason, new Date()),
    };
    view.page.objects.push(obj);
    this.signing = { signer, reason, objId: obj.id };
    this.sel = obj.id;
    this.refreshPage(view);
    this.renderCtx();
  }

  /** Retira el sello provisional. Devuelve dónde estaba, o null. */
  takeStamp() {
    const signing = this.signing;
    if (!signing) return null;
    this.signing = null;
    const found = this.doc.findObject(signing.objId);
    let placement = null;
    if (found) {
      const { page, obj } = found;
      page.objects.splice(page.objects.indexOf(obj), 1);
      placement = { page, rect: { x: obj.x, y: obj.y, w: obj.w, h: obj.h } };
      if (this.sel === obj.id) this.sel = null;
      const view = this.viewOf(page);
      if (view) this.refreshPage(view);
    }
    this.renderCtx();
    return { ...signing, placement };
  }

  cancelStamp() {
    this.takeStamp();
  }

  finishStamp() {
    const taken = this.takeStamp();
    if (taken) this.signAndDeliver(taken, taken.placement);
  }

  /** Genera el PDF (si hubo cambios), lo firma y ofrece guardarlo o compartirlo. */
  async signAndDeliver({ signer, reason }, placement) {
    const busy = progress(t('signing'));
    let signed;
    try {
      const date = new Date();
      const details = {};
      const build = () => exportPdf(this.doc, { details, onProgress: (a, b) => busy.update(null, a / b) });
      const pristine = this.isPristine();
      let bytes = pristine ? [...this.doc.sources.values()][0].bytes : await build();
      const options = () => {
        let stamp = null;
        if (placement) {
          const info = this.doc.info(placement.page);
          const raster = details.rasterized?.has(placement.page.src);
          stamp = {
            pageIndex: this.doc.pages.indexOf(placement.page),
            rect: placement.rect,
            toPdf: raster ? [1, 0, 0, -1, 0, info.h] : invertMatrix(info.transform),
            lines: this.stampLines(signer, reason, date),
          };
        }
        return { date, reason, stamp };
      };
      try {
        signed = await signPdf(bytes, signer, options());
      } catch (err) {
        // Un original cifrado no admite añadidos: se exporta descifrado y se firma eso.
        if (!(pristine && (err?.code === 'encrypted' || err?.code === 'unreadable'))) throw err;
        bytes = await build();
        signed = await signPdf(bytes, signer, options());
      }
    } catch (err) {
      console.error('sign', err);
      busy.close();
      toast(t('signFailed'), 4200);
      return;
    }
    busy.close();
    const name = `${fileBaseName(this.doc.name) || t('untitled')}-${t('signedSuffix')}.pdf`;
    const deliver = async (action) => {
      const result = await deliverFile(signed, name, 'application/pdf', action);
      if (action === 'save') {
        if (result.ok) toast(t('saved'));
        else if (!result.cancelled) toast(t('saveFailed'));
      }
    };
    sheet({
      title: t('signedTitle'),
      className: 'signed-sheet',
      content: h('div', { class: 'form' },
        h('div', { class: 'cert-card' }, icon('certificate', 26),
          h('span', { class: 'cert-meta' }, h('b', null, name), h('small', null, t('signedBody', signer.info.name)))),
        h('div', { class: 'row' },
          h('button', { class: 'btn ghost', onClick: () => deliver('share') }, icon('share', 20), t('share')),
          h('button', { class: 'btn primary', onClick: () => deliver('save') }, icon('save', 20), t('saveAs')),
        ),
      ),
    });
  }

  // ------------------------------------------------------------------ menú y exportación

  async openMenu() {
    this.endEdit();
    this.cancelStamp();
    const choice = await actionSheet(this.doc.name, [
      { icon: 'save', label: t('saveAs'), value: 'save' },
      { icon: 'share', label: t('share'), value: 'share' },
      { icon: 'print', label: t('print'), value: 'print' },
      { icon: 'certificate', label: t('signCert'), value: 'cert' },
      { icon: 'ocr', label: t('ocrTitle'), value: 'ocr' },
      { icon: 'text', label: t('textView'), value: 'text' },
      { icon: 'pages', label: t('organize'), value: 'pages' },
      { icon: 'pencil', label: t('rename'), value: 'rename' },
      { icon: 'file', label: t('props'), value: 'info' },
    ]);
    if (choice === 'save' || choice === 'share' || choice === 'print') this.exportAndDeliver(choice);
    else if (choice === 'cert') this.startCertSign();
    else if (choice === 'ocr') this.openOcr();
    else if (choice === 'text') this.openTextView();
    else if (choice === 'pages') openOrganizer(this);
    else if (choice === 'rename') this.rename();
    else if (choice === 'info') this.openInfo();
  }

  async exportAndDeliver(action, pages) {
    this.endEdit();
    const busy = progress(t('preparing'));
    let bytes;
    try {
      bytes = await exportPdf(this.doc, { pages, onProgress: (a, b) => busy.update(null, a / b) });
    } catch (err) {
      console.error('export', err);
      busy.close();
      toast(t('exportFailed'));
      return false;
    }
    busy.close();
    const base = fileBaseName(this.doc.name) || t('untitled');
    const name = withPdfExt(pages ? `${base}-${t('extract').toLowerCase()}` : base);
    const result = await deliverFile(bytes, name, 'application/pdf', action);
    if (action === 'save') {
      if (result.ok) {
        toast(t('saved'));
        if (!pages) this.doc.dirty = false;
      } else if (!result.cancelled) toast(t('saveFailed'));
    }
    return result.ok;
  }

  openInfo() {
    const view = this.viewer.currentView();
    const size = this.viewer.viewSize(view.page);
    const mm = (pt) => Math.round((pt / 72) * 25.4);
    let bytes = 0;
    for (const src of this.doc.sources.values()) bytes += src.bytes.length;
    const ocrPages = this.doc.pages.filter((p) => this.doc.ocr.get(this.doc.ocrKey(p))?.lines?.length).length;
    const row = (label, value) => h('div', { class: 'info-row' }, h('span', null, label), h('b', null, value));
    sheet({
      title: t('infoTitle'),
      content: h('div', { class: 'info' },
        row(t('name'), this.doc.name),
        row(t('infoPages'), String(this.doc.pages.length)),
        row(t('infoSize'), fmtBytes(bytes)),
        row(t('infoPageSize'), `${mm(size.w)} × ${mm(size.h)} mm`),
        row(t('infoOcr'), String(ocrPages)),
        row(t('infoSignatures'), String(this.signatureCount())),
        h('p', { class: 'note' }, t('textKept')),
      ),
    });
  }

  // ------------------------------------------------------------------ OCR

  openOcr() {
    this.endEdit();
    const current = this.viewer.current;
    const total = this.doc.pages.length;
    const state = this.toolState.ocr;
    const langs = new Set(state.langs || (locale === 'es' ? ['spa'] : ['eng']));
    let scope = 'page';
    const scopeBtns = h('div', { class: 'choice' });
    const paintScope = () => {
      scopeBtns.replaceChildren(...[
        h('button', { class: scope === 'page' ? 'on' : '', onClick: () => { scope = 'page'; paintScope(); } }, t('ocrThis', current + 1)),
        total > 1 && h('button', { class: scope === 'all' ? 'on' : '', onClick: () => { scope = 'all'; paintScope(); } }, t('ocrAll', total)),
      ].filter(Boolean));
    };
    paintScope();
    const langBtns = h('div', { class: 'chips' });
    const paintLangs = () => {
      langBtns.replaceChildren(...OCR_LANGS.map((lang) => h('button', {
        class: `chip ${langs.has(lang.code) ? 'on' : ''}`,
        'aria-pressed': String(langs.has(lang.code)),
        onClick: () => {
          if (langs.has(lang.code)) { if (langs.size > 1) langs.delete(lang.code); } else langs.add(lang.code);
          paintLangs();
        },
      }, lang.label)));
    };
    paintLangs();
    const layer = sheet({
      title: t('ocrTitle'),
      content: h('div', { class: 'form' },
        h('p', { class: 'lead' }, t('ocrBody')),
        h('label', null, t('ocrScope')), scopeBtns,
        h('label', null, t('ocrLang')), langBtns,
        h('button', {
          class: 'btn primary wide',
          onClick: () => {
            const list = OCR_LANGS.map((l) => l.code).filter((code) => langs.has(code));
            state.langs = list;
            this.saveToolState();
            layer.close();
            this.runOcr(scope === 'all' ? this.doc.pages.slice() : [this.doc.pages[current]], list);
          },
        }, icon('ocr', 20), t('ocrStart')),
      ),
    });
  }

  async runOcr(pages, langs) {
    let cancelled = false;
    const busy = progress(t('ocrLoading'), {
      onCancel: () => { cancelled = true; releaseOcr(); },
    });
    let withText = 0;
    let failed = false;
    for (let i = 0; i < pages.length && !cancelled; i++) {
      const label = t('ocrRunning', i + 1, pages.length);
      try {
        const lines = await ocrPage(this.doc, pages[i], langs, (f) => {
          if (!cancelled) busy.update(label, (i + f) / pages.length);
        });
        if (lines.length) withText++;
        this.lineCache.delete(this.doc.ocrKey(pages[i]));
      } catch (err) {
        if (!cancelled) {
          console.error('ocr', err);
          failed = true;
        }
        break;
      }
    }
    busy.close();
    for (const view of this.viewer.order) this.refreshHints(view);
    this.scheduleSave();
    if (this.search.open) this.runSearch();
    if (cancelled) return toast(t('ocrCancelled'));
    if (failed) return toast(t('ocrFailed'));
    if (!withText) return toast(t('ocrNothing'));
    const layer = sheet({
      title: t('ocrDone', withText),
      content: h('div', { class: 'form' },
        h('p', { class: 'lead' }, t('ocrBody')),
        h('div', { class: 'row' },
          h('button', { class: 'btn ghost', onClick: () => { layer.close(); this.openTextView(); } }, icon('text', 20), t('viewText')),
          h('button', { class: 'btn primary', onClick: () => { layer.close(); this.setTool('edit'); } }, icon('editText', 20), t('editTextNow')),
        ),
      ),
    });
    return null;
  }

  async openTextView() {
    let scope = 'page';
    const area = h('textarea', { class: 'text-view', readOnly: true, spellcheck: false });
    const load = async () => {
      const pages = scope === 'page' ? [this.doc.pages[this.viewer.current]] : this.doc.pages;
      const parts = [];
      for (const page of pages) {
        const text = linesToText(await this.getLines(page));
        if (text) parts.push(pages.length > 1 ? `— ${t('page')} ${this.doc.pages.indexOf(page) + 1} —\n${text}` : text);
      }
      area.value = parts.join('\n\n');
      area.placeholder = t('noText');
    };
    const tabs = h('div', { class: 'choice' });
    const paint = () => {
      tabs.replaceChildren(...[
        h('button', { class: scope === 'page' ? 'on' : '', onClick: () => { scope = 'page'; paint(); load(); } }, `${t('page')} ${this.viewer.current + 1}`),
        this.doc.pages.length > 1 && h('button', { class: scope === 'all' ? 'on' : '', onClick: () => { scope = 'all'; paint(); load(); } }, t('allPages')),
      ].filter(Boolean));
    };
    paint();
    await load();
    sheet({
      title: t('textView'),
      full: true,
      content: h('div', { class: 'form grow' },
        tabs,
        area,
        h('div', { class: 'row' },
          h('button', { class: 'btn ghost', onClick: () => this.openOcr() }, icon('ocr', 20), t('runOcr')),
          canShareText() && h('button', { class: 'btn ghost', onClick: () => area.value && shareText(area.value, this.doc.name) }, icon('share', 20), t('share')),
          h('button', {
            class: 'btn primary',
            onClick: async () => { if (area.value && await copyText(area.value)) toast(t('copied')); },
          }, icon('copy', 20), t('copyText')),
        ),
      ),
    });
  }

  // ------------------------------------------------------------------ búsqueda

  toggleSearch(open) {
    this.endEdit();
    if (open) this.cancelStamp();
    this.search.open = open;
    this.searchBar.hidden = !open;
    this.el.classList.toggle('searching', open);
    if (open) {
      this.searchInput.focus();
      this.searchInput.select();
      if (this.searchInput.value) this.runSearch();
    } else {
      this.search.hits = [];
      this.search.index = -1;
      this.search.run++;
      for (const view of this.viewer.order) this.renderHits(view);
    }
  }

  async runSearch() {
    const query = fold(this.searchInput.value.trim());
    const run = ++this.search.run;
    this.search.query = query;
    const hits = [];
    if (query.length >= 1) {
      for (let i = 0; i < this.doc.pages.length; i++) {
        const page = this.doc.pages[i];
        const lines = await this.getLines(page);
        if (run !== this.search.run) return;
        for (const line of lines) {
          const hay = fold(line.text);
          for (let at = hay.indexOf(query); at >= 0; at = hay.indexOf(query, at + query.length)) {
            const x0 = lineX(line, at);
            const x1 = lineX(line, at + query.length);
            hits.push({ pageId: page.id, pageIndex: i, rect: { x: x0, y: line.y, w: Math.max(2, x1 - x0), h: line.h } });
          }
        }
      }
    }
    this.search.hits = hits;
    this.search.index = hits.length ? 0 : -1;
    // Empezar por el primer resultado desde la página que se está viendo.
    const from = hits.findIndex((hit) => hit.pageIndex >= this.viewer.current);
    if (from > 0) this.search.index = from;
    for (const view of this.viewer.order) this.renderHits(view);
    this.showHit();
  }

  gotoHit(direction) {
    const n = this.search.hits.length;
    if (!n) return;
    this.search.index = (this.search.index + direction + n) % n;
    for (const view of this.viewer.order) this.renderHits(view);
    this.showHit();
  }

  showHit() {
    const { hits, index, query } = this.search;
    this.searchCount.textContent = hits.length ? `${index + 1} / ${hits.length}` : query ? t('noResults') : '';
    const hit = hits[index];
    if (!hit) return;
    const view = this.viewer.views.get(hit.pageId);
    if (!view) return;
    this.viewer.scrollToPage(hit.pageIndex, 0);
    this.viewer.reveal(view, hit.rect);
  }

  renderHits(view) {
    view.overlay.querySelector(':scope > .hits')?.remove();
    const { hits, index } = this.search;
    if (!this.search.open || !hits.length) return;
    const mine = hits.filter((hit) => hit.pageId === view.page.id);
    if (!mine.length) return;
    const layer = h('div', { class: 'hits' });
    for (const hit of mine) {
      const el = h('i', { class: hit === hits[index] ? 'current' : '' });
      el.style.left = `${hit.rect.x}px`;
      el.style.top = `${hit.rect.y}px`;
      el.style.width = `${hit.rect.w}px`;
      el.style.height = `${hit.rect.h}px`;
      layer.append(el);
    }
    view.overlay.append(layer);
  }
}

// ---------------------------------------------------------------------- utilidades

const round2 = (v) => Math.round(v * 100) / 100;

/** Texto de un elemento editable, sin el salto de línea fantasma que añade el navegador al final. */
function readEditable(el) {
  let text = '';
  const walk = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) text += child.nodeValue;
      else if (child.nodeName === 'BR') text += '\n';
      else {
        if (text && !text.endsWith('\n') && /^(DIV|P)$/.test(child.nodeName)) text += '\n';
        walk(child);
      }
    }
  };
  walk(el);
  text = text.replace(/ /g, ' ').replace(/\r/g, '');
  return text.endsWith('\n') ? text.slice(0, -1) : text;
}

/** Coordenada X del carácter nº `index` de una línea (nativa u OCR). */
function lineX(line, index) {
  let items = line.items;
  if (!items) {
    // Líneas OCR: las palabras hacen de tramos.
    let start = 0;
    items = line.words.map((w) => {
      const item = { str: w.text, x: w.x, w: w.w, start };
      start += w.text.length + 1;
      return item;
    });
    line.items = items;
  }
  let item = items[0];
  for (const candidate of items) {
    if (candidate.start <= index) item = candidate;
    else break;
  }
  const offset = clamp(index - item.start, 0, item.str.length);
  return item.x + (item.str.length ? (item.w * offset) / item.str.length : 0);
}

/**
 * Rectángulos de una marca (resaltado, subrayado…) entre dos puntos.
 * Si el arrastre empieza sobre texto se selecciona por líneas, como al leer;
 * si no, se marca el rectángulo libre.
 */
function markRects(lines, a, b, kind) {
  const hit = lines.find((l) => a.y >= l.y - 2 && a.y <= l.y + l.h + 2 && a.x >= l.x - 16 && a.x <= l.x + l.w + 16);
  if (!hit) {
    const rect = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
    if (kind !== 'highlight') { rect.y = a.y - 7; rect.h = 14; }
    return rect.w > 2 && rect.h > 2 ? [rect] : [];
  }
  // Misma columna que la línea inicial.
  const column = lines.filter((l) => l.x < hit.x + hit.w && l.x + l.w > hit.x);
  let last = hit;
  let best = Infinity;
  for (const l of column) {
    const d = b.y < l.y ? l.y - b.y : b.y > l.y + l.h ? b.y - (l.y + l.h) : 0;
    if (d < best) { best = d; last = l; }
  }
  let first = hit;
  let fromX = a.x;
  let toX = b.x;
  if (last.y < first.y) { [first, last] = [last, first]; [fromX, toX] = [toX, fromX]; }
  const selected = column.filter((l) => l.y >= first.y - 0.5 && l.y <= last.y + 0.5).sort((p, q) => p.y - q.y);
  const rects = [];
  for (const l of selected) {
    let x0 = l.x;
    let x1 = l.x + l.w;
    if (first === last) {
      x0 = clamp(Math.min(fromX, toX), l.x, l.x + l.w);
      x1 = clamp(Math.max(fromX, toX), l.x, l.x + l.w);
    } else if (l === first) x0 = clamp(fromX, l.x, l.x + l.w);
    else if (l === last) x1 = clamp(toX, l.x, l.x + l.w);
    if (x1 - x0 > 1) rects.push({ x: round2(x0), y: round2(l.y), w: round2(x1 - x0), h: round2(l.h) });
  }
  return rects;
}
