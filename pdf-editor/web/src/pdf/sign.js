// Firma digital de PDF (PAdES básico, ETSI.CAdES.detached).
//
// La firma se añade como actualización incremental: el archivo original queda
// intacto byte a byte y la firma se escribe al final. Así no se invalidan las
// firmas que el documento ya tuviera.
import {
  PDFDocument, PDFName, PDFNumber, PDFHexString, PDFString, PDFRef,
  pushGraphicsState, popGraphicsState, setLineWidth, setStrokingRgbColor, setFillingRgbColor,
  rectangle, stroke, fill, beginText, endText, setFontAndSize, setTextMatrix, showText,
} from '@cantoo/pdf-lib';
import fontkit from '@cantoo/fontkit';
import { fontBytes, textWidth } from './fonts.js';
import { seq, set, oid, octets, nul, der, setOf, smallInt, concat, toHex, sha256 } from './der.js';
import { applyMatrix } from '../util.js';

/** Espacio reservado para la firma CMS (certificados incluidos). */
const SIGNATURE_BYTES = 16384;
const RANGE_MARK = 9999999999;

const OID = {
  data: '1.2.840.113549.1.7.1',
  signedData: '1.2.840.113549.1.7.2',
  contentType: '1.2.840.113549.1.9.3',
  messageDigest: '1.2.840.113549.1.9.4',
  signingCertificateV2: '1.2.840.113549.1.9.16.2.47',
  sha256: '2.16.840.1.101.3.4.2.1',
  rsaEncryption: '1.2.840.113549.1.1.1',
  ecdsaWithSha256: '1.2.840.10045.4.3.2',
};

export class SignError extends Error {
  constructor(code) {
    super(code);
    this.name = 'SignError';
    this.code = code;
  }
}

/** Número de firmas digitales que ya contiene un PDF. */
export function countSignatures(bytes) {
  const needle = [47, 66, 121, 116, 101, 82, 97, 110, 103, 101]; // "/ByteRange"
  let count = 0;
  outer: for (let i = bytes.indexOf(47); i >= 0 && i < bytes.length - needle.length; i = bytes.indexOf(47, i + 1)) {
    for (let k = 1; k < needle.length; k++) if (bytes[i + k] !== needle[k]) continue outer;
    count++;
  }
  return count;
}

// ---------------------------------------------------------------- sello visible

/**
 * Distribución del texto del sello dentro de una caja w×h (puntos).
 * Se usa igual para la vista previa en pantalla y para el PDF.
 * Devuelve [{text, bold, size, x, y}] con y = línea base medida desde arriba.
 */
export function stampLayout(w, h, { title, name, date, reason }) {
  const rows = [
    { text: title, bold: false, scale: 0.78 },
    { text: name, bold: true, scale: 1 },
    { text: date, bold: false, scale: 0.78 },
  ];
  if (reason) rows.push({ text: reason, bold: false, scale: 0.78 });
  const pad = Math.max(2, Math.min(w, h) * 0.07);
  const gap = 1.25;
  const total = rows.reduce((sum, r) => sum + r.scale * gap, 0);
  let size = Math.min(14, (h - pad * 2) / total);
  for (const row of rows) {
    const natural = textWidth(row.text, { family: 'sans', bold: row.bold, italic: false, size: 100 }) / 100;
    if (natural > 0) size = Math.min(size, (w - pad * 2) / (natural * row.scale));
  }
  size = Math.max(2, size);
  const blockH = total * size;
  let y = (h - blockH) / 2;
  return rows.map((row) => {
    const rowSize = size * row.scale;
    y += rowSize * gap;
    return { text: row.text, bold: row.bold, size: rowSize, x: pad, y: y - rowSize * 0.3 };
  });
}

/** Fecha tal como se muestra en el sello: dd/mm/aaaa hh:mm:ss ±hh:mm. */
export function stampDate(date) {
  const p = (n) => String(Math.abs(n)).padStart(2, '0');
  const tz = -date.getTimezoneOffset();
  const offset = `${tz >= 0 ? '+' : '-'}${p(Math.floor(Math.abs(tz) / 60))}:${p(Math.abs(tz) % 60)}`;
  return `${p(date.getDate())}/${p(date.getMonth() + 1)}/${date.getFullYear()} ` +
    `${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())} ${offset}`;
}

// ---------------------------------------------------------------- firma

/**
 * Firma un PDF.
 * @param {Uint8Array} bytes PDF sin cifrar
 * @param signer firmante de certs.js
 * @param {{
 *   date?: Date, reason?: string, location?: string,
 *   stamp?: { pageIndex: number, rect: {x,y,w,h}, toPdf: number[], lines: object } | null,
 * }} opts `stamp.rect` está en el espacio de vista base de la página y `toPdf`
 *   es la matriz que lo lleva al espacio de usuario del PDF.
 * @returns {Promise<Uint8Array>} el PDF firmado
 */
export async function signPdf(bytes, signer, opts = {}) {
  const date = opts.date || new Date();
  let pdf;
  try {
    pdf = await PDFDocument.load(bytes, { forIncrementalUpdate: true, updateMetadata: false });
  } catch (err) {
    throw new SignError(/encrypt/i.test(String(err?.message)) ? 'encrypted' : 'unreadable');
  }
  if (pdf.isEncrypted) throw new SignError('encrypted');
  const { context } = pdf;
  const mark = (obj) => { if (obj instanceof PDFRef) context.snapshot?.markRefForSave(obj); };

  // Diccionario de firma, con huecos que se rellenan una vez escrito el archivo.
  const signature = context.obj({
    Type: 'Sig',
    Filter: 'Adobe.PPKLite',
    SubFilter: 'ETSI.CAdES.detached',
    ByteRange: [0, RANGE_MARK, RANGE_MARK, RANGE_MARK],
    Contents: PDFHexString.of('0'.repeat(SIGNATURE_BYTES * 2)),
    M: PDFString.fromDate(date),
    Name: PDFHexString.fromText(signer.info.name),
  });
  if (opts.reason) signature.set(PDFName.of('Reason'), PDFHexString.fromText(opts.reason));
  if (opts.location) signature.set(PDFName.of('Location'), PDFHexString.fromText(opts.location));
  const signatureRef = context.register(signature);

  // Campo de firma (widget). Sin sello visible ocupa un rectángulo vacío.
  const stamp = opts.stamp || null;
  const pages = pdf.getPages();
  const page = pages[stamp ? stamp.pageIndex : 0];
  if (!page) throw new SignError('unreadable');
  let rect = [0, 0, 0, 0];
  let appearance;
  if (stamp) {
    const { x, y, w, h } = stamp.rect;
    const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => applyMatrix(stamp.toPdf, px, py));
    const xs = corners.map((c) => c[0]);
    const ys = corners.map((c) => c[1]);
    rect = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    appearance = await stampAppearance(pdf, stamp);
  } else {
    appearance = context.formXObject([], { BBox: [0, 0, 0, 0] });
  }
  const appearanceRef = context.register(appearance);

  const acroForm = pdf.catalog.getOrCreateAcroForm();
  const widget = context.obj({
    Type: 'Annot',
    Subtype: 'Widget',
    FT: 'Sig',
    Rect: rect,
    V: signatureRef,
    T: PDFString.of(freeFieldName(acroForm)),
    F: 132, // imprimible y bloqueado
    P: page.ref,
    AP: { N: appearanceRef },
  });
  const widgetRef = context.register(widget);
  page.node.addAnnot(widgetRef);
  mark(page.ref);
  mark(page.node.get(PDFName.of('Annots')));
  acroForm.addField(widgetRef);
  acroForm.dict.set(PDFName.of('SigFlags'), PDFNumber.of(3)); // hay firmas; solo añadir
  mark(pdf.catalog.get(PDFName.of('AcroForm')));
  mark(acroForm.dict.get(PDFName.of('Fields')));
  mark(context.trailerInfo.Root);

  const out = await pdf.commit({ useObjectStreams: false });

  // Localizar los huecos dentro de lo añadido al final del archivo.
  const tailStart = Math.max(0, bytes.length - 1);
  const tail = new TextDecoder('latin1').decode(out.subarray(tailStart));
  const rangeMatch = /\/ByteRange\s*\[\s*0\s+9999999999\s+9999999999\s+9999999999\s*\]/.exec(tail);
  const contentsAt = tail.indexOf(`<${'0'.repeat(64)}`);
  if (!rangeMatch || contentsAt < 0) throw new SignError('placeholder');
  const contentsStart = tailStart + contentsAt; // posición de '<'
  const contentsEnd = contentsStart + SIGNATURE_BYTES * 2 + 2; // justo después de '>'
  if (out[contentsEnd - 1] !== 62) throw new SignError('placeholder');

  const range = [0, contentsStart, contentsEnd, out.length - contentsEnd];
  const rangeText = `/ByteRange [${range.join(' ')}]`.padEnd(rangeMatch[0].length, ' ');
  if (rangeText.length !== rangeMatch[0].length) throw new SignError('placeholder');
  for (let i = 0; i < rangeText.length; i++) out[tailStart + rangeMatch.index + i] = rangeText.charCodeAt(i);

  // Se firma todo el archivo salvo el hueco de la propia firma.
  const signedBytes = concat([out.subarray(0, contentsStart), out.subarray(contentsEnd)]);
  const cms = await buildCms(await sha256(signedBytes), signer);
  if (cms.length > SIGNATURE_BYTES) throw new SignError('tooLarge');
  const hex = toHex(cms);
  for (let i = 0; i < hex.length; i++) out[contentsStart + 1 + i] = hex.charCodeAt(i);
  return out;
}

function freeFieldName(acroForm) {
  const used = new Set();
  try {
    for (const [field] of acroForm.getAllFields()) used.add(field.getPartialName());
  } catch {
    // formulario poco habitual: el nombre con marca de tiempo evita colisiones
    return `Firma_${Date.now().toString(36)}`;
  }
  for (let n = 1; ; n++) if (!used.has(`Firma${n}`)) return `Firma${n}`;
}

/** Apariencia del sello: un recuadro con el texto, como XObject de formulario. */
async function stampAppearance(pdf, stamp) {
  const { w, h } = stamp.rect;
  pdf.registerFontkit(fontkit);
  const features = { liga: false, clig: false, dlig: false, calt: false, kern: false };
  const regular = await pdf.embedFont(await fontBytes('sans-Regular'), { subset: true, features });
  const bold = await pdf.embedFont(await fontBytes('sans-Bold'), { subset: true, features });
  const clean = (font, text) => {
    const chars = new Set(font.getCharacterSet());
    return [...text].filter((ch) => chars.has(ch.codePointAt(0))).join('');
  };
  const ops = [
    pushGraphicsState(),
    setFillingRgbColor(1, 1, 1), rectangle(0, 0, w, h), fill(),
    setStrokingRgbColor(0.11, 0.33, 0.53), setLineWidth(0.8),
    rectangle(0.4, 0.4, w - 0.8, h - 0.8), stroke(),
    setFillingRgbColor(0.07, 0.09, 0.1),
  ];
  for (const row of stampLayout(w, h, stamp.lines)) {
    const font = row.bold ? bold : regular;
    ops.push(
      beginText(),
      setFontAndSize(row.bold ? 'FB' : 'FR', row.size),
      setTextMatrix(1, 0, 0, 1, row.x, h - row.y),
      showText(font.encodeText(clean(font, row.text))),
      endText(),
    );
  }
  ops.push(popGraphicsState());
  // La matriz gira el contenido para que se lea derecho aunque la página
  // tenga rotación propia: «derecha» y «arriba» de la vista, en espacio PDF.
  const m = stamp.toPdf;
  return pdf.context.formXObject(ops, {
    BBox: [0, 0, w, h],
    Matrix: [m[0], m[1], -m[2], -m[3], 0, 0],
    Resources: { Font: { FR: regular.ref, FB: bold.ref } },
  });
}

// ---------------------------------------------------------------- CMS

const algorithm = (id, withNull = true) => (withNull ? seq(oid(id), nul()) : seq(oid(id)));

/** SignedData (CMS, firma separada) con los atributos que exige PAdES. */
async function buildCms(digest, signer) {
  const { leaf } = signer;
  const certHash = await sha256(leaf.der);
  const attributes = [
    seq(oid(OID.contentType), set(oid(OID.data))),
    seq(oid(OID.messageDigest), set(octets(digest))),
    // signing-certificate-v2: liga la firma a este certificado concreto.
    seq(oid(OID.signingCertificateV2), set(seq(seq(seq(
      octets(certHash),
      seq(seq(der(0xa4, leaf.issuerTlv)), leaf.serialTlv),
    ))))),
  ];
  // Se firma la codificación DER de los atributos como SET OF…
  const toSign = setOf(attributes, 0x31);
  const signatureValue = await signer.sign(toSign);
  if (!signatureValue?.length) throw new SignError('signFailed');
  const signatureAlgorithm = leaf.keyAlgorithm === 'EC'
    ? algorithm(OID.ecdsaWithSha256, false)
    : algorithm(OID.rsaEncryption);
  const signerInfo = seq(
    smallInt(1),
    seq(leaf.issuerTlv, leaf.serialTlv),
    algorithm(OID.sha256),
    setOf(attributes, 0xa0), // …pero dentro del mensaje van con etiqueta [0]
    signatureAlgorithm,
    octets(signatureValue),
  );
  const signedData = seq(
    smallInt(1),
    set(algorithm(OID.sha256)),
    seq(oid(OID.data)),
    der(0xa0, ...signer.chain),
    set(signerInfo),
  );
  return seq(oid(OID.signedData), der(0xa0, signedData));
}
