// Prueba de interfaz de extremo a extremo en un móvil emulado (Pixel 7).
// Requiere `npx vite --port 5173` en marcha y `node tests/make-samples.mjs`.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');
const URL = process.env.PLIEGO_URL || 'http://localhost:5173/';
const only = process.argv[2];

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'es-ES', acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

let failed = 0;
let step = 0;
const shot = (name) => page.screenshot({ path: join(out, `${String(++step).padStart(2, '0')}-${name}.png`) });
async function test(name, fn) {
  if (only && !name.includes(only) && !name.startsWith('*')) return;
  try {
    const result = await fn();
    console.log(`✓ ${name}`, result ? JSON.stringify(result) : '');
  } catch (err) {
    failed++;
    console.log(`✗ ${name}\n   ${String(err.message).split('\n').slice(0, 8).join('\n   ')}`);
    await shot(`FALLO-${name.replace(/\W+/g, '-').slice(0, 40)}`).catch(() => {});
    // Dejar el editor en reposo para que el fallo no arrastre a las pruebas siguientes.
    await page.evaluate(() => {
      document.querySelectorAll('.backdrop').forEach(() => window.__pliegoBack?.());
      const ed = window.pliego.editor;
      if (ed) { ed.endEdit(); if (ed.search.open) ed.toggleSearch(false); ed.setTool(null); }
    }).catch(() => {});
  }
}
const assert = (cond, msg) => { if (!cond) throw new Error(`assert: ${msg}`); };

/** Toque en un punto de la página PDF nº `index` dado en puntos de página. */
async function pagePoint(index, x, y) {
  return page.evaluate(([i, px, py]) => {
    const v = window.pliego.editor.viewer;
    const view = v.order[i];
    const r = v.toClientRect(view, { x: px, y: py, w: 0, h: 0 });
    return { x: r.left, y: r.top };
  }, [index, x, y]);
}
async function tapPage(index, x, y) {
  const p = await pagePoint(index, x, y);
  await page.touchscreen.tap(p.x, p.y);
}
/** Arrastre con el dedo (eventos táctiles reales vía CDP). */
const cdp = await context.newCDPSession(page);
async function drag(points, { steps = 6 } = {}) {
  const tp = (p) => [{ x: Math.round(p.x), y: Math.round(p.y), id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(points[0]) });
  for (let i = 1; i < points.length; i++) {
    for (let s = 1; s <= steps; s++) {
      const a = points[i - 1], b = points[i];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp({ x: a.x + (b.x - a.x) * s / steps, y: a.y + (b.y - a.y) * s / steps }) });
    }
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(60);
}
async function dragPage(index, pts, opts) {
  const client = [];
  for (const [x, y] of pts) client.push(await pagePoint(index, x, y));
  await drag(client, opts);
}
const objects = (i = 0) => page.evaluate((idx) => window.pliego.editor.doc.pages[idx].objects, i);
const tool = async (id) => {
  // Deja activa exactamente la herramienta pedida (o ninguna con null).
  const current = await page.evaluate(() => window.pliego.editor.tool);
  if (current === id) return;
  if (id === null) await page.locator(`.tool[data-tool="${current}"]`).tap();
  else await page.locator(`.tool[data-tool="${id}"]`).tap();
  const now = await page.evaluate(() => window.pliego.editor.tool);
  const modal = ['image', 'sign', 'ocr', 'pages'].includes(id);
  if (!modal && now !== id) throw new Error(`herramienta activa: ${now}, esperada: ${id}`);
};
async function exportBytes() {
  await page.locator('.topbar .icon-btn[aria-label="Más opciones"]').tap();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.action-item', { hasText: 'Guardar PDF' }).tap(),
  ]);
  const path = await download.path();
  return { name: download.suggestedFilename(), bytes: readFileSync(path) };
}
/** Vuelve a leer un PDF con pdf.js dentro de la página y devuelve sus líneas de texto. */
async function readPdf(bytes) {
  return page.evaluate(async (b64) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const { openPdf } = await import('/src/pdf/engine.js');
    const { extractLines } = await import('/src/pdf/textlines.js');
    const pdf = await openPdf(bin);
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i);
      const vp = pg.getViewport({ scale: 1 });
      pages.push({ w: Math.round(vp.width), h: Math.round(vp.height), rotate: pg.rotate, lines: (await extractLines(pg)).map((l) => ({ text: l.text, x: l.x, base: l.base, size: l.size })) });
    }
    return pages;
  }, bytes.toString('base64'));
}

await page.goto(URL);
await page.waitForSelector('.home .hero-btn');

await test('* inicio: pantalla principal sin recientes', async () => {
  await page.waitForFunction(() => document.fonts.size >= 12);
  assert(await page.locator('.empty').isVisible(), 'debería mostrar el vacío de recientes');
  await shot('inicio');
});

await test('* abrir un PDF desde el selector de archivos', async () => {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.hero-btn').tap()]);
  await chooser.setFiles(join(out, 'presupuesto.pdf'));
  await page.waitForSelector('.page.rendered');
  const info = await page.evaluate(() => ({ pages: window.pliego.editor.doc.pages.length, name: window.pliego.editor.doc.name, sub: document.querySelector('.title-sub').textContent }));
  assert(info.pages === 3 && info.name === 'presupuesto' && info.sub === '1 / 3', JSON.stringify(info));
  await shot('editor');
  return info;
});

await test('editar texto existente: tocar línea, escribir, queda en su sitio', async () => {
  await tool('edit');
  await page.waitForSelector('.line-hint');
  const hints = await page.locator('.page').first().locator('.line-hint').count();
  assert(hints >= 10, `pistas ${hints}`);
  await shot('editar-pistas');
  await tapPage(0, 120, 841.89 - 700 - 3); // "Cliente: Juan Garcia Lopez"
  await page.waitForSelector('.obj-text.editing');
  const before = (await objects())[0];
  assert(before.text === 'Cliente: Juan Garcia Lopez', before.text);
  assert(before.family === 'sans' && !before.bold && Math.abs(before.size - 12) < 0.01, JSON.stringify(before));
  assert(before.cover.color === '#ffffff' && before.color === '#000000', `${before.cover.color} ${before.color}`);
  // Borrar el nombre y escribir otro.
  for (let i = 0; i < 'Juan Garcia Lopez'.length; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('María Fernández Ruiz');
  await shot('editando');
  await page.locator('.ctx-btn.primary').tap(); // Listo
  const after = await objects();
  assert(after.length === 1 && after[0].text === 'Cliente: María Fernández Ruiz', JSON.stringify(after.map((o) => o.text)));
  assert(await page.evaluate(() => window.pliego.editor.doc.canUndo), 'debería poder deshacer');
  await shot('editado');
  return { hscale: after[0].hscale, x: after[0].x };
});

await test('tocar una línea y no cambiar nada no deja rastro', async () => {
  await tapPage(0, 120, 841.89 - 682 - 3);
  await page.waitForSelector('.obj-text.editing');
  await page.locator('.ctx-btn.primary').tap();
  assert((await objects()).length === 1, 'no debería quedar objeto nuevo');
});

await test('texto en negrita y color: se detecta el estilo del original', async () => {
  await tapPage(0, 430, 841.89 - 538 - 3); // Total en rojo y negrita
  await page.waitForSelector('.obj-text.editing');
  const obj = (await objects())[1];
  assert(obj.bold && obj.family === 'sans', JSON.stringify(obj));
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(obj.color.slice(i, i + 2), 16));
  assert(r > 150 && g < 70 && b < 70, `color ${obj.color}`);
  await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace');
  await page.keyboard.type('€');
  await page.locator('.ctx-btn.primary').tap();
  assert((await objects())[1].text === 'Total: 2.120,00 €', (await objects())[1].text);
});

await test('añadir texto nuevo con varias líneas y cambiar estilo', async () => {
  await tool('text');
  await tapPage(0, 60, 440);
  await page.waitForSelector('.obj-text.editing');
  await page.keyboard.type('Aceptado por el cliente');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Granada, 15/03/2024');
  await page.locator('.ctxbar .chip.bold').tap();
  await page.locator('.ctxbar .stepper button').last().tap();
  await page.locator('.ctxbar .swatch[aria-label="#1565c0"]').tap();
  assert(await page.locator('.obj-text.editing').count() === 1, 'los controles no deben cerrar la edición');
  await shot('texto-nuevo');
  await page.locator('.ctx-btn.primary').tap();
  const obj = (await objects()).at(-1);
  assert(obj.text === 'Aceptado por el cliente\nGranada, 15/03/2024', JSON.stringify(obj.text));
  assert(obj.bold && obj.color === '#1565c0' && obj.size === 16, JSON.stringify(obj));
});

await test('mover y cambiar tamaño de un texto arrastrando', async () => {
  await tool(null);
  let obj = (await objects()).at(-1);
  await tapPage(0, obj.x + 20, obj.y + 8);
  await page.waitForSelector('.sel .handle');
  await dragPage(0, [[obj.x + 20, obj.y + 8], [obj.x + 80, obj.y + 68]]);
  const moved = (await objects()).at(-1);
  assert(Math.abs(moved.x - obj.x - 60) < 3 && Math.abs(moved.y - obj.y - 60) < 3, `movido ${moved.x - obj.x},${moved.y - obj.y}`);
  const b = await page.evaluate(() => { const r = document.querySelector('.sel .h-se').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await drag([b, { x: b.x + 40, y: b.y + 14 }]);
  const sized = (await objects()).at(-1);
  assert(sized.size > moved.size, `tamaño ${sized.size}`);
  await shot('texto-movido');
  return { size: sized.size };
});

await test('resaltar texto arrastrando sobre él (se ajusta a la línea)', async () => {
  await tool('mark');
  const y = 841.89 - 480 - 4;
  await dragPage(0, [[60, y], [300, y + 18]]);
  const obj = (await objects()).at(-1);
  assert(obj.type === 'mark' && obj.kind === 'highlight' && obj.rects.length === 2, JSON.stringify(obj));
  assert(Math.abs(obj.rects[0].x - 60) < 2 && obj.rects[1].x === 48, JSON.stringify(obj.rects));
  await shot('resaltado');
});

await test('dibujar a mano alzada', async () => {
  await tool('ink');
  await dragPage(0, [[100, 600], [140, 640], [180, 600], [220, 640], [260, 600]], { steps: 8 });
  const obj = (await objects()).at(-1);
  assert(obj.type === 'ink' && obj.paths[0].length > 20, JSON.stringify(obj).slice(0, 200));
});

await test('formas: flecha y rectángulo, queda seleccionado y se puede borrar', async () => {
  await tool('shape');
  await page.locator('.ctxbar .segmented button[aria-label="arrow"]').tap();
  await dragPage(0, [[330, 610], [430, 560]]);
  let obj = (await objects()).at(-1);
  assert(obj.kind === 'arrow' && Math.abs(obj.x2 - 430) < 2, JSON.stringify(obj));
  await page.locator('.ctxbar .segmented button[aria-label="rect"]').tap();
  await dragPage(0, [[300, 650], [420, 720]]);
  obj = (await objects()).at(-1);
  assert(obj.kind === 'rect' && Math.abs(obj.w - 120) < 3, JSON.stringify(obj));
  await shot('formas');
  const n = (await objects()).length;
  await page.locator('.ctx-btn.danger').tap();
  assert((await objects()).length === n - 1, 'borrar');
  await page.locator('.topbar .icon-btn[aria-label="Deshacer"]').tap();
  assert((await objects()).length === n, 'deshacer');
});

await test('tapar: el color automático coge el del fondo', async () => {
  await tool('cover');
  await dragPage(0, [[40, 25], [300, 60]]); // sobre la cabecera azul oscuro
  const obj = (await objects()).at(-1);
  assert(obj.type === 'cover', obj.type);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(obj.color.slice(i, i + 2), 16));
  assert(r < 40 && g > 55 && g < 100 && b > 85 && b < 130, `color ${obj.color}`);
  await shot('tapado');
  await tool(null);
});

await test('firma: dibujar, insertar y recordar', async () => {
  await tool('sign');
  await page.locator('.action-item', { hasText: 'Firma manuscrita' }).tap();
  await page.waitForSelector('.sig-pad');
  await page.waitForTimeout(250);
  const r = await page.locator('.sig-pad').boundingBox();
  await drag([{ x: r.x + 40, y: r.y + 120 }, { x: r.x + 90, y: r.y + 50 }, { x: r.x + 130, y: r.y + 130 }, { x: r.x + 190, y: r.y + 60 }, { x: r.x + 260, y: r.y + 110 }], { steps: 8 });
  await shot('firma');
  await page.locator('.sheet .btn.primary').tap();
  await page.waitForSelector('.obj-image.selected');
  const obj = (await objects()).at(-1);
  assert(obj.type === 'image' && obj.w > 60 && obj.w <= 170, JSON.stringify(obj));
  assert(JSON.parse(await page.evaluate(() => localStorage.getItem('pliego.signatures'))).length === 1, 'firma recordada');
  await page.waitForTimeout(300);
  await shot('firma-insertada');
});

await test('buscar texto sin distinguir acentos y saltar entre resultados', async () => {
  await page.locator('.topbar .icon-btn[aria-label="Buscar"]').tap();
  await page.locator('.search-input').fill('validez');
  await page.waitForFunction(() => document.querySelector('.search-count').textContent.includes('/'));
  const count = await page.locator('.search-count').textContent();
  assert(count === '1 / 3', count);
  await page.locator('.searchbar .icon-btn').nth(2).tap();
  assert(await page.locator('.search-count').textContent() === '2 / 3', 'siguiente');
  await page.waitForFunction(() => document.querySelector('.title-sub').textContent === '2 / 3', null, { timeout: 3000 });
  await shot('buscar');
  await page.locator('.searchbar .icon-btn').first().tap();
});

await test('organizar páginas: girar, mover, duplicar y borrar', async () => {
  await tool('pages');
  await page.waitForSelector('.thumb');
  await page.waitForTimeout(400);
  await page.locator('.thumb').nth(2).tap();
  await page.locator('.org-actions button').nth(2).tap(); // girar →
  await page.locator('.org-actions button').nth(3).tap(); // antes
  await page.locator('.org-actions button').nth(5).tap(); // duplicar
  await page.waitForTimeout(500);
  await shot('paginas');
  let pages = await page.evaluate(() => window.pliego.editor.doc.pages.map((p) => `${p.index}@${p.rot}`));
  assert(pages.join() === '0@0,2@90,2@90,1@0', pages.join());
  await page.locator('.thumb').nth(2).tap(); // seleccionar el duplicado (además del original)
  await page.locator('.thumb').nth(1).tap(); // deseleccionar el original
  await page.locator('.org-actions button').nth(7).tap(); // eliminar
  pages = await page.evaluate(() => window.pliego.editor.doc.pages.map((p) => `${p.index}@${p.rot}`));
  assert(pages.join() === '0@0,2@90,1@0', pages.join());
  await page.locator('.sheet-head .icon-btn').last().tap();
  await page.waitForTimeout(300);
  await shot('tras-organizar');
});

await test('guardar PDF: el archivo contiene todos los cambios', async () => {
  await page.evaluate(() => window.pliego.editor.viewer.scrollToPage(0));
  const { name, bytes } = await exportBytes();
  assert(name === 'presupuesto.pdf', name);
  writeFileSync(join(out, 'resultado.pdf'), bytes);
  const pages = await readPdf(bytes);
  assert(pages.length === 3, `páginas ${pages.length}`);
  const texts = pages[0].lines.map((l) => l.text);
  assert(texts.includes('Cliente: María Fernández Ruiz'), texts.join(' | '));
  assert(texts.includes('Total: 2.120,00 €'), texts.join(' | '));
  assert(texts.includes('Aceptado por el cliente') && texts.includes('Granada, 15/03/2024'), texts.join(' | '));
  const edited = pages[0].lines.find((l) => l.text.startsWith('Cliente: María'));
  assert(Math.abs(edited.base - (841.89 - 700)) < 0.05 && Math.abs(edited.x - 48) < 0.05, JSON.stringify(edited));
  assert(pages[1].rotate === 90 && pages[1].lines.some((l) => true) === false || pages[1].rotate === 90, 'rotación');
  assert(pages[2].lines.some((l) => l.text.includes('2024-02')), 'orden de páginas');
  await page.waitForSelector('.toast.show');
  return { bytes: bytes.length };
});

await test('volver al inicio: el documento queda en recientes y se reabre con sus cambios', async () => {
  await page.locator('.topbar .icon-btn[aria-label="Atrás"]').tap();
  await page.waitForSelector('.recent');
  await shot('inicio-recientes');
  assert(await page.locator('.recent .name').textContent() === 'presupuesto', 'nombre');
  await page.locator('.recent-open').tap();
  await page.waitForSelector('.page.rendered');
  const n = (await objects()).length;
  assert(n >= 7, `objetos ${n}`);
  const pages = await page.evaluate(() => window.pliego.editor.doc.pages.map((p) => `${p.index}@${p.rot}`));
  assert(pages.join() === '0@0,2@90,1@0', pages.join());
  await shot('reabierto');
});


await test('página girada: lo que se dibuja cae donde se toca y se exporta bien', async () => {
  await page.evaluate(() => window.pliego.editor.viewer.scrollToPage(1));
  await page.waitForTimeout(400);
  await tool('shape');
  await page.locator('.ctxbar .segmented button[aria-label="rect"]').tap();
  // La página 2 está girada 90°: se arrastra en pantalla y se comprueba en coordenadas base.
  const rect = await page.locator('.page').nth(1).boundingBox();
  await drag([{ x: rect.x + 40, y: rect.y + 30 }, { x: rect.x + 140, y: rect.y + 90 }]);
  const obj = (await objects(1)).at(-1);
  assert(obj && obj.kind === 'rect', JSON.stringify(obj));
  // El marco de selección debe coincidir en pantalla con el arrastre.
  const sel = await page.locator('.sel').boundingBox();
  assert(Math.abs(sel.x - (rect.x + 40)) < 4 && Math.abs(sel.y - (rect.y + 30)) < 4 && Math.abs(sel.width - 100) < 6 && Math.abs(sel.height - 60) < 6, JSON.stringify({ sel, rect }));
  await shot('pagina-girada');
  await tool(null);
  const { bytes } = await exportBytes();
  // Se rasteriza el PDF exportado y se busca el rectángulo rojo en la misma zona relativa.
  const found = await page.evaluate(async ([b64, fx0, fy0, fx1, fy1]) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const { openPdf, renderPage } = await import('/src/pdf/engine.js');
    const pdf = await openPdf(bin);
    const canvas = document.createElement('canvas');
    await renderPage(await pdf.getPage(2), canvas, 1).promise;
    const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) {
      const i = (y * d.width + x) * 4;
      if (d.data[i] > 190 && d.data[i + 1] < 80 && d.data[i + 2] < 80 && x < d.width * 0.5 && y < d.height * 0.5) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    return { w: d.width, h: d.height, box: [x0 / d.width, y0 / d.height, x1 / d.width, y1 / d.height], expected: [fx0, fy0, fx1, fy1] };
  }, [bytes.toString('base64'), 40 / rect.width, 30 / rect.height, 140 / rect.width, 90 / rect.height]);
  const diff = found.box.map((v, i) => Math.abs(v - found.expected[i]));
  assert(diff.every((v) => v < 0.02), JSON.stringify(found));
  return { diff: diff.map((v) => +v.toFixed(4)) };
});

await test('zoom con dos dedos: amplía y mantiene el punto bajo los dedos', async () => {
  await page.evaluate(() => window.pliego.editor.viewer.scrollToPage(0));
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => window.pliego.editor.viewer.zoom);
  const anchor = await pagePoint(0, 300, 300);
  const pts = (d) => [{ x: Math.round(anchor.x - d), y: Math.round(anchor.y), id: 1 }, { x: Math.round(anchor.x + d), y: Math.round(anchor.y), id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(40) });
  for (let d = 50; d <= 120; d += 10) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => window.pliego.editor.viewer.zoom);
  assert(Math.abs(after / before - 3) < 0.15, `zoom ${before} → ${after}`);
  const now = await pagePoint(0, 300, 300);
  assert(Math.abs(now.x - anchor.x) < 6 && Math.abs(now.y - anchor.y) < 6, JSON.stringify({ anchor, now }));
  await page.waitForFunction(() => { const v = window.pliego.editor.viewer; const view = v.order[0]; return view.renderedScale > v.scale * 2; }, null, { timeout: 5000 });
  await shot('zoom');
  // Con zoom, tocar sigue acertando: añadir texto en un punto concreto.
  await tool('text');
  await page.touchscreen.tap(anchor.x, anchor.y + 60);
  await page.waitForSelector('.obj-text.editing');
  await page.keyboard.type('zoom ok');
  await page.locator('.ctx-btn.primary').tap();
  const obj = (await objects(0)).at(-1);
  const expectedY = 300 + 60 / (await page.evaluate(() => window.pliego.editor.viewer.scale));
  assert(obj.text === 'zoom ok' && Math.abs(obj.x - 300) < 3 && Math.abs(obj.y + obj.size * 0.6 - expectedY) < 4, JSON.stringify({ obj, expectedY }));
  await tool(null);
  await page.evaluate(() => window.pliego.editor.viewer.setZoom(1));
});

await test('OCR: foto escaneada → reconocer → editar una línea reconocida → PDF buscable', async () => {
  await page.locator('.topbar .icon-btn[aria-label="Atrás"]').tap();
  await page.waitForSelector('.home');
  // Imagen de prueba: una "carta escaneada" con papel no del todo blanco.
  const jpg = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;
    const g = c.getContext('2d'); g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#20201e'; g.font = '700 46px "PliegoSans"';
    g.fillText('Comunidad de vecinos Sol 8', 110, 200);
    g.font = '32px "PliegoSerif"';
    ['Se convoca junta ordinaria el lunes 22 de abril', 'a las 19:30 horas en el portal del edificio.', 'Orden del dia: cuentas anuales y derrama.'].forEach((t, i) => g.fillText(t, 110, 320 + i * 54));
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = ''; for (const b of buf) bin += String.fromCharCode(b);
    return btoa(bin);
  });
  writeFileSync(join(out, 'escaneo.jpg'), Buffer.from(jpg, 'base64'));
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.quick button').nth(1).tap()]);
  await chooser.setFiles(join(out, 'escaneo.jpg'));
  await page.waitForSelector('.page.rendered');
  await tool('edit');
  await page.waitForSelector('.ctxbar .chip.primary'); // "no hay texto editable" + botón OCR
  await shot('ocr-sin-texto');
  await page.locator('.ctxbar .chip.primary').tap();
  await page.waitForSelector('.sheet .btn.primary.wide');
  await shot('ocr-opciones');
  await page.locator('.sheet .btn.primary.wide').tap();
  await page.waitForSelector('.sheet .row .btn.primary', { timeout: 120000 });
  await shot('ocr-hecho');
  await page.locator('.sheet .row .btn.primary').tap(); // "Editar texto"
  await page.waitForSelector('.line-hint.ocr');
  const n = await page.locator('.line-hint.ocr').count();
  assert(n === 4, `líneas OCR ${n}`);
  await shot('ocr-pistas');
  const k = 595.28 / 1240;
  await tapPage(0, 200 * k, 310 * k);
  await page.waitForSelector('.obj-text.editing');
  const obj = (await objects(0))[0];
  assert(/junta ordinaria el lunes 22 de abril/.test(obj.text), obj.text);
  assert(obj.cover.color !== '#ffffff', `el tapado debe coger el tono del papel: ${obj.cover.color}`);
  assert(Math.abs(obj.size - 32 * k) < 3, `cuerpo ${obj.size} vs ${32 * k}`);
  for (let i = 0; i < '22 de abril'.length; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('6 de mayo');
  await page.locator('.ctx-btn.primary').tap();
  await tool(null);
  await page.waitForTimeout(200);
  await shot('ocr-editado');
  const { bytes } = await exportBytes();
  writeFileSync(join(out, 'escaneo-ocr.pdf'), bytes);
  const pages = await readPdf(bytes);
  const text = pages[0].lines.map((l) => l.text).join('\n');
  assert(/Comunidad de vecinos Sol 8/.test(text) && /cuentas anuales/.test(text), `capa OCR ausente: ${text}`);
  assert(/lunes 6 de mayo/.test(text), `edición ausente: ${text}`);
  assert(!/22 de abril/.test(text), `el texto sustituido sigue en la capa OCR: ${text}`);
  return { text };
});

await test('ver y copiar el texto del documento', async () => {
  await page.locator('.topbar .icon-btn[aria-label="Más opciones"]').tap();
  await page.locator('.action-item', { hasText: 'Ver texto del documento' }).tap();
  await page.waitForSelector('.text-view');
  const value = await page.locator('.text-view').inputValue();
  assert(/Comunidad de vecinos/.test(value) && /derrama/.test(value), value);
  await shot('texto');
  await page.locator('.sheet-head .icon-btn').last().tap();
  await page.waitForTimeout(250);
});

await test('PDF protegido: pide contraseña, avisa si es incorrecta y abre', async () => {
  const { PDFDocument, StandardFonts } = await import('@cantoo/pdf-lib');
  const secret = await PDFDocument.create();
  const font = await secret.embedFont(StandardFonts.Helvetica);
  secret.addPage([400, 300]).drawText('Documento secreto', { x: 40, y: 200, size: 20, font });
  secret.encrypt({ userPassword: 'clave123', ownerPassword: 'otra' });
  writeFileSync(join(out, 'protegido.pdf'), await secret.save());
  await page.locator('.topbar .icon-btn[aria-label="Atrás"]').tap();
  await page.waitForSelector('.home');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.hero-btn').tap()]);
  await chooser.setFiles(join(out, 'protegido.pdf'));
  await page.waitForSelector('.dialog .field[type="password"]');
  await page.locator('.dialog .field').fill('mala');
  await page.locator('.dialog .btn.primary').tap();
  await page.waitForSelector('.dialog .error');
  await shot('contrasena');
  await page.locator('.dialog .field').fill('clave123');
  await page.locator('.dialog .btn.primary').tap();
  await page.waitForSelector('.page.rendered');
  await tool('edit');
  await page.waitForSelector('.line-hint');
  await tool(null);
  const { bytes } = await exportBytes();
  const pages = await readPdf(bytes); // se relee sin contraseña
  assert(pages[0].lines[0].text === 'Documento secreto', JSON.stringify(pages[0].lines));
});

await test('botón Atrás del sistema: cierra capas, herramienta y vuelve al inicio', async () => {
  await tool('ink');
  await page.locator('.topbar .icon-btn[aria-label="Más opciones"]').tap();
  await page.waitForSelector('.action-list');
  const back = () => page.evaluate(() => window.__pliegoBack());
  assert(await back() === true && await page.locator('.action-list').count() <= 1, 'cierra el menú');
  await page.waitForTimeout(250);
  assert(await back() === true && await page.evaluate(() => window.pliego.editor.tool) === null, 'suelta la herramienta');
  assert(await back() === true, 'sale del editor');
  await page.waitForSelector('.home');
  assert(await back() === false, 'en inicio no consume el botón (la app pasa a segundo plano)');
  assert(await page.locator('.recent').count() === 3, `recientes ${await page.locator('.recent').count()}`);
  await shot('inicio-final');
});


// ---------------------------------------------------------------- firma digital
const certDir = join(out, 'certs');
/** Informe de pdfsig (Poppler) sobre un PDF firmado. */
function pdfsig(file, bytes) {
  writeFileSync(join(out, file), bytes);
  const report = spawnSync('pdfsig', ['-nocert', join(out, file)]).stdout.toString();
  return {
    report,
    valid: (report.match(/Signature is Valid/g) || []).length,
    total: (report.match(/Total document signed/g) || []).length,
    names: [...report.matchAll(/Signer Certificate Common Name: (.*)/g)].map((m) => m[1].trim()),
  };
}
async function openFromHome(file) {
  if (await page.locator('.home').count() === 0) {
    for (let i = 0; i < 6 && await page.locator('.home').count() === 0; i++) {
      await page.evaluate(() => window.__pliegoBack());
      await page.waitForTimeout(300);
    }
    await page.waitForSelector('.home');
  }
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.hero-btn').tap()]);
  await chooser.setFiles(file);
  await page.waitForSelector('.page.rendered');
}
async function saveSigned() {
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.signed-sheet .btn.primary').tap()]);
  const bytes = readFileSync(await download.path());
  return { name: download.suggestedFilename(), bytes };
}

await test('firma digital con .p12 (FNMT): contraseña, sello colocado a mano y PDF válido', async () => {
  await openFromHome(join(out, 'presupuesto.pdf'));
  await tool('sign');
  await page.locator('.action-item', { hasText: 'Firma digital con certificado' }).tap();
  await page.waitForSelector('.action-item:has-text("Archivo .p12")');
  await page.waitForTimeout(400);
  await shot('firma-digital-certificados');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.action-item', { hasText: 'Archivo .p12' }).tap()]);
  await chooser.setFiles(join(certDir, 'usuario.p12'));
  await page.waitForSelector('.dialog .field[type="password"]');
  await page.locator('.dialog .field').fill('incorrecta');
  await page.locator('.dialog .btn.primary').tap();
  await page.waitForSelector('.dialog .error');
  await page.locator('.dialog .field').fill('1234');
  await page.locator('.dialog .btn.primary').tap();
  await page.waitForSelector('.cert-card');
  const card = await page.locator('.cert-card').innerText();
  assert(/ESPAÑOL ESPAÑOL JUAN - 00000000T/.test(card) && /FNMT/.test(card) && /Válido hasta/.test(card), card);
  await page.locator('.sheet .field').fill('Conforme con el presupuesto');
  await page.locator('.switch', { hasText: 'Guardar este certificado' }).tap();
  await page.waitForTimeout(250);
  await shot('firma-digital-opciones');
  await page.locator('.sheet .btn.primary.wide').tap();
  await page.waitForSelector('.obj-sigfield.selected');
  // Arrastrar el sello hasta una posición concreta.
  let obj = (await objects(0)).find((o) => o.type === 'sigfield');
  await dragPage(0, [[obj.x + obj.w / 2, obj.y + obj.h / 2], [330 + obj.w / 2, 700 + obj.h / 2]]);
  obj = (await objects(0)).find((o) => o.type === 'sigfield');
  assert(Math.abs(obj.x - 330) < 3 && Math.abs(obj.y - 700) < 3, JSON.stringify(obj));
  assert(await page.evaluate(() => window.pliego.editor.doc.canUndo) === false, 'colocar el sello no debe crear historial');
  await page.waitForTimeout(200);
  await shot('firma-digital-sello');
  await page.locator('.sign-go').tap();
  await page.waitForSelector('.signed-sheet', { timeout: 15000 }).catch(async (err) => {
    const state = await page.evaluate(() => ({ signing: !!window.pliego.editor.signing, toast: document.querySelector('.toast')?.textContent, layers: document.querySelectorAll('.backdrop').length }));
    throw new Error(`${err.message.split('\n')[0]} · estado ${JSON.stringify(state)} · consola ${errors.slice(-3).join(' | ')}`);
  });
  await page.waitForTimeout(400);
  await shot('firma-digital-hecho');
  const { name, bytes } = await saveSigned();
  assert(name === 'presupuesto-firmado.pdf', name);
  const v = pdfsig('ui-firmado.pdf', bytes);
  assert(v.valid === 1 && v.total === 1 && v.names[0] === 'ESPAÑOL ESPAÑOL JUAN - 00000000T', v.report);
  assert(/Conforme con el presupuesto/.test(bytes.toString('latin1')) || /Reason/.test(bytes.toString('latin1')), 'falta el motivo');
  // Sin cambios en el documento: el archivo firmado empieza exactamente por el original.
  const original = readFileSync(join(out, 'presupuesto.pdf'));
  assert(bytes.subarray(0, original.length).equals(original), 'el original debería conservarse byte a byte');
  assert((await objects(0)).every((o) => o.type !== 'sigfield'), 'el sello provisional debe desaparecer');
  spawnSync('pdftoppm', ['-r', '70', '-png', '-f', '1', '-l', '1', join(out, 'ui-firmado.pdf'), join(out, 'poppler-ui-firmado')]);
  await page.locator('.sheet-head .icon-btn').last().tap();
  await page.waitForTimeout(250);
  return { pdfsig: 'válida, documento completo', firmante: v.names[0], sello: [Math.round(obj.x), Math.round(obj.y)] };
});

await test('documento editado + certificado guardado + firma sin sello', async () => {
  await tool('text');
  await tapPage(0, 60, 400);
  await page.waitForSelector('.obj-text.editing');
  await page.keyboard.type('Aceptado');
  await page.locator('.ctx-btn.primary').tap();
  await tool(null);
  await page.locator('.topbar .icon-btn[aria-label="Más opciones"]').tap();
  await page.locator('.action-item', { hasText: 'Firma digital con certificado' }).tap();
  await page.waitForSelector('.cert-item');
  assert(/ESPAÑOL ESPAÑOL JUAN/.test(await page.locator('.cert-item').first().innerText()), 'certificado guardado');
  await page.locator('.cert-item .cert-pick').first().tap();
  await page.waitForSelector('.cert-card');
  assert(await page.locator('.switch', { hasText: 'Guardar este certificado' }).count() === 0, 'ya está guardado: no debe ofrecerlo otra vez');
  await page.locator('.switch', { hasText: 'Mostrar un sello' }).tap();
  await page.locator('.sheet .btn.primary.wide').tap();
  await page.waitForSelector('.signed-sheet');
  const { bytes } = await saveSigned();
  const v = pdfsig('ui-firmado-editado.pdf', bytes);
  assert(v.valid === 1 && v.total === 1, v.report);
  const pages = await readPdf(bytes);
  assert(pages[0].lines.some((l) => l.text === 'Aceptado'), 'el cambio debe ir dentro de lo firmado');
  await page.locator('.sheet-head .icon-btn').last().tap();
  await page.waitForTimeout(250);
});

await test('certificado caducado: se avisa y no deja firmar', async () => {
  await tool('sign');
  await page.locator('.action-item', { hasText: 'Firma digital con certificado' }).tap();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.action-item', { hasText: 'Archivo .p12' }).tap()]);
  await chooser.setFiles(join(certDir, 'caducado.p12'));
  await page.locator('.dialog .field').fill('1234');
  await page.locator('.dialog .btn.primary').tap();
  await page.waitForSelector('.cert-card .bad');
  assert(/Caducado/.test(await page.locator('.cert-card .bad').innerText()), 'aviso de caducidad');
  assert(await page.locator('.sheet .btn.primary.wide').isDisabled(), 'no debe permitir continuar');
  await shot('firma-digital-caducado');
  await page.locator('.sheet-head .icon-btn').last().tap();
  await page.waitForTimeout(250);
});

await test('abrir un PDF ya firmado: aviso, recuento y segunda firma que conserva la primera', async () => {
  await openFromHome(join(out, 'ui-firmado.pdf'));
  await page.waitForSelector('.toast.show');
  assert(/firma digital/.test(await page.locator('.toast').innerText()), 'aviso de documento firmado');
  await page.locator('.topbar .icon-btn[aria-label="Más opciones"]').tap();
  await page.locator('.action-item', { hasText: 'Información' }).tap();
  await page.waitForSelector('.info-row');
  assert(/Firmas digitales\s*1/.test(await page.locator('.info').innerText()), await page.locator('.info').innerText());
  await page.locator('.sheet-head .icon-btn').last().tap();
  await page.waitForTimeout(250);
  // Identidad propia para la segunda firma.
  await tool('sign');
  await page.locator('.action-item', { hasText: 'Firma digital con certificado' }).tap();
  await page.locator('.action-item', { hasText: 'Crear una identidad propia' }).tap();
  await page.locator('.dialog .field').fill('Lucía Ortega');
  await page.locator('.dialog .btn.primary').tap();
  await page.waitForSelector('.cert-card');
  await page.locator('.sheet .btn.primary.wide').tap();
  await page.waitForSelector('.obj-sigfield');
  await page.locator('.sign-go').tap();
  await page.waitForSelector('.signed-sheet');
  const { bytes } = await saveSigned();
  const v = pdfsig('ui-firmado-dos.pdf', bytes);
  assert(v.valid === 2 && v.names.includes('Lucía Ortega') && v.names.includes('ESPAÑOL ESPAÑOL JUAN - 00000000T'), v.report);
  await page.locator('.sheet-head .icon-btn').last().tap();
  await page.waitForTimeout(250);
  // Si ahora se modifica, firmar de nuevo debe avisar de que las firmas previas se pierden.
  await tool('ink');
  await dragPage(0, [[100, 300], [200, 340]]);
  await tool(null);
  await page.locator('.topbar .icon-btn[aria-label="Más opciones"]').tap();
  await page.locator('.action-item', { hasText: 'Firma digital con certificado' }).tap();
  await page.locator('.cert-item .cert-pick').first().tap();
  await page.locator('.sheet .btn.primary.wide').tap();
  await page.waitForSelector('.dialog');
  assert(/ya está firmado/.test(await page.locator('.dialog').innerText()), 'aviso de invalidación');
  await page.locator('.dialog .btn.ghost').tap();
  return { firmas: v.names };
});

await browser.close();
const real = errors.filter((e) => !/favicon/.test(e));
if (real.length) console.log('\n--- errores de consola ---\n' + real.slice(0, 12).join('\n'));
console.log(failed ? `\n${failed} prueba(s) fallida(s)` : '\nTodo correcto');
process.exit(failed || real.length ? 1 : 0);
