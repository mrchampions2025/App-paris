// Organizador de páginas: reordenar, girar, duplicar, borrar, extraer y añadir.
import { h, uid, readFileBytes } from '../util.js';
import { t } from '../i18n.js';
import { icon } from './icons.js';
import { sheet, actionSheet, toast, pickFiles, progress } from './sheets.js';
import { renderPage } from '../pdf/engine.js';
import { blankPdf, imagesToPdf } from '../pdf/exporter.js';
import { addSourceInteractive } from '../open.js';

export function openOrganizer(editor) {
  const { doc, viewer } = editor;
  editor.setTool(null);
  const selected = new Set();
  const grid = h('div', { class: 'thumb-grid' });
  const status = h('span');
  const cache = new Map(); // "src:index" → Promise<ImageBitmap|canvas>

  const picture = (page) => {
    const key = `${doc.ocrKey(page)}@${page.rot}`;
    if (!cache.has(key)) {
      cache.set(key, (async () => {
        const size = viewer.viewSize(page);
        const canvas = document.createElement('canvas');
        const pdfPage = await doc.pdfPage(page);
        const scale = (150 / Math.max(size.w, size.h)) * Math.min(2, window.devicePixelRatio || 1);
        await renderPage(pdfPage, canvas, scale, ((pdfPage.rotate || 0) + page.rot) % 360).promise;
        return canvas;
      })());
    }
    return cache.get(key);
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const page = doc.pages.find((p) => p.id === entry.target.dataset.id);
      if (!page) continue;
      picture(page).then((source) => {
        const canvas = entry.target.querySelector('canvas');
        if (!canvas) return;
        canvas.width = source.width;
        canvas.height = source.height;
        canvas.getContext('2d').drawImage(source, 0, 0);
      }).catch(() => {});
    }
  }, { root: grid, rootMargin: '200px' });

  const paint = () => {
    observer.disconnect();
    grid.replaceChildren(...doc.pages.map((page, i) => {
      const size = viewer.viewSize(page);
      const el = h('button', {
        class: `thumb ${selected.has(page.id) ? 'on' : ''}`,
        dataset: { id: page.id },
        'aria-pressed': String(selected.has(page.id)),
        'aria-label': `${t('page')} ${i + 1}`,
        onClick: () => {
          if (selected.has(page.id)) selected.delete(page.id);
          else selected.add(page.id);
          paint();
        },
      },
        h('span', { class: 'paper', style: { aspectRatio: `${size.w} / ${size.h}` } }, h('canvas')),
        h('span', { class: 'num' }, String(i + 1)),
        h('span', { class: 'tick' }, icon('check', 16)),
      );
      observer.observe(el);
      return el;
    }));
    status.textContent = selected.size ? t('selectedCount', selected.size) : t('selectPagesHint');
    for (const btn of needSelection) btn.disabled = selected.size === 0;
  };

  const change = (fn) => {
    fn();
    doc.commit();
    viewer.layout();
    paint();
  };
  const isSel = (page) => selected.has(page.id);

  const rotate = (delta) => change(() => {
    for (const page of doc.pages) if (isSel(page)) page.rot = (page.rot + delta + 360) % 360;
  });
  const move = (dir) => change(() => {
    const pages = doc.pages;
    if (dir < 0) {
      for (let i = 1; i < pages.length; i++) {
        if (isSel(pages[i]) && !isSel(pages[i - 1])) [pages[i - 1], pages[i]] = [pages[i], pages[i - 1]];
      }
    } else {
      for (let i = pages.length - 2; i >= 0; i--) {
        if (isSel(pages[i]) && !isSel(pages[i + 1])) [pages[i + 1], pages[i]] = [pages[i], pages[i + 1]];
      }
    }
  });
  const duplicate = () => change(() => {
    const out = [];
    for (const page of doc.pages) {
      out.push(page);
      if (isSel(page)) {
        const copy = structuredClone(page);
        copy.id = uid();
        copy.objects.forEach((o) => { o.id = uid(); });
        out.push(copy);
      }
    }
    doc.pages = out;
  });
  const remove = () => {
    if (selected.size >= doc.pages.length) return toast(t('cantDeleteAll'));
    return change(() => {
      doc.pages = doc.pages.filter((page) => !isSel(page));
      selected.clear();
    });
  };
  const extract = () => editor.exportAndDeliver('save', doc.pages.filter(isSel));

  const insertPages = (pages) => change(() => {
    let at = doc.pages.length;
    for (let i = doc.pages.length - 1; i >= 0; i--) {
      if (isSel(doc.pages[i])) { at = i + 1; break; }
    }
    doc.pages.splice(at, 0, ...pages);
    selected.clear();
    pages.forEach((p) => selected.add(p.id));
  });

  const add = async () => {
    const choice = await actionSheet(t('add'), [
      { icon: 'blank', label: t('addBlank'), value: 'blank' },
      { icon: 'file', label: t('addPdf'), value: 'pdf' },
      { icon: 'image', label: t('addImages'), value: 'images' },
      { icon: 'camera', label: t('addCamera'), value: 'camera' },
    ]);
    if (!choice) return;
    try {
      if (choice === 'blank') {
        const ref = doc.pages.find(isSel) || doc.pages[viewer.current] || doc.pages[0];
        const size = viewer.viewSize(ref);
        const source = await doc.addSource(await blankPdf(size.w, size.h));
        insertPages(doc.makePages(source));
      } else if (choice === 'pdf') {
        const files = await pickFiles({ accept: 'application/pdf', multiple: true });
        const pages = [];
        for (const file of files) {
          const source = await addSourceInteractive(doc, await readFileBytes(file));
          if (source) pages.push(...doc.makePages(source));
        }
        if (pages.length) insertPages(pages);
      } else {
        const files = await pickFiles({ accept: 'image/*', multiple: choice === 'images', capture: choice === 'camera' });
        if (!files.length) return;
        const busy = progress(t('opening'));
        try {
          const source = await doc.addSource(await imagesToPdf(files, (a, b) => busy.update(null, a / b)));
          insertPages(doc.makePages(source));
        } finally {
          busy.close();
        }
      }
    } catch (err) {
      console.error('add pages', err);
      toast(t('cantOpen'));
    }
  };

  const action = (iconName, label, onClick, always = false) => {
    const btn = h('button', { onClick, 'aria-label': label }, icon(iconName, 22), h('span', null, label));
    if (!always) needSelection.push(btn);
    return btn;
  };
  const needSelection = [];
  const actions = h('div', { class: 'org-actions' },
    action('plus', t('add'), add, true),
    action('rotateCcw', t('rotate'), () => rotate(-90)),
    action('rotateCw', t('rotate'), () => rotate(90)),
    action('left', t('moveBefore'), () => move(-1)),
    action('right', t('moveAfter'), () => move(1)),
    action('copy', t('duplicate'), duplicate),
    action('extract', t('extract'), extract),
    action('trash', t('delete'), remove),
  );

  const selectAll = h('button', {
    class: 'link',
    onClick: () => {
      if (selected.size === doc.pages.length) selected.clear();
      else doc.pages.forEach((p) => selected.add(p.id));
      paint();
    },
  }, t('selectAll'));

  const layer = sheet({
    title: t('organize'),
    full: true,
    content: h('div', { class: 'org' }, h('div', { class: 'org-top' }, status, selectAll), grid, actions),
  });
  paint();
  // Empezar con la página actual a la vista.
  requestAnimationFrame(() => grid.children[viewer.current]?.scrollIntoView({ block: 'center' }));
  layer.closed.then(() => {
    observer.disconnect();
    const first = doc.pages.findIndex(isSel);
    if (first >= 0) viewer.scrollToPage(first);
  });
}
