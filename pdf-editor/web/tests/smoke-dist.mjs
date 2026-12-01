// Prueba de humo del paquete de producción (web/dist), servido como en Android:
// abrir, editar texto, OCR y guardar. Lo exportado se verifica con Poppler.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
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
