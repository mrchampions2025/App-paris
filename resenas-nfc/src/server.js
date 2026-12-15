'use strict';
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { openDb } = require('./db');
const auth = require('./auth');
const { parseUA } = require('./ua');
const { computeStats } = require('./stats');
const places = require('./places');
const { renderSticker, qrSvg, SHAPES } = require('./artwork');
const { t, pickLang } = require('./i18n');
const { randomCode, randomPin, normCode, safeUrl, safeColor, validTimezone } = require('./util');
const V = require('./views');

function loadConfig(env = process.env) {
  const port = Number(env.PORT) || 3000;
  return {
    port,
    publicUrl: (env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/$/, ''),
    dbFile: env.DB_FILE || path.join(__dirname, '..', 'data', 'app.db'),
    secret: env.SESSION_SECRET || null,
    adminEmails: (env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
    placesKey: env.GOOGLE_PLACES_API_KEY || '',
    brand: env.BRAND_NAME || 'Reseñalo',
    trustProxy: env.TRUST_PROXY === '1',
    secureCookies: (env.PUBLIC_URL || '').startsWith('https://'),
  };
}

function ensureSecret(config) {
  if (config.secret) return config.secret;
  if (config.dbFile === ':memory:') return crypto.randomBytes(32).toString('hex');
  const f = path.join(path.dirname(config.dbFile), '.session-secret');
  if (!fs.existsSync(f)) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  return fs.readFileSync(f, 'utf8').trim();
}

function createApp({ db, config }) {
  config.secret = ensureSecret(config);
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  const urls = (code) => ({
    nfc: `${config.publicUrl}/t/${code}?s=n`,
    qr: `${config.publicUrl}/t/${code}?s=q`,
    poster: `${config.publicUrl}/t/${code}?s=p`,
  });
  const page = (res, body, status = 200) => res.status(status).type('html').send(String(body));
  const msg = (req, res, title, text, status = 200, link) =>
    page(res, V.messagePage({ title, msg: text, brand: config.brand, user: req.user, link }), status);

  const loginLimit = auth.rateLimiter(10, 15 * 60e3);
  const pinLimit = auth.rateLimiter(6, 15 * 60e3);
  const fbLimit = auth.rateLimiter(5, 60 * 60e3);

  // ---- SQL ----
  const q = {
    userById: db.prepare('SELECT * FROM users WHERE id = ?'),
    userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    countUsers: db.prepare('SELECT COUNT(*) AS n FROM users'),
    insertUser: db.prepare('INSERT INTO users (email, name, pass_hash, is_admin, created_at) VALUES (?, ?, ?, ?, ?)'),
    bumpSess: db.prepare('UPDATE users SET sess_ver = sess_ver + 1 WHERE id = ?'),
    tag: db.prepare('SELECT * FROM tags WHERE code = ?'),
    biz: db.prepare('SELECT * FROM businesses WHERE id = ?'),
    bizByUser: db.prepare('SELECT * FROM businesses WHERE user_id = ? ORDER BY name'),
    insertBiz: db.prepare('INSERT INTO businesses (user_id, name, created_at) VALUES (?, ?, ?)'),
    tagsByBiz: db.prepare('SELECT * FROM tags WHERE business_id = ? ORDER BY claimed_at'),
    links: db.prepare('SELECT * FROM links WHERE business_id = ? ORDER BY position, id'),
    link: db.prepare('SELECT * FROM links WHERE id = ? AND business_id = ?'),
    insertScan: db.prepare('INSERT INTO scans (code, business_id, ts, source, device, os, browser, lang, country, visitor) VALUES (?,?,?,?,?,?,?,?,?,?)'),
    insertClick: db.prepare('INSERT INTO clicks (code, business_id, kind, ts) VALUES (?,?,?,?)'),
    insertFeedback: db.prepare('INSERT INTO feedback (business_id, code, message, contact, lang, ts) VALUES (?,?,?,?,?,?)'),
  };

  // ---- Middleware ----
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use('/static', express.static(path.join(__dirname, '..', 'public'), { maxAge: '1d' }));
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('X-Frame-Options', 'DENY');
    const sess = auth.readSession(config.secret, auth.parseCookies(req.headers.cookie).sid);
    if (sess) {
      const u = q.userById.get(sess.uid);
      if (u && u.sess_ver === sess.ver) req.user = u;
    }
    // Defensa CSRF adicional a SameSite=Lax: rechaza POST desde otro origen.
    if (req.method === 'POST') {
      const origin = req.get('origin');
      if (origin && origin !== new URL(config.publicUrl).origin && origin !== `${req.protocol}://${req.get('host')}`) {
        return res.status(403).send('Origen no permitido');
      }
    }
    next();
  });

  const requireUser = (req, res, next) =>
    req.user ? next() : res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  const requireAdmin = (req, res, next) =>
    req.user && req.user.is_admin ? next() : res.status(404).type('html').send('No encontrado');

  function setSession(res, user) {
    res.set('Set-Cookie', `sid=${auth.makeSession(config.secret, user)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 86400}${config.secureCookies ? '; Secure' : ''}`);
  }
  const safeNext = (n) => (typeof n === 'string' && /^\/[^/\\]/.test(n) ? n : '/panel');

  function ownBiz(req, id) {
    const b = q.biz.get(Number(id));
    if (!b || (b.user_id !== req.user.id && !req.user.is_admin)) return null;
    return b;
  }
  function ownTag(req, code) {
    const tg = q.tag.get(normCode(code));
    if (!tg || !tg.business_id) return null;
    if (tg.user_id !== req.user.id && !req.user.is_admin) return null;
    return tg;
  }
  const daysParam = (req) => ([7, 30, 90, 365].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30);

  // ---- Público ----
  app.get('/', (req, res) => page(res, V.homePage({ brand: config.brand, user: req.user })));
  app.get('/healthz', (req, res) => res.json({ ok: true }));

  app.get('/registro', (req, res) => page(res, V.authPage({ mode: 'registro', next: req.query.next, brand: config.brand })));
  app.post('/registro', (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const name = String(req.body.name || '').trim().slice(0, 80);
    const fail = (error) => page(res, V.authPage({ mode: 'registro', error, email, next: req.body.next, brand: config.brand }), 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Email no válido.');
    if (password.length < 8) return fail('La contraseña debe tener al menos 8 caracteres.');
    if (q.userByEmail.get(email)) return fail('Ya existe una cuenta con ese email. Entra con tu contraseña.');
    const isAdmin = q.countUsers.get().n === 0 || config.adminEmails.includes(email) ? 1 : 0;
    const r = q.insertUser.run(email, name, auth.hashPassword(password), isAdmin, Date.now());
    setSession(res, q.userById.get(Number(r.lastInsertRowid)));
    res.redirect(303, safeNext(req.body.next));
  });

  app.get('/login', (req, res) => page(res, V.authPage({ mode: 'login', next: req.query.next, brand: config.brand })));
  app.post('/login', (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!loginLimit(`${req.ip}:${email}`)) return page(res, V.authPage({ mode: 'login', error: 'Demasiados intentos. Espera unos minutos.', email, brand: config.brand }), 429);
    const u = q.userByEmail.get(email);
    if (!u || !auth.verifyPassword(req.body.password, u.pass_hash)) {
      return page(res, V.authPage({ mode: 'login', error: 'Email o contraseña incorrectos.', email, next: req.body.next, brand: config.brand }), 401);
    }
    setSession(res, u);
    res.redirect(303, safeNext(req.body.next));
  });
  app.post('/logout', (req, res) => {
    if (req.user) q.bumpSess.run(req.user.id);
    res.set('Set-Cookie', 'sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    res.redirect(303, '/');
  });

  // ---- Escaneo: el corazón del negocio ----
  function logScan(req, tag) {
    const ua = req.get('user-agent') || '';
    const info = parseUA(ua);
    if (info.bot) return; // previsualizaciones de WhatsApp, crawlers, etc. no cuentan
    const source = { n: 'nfc', q: 'qr', p: 'poster' }[req.query.s] || 'link';
    const now = Date.now();
    const day = new Date(now).toISOString().slice(0, 10);
    // Hash anónimo que rota cada día: cuenta visitantes únicos sin guardar IPs (RGPD-friendly).
    const daySalt = crypto.createHmac('sha256', config.secret).update(day).digest();
    const visitor = crypto.createHmac('sha256', daySalt).update(`${req.ip}|${ua}`).digest('hex').slice(0, 16);
    const country = (req.get('cf-ipcountry') || req.get('x-vercel-ip-country') || req.get('x-country-code') || '').slice(0, 2).toUpperCase() || null;
    const lang = (req.get('accept-language') || '').slice(0, 2).toLowerCase() || null;
    q.insertScan.run(tag.code, tag.business_id, now, source, info.device, info.os, info.browser, lang, country, visitor);
  }

  function destination(tag, biz) {
    if (tag.mode === 'url' && tag.target_url) return tag.target_url;
    if (tag.mode === 'review' && biz.review_url) return biz.review_url;
    return null; // mini-web
  }

  app.get('/t/:code', (req, res) => {
    res.set('Cache-Control', 'no-store'); // 302 sin caché: el destino puede cambiar en cualquier momento
    const code = normCode(req.params.code);
    const tag = q.tag.get(code);
    if (!tag) return msg(req, res, 'Código no encontrado', 'Esta pegatina no existe. Revisa el código o contacta con soporte.', 404);
    if (!tag.business_id) return res.redirect(302, `/activar/${code}`);
    const L = t(pickLang(req.get('accept-language')));
    if (!tag.active) return msg(req, res, '⏸', L.paused, 410);
    const biz = q.biz.get(tag.business_id);
    const afterFeedback = req.query.ok === '1'; // vuelta tras enviar el buzón: ni cuenta ni redirige
    if (!afterFeedback) {
      logScan(req, tag);
      const dest = destination(tag, biz);
      if (dest) return res.redirect(302, dest);
    }
    const lang = pickLang(req.get('accept-language'));
    page(res, V.landing({ biz, tag, links: q.links.all(biz.id), L: t(lang), lang, sent: afterFeedback }));
  });

  app.get('/go/:code/:target', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const tag = q.tag.get(normCode(req.params.code));
    if (!tag || !tag.business_id || !tag.active) return res.redirect(302, '/');
    const biz = q.biz.get(tag.business_id);
    let url; let kind;
    if (req.params.target === 'review') { url = biz.review_url; kind = 'review'; } else {
      const l = q.link.get(Number(req.params.target), biz.id);
      if (l) { url = l.url; kind = `link:${l.id}`; }
    }
    if (!url) return res.redirect(302, `/t/${tag.code}`);
    if (!parseUA(req.get('user-agent')).bot) q.insertClick.run(tag.code, biz.id, kind, Date.now());
    res.redirect(302, url);
  });

  app.post('/f/:code', (req, res) => {
    const tag = q.tag.get(normCode(req.params.code));
    if (!tag || !tag.business_id) return res.redirect(303, '/');
    const message = String(req.body.message || '').trim().slice(0, 2000);
    if (req.body.website || !message) return res.redirect(303, `/t/${tag.code}?ok=1`); // honeypot anti-spam
    if (!fbLimit(req.ip)) return res.redirect(303, `/t/${tag.code}?ok=1`);
    const contact = String(req.body.contact || '').trim().slice(0, 200) || null;
    const lang = String(req.body.lang || '').slice(0, 2) || null;
    q.insertFeedback.run(tag.business_id, tag.code, message, contact, lang, Date.now());
    const biz = q.biz.get(tag.business_id);
    if (biz.notify_webhook) {
      fetch(biz.notify_webhook, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: `Nuevo mensaje privado en ${biz.name} (${tag.label || tag.code}): ${message}${contact ? ` — contacto: ${contact}` : ''}`, business: biz.name, tag: tag.code, message, contact }),
        signal: AbortSignal.timeout(5000),
      }).catch(() => {});
    }
    res.redirect(303, `/t/${tag.code}?ok=1`);
  });

  // ---- Activación (escanear → registrarse → buscar negocio) ----
  app.get('/activar/:code', (req, res) => {
    const tag = q.tag.get(normCode(req.params.code));
    if (!tag) return msg(req, res, 'Código no encontrado', 'Esta pegatina no existe.', 404);
    if (tag.business_id) return res.redirect(302, `/t/${tag.code}`);
    if (!req.user) {
      return page(res, V.authPage({ mode: 'registro', next: `/activar/${tag.code}`, brand: config.brand,
        intro: `¡Bienvenido! Crea tu cuenta gratis para activar la pegatina ${tag.code}. Si ya tienes cuenta, entra abajo.` }));
    }
    page(res, V.activatePage({ tag, user: req.user, businesses: q.bizByUser.all(req.user.id), brand: config.brand }));
  });

  app.post('/activar/:code', requireUser, (req, res) => {
    const tag = q.tag.get(normCode(req.params.code));
    if (!tag) return msg(req, res, 'Código no encontrado', 'Esta pegatina no existe.', 404);
    if (tag.business_id) return msg(req, res, 'Ya activada', 'Esta pegatina ya está vinculada a un negocio. Si es tuya y no la ves en tu panel, contacta con soporte.', 409);
    const businesses = q.bizByUser.all(req.user.id);
    const fail = (error, status = 400) => page(res, V.activatePage({ tag, user: req.user, businesses, error, brand: config.brand }), status);
    if (!pinLimit(`${req.ip}:${tag.code}`)) return fail('Demasiados intentos. Espera 15 minutos.', 429);
    const pin = String(req.body.pin || '').trim();
    if (pin.length !== tag.pin.length || !crypto.timingSafeEqual(Buffer.from(pin), Buffer.from(tag.pin))) return fail('PIN incorrecto.');

    let bizId;
    if (req.body.business_id && req.body.business_id !== 'new') {
      const b = ownBiz(req, req.body.business_id);
      if (!b) return fail('Negocio no válido.');
      bizId = b.id;
    } else {
      const name = String(req.body.business_name || '').trim().slice(0, 120);
      if (!name) return fail('Escribe el nombre de tu negocio.');
      bizId = Number(q.insertBiz.run(req.user.id, name, Date.now()).lastInsertRowid);
    }
    const label = String(req.body.label || '').trim().slice(0, 60) || null;
    const r = db.prepare('UPDATE tags SET user_id = ?, business_id = ?, label = ?, mode = ?, claimed_at = ? WHERE code = ? AND business_id IS NULL')
      .run(req.user.id, bizId, label, 'review', Date.now(), tag.code);
    if (!r.changes) return fail('Esta pegatina acaba de ser activada por otra cuenta.', 409);
    const biz = q.biz.get(bizId);
    res.redirect(303, biz.review_url ? `/panel/t/${tag.code}?ok=1` : `/panel/n/${bizId}/ajustes?nuevo=1`);
  });

  // ---- Panel del cliente ----
  app.get('/panel', requireUser, (req, res) => {
    const since = Date.now() - 30 * 864e5;
    const businesses = q.bizByUser.all(req.user.id).map((b) => ({
      ...b,
      tags: db.prepare('SELECT COUNT(*) AS n FROM tags WHERE business_id = ?').get(b.id).n,
      scans30: db.prepare('SELECT COUNT(*) AS n FROM scans WHERE business_id = ? AND ts >= ?').get(b.id, since).n,
    }));
    page(res, V.panelHome({ user: req.user, businesses, brand: config.brand }));
  });

  function readBizForm(body, existing) {
    const out = {
      name: String(body.name || '').trim().slice(0, 120),
      accent: safeColor(body.accent, existing ? existing.accent : '#1a73e8'),
      timezone: validTimezone(String(body.timezone || '')) ? String(body.timezone) : 'Europe/Madrid',
      logo_url: body.logo_url ? safeUrl(body.logo_url) : null,
      feedback_enabled: body.feedback_enabled ? 1 : 0,
      notify_webhook: body.notify_webhook ? safeUrl(body.notify_webhook) : null,
      baseline_reviews: body.baseline_reviews === '' || body.baseline_reviews == null ? null : Math.max(0, parseInt(body.baseline_reviews, 10) || 0),
      google_place_id: null,
      review_url: null,
    };
    const input = String(body.review_input || '').trim();
    if (input) {
      const pid = /^https?:\/\//i.test(input) && !/placeid=/i.test(input) ? null : places.extractPlaceId(input);
      if (pid) { out.google_place_id = pid; out.review_url = places.reviewUrl(pid); } else {
        const u = safeUrl(input);
        if (!u || !/^https:/.test(u)) return { error: 'El enlace de reseña no es válido. Pega un Place ID (ChIJ…) o un enlace https.' };
        out.review_url = u;
      }
    }
    if (!out.name) return { error: 'El nombre es obligatorio.' };
    if (body.logo_url && !out.logo_url) return { error: 'URL del logo no válida.' };
    if (body.notify_webhook && !out.notify_webhook) return { error: 'URL del webhook no válida.' };
    return { data: out };
  }
  const BIZ_FIELDS = ['name', 'accent', 'timezone', 'logo_url', 'feedback_enabled', 'notify_webhook', 'baseline_reviews', 'google_place_id', 'review_url'];
  const updateBiz = db.prepare(`UPDATE businesses SET ${BIZ_FIELDS.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`);

  app.get('/panel/nuevo', requireUser, (req, res) =>
    page(res, V.businessSettings({ isNew: true, placesEnabled: !!config.placesKey, brand: config.brand, user: req.user, links: [] })));
  app.post('/panel/nuevo', requireUser, (req, res) => {
    const { data, error } = readBizForm(req.body);
    if (error) return page(res, V.businessSettings({ isNew: true, error, biz: { ...req.body, accent: '#1a73e8', timezone: 'Europe/Madrid' }, placesEnabled: !!config.placesKey, brand: config.brand, user: req.user, links: [] }), 400);
    const id = Number(q.insertBiz.run(req.user.id, data.name, Date.now()).lastInsertRowid);
    updateBiz.run(...BIZ_FIELDS.map((f) => data[f]), id);
    res.redirect(303, `/panel/n/${id}`);
  });

  app.get('/panel/n/:id', requireUser, async (req, res, next) => { try {
    const biz = ownBiz(req, req.params.id);
    if (!biz) return msg(req, res, 'No encontrado', 'Este negocio no existe o no es tuyo.', 404);
    const days = daysParam(req);
    let live = null;
    if (config.placesKey && biz.google_place_id) {
      try { live = await places.details(config.placesKey, biz.google_place_id); } catch { live = null; }
    }
    page(res, V.businessPage({
      biz, days, live, brand: config.brand, user: req.user,
      tags: q.tagsByBiz.all(biz.id),
      stats: computeStats(db, { businessId: biz.id, days, tz: biz.timezone }),
      feedback: db.prepare('SELECT * FROM feedback WHERE business_id = ? ORDER BY ts DESC LIMIT 50').all(biz.id),
    }));
  } catch (e) { next(e); } });

  app.get('/panel/n/:id/ajustes', requireUser, (req, res) => {
    const biz = ownBiz(req, req.params.id);
    if (!biz) return msg(req, res, 'No encontrado', 'Este negocio no existe o no es tuyo.', 404);
    page(res, V.businessSettings({ biz, links: q.links.all(biz.id), saved: req.query.ok === '1', placesEnabled: !!config.placesKey, brand: config.brand, user: req.user }));
  });
  app.post('/panel/n/:id/ajustes', requireUser, (req, res) => {
    const biz = ownBiz(req, req.params.id);
    if (!biz) return msg(req, res, 'No encontrado', 'Este negocio no existe o no es tuyo.', 404);
    const { data, error } = readBizForm(req.body, biz);
    if (error) return page(res, V.businessSettings({ biz, error, links: q.links.all(biz.id), placesEnabled: !!config.placesKey, brand: config.brand, user: req.user }), 400);
    updateBiz.run(...BIZ_FIELDS.map((f) => data[f]), biz.id);
    res.redirect(303, `/panel/n/${biz.id}/ajustes?ok=1`);
  });
  app.post('/panel/n/:id/borrar', requireUser, (req, res) => {
    const biz = ownBiz(req, req.params.id);
    if (!biz) return msg(req, res, 'No encontrado', 'Este negocio no existe o no es tuyo.', 404);
    // Las pegatinas vuelven a quedar libres (mismo PIN) para poder reactivarse.
    db.prepare("UPDATE tags SET user_id = NULL, business_id = NULL, label = NULL, mode = 'review', target_url = NULL, claimed_at = NULL WHERE business_id = ?").run(biz.id);
    db.prepare('DELETE FROM businesses WHERE id = ?').run(biz.id);
    res.redirect(303, '/panel');
  });

  app.post('/panel/n/:id/links', requireUser, (req, res) => {
    const biz = ownBiz(req, req.params.id);
    if (!biz) return msg(req, res, 'No encontrado', 'Este negocio no existe o no es tuyo.', 404);
    const label = String(req.body.label || '').trim().slice(0, 60);
    const url = safeUrl(req.body.url);
    if (!label || !url) return msg(req, res, 'Enlace no válido', 'Revisa el texto y la URL (debe empezar por https://, tel: o mailto:).', 400, { href: `/panel/n/${biz.id}/ajustes`, text: 'Volver' });
    const pos = db.prepare('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM links WHERE business_id = ?').get(biz.id).p;
    db.prepare('INSERT INTO links (business_id, label, url, position) VALUES (?,?,?,?)').run(biz.id, label, url, pos);
    res.redirect(303, `/panel/n/${biz.id}/ajustes`);
  });
  app.post('/panel/n/:id/links/:lid/borrar', requireUser, (req, res) => {
    const biz = ownBiz(req, req.params.id);
    if (!biz) return msg(req, res, 'No encontrado', 'Este negocio no existe o no es tuyo.', 404);
    db.prepare('DELETE FROM links WHERE id = ? AND business_id = ?').run(Number(req.params.lid), biz.id);
    res.redirect(303, `/panel/n/${biz.id}/ajustes`);
  });

  app.get('/panel/n/:id/export.csv', requireUser, (req, res) => {
    const biz = ownBiz(req, req.params.id);
    if (!biz) return res.status(404).end();
    const rows = db.prepare('SELECT s.*, t.label FROM scans s LEFT JOIN tags t ON t.code = s.code WHERE s.business_id = ? ORDER BY s.ts').all(biz.id);
    const cell = (v) => {
      let s = v == null ? '' : String(v);
      if (/^[=+\-@]/.test(s)) s = `'${s}`; // evita inyección de fórmulas en Excel
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = ['fecha,codigo,etiqueta,origen,dispositivo,sistema,navegador,idioma,pais'];
    for (const r of rows) lines.push([new Date(r.ts).toISOString(), r.code, r.label, r.source, r.device, r.os, r.browser, r.lang, r.country].map(cell).join(','));
    res.type('text/csv').set('Content-Disposition', `attachment; filename="escaneos-${biz.id}.csv"`).send('﻿' + lines.join('\n'));
  });

  app.get('/panel/t/:code', requireUser, (req, res) => {
    const tag = ownTag(req, req.params.code);
    if (!tag) return msg(req, res, 'No encontrado', 'Esta pegatina no existe o no es tuya.', 404);
    const biz = q.biz.get(tag.business_id);
    const days = daysParam(req);
    page(res, V.tagPage({
      tag, biz, days, urls: urls(tag.code), brand: config.brand, user: req.user, saved: req.query.ok === '1',
      businesses: q.bizByUser.all(tag.user_id),
      stats: computeStats(db, { code: tag.code, days, tz: biz.timezone }),
    }));
  });
  app.post('/panel/t/:code', requireUser, (req, res) => {
    const tag = ownTag(req, req.params.code);
    if (!tag) return msg(req, res, 'No encontrado', 'Esta pegatina no existe o no es tuya.', 404);
    const mode = ['review', 'landing', 'url'].includes(req.body.mode) ? req.body.mode : 'review';
    const target = req.body.target_url ? safeUrl(req.body.target_url) : null;
    if (req.body.target_url && !target) return msg(req, res, 'Enlace no válido', 'El enlace personalizado debe empezar por https://', 400, { href: `/panel/t/${tag.code}`, text: 'Volver' });
    if (mode === 'url' && !target) return msg(req, res, 'Falta el enlace', 'Para el modo "Enlace personalizado" escribe la URL de destino.', 400, { href: `/panel/t/${tag.code}`, text: 'Volver' });
    let bizId = tag.business_id;
    if (req.body.business_id) {
      const b = q.biz.get(Number(req.body.business_id));
      if (b && b.user_id === tag.user_id) bizId = b.id;
    }
    db.prepare('UPDATE tags SET label = ?, mode = ?, target_url = ?, active = ?, business_id = ? WHERE code = ?')
      .run(String(req.body.label || '').trim().slice(0, 60) || null, mode, target, req.body.active ? 1 : 0, bizId, tag.code);
    res.redirect(303, `/panel/t/${tag.code}?ok=1`);
  });
  app.get('/panel/t/:code/qr.svg', requireUser, (req, res) => {
    const tag = ownTag(req, req.params.code);
    if (!tag) return res.status(404).end();
    res.type('image/svg+xml').send(qrSvg(urls(tag.code).poster));
  });
  app.get('/panel/t/:code/cartel', requireUser, (req, res) => {
    const tag = ownTag(req, req.params.code);
    if (!tag) return res.status(404).end();
    page(res, V.posterPage({ biz: q.biz.get(tag.business_id), tag, qrSvg: qrSvg(urls(tag.code).poster), brand: config.brand }));
  });

  app.get('/api/places', requireUser, async (req, res) => {
    if (!config.placesKey) return res.status(501).json({ error: 'Búsqueda no configurada' });
    const text = String(req.query.q || '').trim().slice(0, 200);
    if (text.length < 3) return res.json([]);
    try { res.json(await places.searchText(config.placesKey, text)); } catch (e) { res.status(502).json({ error: e.message }); }
  });

  // ---- Fábrica (admin) ----
  app.get('/admin', requireAdmin, (req, res) => {
    const batches = db.prepare(`SELECT b.*, (SELECT COUNT(*) FROM tags t WHERE t.batch_id = b.id AND t.business_id IS NOT NULL) AS claimed
      FROM batches b ORDER BY b.id DESC`).all();
    const found = req.query.codigo ? q.tag.get(normCode(req.query.codigo)) : null;
    page(res, V.adminPage({ batches, brand: config.brand, user: req.user, found, shapes: SHAPES }));
  });

  app.post('/admin/lotes', requireAdmin, (req, res) => {
    const size = Math.min(5000, Math.max(1, parseInt(req.body.size, 10) || 0));
    const product = SHAPES[req.body.product] ? req.body.product : 'card';
    const id = createBatch(db, { size, product, note: String(req.body.note || '').slice(0, 200) });
    res.redirect(303, `/admin/lotes/${id}`);
  });

  const batchTags = db.prepare('SELECT * FROM tags WHERE batch_id = ? ORDER BY rowid');
  app.get('/admin/lotes/:id.csv', requireAdmin, (req, res) => {
    const batch = db.prepare('SELECT * FROM batches WHERE id = ?').get(Number(req.params.id));
    if (!batch) return res.status(404).end();
    const lines = ['codigo,pin,url_nfc,url_qr,formato'];
    for (const tg of batchTags.all(batch.id)) {
      const u = urls(tg.code);
      lines.push([tg.code, tg.pin, u.nfc, u.qr, batch.product].join(','));
    }
    res.type('text/csv').set('Content-Disposition', `attachment; filename="lote-${batch.id}.csv"`).send(lines.join('\n'));
  });
  app.get('/admin/lotes/:id', requireAdmin, (req, res) => {
    const batch = db.prepare('SELECT * FROM batches WHERE id = ?').get(Number(req.params.id));
    if (!batch) return res.status(404).end();
    page(res, V.batchPage({ batch, tags: batchTags.all(batch.id), urls, brand: config.brand, user: req.user }));
  });
  app.get('/admin/lotes/:id/hoja', requireAdmin, (req, res) => {
    const batch = db.prepare('SELECT * FROM batches WHERE id = ?').get(Number(req.params.id));
    if (!batch) return res.status(404).end();
    const items = batchTags.all(batch.id).slice(0, 500).map((tg) => ({
      code: tg.code, pin: tg.pin,
      svg: renderSticker({ shape: batch.product, qrUrl: urls(tg.code).qr, code: tg.code, brand: config.brand }),
    }));
    page(res, V.printSheet({ batch, items }));
  });
  app.get('/admin/arte/:code.svg', requireAdmin, (req, res) => {
    const tg = q.tag.get(normCode(req.params.code));
    if (!tg) return res.status(404).end();
    const shape = SHAPES[req.query.formato] ? req.query.formato : 'card';
    res.type('image/svg+xml').send(renderSticker({ shape, qrUrl: urls(tg.code).qr, code: tg.code, brand: config.brand }));
  });
  app.post('/admin/tag/:code/toggle', requireAdmin, (req, res) => {
    const code = normCode(req.params.code);
    db.prepare('UPDATE tags SET active = 1 - active WHERE code = ?').run(code);
    res.redirect(303, `/admin?codigo=${code}`);
  });
  app.post('/admin/tag/:code/liberar', requireAdmin, (req, res) => {
    const code = normCode(req.params.code);
    db.prepare("UPDATE tags SET user_id = NULL, business_id = NULL, label = NULL, mode = 'review', target_url = NULL, claimed_at = NULL WHERE code = ?").run(code);
    res.redirect(303, `/admin?codigo=${code}`);
  });

  app.use((req, res) => msg(req, res, 'No encontrado', 'Esta página no existe.', 404, { href: '/', text: 'Inicio' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).type('text').send('Error interno');
  });

  return app;
}

function createBatch(db, { size, product = 'card', note = '' }) {
  const now = Date.now();
  const ins = db.prepare('INSERT OR IGNORE INTO tags (code, pin, batch_id, created_at) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN');
  try {
    const id = Number(db.prepare('INSERT INTO batches (note, product, size, created_at) VALUES (?, ?, ?, ?)').run(note, product, size, now).lastInsertRowid);
    let made = 0;
    while (made < size) made += ins.run(randomCode(), randomPin(), id, now).changes;
    db.exec('COMMIT');
    return id;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

if (require.main === module) {
  const config = loadConfig();
  const db = openDb(config.dbFile);
  createApp({ db, config }).listen(config.port, () => {
    console.log(`${config.brand} escuchando en ${config.publicUrl} (puerto ${config.port})`);
  });
}

module.exports = { createApp, createBatch, loadConfig };
