// Hoja para firmar con el dedo. Devuelve un PNG transparente recortado.
import { h, loadImage } from '../util.js';
import { t } from '../i18n.js';
import { sheet } from './sheets.js';
import { icon } from './icons.js';

const STORE_KEY = 'pliego.signatures';
const INKS = ['#111111', '#1a3fa8'];

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
  } catch {
    return [];
  }
}

function storeSaved(list) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, 4)));
  } catch {
    // sin almacenamiento: la firma solo vale para esta vez
  }
}

async function dataUrlToResult(url) {
  const img = await loadImage(url);
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  return { bytes, width: img.naturalWidth, height: img.naturalHeight };
}

/** @returns {Promise<{bytes:Uint8Array,width:number,height:number}|null>} */
export function openSignature() {
  let ink = INKS[0];
  let strokes = []; // cada trazo: [x0, y0, x1, y1, …] en px de canvas
  let current = null;
  const canvas = h('canvas', { class: 'sig-pad' });
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);

  const redraw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.6 * dpr;
    for (const s of strokes) {
      if (s.length === 2) {
        ctx.beginPath();
        ctx.arc(s[0], s[1], 1.5 * dpr, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(s[0], s[1]);
      for (let i = 2; i < s.length - 2; i += 2) {
        ctx.quadraticCurveTo(s[i], s[i + 1], (s[i] + s[i + 2]) / 2, (s[i + 1] + s[i + 3]) / 2);
      }
      ctx.lineTo(s[s.length - 2], s[s.length - 1]);
      ctx.stroke();
    }
  };
  const fit = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    redraw();
  };
  const point = (e) => {
    const rect = canvas.getBoundingClientRect();
    return [(e.clientX - rect.left) * dpr, (e.clientY - rect.top) * dpr];
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    current = point(e);
    strokes.push(current);
    redraw();
    update();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current) return;
    for (const ce of e.getCoalescedEvents?.() || [e]) current.push(...point(ce));
    redraw();
  });
  const stop = () => { current = null; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  const remember = h('input', { type: 'checkbox', checked: true });
  const insertBtn = h('button', { class: 'btn primary', disabled: true, onClick: () => finish() }, icon('check', 20), t('insert'));
  const update = () => { insertBtn.disabled = strokes.length === 0; };

  const inkBtns = h('div', { class: 'swatches' });
  const paintInks = () => inkBtns.replaceChildren(...INKS.map((c) => h('button', {
    class: `swatch ${c === ink ? 'on' : ''}`, style: { '--c': c }, 'aria-label': c,
    onClick: () => { ink = c; paintInks(); redraw(); },
  })));
  paintInks();

  const savedRow = h('div', { class: 'sig-saved' });
  const paintSaved = () => {
    const saved = loadSaved();
    savedBlock.hidden = saved.length === 0;
    savedRow.replaceChildren(...saved.map((url, i) => h('div', { class: 'item' },
      h('button', { 'aria-label': `${t('insert')} ${i + 1}`, onClick: async () => layer.close(await dataUrlToResult(url)) }, h('img', { src: url, alt: '' })),
      h('button', {
        class: 'del', 'aria-label': t('delete'),
        onClick: () => { const list = loadSaved(); list.splice(i, 1); storeSaved(list); paintSaved(); },
      }, icon('close', 14)),
    )));
  };
  const savedBlock = h('div', { class: 'form' }, h('label', null, t('savedSignatures')), savedRow);

  const finish = async () => {
    // Recortar al contenido dibujado, con un pequeño margen.
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of strokes) {
      for (let i = 0; i < s.length; i += 2) {
        x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]);
        y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]);
      }
    }
    const pad = 4 * dpr;
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad));
    x1 = Math.min(canvas.width, Math.ceil(x1 + pad)); y1 = Math.min(canvas.height, Math.ceil(y1 + pad));
    const out = document.createElement('canvas');
    out.width = Math.max(1, x1 - x0);
    out.height = Math.max(1, y1 - y0);
    out.getContext('2d').drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    const url = out.toDataURL('image/png');
    if (remember.checked) storeSaved([url, ...loadSaved()]);
    layer.close(await dataUrlToResult(url));
  };

  const layer = sheet({
    title: t('signTitle'),
    content: h('div', { class: 'form' },
      savedBlock,
      h('p', { class: 'lead' }, t('signHint')),
      canvas,
      h('div', { class: 'row spread' },
        inkBtns,
        h('label', { class: 'check' }, remember, t('saveSignature')),
      ),
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost', onClick: () => { strokes = []; redraw(); update(); } }, t('clear')),
        insertBtn,
      ),
    ),
  });
  paintSaved();
  requestAnimationFrame(fit);
  return layer.closed.then((value) => value || null);
}
