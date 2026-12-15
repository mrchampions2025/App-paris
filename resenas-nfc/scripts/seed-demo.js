'use strict';
// Crea datos de demostración: admin demo@demo.com / demodemo, un negocio y 60 días de escaneos.
const { openDb } = require('../src/db');
const { createBatch, loadConfig } = require('../src/server');
const { hashPassword } = require('../src/auth');
const { reviewUrl } = require('../src/places');

const config = loadConfig();
const db = openDb(config.dbFile);
const now = Date.now();
let u = db.prepare('SELECT * FROM users WHERE email = ?').get('demo@demo.com');
if (!u) {
  db.prepare('INSERT INTO users (email, name, pass_hash, is_admin, created_at) VALUES (?,?,?,1,?)').run('demo@demo.com', 'Demo', hashPassword('demodemo'), now);
  u = db.prepare('SELECT * FROM users WHERE email = ?').get('demo@demo.com');
}
const bizId = Number(db.prepare("INSERT INTO businesses (user_id, name, google_place_id, review_url, accent, baseline_reviews, created_at) VALUES (?, 'Bar La Plaza (demo)', 'ChIJN1t_tDeuEmsRUsoyG83frY4', ?, '#0b8043', 120, ?)")
  .run(u.id, reviewUrl('ChIJN1t_tDeuEmsRUsoyG83frY4'), now).lastInsertRowid);
const batch = createBatch(db, { size: 6, product: 'card', note: 'Demo' });
const tagRows = db.prepare('SELECT code, pin FROM tags WHERE batch_id = ?').all(batch);
const tags = tagRows.map((t) => t.code);
const labels = ['Barra', 'Mesa 4', 'Terraza', 'Camarero Juan'];
tags.slice(0, 4).forEach((c, i) => db.prepare("UPDATE tags SET user_id=?, business_id=?, label=?, mode=?, claimed_at=? WHERE code=?")
  .run(u.id, bizId, labels[i], i === 2 ? 'landing' : 'review', now - 60 * 864e5, c));
db.prepare("INSERT INTO links (business_id,label,url,position) VALUES (?,?,?,1),(?,?,?,2)").run(bizId, 'Ver la carta', 'https://example.com/carta', bizId, 'Instagram', 'https://instagram.com/');
const ins = db.prepare('INSERT INTO scans (code,business_id,ts,source,device,os,browser,lang,country,visitor) VALUES (?,?,?,?,?,?,?,?,?,?)');
const pick = (a, w) => { let r = Math.random() * w.reduce((x, y) => x + y); for (let i = 0; i < a.length; i++) { if ((r -= w[i]) < 0) return a[i]; } return a[0]; };
db.exec('BEGIN');
for (let d = 60; d >= 0; d--) {
  const n = 4 + Math.round(Math.random() * 10) + (new Date(now - d * 864e5).getDay() >= 5 ? 8 : 0);
  for (let i = 0; i < n; i++) {
    const hour = pick([9, 11, 13, 14, 15, 20, 21, 22], [1, 1, 3, 4, 2, 3, 4, 2]);
    const ts = now - d * 864e5 - ((now / 36e5) % 24 - hour) * 36e5 + Math.random() * 36e5;
    if (ts > now) continue;
    const os = pick(['iOS', 'Android'], [55, 45]);
    ins.run(pick(tags.slice(0, 4), [4, 2, 2, 3]), bizId, Math.floor(ts), pick(['nfc', 'qr', 'poster'], [62, 30, 8]), 'mobile', os, os === 'iOS' ? 'Safari' : 'Chrome',
      pick(['es', 'en', 'de', 'fr'], [70, 15, 8, 7]), null, Math.random().toString(16).slice(2, 10));
  }
}
db.exec('COMMIT');
db.prepare('INSERT INTO feedback (business_id, code, message, contact, lang, ts) VALUES (?,?,?,?,?,?)').run(bizId, tags[2], 'La terraza estaba genial pero tardaron un poco en traer la cuenta.', null, 'es', now - 2 * 864e5);
console.log(`Demo lista. Entra con demo@demo.com / demodemo. Pegatinas libres para probar la activación: ${tagRows.slice(4).map((t) => `${config.publicUrl}/t/${t.code} (PIN ${t.pin})`).join(' , ')}`);
