'use strict';
// Genera el arte de impresión (SVG en milímetros) de cada pegatina con su QR único.
// Diseño propio: NO usa el logotipo de Google (marca registrada) — solo el nombre en texto.
const QRCode = require('qrcode');

function qrPath(text, ecl = 'M') {
  const qr = QRCode.create(text, { errorCorrectionLevel: ecl });
  const size = qr.modules.size;
  let d = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.modules.get(r, c)) d += `M${c} ${r}h1v1h-1z`;
    }
  }
  return { d, size };
}

// QR independiente (descarga del cliente, carteles, etc.)
function qrSvg(text, { margin = 2, color = '#000' } = {}) {
  const { d, size } = qrPath(text);
  const full = size + margin * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges"><rect width="${full}" height="${full}" fill="#fff"/><path transform="translate(${margin} ${margin})" fill="${color}" d="${d}"/></svg>`;
}

function qrGroup(text, x, y, w) {
  const { d, size } = qrPath(text);
  const s = w / size;
  return `<rect x="${x - 2}" y="${y - 2}" width="${w + 4}" height="${w + 4}" rx="1.5" fill="#fff"/><path transform="translate(${x} ${y}) scale(${s})" fill="#111" d="${d}" shape-rendering="crispEdges"/>`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function star(cx, cy, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

function stars(cx, cy, r, gap) {
  let s = '';
  for (let i = -2; i <= 2; i++) s += star(cx + i * gap, cy, r, '#f5b301');
  return s;
}

function nfcIcon(x, y, k, color) {
  return `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round">
    <path d="M0 -4a5 5 0 0 1 0 8"/><path d="M3 -7a9 9 0 0 1 0 14"/><path d="M6 -10a13 13 0 0 1 0 20"/></g>`;
}

const SHAPES = {
  // Tarjeta/pegatina vertical 55 x 86 mm (formato más vendido)
  card: { w: 55, h: 86, label: 'Pegatina 5,5 × 8,6 cm' },
  // Placa de mostrador 80 x 120 mm
  plate: { w: 80, h: 120, label: 'Placa 8 × 12 cm' },
  // Pegatina redonda Ø 100 mm (puertas, cristaleras)
  round: { w: 100, h: 100, label: 'Redonda Ø 10 cm' },
};

/**
 * @param {object} o
 * @param {'card'|'plate'|'round'} o.shape
 * @param {string} o.qrUrl   URL codificada en el QR (debe ser la de origen "qr")
 * @param {string} o.code
 * @param {string} [o.title]
 * @param {string} [o.subtitle]
 * @param {string} [o.accent]
 * @param {string} [o.brand]
 */
function renderSticker({ shape = 'card', qrUrl, code, title = '¡Valóranos en Google!', subtitle = 'Acerca tu móvil o escanea el código', accent = '#1a73e8', brand = '' }) {
  const S = SHAPES[shape] || SHAPES.card;
  const { w, h } = S;
  const k = w / 55; // factor de escala respecto a la tarjeta base
  let body = '';

  if (shape === 'round') {
    const c = w / 2;
    body += `<circle cx="${c}" cy="${c}" r="${c - 0.5}" fill="#fff" stroke="${accent}" stroke-width="3"/>`;
    body += stars(c, 17, 3.2, 8);
    body += `<text x="${c}" y="30" text-anchor="middle" font-size="6.4" font-weight="700" fill="#111">${esc(title)}</text>`;
    body += qrGroup(qrUrl, c - 1, 37, 34);
    body += nfcIcon(20, 54, 1.1, '#444');
    body += `<text x="20" y="66" text-anchor="middle" font-size="3.6" font-weight="700" fill="#444">NFC</text>`;
    body += `<text x="${c}" y="81" text-anchor="middle" font-size="3.8" fill="#444">${esc(subtitle)}</text>`;
    body += `<text x="${c}" y="89" text-anchor="middle" font-size="2.6" fill="#888">${esc(brand)} · ${esc(code)}</text>`;
  } else {
    body += `<rect x="0.25" y="0.25" width="${w - 0.5}" height="${h - 0.5}" rx="${4 * k}" fill="#fff" stroke="#ddd" stroke-width="0.5"/>`;
    body += stars(w / 2, 10 * k, 2.6 * k, 6.4 * k);
    body += `<text x="${w / 2}" y="${21 * k}" text-anchor="middle" font-size="${4.6 * k}" font-weight="700" fill="#111">${esc(title)}</text>`;
    const qw = 30 * k;
    body += qrGroup(qrUrl, (w - qw) / 2 + 6 * k, 30 * k, qw);
    body += nfcIcon(8 * k, 45 * k, 0.9 * k, '#444');
    body += `<text x="${9 * k}" y="${55 * k}" text-anchor="middle" font-size="${2.8 * k}" font-weight="700" fill="#444">NFC</text>`;
    body += `<text x="${w / 2}" y="${70 * k}" text-anchor="middle" font-size="${3.1 * k}" fill="#444">${esc(subtitle)}</text>`;
    body += `<rect x="${6 * k}" y="${74 * k}" width="${w - 12 * k}" height="${1.4 * k}" rx="${0.7 * k}" fill="${accent}"/>`;
    body += `<text x="${w / 2}" y="${81 * k}" text-anchor="middle" font-size="${2.2 * k}" fill="#888">${esc(brand)} · ${esc(code)}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" font-family="Helvetica, Arial, sans-serif">${body}</svg>`;
}

module.exports = { renderSticker, qrSvg, SHAPES };
