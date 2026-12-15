'use strict';
// Uso: npm run batch -- 500 card "Pedido imprenta enero"
// Genera un lote de códigos y escribe CSV (para la imprenta y el grabado NFC) + SVGs de impresión.
const fs = require('fs');
const path = require('path');
const { openDb } = require('../src/db');
const { createBatch, loadConfig } = require('../src/server');
const { renderSticker, SHAPES } = require('../src/artwork');

const [size = '100', product = 'card', note = ''] = process.argv.slice(2);
if (!SHAPES[product]) { console.error(`Formato inválido. Usa: ${Object.keys(SHAPES).join(', ')}`); process.exit(1); }
const config = loadConfig();
const db = openDb(config.dbFile);
const id = createBatch(db, { size: Math.min(50000, Number(size)), product, note });
const tags = db.prepare('SELECT code, pin FROM tags WHERE batch_id = ?').all(id);
const out = path.join(__dirname, '..', 'data', `lote-${id}`);
fs.mkdirSync(path.join(out, 'svg'), { recursive: true });
const lines = ['codigo,pin,url_nfc,url_qr,formato'];
for (const t of tags) {
  const nfc = `${config.publicUrl}/t/${t.code}?s=n`;
  const qr = `${config.publicUrl}/t/${t.code}?s=q`;
  lines.push([t.code, t.pin, nfc, qr, product].join(','));
  fs.writeFileSync(path.join(out, 'svg', `${t.code}.svg`), renderSticker({ shape: product, qrUrl: qr, code: t.code, brand: config.brand }));
}
fs.writeFileSync(path.join(out, 'lote.csv'), lines.join('\n'));
console.log(`Lote #${id}: ${tags.length} códigos → ${out}`);
