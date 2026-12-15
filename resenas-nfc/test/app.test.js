'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createApp, createBatch } = require('../src/server');
const { renderSticker } = require('../src/artwork');

const MOBILE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';

async function setup() {
  const db = openDb(':memory:');
  const config = { port: 0, publicUrl: 'http://localhost', dbFile: ':memory:', secret: 'test-secret', adminEmails: [], placesKey: '', brand: 'Test', trustProxy: false, secureCookies: false };
  const app = createApp({ db, config });
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const jar = {};
  const req = async (path, { method = 'GET', form, ua = MOBILE, as, headers = {} } = {}) => {
    const h = { 'user-agent': ua, 'accept-language': 'de-DE,de;q=0.9', ...headers };
    if (as && jar[as]) h.cookie = jar[as];
    let body;
    if (form) { body = new URLSearchParams(form).toString(); h['content-type'] = 'application/x-www-form-urlencoded'; }
    const r = await fetch(base + path, { method, headers: h, body, redirect: 'manual' });
    const sc = r.headers.get('set-cookie');
    if (as && sc) jar[as] = sc.split(';')[0];
    return { status: r.status, location: r.headers.get('location'), headers: r.headers, text: await r.text() };
  };
  return { db, server, req };
}

test('flujo completo: fábrica → activación → escaneo → analíticas', async (t) => {
  const { db, server, req } = await setup();
  t.after(() => { server.closeAllConnections(); server.close(); });

  // El primer usuario es admin (dueño de la plataforma)
  let r = await req('/registro', { method: 'POST', form: { email: 'admin@x.com', password: 'password1' }, as: 'admin' });
  assert.strictEqual(r.status, 303);
  r = await req('/admin/lotes', { method: 'POST', form: { size: '3', product: 'card' }, as: 'admin' });
  assert.strictEqual(r.status, 303);
  const batchId = r.location.split('/').pop();
  r = await req(`/admin/lotes/${batchId}.csv`, { as: 'admin' });
  assert.strictEqual(r.status, 200);
  assert.match(r.text, /codigo,pin,url_nfc/);
  const [code, pin] = r.text.split('\n')[1].split(',');
  assert.match(code, /^[2-9A-Z]{7}$/);

  // Pegatina sin activar → activación
  r = await req(`/t/${code}?s=q`);
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.location, `/activar/${code}`);

  // Cliente nuevo se registra desde la pegatina
  r = await req('/registro', { method: 'POST', form: { email: 'bar@x.com', password: 'password2', next: `/activar/${code}` }, as: 'bar' });
  assert.strictEqual(r.location, `/activar/${code}`);
  r = await req('/admin', { as: 'bar' });
  assert.strictEqual(r.status, 404, 'el cliente no es admin');

  // PIN incorrecto
  r = await req(`/activar/${code}`, { method: 'POST', form: { pin: '000000' === pin ? '111111' : '000000', business_id: 'new', business_name: 'Bar' }, as: 'bar' });
  assert.strictEqual(r.status, 400);
  // PIN correcto
  r = await req(`/activar/${code}`, { method: 'POST', form: { pin, business_id: 'new', business_name: 'Bar La Plaza', label: 'Barra' }, as: 'bar' });
  assert.strictEqual(r.status, 303);
  const bizId = r.location.match(/\/panel\/n\/(\d+)/)[1];

  // Otro usuario no puede robarla
  await req('/registro', { method: 'POST', form: { email: 'malo@x.com', password: 'password3' }, as: 'malo' });
  r = await req(`/activar/${code}`, { method: 'POST', form: { pin, business_id: 'new', business_name: 'X' }, as: 'malo' });
  assert.strictEqual(r.status, 409);
  r = await req(`/panel/n/${bizId}`, { as: 'malo' });
  assert.strictEqual(r.status, 404);

  // Sin enlace de reseña aún → mini-web (en alemán por Accept-Language)
  r = await req(`/t/${code}?s=n`);
  assert.strictEqual(r.status, 200);
  assert.match(r.text, /Bar La Plaza/);

  // Rechaza URLs peligrosas
  r = await req(`/panel/n/${bizId}/ajustes`, { method: 'POST', form: { name: 'Bar La Plaza', review_input: 'javascript:alert(1)' }, as: 'bar' });
  assert.strictEqual(r.status, 400);

  // Configura el Place ID → enlace de reseña
  r = await req(`/panel/n/${bizId}/ajustes`, { method: 'POST', form: { name: 'Bar La Plaza', review_input: 'ChIJN1t_tDeuEmsRUsoyG83frY4', accent: '#00aa00', timezone: 'Europe/Madrid', feedback_enabled: '1' }, as: 'bar' });
  assert.strictEqual(r.status, 303);

  // Escaneo NFC → redirección directa, sin caché
  r = await req(`/t/${code.toLowerCase()}?s=n`);
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.location, 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4');
  assert.match(r.headers.get('cache-control'), /no-store/);
  await req(`/t/${code}?s=q`, { ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' });
  // Un bot (previsualización de WhatsApp) no cuenta
  await req(`/t/${code}?s=q`, { ua: 'WhatsApp/2.23' });

  // Cambio a mini-web con botón extra
  await req(`/panel/n/${bizId}/links`, { method: 'POST', form: { label: 'Carta', url: 'example.com/carta' }, as: 'bar' });
  r = await req(`/panel/t/${code}`, { method: 'POST', form: { mode: 'landing', label: 'Barra', active: '1', business_id: bizId }, as: 'bar' });
  assert.strictEqual(r.status, 303);
  r = await req(`/t/${code}?s=n`);
  assert.strictEqual(r.status, 200);
  assert.match(r.text, /Bewerten Sie uns auf Google/);
  assert.match(r.text, /Carta/);
  r = await req(`/go/${code}/review`);
  assert.strictEqual(r.status, 302);
  assert.match(r.location, /writereview/);

  // Buzón privado (visible para todos, junto al botón de Google)
  r = await req(`/f/${code}`, { method: 'POST', form: { message: '<script>x</script> tardaron', contact: '' } });
  assert.strictEqual(r.status, 303);
  r = await req(`/panel/n/${bizId}`, { as: 'bar' });
  assert.strictEqual(r.status, 200);
  assert.match(r.text, /&lt;script&gt;x&lt;\/script&gt; tardaron/);
  assert.doesNotMatch(r.text, /<script>x<\/script>/);

  const scans = db.prepare('SELECT source, os FROM scans WHERE code = ? ORDER BY id').all(code);
  assert.deepStrictEqual(scans.map((s) => s.source), ['nfc', 'nfc', 'qr', 'nfc']);
  assert.strictEqual(scans[2].os, 'Android');
  assert.strictEqual(db.prepare("SELECT COUNT(*) n FROM clicks WHERE kind='review'").get().n, 1);

  // Pausar pegatina
  await req(`/panel/t/${code}`, { method: 'POST', form: { mode: 'review', label: 'Barra' }, as: 'bar' });
  r = await req(`/t/${code}?s=n`);
  assert.strictEqual(r.status, 410);

  // Exportación CSV y QR
  r = await req(`/panel/n/${bizId}/export.csv`, { as: 'bar' });
  assert.match(r.text, /fecha,codigo,etiqueta/);
  r = await req(`/panel/t/${code}/qr.svg`, { as: 'bar' });
  assert.match(r.text, /^<svg/);

  // Cerrar sesión invalida el token
  await req('/logout', { method: 'POST', as: 'bar' });
  r = await req('/panel', { as: 'bar' });
  assert.strictEqual(r.status, 302);
});

test('CSRF: POST desde otro origen se rechaza', async (t) => {
  const { server, req } = await setup();
  t.after(() => { server.closeAllConnections(); server.close(); });
  const r = await req('/registro', { method: 'POST', form: { email: 'a@b.com', password: 'password1' }, headers: { origin: 'https://evil.example' } });
  assert.strictEqual(r.status, 403);
});

test('lotes generan códigos únicos y arte de impresión válido', () => {
  const db = openDb(':memory:');
  createBatch(db, { size: 500 });
  assert.strictEqual(db.prepare('SELECT COUNT(DISTINCT code) n FROM tags').get().n, 500);
  for (const shape of ['card', 'plate', 'round']) {
    const svg = renderSticker({ shape, qrUrl: 'https://x.es/t/ABCDEFG?s=q', code: 'ABCDEFG', brand: 'T' });
    assert.match(svg, /^<svg[^>]+mm"/);
  }
});
