// Utilidades mínimas de ASN.1/DER: lo justo para leer certificados X.509 y
// construir la firma CMS. Todo trabaja con Uint8Array.

export function concat(parts) {
  let size = 0;
  for (const p of parts) size += p.length;
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

function lengthBytes(n) {
  if (n < 0x80) return Uint8Array.of(n);
  const bytes = [];
  for (let v = n; v > 0; v = Math.floor(v / 256)) bytes.unshift(v & 0xff);
  return Uint8Array.of(0x80 | bytes.length, ...bytes);
}

/** Codifica un elemento: etiqueta + longitud + contenido (partes concatenadas). */
export function der(tag, ...parts) {
  const body = concat(parts);
  return concat([Uint8Array.of(tag), lengthBytes(body.length), body]);
}

export const seq = (...parts) => der(0x30, ...parts);
export const set = (...parts) => der(0x31, ...parts);
export const octets = (bytes) => der(0x04, bytes);
export const nul = () => Uint8Array.of(0x05, 0x00);

export function oid(text) {
  const parts = text.split('.').map(Number);
  const bytes = [parts[0] * 40 + parts[1]];
  for (const value of parts.slice(2)) {
    const chunk = [value & 0x7f];
    for (let v = Math.floor(value / 128); v > 0; v = Math.floor(v / 128)) chunk.unshift((v & 0x7f) | 0x80);
    bytes.push(...chunk);
  }
  return der(0x06, Uint8Array.from(bytes));
}

/** INTEGER positivo a partir de bytes big-endian sin signo. */
export function uint(bytes) {
  let start = 0;
  while (start < bytes.length - 1 && bytes[start] === 0) start++;
  const body = bytes.subarray(start);
  return der(0x02, body[0] & 0x80 ? concat([Uint8Array.of(0), body]) : body);
}

export const smallInt = (n) => der(0x02, Uint8Array.of(n));

/** SET OF en DER: los elementos van ordenados por su codificación. */
export function setOf(items, tag = 0x31) {
  const sorted = [...items].sort((a, b) => {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return a.length - b.length;
  });
  return der(tag, ...sorted);
}

/** Lee el elemento que empieza en `at`: {tag, start, bodyStart, end}. */
export function readTlv(bytes, at = 0) {
  const tag = bytes[at];
  let len = bytes[at + 1];
  let bodyStart = at + 2;
  if (len & 0x80) {
    const count = len & 0x7f;
    if (count === 0 || count > 4) throw new Error('DER: longitud no soportada');
    len = 0;
    for (let i = 0; i < count; i++) len = len * 256 + bytes[bodyStart++];
  }
  const end = bodyStart + len;
  if (end > bytes.length) throw new Error('DER: datos truncados');
  return { tag, start: at, bodyStart, end };
}

/** Hijos directos de un elemento estructurado. */
export function children(bytes, tlv) {
  const out = [];
  for (let at = tlv.bodyStart; at < tlv.end;) {
    const child = readTlv(bytes, at);
    out.push(child);
    at = child.end;
  }
  return out;
}

export const raw = (bytes, tlv) => bytes.subarray(tlv.start, tlv.end);
export const body = (bytes, tlv) => bytes.subarray(tlv.bodyStart, tlv.end);

export function readOid(bytes, tlv) {
  const b = body(bytes, tlv);
  const parts = [Math.floor(b[0] / 40), b[0] % 40];
  let value = 0;
  for (let i = 1; i < b.length; i++) {
    value = value * 128 + (b[i] & 0x7f);
    if (!(b[i] & 0x80)) { parts.push(value); value = 0; }
  }
  return parts.join('.');
}

export function readString(bytes, tlv) {
  const b = body(bytes, tlv);
  if (tlv.tag === 0x1e) { // BMPString: UTF-16BE
    let out = '';
    for (let i = 0; i + 1 < b.length; i += 2) out += String.fromCharCode(b[i] * 256 + b[i + 1]);
    return out;
  }
  if (tlv.tag === 0x0c) return new TextDecoder('utf-8').decode(b);
  return new TextDecoder('latin1').decode(b);
}

export function readTime(bytes, tlv) {
  const s = new TextDecoder('latin1').decode(body(bytes, tlv));
  const m = tlv.tag === 0x17
    ? /^(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?Z$/.exec(s)
    : /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?(?:\.\d+)?Z$/.exec(s);
  if (!m) return null;
  let year = Number(m[1]);
  if (tlv.tag === 0x17) year += year < 50 ? 2000 : 1900;
  return new Date(Date.UTC(year, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0)));
}

export function utcTime(date) {
  const p = (n) => String(n).padStart(2, '0');
  const text = `${p(date.getUTCFullYear() % 100)}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}` +
    `${p(date.getUTCHours())}${p(date.getUTCMinutes())}${p(date.getUTCSeconds())}Z`;
  return der(0x17, new TextEncoder().encode(text));
}

export const utf8 = (text) => der(0x0c, new TextEncoder().encode(text));

export function toHex(bytes) {
  let out = '';
  for (const b of bytes) out += (b < 16 ? '0' : '') + b.toString(16);
  return out;
}

export function fromBase64(text) {
  return Uint8Array.from(atob(text.replace(/\s+/g, '')), (c) => c.charCodeAt(0));
}

export function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function sha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}
