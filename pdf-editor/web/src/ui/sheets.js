// Piezas de interfaz reutilizables: avisos, hojas inferiores, diálogos y progreso.
import { h } from '../util.js';
import { icon } from './icons.js';
import { t } from '../i18n.js';

/** Pila de capas abiertas; el botón Atrás cierra la de arriba. */
const layers = [];

export function closeTopLayer() {
  const top = layers[layers.length - 1];
  if (!top) return false;
  if (top.dismissable !== false) top.close();
  return true;
}

export const hasOpenLayer = () => layers.length > 0;

let toastTimer = null;
export function toast(message, ms = 2600) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = h('div', { class: 'toast', role: 'status' });
    document.body.append(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/**
 * Hoja inferior. Devuelve {el, body, close, closed}. `closed` se resuelve con
 * el valor pasado a close().
 */
export function sheet({ title, content, full = false, dismissable = true, className = '' }) {
  let resolve;
  const closed = new Promise((r) => { resolve = r; });
  const body = h('div', { class: 'sheet-body' }, content);
  const panel = h('div', { class: `sheet ${full ? 'sheet-full' : ''} ${className}`, role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'sheet-head' },
      h('h2', null, title || ''),
      dismissable && h('button', { class: 'icon-btn', 'aria-label': t('close'), onClick: () => layer.close() }, icon('close')),
    ),
    body,
  );
  const backdrop = h('div', { class: 'backdrop', onClick: (e) => { if (e.target === backdrop && dismissable) layer.close(); } }, panel);
  const layer = {
    el: panel,
    body,
    closed,
    dismissable,
    close(value) {
      const i = layers.indexOf(layer);
      if (i < 0) return;
      layers.splice(i, 1);
      backdrop.classList.remove('show');
      setTimeout(() => backdrop.remove(), 180);
      resolve(value);
    },
  };
  layers.push(layer);
  document.body.append(backdrop);
  requestAnimationFrame(() => backdrop.classList.add('show'));
  return layer;
}

/** Menú de acciones: items = [{icon, label, value, danger}]. Resuelve con el value elegido. */
export function actionSheet(title, items) {
  const list = h('div', { class: 'action-list' });
  const layer = sheet({ title, content: list });
  for (const item of items) {
    if (!item) continue;
    list.append(h('button', {
      class: `action-item ${item.danger ? 'danger' : ''}`,
      onClick: () => layer.close(item.value),
    }, icon(item.icon), h('span', { class: 'action-text' }, h('span', null, item.label), item.sub && h('small', null, item.sub))));
  }
  return layer.closed;
}

/** Diálogo centrado de confirmación. Resuelve true/false. */
export function confirmDialog({ title, body, okLabel, danger }) {
  let resolve;
  const result = new Promise((r) => { resolve = r; });
  const close = (value) => {
    const i = layers.indexOf(layer);
    if (i < 0) return;
    layers.splice(i, 1);
    backdrop.remove();
    resolve(value);
  };
  const backdrop = h('div', { class: 'backdrop center show' },
    h('div', { class: 'dialog', role: 'alertdialog', 'aria-modal': 'true' },
      h('h2', null, title),
      body && h('p', null, body),
      h('div', { class: 'dialog-actions' },
        h('button', { class: 'btn ghost', onClick: () => close(false) }, t('cancel')),
        h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, onClick: () => close(true) }, okLabel || t('ok')),
      ),
    ),
  );
  const layer = { close: () => close(false) };
  layers.push(layer);
  document.body.append(backdrop);
  return result;
}

/** Diálogo con un campo de texto. Resuelve con el texto o null. */
export function promptDialog({ title, body, value = '', placeholder = '', type = 'text', okLabel, error }) {
  let resolve;
  const result = new Promise((r) => { resolve = r; });
  const input = h('input', { class: 'field', type, value, placeholder, autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
  const close = (val) => {
    const i = layers.indexOf(layer);
    if (i < 0) return;
    layers.splice(i, 1);
    backdrop.remove();
    resolve(val);
  };
  const submit = (e) => {
    e.preventDefault();
    close(input.value);
  };
  const backdrop = h('div', { class: 'backdrop center show' },
    h('form', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', onSubmit: submit },
      h('h2', null, title),
      body && h('p', null, body),
      error && h('p', { class: 'error' }, error),
      input,
      h('div', { class: 'dialog-actions' },
        h('button', { class: 'btn ghost', type: 'button', onClick: () => close(null) }, t('cancel')),
        h('button', { class: 'btn primary', type: 'submit' }, okLabel || t('ok')),
      ),
    ),
  );
  const layer = { close: () => close(null) };
  layers.push(layer);
  document.body.append(backdrop);
  setTimeout(() => { input.focus(); input.select(); }, 50);
  return result;
}

/** Capa de progreso bloqueante. update(texto, fracción 0..1 | null). */
export function progress(message, { onCancel } = {}) {
  const label = h('p', null, message);
  const bar = h('div', { class: 'bar' }, h('i'));
  const box = h('div', { class: 'dialog progress' },
    h('div', { class: 'spinner' }),
    label,
    bar,
    onCancel && h('button', { class: 'btn ghost', onClick: () => onCancel() }, t('cancel')),
  );
  const backdrop = h('div', { class: 'backdrop center show' }, box);
  const layer = { dismissable: false, close() {} };
  layers.push(layer);
  document.body.append(backdrop);
  bar.hidden = true;
  return {
    update(text, fraction) {
      if (text != null) label.textContent = text;
      bar.hidden = fraction == null;
      if (fraction != null) bar.firstChild.style.width = `${Math.round(fraction * 100)}%`;
    },
    close() {
      const i = layers.indexOf(layer);
      if (i >= 0) layers.splice(i, 1);
      backdrop.remove();
    },
  };
}

/**
 * Abre el selector de archivos del sistema. Resuelve con File[] (vacío si se cancela).
 * `capture` pide directamente la cámara.
 */
export function pickFiles({ accept, multiple = false, capture = false }) {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept, multiple, hidden: true });
    if (capture) input.setAttribute('capture', 'environment');
    let settled = false;
    const finish = (files) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(files);
    };
    input.addEventListener('change', () => finish([...input.files]));
    input.addEventListener('cancel', () => finish([]));
    document.body.append(input);
    input.click();
  });
}
