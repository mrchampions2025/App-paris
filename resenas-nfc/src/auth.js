'use strict';
const crypto = require('crypto');

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 64);
  return `s1$${salt.toString('hex')}$${h.toString('hex')}`;
}

function verifyPassword(pw, stored) {
  const [v, s, h] = String(stored || '').split('$');
  if (v !== 's1' || !s || !h) return false;
  const calc = crypto.scryptSync(String(pw), Buffer.from(s, 'hex'), 64);
  const hb = Buffer.from(h, 'hex');
  return hb.length === calc.length && crypto.timingSafeEqual(hb, calc);
}

const sign = (secret, val) => crypto.createHmac('sha256', secret).update(val).digest('base64url');

// Token: uid.version.expiry.firma — al cerrar sesión se incrementa la versión y todos los tokens caducan.
function makeSession(secret, user, days = 30) {
  const v = `${user.id}.${user.sess_ver}.${Date.now() + days * 864e5}`;
  return `${v}.${sign(secret, v)}`;
}

function readSession(secret, token) {
  if (!token) return null;
  const p = String(token).split('.');
  if (p.length !== 4) return null;
  const v = p.slice(0, 3).join('.');
  const a = Buffer.from(p[3]);
  const b = Buffer.from(sign(secret, v));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (+p[2] < Date.now()) return null;
  return { uid: +p[0], ver: +p[1] };
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) {
      try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* ignore */ }
    }
  }
  return out;
}

function rateLimiter(max, windowMs) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    arr.push(now);
    hits.set(key, arr);
    if (hits.size > 50000) hits.clear();
    return arr.length <= max;
  };
}

module.exports = { hashPassword, verifyPassword, makeSession, readSession, parseCookies, rateLimiter };
