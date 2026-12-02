// Prueba de humo del paquete de producción (web/dist), servido como en Android:
// abrir, editar texto, OCR y guardar. Lo exportado se verifica con Poppler.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { serveDist } from './serve-dist.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const out = join(dirname(fileURLToPath(import.meta.url)), 'out');
const server = await serveDist(4174);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'es-ES', acceptDownloads: true, colorScheme: process.env.SCHEME || 'light' });
const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()}`));
page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
// La app no debe hacer ninguna petición fuera de su propio origen.
page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:4174|blob:|data:)/.test(r.url())) problems.push(`petición externa: ${r.url()}`); });

const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const save = async (name) => {
  await page.locator('.topbar .icon-btn[aria-label="Más opciones"]').tap();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.action-item', { hasText: 'Guardar PDF' }).tap()]);
  const path = join(out, name);
  await download.saveAs(path);
  return execFileSync('pdftotext', ['-layout', path, '-']).toString();
};
const tapPage = async (x, y) => {
  const p = await page.evaluate(([px, py]) => { const v = window.pliego.editor.viewer; const r = v.toClientRect(v.order[0], { x: px, y: py, w: 0, h: 0 }); return { x: r.left, y: r.top }; }, [x, y]);
  await page.touchscreen.tap(p.x, p.y);
};

/**
 * Simula la carcasa Android (window.PliegoNative) para recorrer, con el
 * paquete de producción, lo que en el teléfono hace el sistema: elegir un
 * certificado instalado, firmar con su clave y recibir el archivo por trozos.
 */
async function signWithSimulatedAndroid() {
  const certDir = join(out, 'certs');
  const pemToB64 = (file) => readFileSync(join(certDir, file), 'utf8').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const mock = {
    chain: [pemToB64('usuario.pem'), pemToB64('ac.pem')],
    pk8: readFileSync(join(certDir, 'usuario.pk8')).toString('base64'),
  };
  const ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'es-ES' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`android simulado · pageerror: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') problems.push(`android simulado · ${m.text()}`); });
  await p.addInitScript((data) => {
    const emit = (event) => setTimeout(() => window.__pliegoNative(JSON.stringify(event)), 15);
    const bytesOf = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const calls = { chunks: 0, signs: 0, exports: [] };
    const open = new Map();
    window.__android = calls;
    window.PliegoNative = {
      takePendingOpen: () => '[]',
      setTheme() {}, copyText() {}, shareText() {},
      appVersion: () => 'simulada',
      beginExport(name, mime) {
        const id = `e${open.size + 1}`;
        open.set(id, { name, mime, parts: [] });
        return id;
      },
      appendExport(id, base64) {
        calls.chunks++;
        open.get(id).parts.push(base64);
        return true;
      },
      finishExport(id, action) {
        const file = open.get(id);
        calls.exports.push({ name: file.name, action, parts: file.parts });
        emit({ type: 'exportDone', action, ok: true, name: file.name });
        return true;
      },
      chooseCertificate() {
        emit({ type: 'certChosen', ok: true, alias: 'Certificado FNMT de prueba', chain: data.chain });
      },
      signWithCertificate(id, alias, base64) {
        calls.signs++;
        (async () => {
          const key = await crypto.subtle.importKey('pkcs8', bytesOf(data.pk8), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
          const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, bytesOf(base64)));
          let bin = '';
          for (const b of sig) bin += String.fromCharCode(b);
          emit({ type: 'signed', id, ok: true, signature: btoa(bin) });
        })();
      },
    };
  }, mock);
  await p.goto('http://127.0.0.1:4174/');
  await p.waitForSelector('.hero-btn');
  // Un PDF grande (imagen con ruido) para que la entrega se haga en varios trozos.
  const jpg = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 1500; c.height = 2100;
    const g = c.getContext('2d');
    const img = g.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = v; img.data[i + 1] = 255 - v; img.data[i + 2] = (v * 7) % 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(bin);
  });
  writeFileSync(join(out, 'ruido.jpg'), Buffer.from(jpg, 'base64'));
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.quick button').nth(1).tap()]);
  await chooser.setFiles(join(out, 'ruido.jpg'));
  await p.waitForSelector('.page.rendered');
  await p.locator('.tool[data-tool="sign"]').tap();
  await p.locator('.action-item', { hasText: 'Firma digital con certificado' }).tap();
  await p.locator('.action-item', { hasText: 'Certificado instalado en el teléfono' }).tap();
  await p.waitForSelector('.cert-card');
  const card = await p.locator('.cert-card').innerText();
  assert(/ESPAÑOL ESPAÑOL JUAN - 00000000T/.test(card) && /FNMT/.test(card), `certificado del sistema mal leído: ${card}`);
  await p.locator('.sheet .btn.primary.wide').tap();
  await p.waitForSelector('.obj-sigfield');
  await p.screenshot({ path: join(out, 'dist-android-sello.png') });
  await p.locator('.sign-go').tap();
  await p.waitForSelector('.signed-sheet', { timeout: 60000 });
  await p.locator('.signed-sheet .btn.primary').tap();
  await p.waitForFunction(() => window.__android.exports.length === 1);
  const result = await p.evaluate(() => window.__android);
  const file = result.exports[0];
  const bytes = Buffer.concat(file.parts.map((part) => Buffer.from(part, 'base64')));
  const path = join(out, 'dist-android-firmado.pdf');
  writeFileSync(path, bytes);
  const report = execFileSync('pdfsig', ['-nocert', path]).toString();
  assert(/Signature is Valid/.test(report) && /Total document signed/.test(report), `firma no válida:\n${report}`);
  assert(/ESPAÑOL ESPAÑOL JUAN - 00000000T/.test(report), report);
  assert(result.signs === 1, `firmas pedidas al sistema: ${result.signs}`);
  assert(file.action === 'save' && /-firmado\.pdf$/.test(file.name), JSON.stringify({ name: file.name, action: file.action }));
  assert(result.chunks >= 2, `la entrega debería ir en varios trozos (${result.chunks}, ${bytes.length} bytes)`);
  await ctx.close();
  console.log(`✓ dist: firma con certificado del sistema (Android simulado), ${Math.round(bytes.length / 1024)} KB en ${result.chunks} trozos`);
}

try {
  await page.goto('http://127.0.0.1:4174/');
  await page.waitForSelector('.hero-btn');
  let [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.hero-btn').tap()]);
  await chooser.setFiles(join(out, 'presupuesto.pdf'));
  await page.waitForSelector('.page.rendered');
  await page.locator('.tool[data-tool="edit"]').tap();
  await page.waitForSelector('.line-hint');
  await tapPage(120, 841.89 - 700 - 3);
  await page.waitForSelector('.obj-text.editing');
  for (let i = 0; i < 'Juan Garcia Lopez'.length; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('Lucía Ortega');
  await page.locator('.ctx-btn.primary').tap();
  await page.locator('.tool[data-tool="edit"]').tap();
  await page.screenshot({ path: join(out, `dist-editor-${process.env.SCHEME || 'light'}.png`) });
  let text = await save('dist-editado.pdf');
  assert(/Cliente: Lucía Ortega/.test(text), `edición no encontrada:\n${text.slice(0, 400)}`);
  assert(text.split('Juan Garcia Lopez').length === 3, 'el texto original debería quedar solo en las otras 2 páginas');
  console.log('✓ dist: abrir + editar texto + guardar');

  await page.locator('.topbar .icon-btn[aria-label="Atrás"]').tap();
  await page.waitForSelector('.home .recent');
  await page.screenshot({ path: join(out, `dist-inicio-${process.env.SCHEME || 'light'}.png`) });
  [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.quick button').nth(1).tap()]);
  await chooser.setFiles(join(out, 'escaneo.jpg'));
  await page.waitForSelector('.page.rendered');
  await page.locator('.tool[data-tool="ocr"]').tap();
  await page.locator('.sheet .btn.primary.wide').tap();
  await page.waitForSelector('.sheet .row .btn.primary', { timeout: 120000 });
  await page.locator('.sheet-head .icon-btn').tap();
  await page.waitForTimeout(300);
  text = await save('dist-ocr.pdf');
  assert(/Comunidad de vecinos Sol 8/.test(text) && /cuentas anuales y derrama/.test(text), `OCR no encontrado:\n${text}`);
  console.log('✓ dist: imagen → PDF + OCR sin conexión + PDF buscable');
  await signWithSimulatedAndroid();
  assert(problems.length === 0, `problemas:\n${problems.join('\n')}`);
  console.log('✓ dist: sin errores de consola ni peticiones externas');
} catch (err) {
  console.log(`✗ ${err.message}`);
  if (problems.length) console.log(problems.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
