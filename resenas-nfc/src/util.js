'use strict';
const crypto = require('crypto');

// Sin 0/O, 1/I/L para que el código se pueda dictar por teléfono sin errores.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function randomCode(len = 7) {
  const bytes = crypto.randomBytes(len);
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
  return s;
}

function randomPin() {
  return String(crypto.randomInt(0, 1e6)).padStart(6, '0');
}

const normCode = (c) => String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 16);

// Solo destinos seguros: evita javascript:, data:, etc.
function safeUrl(input) {
  const s = String(input || '').trim();
  if (!s) return null;
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`); } catch { return null; }
  if (!['https:', 'http:', 'tel:', 'mailto:'].includes(u.protocol)) return null;
  if ((u.protocol === 'https:' || u.protocol === 'http:') && !u.hostname.includes('.')) return null;
  return u.toString();
}

function safeColor(c, fallback = '#1a73e8') {
  return /^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : fallback;
}

function validTimezone(tz) {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
}

module.exports = { randomCode, randomPin, normCode, safeUrl, safeColor, validTimezone, ALPHABET };
