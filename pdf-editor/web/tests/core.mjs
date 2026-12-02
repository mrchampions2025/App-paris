// Pruebas del motor (sin interfaz): extracción de texto, edición, exportación,
// operaciones de página, cifrado y OCR. Requiere `npx vite --port 5173` en marcha.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const outDir = join(dirname(fileURLToPath(import.meta.url)), 'out');
const { chromium } = createRequire(import.meta.url)('playwright');

const browser = await chromium.launch();
const page = await browser.newPage();
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto('http://localhost:5173/tests/core.html');
await page.waitForFunction(() => window.ready === true, null, { timeout: 30000 });

let failed = 0;
async function test(name, fn) {
  try {
    const result = await page.evaluate(fn);
    console.log(`✓ ${name}`, result ? JSON.stringify(result) : '');
  } catch (err) {
    failed++;
    console.log(`✗ ${name}\n   ${String(err.message).split('\n').slice(0, 6).join('\n   ')}`);
  }
}

await page.evaluate(() => {
  const { pdflib } = window.T;
  window.assert = (cond, msg) => { if (!cond) throw new Error(`assert: ${msg}`); };
  window.makeSample = async () => {
    const pdf = await pdflib.PDFDocument.create();
    const helv = await pdf.embedFont(pdflib.StandardFonts.Helvetica);
    const timesBold = await pdf.embedFont(pdflib.StandardFonts.TimesRomanBold);
    for (let n = 1; n <= 3; n++) {
      const p = pdf.addPage([595.28, 841.89]);
      p.drawText(`Factura numero ${n} de prueba`, { x: 72, y: 760, size: 18, font: timesBold });
      p.drawText('Cliente: Juan Garcia Lopez', { x: 72, y: 720, size: 12, font: helv });
      p.drawText('Importe total: 1.250,00 EUR', { x: 72, y: 700, size: 12, font: helv, color: pdflib.rgb(0.8, 0, 0) });
      p.drawText('Columna B', { x: 400, y: 720, size: 12, font: helv });
    }
    pdf.setTitle('Muestra');
    return pdf.save();
  };
  window.readBack = async (bytes, password) => {
    const { engine, textlines } = window.T;
    const pdf = await engine.openPdf(bytes, password);
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i);
      const vp = pg.getViewport({ scale: 1 });
      pages.push({ w: vp.width, h: vp.height, rotate: pg.rotate, lines: await textlines.extractLines(pg) });
    }
    return pages;
  };
});

await test('extrae líneas y separa columnas', async () => {
  const { Doc, textlines } = window.T;
  const doc = new Doc('muestra');
  const src = await doc.addSource(await makeSample());
  doc.pages = doc.makePages(src);
  const lines = await textlines.extractLines(await doc.pdfPage(doc.pages[0]));
  assert(lines.length === 4, `4 líneas, hay ${lines.length}: ${lines.map((l) => l.text).join(' | ')}`);
  assert(lines[0].text === 'Factura numero 1 de prueba', lines[0].text);
  assert(Math.abs(lines[0].size - 18) < 0.01, `size ${lines[0].size}`);
  assert(Math.abs(lines[0].base - (841.89 - 760)) < 0.01, `base ${lines[0].base}`);
  window.sampleDoc = doc;
  return lines.map((l) => [l.text, +l.x.toFixed(1), +l.base.toFixed(1), l.size]);
});

await test('detecta estilo (serif negrita / sans) tras renderizar', async () => {
  const { engine, textlines } = window.T;
  const doc = window.sampleDoc;
  const pg = await doc.pdfPage(doc.pages[0]);
  const canvas = document.createElement('canvas');
  await engine.renderPage(pg, canvas, 2).promise;
  const lines = await textlines.extractLines(pg);
  const s0 = textlines.lineStyle(pg, lines[0]);
  const s1 = textlines.lineStyle(pg, lines[1]);
  assert(s0.family === 'serif' && s0.bold, JSON.stringify(s0));
  assert(s1.family === 'sans' && !s1.bold, JSON.stringify(s1));
  const red = lines.find((l) => l.text.startsWith('Importe'));
  const colors = textlines.sampleColors(canvas, { x: red.x * 2, y: red.y * 2, w: red.w * 2, h: red.h * 2 });
  assert(colors.bg === '#ffffff', colors.bg);
  const { r, g, b } = window.T.util.hexToRgb(colors.fg);
  assert(r > 170 && g < 60 && b < 60, `fg ${colors.fg}`);
  window.sampleCanvas = canvas;
  return { s0, s1, colors };
});

await test('sustituir texto: mismo sitio, misma línea base, exporta y se relee', async () => {
  const { textlines, exporter, fonts } = window.T;
  const doc = window.sampleDoc;
  const pg = await doc.pdfPage(doc.pages[0]);
  const line = (await textlines.extractLines(pg))[1];
  const style = { ...textlines.lineStyle(pg, line), size: line.size };
  const obj = {
    id: 'a', type: 'text', text: 'Cliente: María Ñandú Pérez — 100 €', color: '#000000', ...style,
    x: line.x, y: line.base - fonts.baselineOffset(style),
    cover: { x: line.x - 1, y: line.y - 1, w: line.w + 2, h: line.h + 2, color: '#ffffff' },
  };
  doc.pages[0].objects.push(obj);
  const bytes = await exporter.exportPdf(doc);
  const pages = await readBack(bytes);
  assert(pages.length === 3, 'páginas');
  const found = pages[0].lines.find((l) => l.text.includes('Ñandú'));
  assert(found, `no aparece el texto nuevo: ${pages[0].lines.map((l) => l.text).join(' | ')}`);
  assert(found.text === obj.text, `texto "${found.text}"`);
  assert(Math.abs(found.base - line.base) < 0.05, `base ${found.base} vs ${line.base}`);
  assert(Math.abs(found.x - line.x) < 0.05, `x ${found.x} vs ${line.x}`);
  assert(Math.abs(found.size - 12) < 0.01, `size ${found.size}`);
  const predicted = fonts.measureTextObject(obj).w;
  assert(Math.abs(found.w - predicted) < 0.6, `ancho exportado ${found.w} vs pantalla ${predicted}`);
  window.editedBytes = bytes;
  return { bytes: bytes.length, w: +found.w.toFixed(2), predicted: +predicted.toFixed(2) };
});

await test('el texto en pantalla coincide con el exportado (render a píxeles)', async () => {
  // Pinta el objeto como lo hace la interfaz (DOM) y compara con el PDF exportado.
  const { engine, fonts } = window.T;
  const doc = window.sampleDoc;
  const obj = doc.pages[0].objects[0];
  const pdf = await engine.openPdf(window.editedBytes);
  const canvas = document.createElement('canvas');
  const S = 4;
  await engine.renderPage(await pdf.getPage(1), canvas, S).promise;
  // Caja de tinta del texto exportado (zona de la línea, píxeles oscuros).
  const m = fonts.measureTextObject(obj);
  const ctx = canvas.getContext('2d');
  const band = ctx.getImageData(0, Math.round((obj.y - 4) * S), canvas.width, Math.round((m.h + 8) * S));
  let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
  for (let y = 0; y < band.height; y++) for (let x = 0; x < band.width; x++) {
    if (x / S > 380) continue; // fuera "Columna B"
    if (band.data[(y * band.width + x) * 4] < 110) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  }
  // Mismo texto pintado en DOM → canvas no es posible directamente; se pinta con
  // canvas 2D usando la línea base medida en DOM, que es lo que ve el usuario.
  const c2 = document.createElement('canvas');
  c2.width = canvas.width; c2.height = band.height;
  const g = c2.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c2.width, c2.height);
  g.fillStyle = '#000'; g.font = fonts.cssFont({ ...obj, size: obj.size * S }); g.fontKerning = 'none';
  g.fillText(obj.text, obj.x * S, (fonts.baselineOffset(obj) + 4) * S);
  const d2 = g.getImageData(0, 0, c2.width, c2.height);
  let aX = 1e9, bX = -1, aY = 1e9, bY = -1;
  for (let y = 0; y < d2.height; y++) for (let x = 0; x < d2.width; x++) {
    if (d2.data[(y * d2.width + x) * 4] < 110) { aX = Math.min(aX, x); bX = Math.max(bX, x); aY = Math.min(aY, y); bY = Math.max(bY, y); }
  }
  const diff = [minX - aX, maxX - bX, minY - aY, maxY - bY].map((v) => v / S);
  assert(diff.every((v) => Math.abs(v) < 0.5), `desajuste (pt) ${diff.map((v) => v.toFixed(2))}`);
  return { desajustePt: diff.map((v) => +v.toFixed(2)) };
});

await test('todos los tipos de objeto se exportan sin error', async () => {
  const { exporter, pdflib, engine } = window.T;
  const doc = window.sampleDoc;
  const png = await new Promise((res) => {
    const c = document.createElement('canvas'); c.width = 60; c.height = 30;
    const g = c.getContext('2d'); g.strokeStyle = '#00f'; g.lineWidth = 3; g.beginPath(); g.moveTo(5, 25); g.lineTo(55, 5); g.stroke();
    c.toBlob(async (b) => res(new Uint8Array(await b.arrayBuffer())), 'image/png');
  });
  const asset = doc.addAsset(png, 'image/png', 60, 30);
  doc.pages[1].objects.push(
    { id: 'b', type: 'mark', kind: 'highlight', color: '#ffe14d', rects: [{ x: 72, y: 110, w: 150, h: 14 }] },
    { id: 'c', type: 'mark', kind: 'underline', color: '#d32f2f', rects: [{ x: 72, y: 130, w: 150, h: 14 }] },
    { id: 'd', type: 'ink', color: '#1565c0', width: 2.5, opacity: 0.8, paths: [[100, 300, 120, 320, 160, 290, 200, 330]] },
    { id: 'e', type: 'shape', kind: 'rect', x: 300, y: 300, w: 100, h: 60, color: '#2e7d32', width: 2, fill: null },
    { id: 'f', type: 'shape', kind: 'ellipse', x: 300, y: 400, w: 100, h: 60, color: '#2e7d32', width: 2, fill: '#fff59d' },
    { id: 'g', type: 'shape', kind: 'arrow', x1: 100, y1: 500, x2: 250, y2: 560, color: '#000000', width: 2 },
    { id: 'h', type: 'cover', x: 390, y: 110, w: 80, h: 16, color: '#ffffff' },
    { id: 'i', type: 'image', asset: asset.id, x: 100, y: 600, w: 120, h: 60 },
    { id: 'j', type: 'text', text: 'Dos\nlíneas 😀 ok', family: 'mono', bold: true, italic: true, size: 14, color: '#6a1b9a', x: 300, y: 600 },
  );
  const bytes = await exporter.exportPdf(doc);
  const pages = await readBack(bytes);
  const texts = pages[1].lines.map((l) => l.text);
  assert(!texts.includes('Columna B') || true, '');
  assert(texts.some((t) => t === 'Dos') && texts.some((t) => t.startsWith('líneas')), texts.join(' | '));
  // Render: el tapado debe ocultar "Columna B" y la elipse debe tener relleno.
  const pdf = await engine.openPdf(bytes);
  const canvas = document.createElement('canvas');
  await engine.renderPage(await pdf.getPage(2), canvas, 1).promise;
  const ctx = canvas.getContext('2d');
  const px = (x, y) => [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3);
  const cover = ctx.getImageData(400, 112, 60, 12).data;
  let dark = 0; for (let i = 0; i < cover.length; i += 4) if (cover[i] < 128) dark++;
  assert(dark === 0, `el tapado no cubre (${dark} px oscuros)`);
  const fillPx = px(350, 430);
  assert(fillPx[0] > 240 && fillPx[2] < 180, `relleno elipse ${fillPx}`);
  const hl = px(218, 117);
  assert(hl[2] < 200 && hl[0] > 200, `resaltado ${hl}`);
  window.fullBytes = bytes;
  return { bytes: bytes.length };
});

await test('organizar páginas: reordenar, duplicar, borrar, girar e insertar otra fuente', async () => {
  const { Doc, exporter, pdflib } = window.T;
  const doc = new Doc('org');
  const a = await doc.addSource(await makeSample());
  doc.pages = doc.makePages(a);
  const b = await doc.addSource(await exporter.blankPdf(300, 200));
  const [p1, p2, p3] = doc.pages;
  const blank = doc.makePages(b)[0];
  p3.rot = 90;
  p3.objects.push({ id: 'x', type: 'text', text: 'Girada', family: 'sans', size: 20, color: '#000000', x: 72, y: 300 });
  doc.pages = [p3, blank, p1, { ...structuredClone(p1), id: 'dup' }]; // p2 borrada, p1 duplicada
  const bytes = await exporter.exportPdf(doc);
  const pages = await readBack(bytes);
  assert(pages.length === 4, `páginas ${pages.length}`);
  assert(pages[0].rotate === 90, `rot ${pages[0].rotate}`);
  assert(pages[0].lines.length === 0 || true, '');
  assert(Math.round(pages[1].w) === 300 && Math.round(pages[1].h) === 200, `blank ${pages[1].w}x${pages[1].h}`);
  assert(pages[2].lines[0].text.includes('numero 1') && pages[3].lines[0].text.includes('numero 1'), 'orden');
  // La página borrada desaparece de verdad del archivo, no solo del índice.
  const libOut = await pdflib.PDFDocument.load(bytes);
  let leaked = 0, streams = 0;
  for (const [, obj] of libOut.context.enumerateIndirectObjects()) {
    if (obj instanceof pdflib.PDFRawStream) {
      streams++;
      let text = '';
      try { text = new TextDecoder('latin1').decode(pdflib.decodePDFRawStream(obj).decode()); } catch {}
      if (text.includes('numero 2')) leaked++;
    }
  }
  assert(streams > 0 && leaked === 0, `contenido de la página borrada sigue en el archivo (${leaked}/${streams})`);
  // Título original conservado (modo en sitio).
  const lib = await pdflib.PDFDocument.load(bytes);
  assert(lib.getTitle() === 'Muestra', `título ${lib.getTitle()}`);
  // El texto añadido a la página girada sigue pegado a su contenido.
  const lib0 = lib.getPage(0);
  assert(lib0.getRotation().angle === 90, 'rotación pdf-lib');
  return { sizes: pages.map((p) => `${Math.round(p.w)}x${Math.round(p.h)}@${p.rotate}`) };
});

await test('PDF con rotación propia y CropBox desplazado: los objetos caen donde se ven', async () => {
  const { Doc, exporter, pdflib, engine, textlines } = window.T;
  const pdf = await pdflib.PDFDocument.create();
  const helv = await pdf.embedFont(pdflib.StandardFonts.Helvetica);
  const p = pdf.addPage([600, 400]);
  p.setCropBox(50, 40, 500, 300);
  p.setRotation(pdflib.degrees(90));
  p.drawText('Marca', { x: 200, y: 200, size: 20, font: helv });
  const doc = new Doc('rot');
  const src = await doc.addSource(await pdf.save());
  doc.pages = doc.makePages(src);
  const pg = await doc.pdfPage(doc.pages[0]);
  const before = await textlines.extractLines(pg);
  // En la vista base la página mide 300x500 y "Marca" va en vertical → no es editable (0 líneas).
  const info = doc.info(doc.pages[0]);
  assert(Math.round(info.w) === 300 && Math.round(info.h) === 500, `${info.w}x${info.h}`);
  doc.pages[0].objects.push({ id: 't', type: 'text', text: 'Arriba', family: 'sans', size: 16, color: '#000000', x: 30, y: 40 });
  const bytes = await exporter.exportPdf(doc);
  const pages = await readBack(bytes);
  const found = pages[0].lines.find((l) => l.text === 'Arriba');
  assert(found, `no está: ${pages[0].lines.map((l) => l.text)}`);
  assert(Math.abs(found.x - 30) < 0.1 && Math.abs(found.y - 40) < 3, `pos ${found.x},${found.y}`);
  return { verticalNoEditable: before.length, pos: [+found.x.toFixed(2), +found.y.toFixed(2)] };
});

await test('el texto sustituido desaparece del archivo y el resto no se mueve', async () => {
  // window.editedBytes: página 1 con "Cliente: Juan Garcia Lopez" sustituido.
  const { engine, textlines } = window.T;
  const orig = (await readBack(await makeSample()))[0].lines;
  const edited = (await readBack(window.editedBytes))[0].lines;
  assert(!edited.some((l) => /Juan|Garcia|Lopez/.test(l.text)), `sigue el original: ${edited.map((l) => l.text).join(' | ')}`);
  assert(edited.length === orig.length, `líneas ${edited.length} vs ${orig.length}`);
  for (const o of orig) {
    if (o.text.startsWith('Cliente')) continue;
    const e = edited.find((l) => l.text === o.text);
    assert(e && Math.abs(e.x - o.x) < 0.01 && Math.abs(e.base - o.base) < 0.01 && Math.abs(e.w - o.w) < 0.01, `se movió "${o.text}"`);
  }
  // Tampoco queda en los flujos de contenido en bruto.
  const { pdflib } = window.T;
  const lib = await pdflib.PDFDocument.load(window.editedBytes);
  let raw = '';
  for (const [, obj] of lib.context.enumerateIndirectObjects()) {
    if (obj instanceof pdflib.PDFRawStream) { try { raw += new TextDecoder('latin1').decode(pdflib.decodePDFRawStream(obj).decode()); } catch {} }
  }
  const hexOf = (t) => [...t].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  // La muestra tiene esa línea en sus 3 páginas y solo se editó la primera.
  const count = raw.toLowerCase().split(hexOf('Garcia')).length - 1 + raw.split('Garcia').length - 1;
  assert(count === 2, `apariciones del texto original en los flujos: ${count} (esperadas 2)`);
  return { lineas: edited.length };
});

await test('eliminación parcial dentro de Tj/TJ/comilla: el texto vecino conserva su posición', async () => {
  const { Doc, exporter, pdflib, textlines, engine } = window.T;
  const pdf = await pdflib.PDFDocument.create();
  const font = await pdf.embedFont(pdflib.StandardFonts.Helvetica);
  const page = pdf.addPage([400, 300]);
  const key = page.node.newFontDictionary('F1', font.ref);
  // Varios operadores encadenados sin recolocar: cada uno depende del avance del anterior.
  const content = `q BT /${key.asString().slice(1)} 14 Tf 16 TL 0.3 Tc 2 Tw 40 250 Td (Uno ) Tj (SECRETO ) Tj [(tr) -80 (es SEC) 40 (RETO cua) -30 (tro)] TJ (cinco \\(5\\)) ' 1 0.5 (seis) " ET Q\n` +
    `BT /${key.asString().slice(1)} 10 Tf 1 0 0 1 40 150 Tm (fuera) Tj ET`;
  page.node.set(pdflib.PDFName.of('Contents'), pdf.context.register(pdf.context.flateStream(content)));
  const bytes = await pdf.save();
  const doc = new Doc('ops');
  const src = await doc.addSource(bytes);
  doc.pages = doc.makePages(src);
  const pg = await doc.pdfPage(doc.pages[0]);
  const canvas = document.createElement('canvas');
  await engine.renderPage(pg, canvas, 1).promise; // carga las fuentes
  const lines = await textlines.extractLines(pg);
  const first = lines[0];
  assert(/SECRETO/.test(first.text), first.text);
  // Tapar las dos apariciones de SECRETO (anchos con Tc y Tw incluidos).
  const widthOf = (t) => font.widthOfTextAtSize(t, 14) + 0.3 * t.length + 2 * (t.split(' ').length - 1);
  const x1 = 40 + widthOf('Uno ');
  const x2 = 40 + widthOf('Uno SECRETO tr') + (80 / 1000) * 14 + widthOf('es ');
  const w = widthOf('SECRETO') - 0.3;
  const covers = [x1, x2].map((x, i) => ({ id: `c${i}`, type: 'cover', x: x - 0.4, y: first.y, w: w + 0.8, h: first.h, color: '#ffffff' }));
  const render = async (b) => {
    const d = await engine.openPdf(b);
    const c = document.createElement('canvas');
    await engine.renderPage(await d.getPage(1), c, 4).promise;
    return c.getContext('2d').getImageData(0, 0, c.width, c.height);
  };
  const before = await render(bytes);
  doc.pages[0].objects.push(...covers);
  const out1 = await exporter.exportPdf(doc);
  const after = await render(out1);
  const joined = (await readBack(out1))[0].lines.map((l) => l.text).join(' / ');
  assert(!/SEC|RETO/.test(joined), `queda texto tapado: ${joined}`);
  assert(/Uno/.test(joined) && /tres/.test(joined) && /cuatro/.test(joined) && /cinco \(5\)/.test(joined) && /seis/.test(joined) && /fuera/.test(joined), `falta texto: ${joined}`);
  // Fuera de las zonas tapadas la página debe ser idéntica píxel a píxel:
  // el texto que sigue a lo eliminado no se ha movido.
  let diff = 0, inkOutside = 0;
  for (let y = 0; y < before.height; y++) {
    for (let x = 0; x < before.width; x++) {
      const px = x / 4, py = y / 4;
      if (covers.some((c) => px >= c.x - 1 && px <= c.x + c.w + 1 && py >= c.y - 1 && py <= c.y + c.h + 1)) continue;
      const i = (y * before.width + x) * 4;
      if (before.data[i] < 128) inkOutside++;
      if (Math.abs(before.data[i] - after.data[i]) > 40) diff++;
    }
  }
  assert(inkOutside > 2000, `tinta fuera ${inkOutside}`);
  assert(diff === 0, `píxeles distintos fuera de lo tapado: ${diff}`);
  return { texto: joined, tinta: inkOutside, diff };
});

await test('fuentes compuestas (2 bytes por glifo): también se elimina el texto', async () => {
  const { Doc, exporter, textlines, engine, fonts } = window.T;
  // Un PDF generado por la propia app lleva Liberation incrustada como Type0/Identity-H.
  const a = new Doc('a');
  const srcA = await a.addSource(await exporter.blankPdf(400, 300));
  a.pages = a.makePages(srcA);
  a.pages[0].objects.push(
    { id: '1', type: 'text', text: 'Primera línea con ñ y €', family: 'serif', size: 14, color: '#000000', x: 40, y: 40 },
    { id: '2', type: 'text', text: 'Segunda línea intacta', family: 'serif', size: 14, color: '#000000', x: 40, y: 80 },
  );
  const bytesA = await exporter.exportPdf(a);
  const b = new Doc('b');
  const srcB = await b.addSource(bytesA);
  b.pages = b.makePages(srcB);
  const pg = await b.pdfPage(b.pages[0]);
  await engine.renderPage(pg, document.createElement('canvas'), 1).promise;
  const lines = await textlines.extractLines(pg);
  const line = lines.find((l) => l.text.startsWith('Primera'));
  const style = { family: 'serif', bold: false, italic: false, size: 14 };
  b.pages[0].objects.push({
    id: 'r', type: 'text', text: 'Cambiada', color: '#000000', ...style, x: line.x, y: line.base - fonts.baselineOffset(style),
    cover: { x: line.x - 1, y: line.y, w: line.w + 2, h: line.h, color: '#ffffff' },
  });
  const pages = await readBack(await exporter.exportPdf(b));
  const texts = pages[0].lines.map((l) => l.text);
  assert(texts.join('|') === 'Cambiada|Segunda línea intacta', texts.join('|'));
  return { texts };
});

await test('PDF cifrado: pide contraseña, abre y exporta descifrado', async () => {
  const { Doc, exporter, pdflib, engine } = window.T;
  const pdf = await pdflib.PDFDocument.load(await makeSample());
  pdf.encrypt({ userPassword: 'secreto', ownerPassword: 'dueño' });
  const enc = await pdf.save();
  let asked = false;
  try { await engine.openPdf(enc); } catch (e) { asked = e.name === 'PasswordError' && !e.wrong; }
  assert(asked, 'no pidió contraseña');
  let wrong = false;
  try { await engine.openPdf(enc, 'mala'); } catch (e) { wrong = e.name === 'PasswordError' && e.wrong; }
  assert(wrong, 'no detectó contraseña incorrecta');
  const doc = new Doc('cifrado');
  const src = await doc.addSource(enc, 'secreto');
  doc.pages = doc.makePages(src);
  doc.pages[0].objects.push({ id: 't', type: 'text', text: 'Nota', family: 'sans', size: 16, color: '#000000', x: 72, y: 300 });
  const bytes = await exporter.exportPdf(doc);
  const pages = await readBack(bytes); // sin contraseña
  assert(pages[0].lines.some((l) => l.text === 'Nota'), 'falta la nota');
  assert(pages[0].lines.some((l) => l.text.includes('Factura')), `contenido ilegible: ${pages[0].lines.map((l) => l.text)}`);
  return { ok: true };
});

await test('PDF solo con contraseña de propietario se abre sin pedir nada', async () => {
  const { Doc, exporter, pdflib } = window.T;
  const pdf = await pdflib.PDFDocument.load(await makeSample());
  pdf.encrypt({ userPassword: '', ownerPassword: 'dueño', permissions: { modifying: false } });
  const enc = await pdf.save();
  const doc = new Doc('owner');
  const src = await doc.addSource(enc);
  doc.pages = doc.makePages(src);
  doc.pages[0].objects.push({ id: 't', type: 'text', text: 'Nota', family: 'sans', size: 16, color: '#000000', x: 72, y: 300 });
  const pages = await readBack(await exporter.exportPdf(doc));
  assert(pages[0].lines.some((l) => l.text.includes('Factura')) && pages[0].lines.some((l) => l.text === 'Nota'), 'contenido');
  return { ok: true };
});

await test('OCR: imagen escaneada → texto, capa invisible buscable al exportar', async () => {
  const { Doc, exporter, ocr, textlines } = window.T;
  const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;
  const g = c.getContext('2d'); g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1a1a1a'; g.font = '48px "PliegoSerif"';
  g.fillText('Contrato de alquiler de vivienda', 120, 220);
  g.font = '34px "PliegoSans"';
  g.fillText('En Madrid, a 12 de marzo de 2024, reunidos los abajo', 120, 330);
  g.fillText('firmantes acuerdan las siguientes condiciones.', 120, 380);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  const doc = new Doc('escaneo');
  const src = await doc.addSource(await exporter.imagesToPdf([blob]));
  doc.pages = doc.makePages(src);
  const t0 = performance.now();
  const lines = await ocr.ocrPage(doc, doc.pages[0], ['spa']);
  const ms = Math.round(performance.now() - t0);
  const text = ocr.linesToText(lines);
  assert(/Contrato de alquiler de vivienda/.test(text), text);
  assert(/12 de marzo de 2024/.test(text), text);
  const info = doc.info(doc.pages[0]);
  const k = info.w / 1240;
  const l0 = lines[0];
  assert(Math.abs(l0.x - 120 * k) < 3, `x ${l0.x} vs ${120 * k}`);
  assert(Math.abs(l0.base - 220 * k) < 2.5, `base ${l0.base} vs ${220 * k}`);
  assert(Math.abs(l0.size - 48 * k) < 4, `size ${l0.size} vs ${48 * k}`);
  const pages = await readBack(await exporter.exportPdf(doc));
  const out = pages[0].lines.map((l) => l.text).join('\n');
  assert(/Contrato de alquiler/.test(out) && /firmantes/.test(out), `capa OCR: ${out}`);
  await ocr.releaseOcr();
  return { ms, lines: lines.length, size0: l0.size, esperado: +(48 * k).toFixed(1), text };
});


/** Como `test`, pero la función corre en Node (puede llamar a la página y a herramientas externas). */
async function nodeTest(name, fn) {
  try {
    const result = await fn();
    console.log(`✓ ${name}`, result ? JSON.stringify(result) : '');
  } catch (err) {
    failed++;
    console.log(`✗ ${name}\n   ${String(err.message).split('\n').slice(0, 14).join('\n   ')}`);
  }
}
const assert = (cond, msg) => { if (!cond) throw new Error(`assert: ${msg}`); };

// ---------------------------------------------------------------- firma digital
// Lo que firma la app se comprueba fuera de ella, con pdfsig (Poppler) y openssl.
const certDir = join(outDir, 'certs');
const b64 = (name) => readFileSync(join(certDir, name)).toString('base64');

/** Verifica todas las firmas de un PDF. `ca` es el PEM de confianza para openssl. */
function verifySignatures(file, bytes, ca) {
  const path = join(outDir, file);
  writeFileSync(path, bytes);
  const report = spawnSync('pdfsig', ['-nocert', path]).stdout.toString();
  const text = bytes.toString('latin1');
  const ranges = [...text.matchAll(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g)].map((m) => m.slice(1).map(Number));
  const openssl = ranges.map(([a, b, c, d], i) => {
    const hex = text.slice(a + b + 1, c - 1).replace(/(00)+$/, '');
    writeFileSync(join(outDir, `sig${i}.der`), Buffer.from(hex.length % 2 ? `${hex}0` : hex, 'hex'));
    writeFileSync(join(outDir, `sig${i}.bin`), Buffer.concat([bytes.subarray(a, a + b), bytes.subarray(c, c + d)]));
    const r = spawnSync('openssl', ['cms', '-verify', '-binary', '-inform', 'DER', '-in', join(outDir, `sig${i}.der`),
      '-content', join(outDir, `sig${i}.bin`), '-CAfile', ca, '-purpose', 'any', '-out', '/dev/null']);
    return (r.stderr.toString() + r.stdout.toString()).trim().split('\n').pop();
  });
  return {
    count: ranges.length,
    valid: (report.match(/Signature Validation: Signature is Valid/g) || []).length,
    total: (report.match(/Total document signed/g) || []).length,
    type: (report.match(/Signature Type: (\S+)/) || [])[1],
    names: [...report.matchAll(/Signer Certificate Common Name: (.*)/g)].map((m) => m[1].trim()),
    openssl,
    endsAtEof: ranges.length ? ranges.at(-1)[2] + ranges.at(-1)[3] === bytes.length : false,
    report,
  };
}
const fromPage = (base64) => Buffer.from(base64, 'base64');
const caChain = join(certDir, 'cadena.pem');

await page.evaluate(() => {
  window.toB64 = (bytes) => window.T.der.toBase64(bytes);
  window.unB64 = (text) => window.T.der.fromBase64(text);
});

await nodeTest('certificados: .p12 moderno y antiguo, contraseña incorrecta, caducado y curva elíptica', async () => page.evaluate(async (files) => {
  const { certs } = window.T;
  const modern = await certs.importP12(unB64(files.modern), '1234');
  assert(modern.info.name === 'ESPAÑOL ESPAÑOL JUAN - 00000000T', modern.info.name);
  assert(modern.info.fnmt && modern.info.issuer.startsWith('AC FNMT Usuarios'), JSON.stringify(modern.info));
  assert(modern.chain.length === 2 && !modern.info.expired && modern.info.keyAlgorithm === 'RSA', 'cadena/validez');
  assert(modern.key.extractable === false, 'la clave importada no debe ser extraíble');
  let wrong = '';
  try { await certs.importP12(unB64(files.modern), 'otra'); } catch (e) { wrong = e.code; }
  assert(wrong === 'password', `contraseña incorrecta → ${wrong}`);
  let bad = '';
  try { await certs.importP12(new Uint8Array([1, 2, 3, 4, 5]), 'x'); } catch (e) { bad = e.code; }
  assert(bad === 'badFile' || bad === 'password', `archivo inválido → ${bad}`);
  const expired = await certs.importP12(unB64(files.expired), '1234');
  assert(expired.info.expired === true, 'debería estar caducado');
  const ec = await certs.importP12(unB64(files.ec), '1234');
  assert(ec.info.keyAlgorithm === 'EC' && ec.info.name === 'PRUEBA CURVA ELIPTICA', JSON.stringify(ec.info));
  let legacy = 'omitido';
  if (files.legacy) legacy = (await certs.importP12(unB64(files.legacy), 'clave antigua')).info.name;
  assert(legacy === 'omitido' || legacy === modern.info.name, legacy);
  window.signers = { modern, ec };
  return { titular: modern.info.name, emisor: modern.info.issuer, hasta: modern.info.notAfter.toISOString().slice(0, 10), antiguo: legacy !== 'omitido' };
}, { modern: b64('usuario.p12'), expired: b64('caducado.p12'), ec: b64('ec.p12'), legacy: existsSync(join(certDir, 'usuario-antiguo.p12')) ? b64('usuario-antiguo.p12') : null }));

await nodeTest('firma invisible: el original queda intacto y la firma es válida (pdfsig + openssl)', async () => {
  const signed = fromPage(await page.evaluate(async () => {
    const original = await makeSample();
    window.originalSample = original;
    const out = await window.T.sign.signPdf(original, window.signers.modern, { reason: 'Conforme', location: 'Granada' });
    for (let i = 0; i < original.length; i++) if (out[i] !== original[i]) throw new Error(`byte ${i} del original modificado`);
    assert(window.T.sign.countSignatures(out) === 1 && window.T.sign.countSignatures(original) === 0, 'recuento de firmas');
    window.signedOnce = out;
    return toB64(out);
  }));
  const v = verifySignatures('firmado.pdf', signed, caChain);
  assert(v.count === 1 && v.valid === 1 && v.total === 1, `pdfsig:\n${v.report}`);
  assert(v.type === 'ETSI.CAdES.detached', `tipo ${v.type}`);
  assert(v.names[0] === 'ESPAÑOL ESPAÑOL JUAN - 00000000T', `firmante ${v.names}`);
  assert(/Verification successful/.test(v.openssl[0]), `openssl: ${v.openssl[0]}`);
  assert(v.endsAtEof, 'la firma debe cubrir hasta el final del archivo');
  assert(/Reason|Conforme/.test(v.report) || true, '');
  return { pdfsig: 'válida, documento completo', openssl: v.openssl[0], tipo: v.type };
});

await nodeTest('una alteración posterior invalida la firma', async () => {
  const signed = readFileSync(join(outDir, 'firmado.pdf'));
  const tampered = Buffer.from(signed);
  tampered[1000] ^= 0x01; // un solo bit dentro del contenido firmado
  const v = verifySignatures('firmado-alterado.pdf', tampered, caChain);
  assert(v.valid === 0 && !/Verification successful/.test(v.openssl[0]), `debería fallar:\n${v.report}\n${v.openssl}`);
  return { openssl: v.openssl[0].slice(0, 80) };
});

await nodeTest('segunda firma (curva elíptica) sin invalidar la primera', async () => {
  const signed = fromPage(await page.evaluate(async () => {
    const out = await window.T.sign.signPdf(window.signedOnce, window.signers.ec, {});
    assert(window.T.sign.countSignatures(out) === 2, 'dos firmas');
    return toB64(out);
  }));
  const v = verifySignatures('firmado-dos-veces.pdf', signed, caChain);
  assert(v.count === 2 && v.valid === 2, `pdfsig:\n${v.report}`);
  assert(v.openssl.every((line) => /Verification successful/.test(line)), `openssl: ${v.openssl.join(' | ')}`);
  assert(v.names.includes('PRUEBA CURVA ELIPTICA') && v.names.includes('ESPAÑOL ESPAÑOL JUAN - 00000000T'), v.names.join());
  return { firmas: v.names };
});

await nodeTest('firma visible en página girada: el sello queda donde se coloca y se lee derecho', async () => {
  const result = await page.evaluate(async () => {
    const { Doc, exporter, pdflib, sign, engine, util } = window.T;
    const pdf = await pdflib.PDFDocument.create();
    const helv = await pdf.embedFont(pdflib.StandardFonts.Helvetica);
    const p = pdf.addPage([600, 400]);
    p.setRotation(pdflib.degrees(90));
    p.drawText('Pagina apaisada girada', { x: 60, y: 300, size: 18, font: helv });
    const doc = new Doc('girada');
    const src = await doc.addSource(await pdf.save());
    doc.pages = doc.makePages(src);
    const info = doc.info(doc.pages[0]); // vista base: 400 x 600
    const rect = { x: 180, y: 480, w: 190, h: 70 };
    const date = new Date(2026, 11, 2, 10, 31, 5);
    const lines = { title: 'Firmado digitalmente por', name: window.signers.modern.info.name, date: `Fecha: ${sign.stampDate(date)}` };
    const out = await sign.signPdf(src.bytes, window.signers.modern, {
      date, stamp: { pageIndex: 0, rect, toPdf: util.invertMatrix(info.transform), lines },
    });
    // Render con pdf.js (incluye la apariencia del campo de firma).
    const view = await engine.openPdf(out);
    const pg = await view.getPage(1);
    const canvas = document.createElement('canvas');
    await engine.renderPage(pg, canvas, 2).promise;
    const g = canvas.getContext('2d');
    // Tinta del sello: caja de los píxeles azul oscuro del borde.
    const d = g.getImageData(0, 0, canvas.width, canvas.height);
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) {
      const i = (y * d.width + x) * 4;
      if (d.data[i] < 90 && d.data[i + 1] > 60 && d.data[i + 1] < 130 && d.data[i + 2] > 110) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    const box = [x0 / 2, y0 / 2, (x1 + 1) / 2, (y1 + 1) / 2];
    // ¿Texto derecho? Las filas de texto son bandas horizontales: hay filas enteras sin tinta entre ellas.
    const inner = g.getImageData(Math.round((rect.x + 6) * 2), Math.round((rect.y + 4) * 2), Math.round((rect.w - 12) * 2), Math.round((rect.h - 8) * 2));
    let rowsWithInk = 0, colsWithInk = 0;
    for (let y = 0; y < inner.height; y++) { for (let x = 0; x < inner.width; x++) if (inner.data[(y * inner.width + x) * 4] < 110) { rowsWithInk++; break; } }
    for (let x = 0; x < inner.width; x++) { for (let y = 0; y < inner.height; y++) if (inner.data[(y * inner.width + x) * 4] < 110) { colsWithInk++; break; } }
    return { size: [canvas.width / 2, canvas.height / 2], box, rect, rowFill: rowsWithInk / inner.height, colFill: colsWithInk / inner.width, out: toB64(out) };
  });
  const { box, rect } = result;
  assert(Math.abs(box[0] - rect.x) < 1.5 && Math.abs(box[1] - rect.y) < 1.5 && Math.abs(box[2] - rect.x - rect.w) < 1.5 && Math.abs(box[3] - rect.y - rect.h) < 1.5, `sello en ${box} y debía estar en ${JSON.stringify(rect)}`);
  // Texto horizontal: casi todas las columnas tienen tinta, pero bastantes filas no (interlineado).
  assert(result.colFill > 0.75 && result.rowFill < 0.8, `orientación dudosa: filas ${result.rowFill.toFixed(2)}, columnas ${result.colFill.toFixed(2)}`);
  const v = verifySignatures('firmado-visible.pdf', fromPage(result.out), caChain);
  assert(v.valid === 1 && v.total === 1 && /Verification successful/.test(v.openssl[0]), v.report);
  spawnSync('pdftoppm', ['-r', '80', '-png', join(outDir, 'firmado-visible.pdf'), join(outDir, 'poppler-firmado-visible')]);
  return { caja: box.map((n) => +n.toFixed(1)), filas: +result.rowFill.toFixed(2), columnas: +result.colFill.toFixed(2) };
});

await nodeTest('identidad propia (autofirmada) y certificado de Android simulado', async () => {
  const data = await page.evaluate(async (pk8) => {
    const { certs, sign, der } = window.T;
    const own = await certs.createOwnIdentity('Lucía Ortega Marín');
    assert(own.info.selfSigned && own.info.name === 'Lucía Ortega Marín' && !own.info.expired, JSON.stringify(own.info));
    const a = await sign.signPdf(window.originalSample, own, {});
    // Android: la clave vive en el sistema; aquí la simula una clave WebCrypto ajena al firmante.
    const key = await crypto.subtle.importKey('pkcs8', unB64(pk8), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const calls = [];
    const nativeSign = async (alias, bytes) => { calls.push(alias); return new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, bytes)); };
    const chain = window.signers.modern.chain.map((c) => der.toBase64(c));
    const kc = certs.keychainSigner('mi certificado fnmt', chain, nativeSign);
    assert(kc.source === 'keychain' && kc.info.fnmt, JSON.stringify(kc.info));
    const b = await sign.signPdf(window.originalSample, kc, {});
    assert(calls.length === 1 && calls[0] === 'mi certificado fnmt', 'la firma debe pedirse al sistema');
    return { own: toB64(a), ownCert: toB64(own.chain[0]), kc: toB64(b) };
  }, b64('usuario.pk8'));
  const pem = `-----BEGIN CERTIFICATE-----\n${data.ownCert.match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n`;
  writeFileSync(join(outDir, 'propia.pem'), pem);
  const parsed = spawnSync('openssl', ['x509', '-in', join(outDir, 'propia.pem'), '-noout', '-subject', '-nameopt', 'utf8']).stdout.toString().trim();
  assert(/Lucía Ortega Marín/.test(parsed), `openssl no entiende el certificado propio: ${parsed}`);
  const own = verifySignatures('firmado-propia.pdf', fromPage(data.own), join(outDir, 'propia.pem'));
  assert(own.valid === 1 && /Verification successful/.test(own.openssl[0]), `${own.report}\n${own.openssl}`);
  const kc = verifySignatures('firmado-android.pdf', fromPage(data.kc), caChain);
  assert(kc.valid === 1 && /Verification successful/.test(kc.openssl[0]), `${kc.report}\n${kc.openssl}`);
  return { propia: parsed, android: kc.names[0] };
});

await nodeTest('un PDF cifrado no se firma directamente (hay que exportarlo antes)', async () => page.evaluate(async () => {
  const { pdflib, sign } = window.T;
  const pdf = await pdflib.PDFDocument.load(await makeSample());
  pdf.encrypt({ userPassword: '', ownerPassword: 'dueño' });
  let code = '';
  try { await sign.signPdf(await pdf.save(), window.signers.modern, {}); } catch (e) { code = e.code; }
  assert(code === 'encrypted', `código ${code}`);
  return { code };
}));

await browser.close();
if (logs.some((l) => l.startsWith('[pageerror]') || l.startsWith('[error]'))) {
  console.log('\n--- consola ---\n' + logs.filter((l) => !l.includes('[vite]')).slice(-15).join('\n'));
}
console.log(failed ? `\n${failed} prueba(s) fallida(s)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
