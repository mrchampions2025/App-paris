// Certificados electrónicos: lectura de X.509, importación de .p12/.pfx,
// identidades propias (autofirmadas) y certificados instalados en Android.
//
// Un "firmante" es {id, source, label, chain:[DER…], info, sign(bytes)}.
// `sign` devuelve la firma de los bytes recibidos (SHA-256 + RSA PKCS#1 v1.5
// o ECDSA en DER), la calcule el navegador o el almacén de claves de Android.
import forge from 'node-forge';
import {
  readTlv, children, raw, body, readOid, readString, readTime,
  seq, set, oid, der, uint, smallInt, nul, utf8, utcTime, concat, sha256, toBase64, fromBase64,
} from './der.js';

const NAME_OIDS = {
  '2.5.4.3': 'CN', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.5': 'serialNumber',
  '2.5.4.42': 'givenName', '2.5.4.4': 'surname', '2.5.4.6': 'C',
};
const OID_RSA = '1.2.840.113549.1.1.1';
const OID_EC = '1.2.840.10045.2.1';
const CURVES = { '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521' };

function readName(bytes, tlv) {
  const out = {};
  for (const rdn of children(bytes, tlv)) {
    for (const atv of children(bytes, rdn)) {
      const [type, value] = children(bytes, atv);
      const key = NAME_OIDS[readOid(bytes, type)];
      if (key && !out[key]) out[key] = readString(bytes, value);
    }
  }
  return out;
}

/** Datos de un certificado X.509 en DER necesarios para mostrarlo y para firmar. */
export function parseCertificate(derBytes) {
  const cert = readTlv(derBytes);
  const [tbs] = children(derBytes, cert);
  const fields = children(derBytes, tbs);
  const offset = fields[0].tag === 0xa0 ? 1 : 0; // versión explícita opcional
  const [serial, , issuer, validity, subject, spki] = fields.slice(offset);
  const [notBefore, notAfter] = children(derBytes, validity);
  const [algorithm] = children(derBytes, spki);
  const [algOid, algParams] = children(derBytes, algorithm);
  const keyOid = readOid(derBytes, algOid);
  let isCa = false;
  const extensions = fields.slice(offset + 6).find((f) => f.tag === 0xa3);
  if (extensions) {
    for (const ext of children(derBytes, children(derBytes, extensions)[0])) {
      const parts = children(derBytes, ext);
      if (readOid(derBytes, parts[0]) === '2.5.29.19') { // basicConstraints
        const inner = readTlv(body(derBytes, parts[parts.length - 1]));
        const value = body(derBytes, parts[parts.length - 1]);
        const flags = children(value, inner);
        isCa = flags.length > 0 && flags[0].tag === 0x01 && value[flags[0].bodyStart] !== 0;
      }
    }
  }
  return {
    der: derBytes,
    serialTlv: raw(derBytes, serial),
    issuerTlv: raw(derBytes, issuer),
    subjectTlv: raw(derBytes, subject),
    spki: raw(derBytes, spki),
    subject: readName(derBytes, subject),
    issuer: readName(derBytes, issuer),
    notBefore: readTime(derBytes, notBefore),
    notAfter: readTime(derBytes, notAfter),
    keyAlgorithm: keyOid === OID_RSA ? 'RSA' : keyOid === OID_EC ? 'EC' : 'other',
    curve: keyOid === OID_EC && algParams ? CURVES[readOid(derBytes, algParams)] : undefined,
    isCa,
  };
}

const sameBytes = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Ordena la cadena: primero el certificado del firmante, luego sus emisores. */
function orderChain(leaf, others) {
  const chain = [leaf];
  const pool = others.filter((c) => !sameBytes(c.der, leaf.der));
  for (let current = leaf; chain.length < 6;) {
    if (sameBytes(current.issuerTlv, current.subjectTlv)) break; // raíz
    const next = pool.find((c) => sameBytes(c.subjectTlv, current.issuerTlv) && !chain.includes(c));
    if (!next) break;
    chain.push(next);
    current = next;
  }
  return chain;
}

/** Resumen para la interfaz. */
export function describe(leaf) {
  const s = leaf.subject;
  const name = s.CN || [s.givenName, s.surname].filter(Boolean).join(' ') || s.O || '—';
  const issuer = leaf.issuer.CN || leaf.issuer.OU || leaf.issuer.O || '—';
  const now = Date.now();
  return {
    name,
    issuer,
    fnmt: /FNMT/i.test(`${leaf.issuer.CN || ''} ${leaf.issuer.O || ''} ${leaf.issuer.OU || ''}`),
    selfSigned: sameBytes(leaf.issuerTlv, leaf.subjectTlv),
    notBefore: leaf.notBefore,
    notAfter: leaf.notAfter,
    expired: !!leaf.notAfter && leaf.notAfter.getTime() < now,
    notYetValid: !!leaf.notBefore && leaf.notBefore.getTime() > now,
    keyAlgorithm: leaf.keyAlgorithm,
  };
}

// ---------------------------------------------------------------- claves WebCrypto

function importParams(leaf) {
  if (leaf.keyAlgorithm === 'RSA') return { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  if (leaf.keyAlgorithm === 'EC' && leaf.curve) return { name: 'ECDSA', namedCurve: leaf.curve };
  throw new CertError('unsupportedKey');
}

/** Firma con una CryptoKey; ECDSA se convierte de r||s a DER, como exige CMS. */
async function signWithKey(key, leaf, data) {
  if (leaf.keyAlgorithm === 'RSA') {
    return new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, data));
  }
  const rs = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, data));
  const half = rs.length / 2;
  return seq(uint(rs.subarray(0, half)), uint(rs.subarray(half)));
}

export class CertError extends Error {
  constructor(code) {
    super(code);
    this.name = 'CertError';
    this.code = code;
  }
}

function makeSigner({ id, source, key, chain, alias }) {
  const parsed = chain.map(parseCertificate);
  const leaf = parsed[0];
  return {
    id, source, key, alias,
    chain: parsed.map((c) => c.der),
    leaf,
    info: describe(leaf),
    sign: (data) => signWithKey(key, leaf, data),
  };
}

// ---------------------------------------------------------------- .p12 / .pfx

const binaryToBytes = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));
const bytesToBinary = (bytes) => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return out;
};

/**
 * Lee un PKCS#12 (la copia de seguridad habitual de un certificado FNMT).
 * Lanza CertError('password') si la contraseña no es correcta.
 */
export async function importP12(fileBytes, password) {
  let p12;
  try {
    const asn1 = forge.asn1.fromDer(forge.util.createBuffer(bytesToBinary(fileBytes)));
    p12 = forge.pkcs12.pkcs12FromAsn1(asn1, false, password || '');
  } catch (err) {
    if (/mac|password|Invalid|decrypt/i.test(String(err?.message))) throw new CertError('password');
    throw new CertError('badFile');
  }
  const certs = [];
  const keys = [];
  for (const safe of p12.safeContents) {
    for (const bag of safe.safeBags) {
      if (bag.type === forge.pki.oids.certBag) {
        // forge no entiende claves EC: en ese caso deja el ASN.1 sin interpretar.
        const asn1 = bag.asn1 || (bag.cert && forge.pki.certificateToAsn1(bag.cert));
        if (asn1) certs.push(parseCertificate(binaryToBytes(forge.asn1.toDer(asn1).getBytes())));
      } else if (bag.type === forge.pki.oids.pkcs8ShroudedKeyBag || bag.type === forge.pki.oids.keyBag) {
        const info = bag.key ? forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(bag.key)) : bag.asn1;
        if (info) keys.push(binaryToBytes(forge.asn1.toDer(info).getBytes()));
      }
    }
  }
  if (!keys.length) throw new CertError(certs.length ? 'noKey' : 'password');
  if (!certs.length) throw new CertError('badFile');

  // El certificado del firmante es el que corresponde a la clave privada.
  for (const pkcs8 of keys) {
    for (const candidate of certs.filter((c) => !c.isCa).concat(certs.filter((c) => c.isCa))) {
      let key;
      try {
        key = await crypto.subtle.importKey('pkcs8', pkcs8, importParams(candidate), false, ['sign']);
      } catch {
        continue;
      }
      // Comprobación real: firmar y verificar con la clave pública del certificado.
      try {
        const params = importParams(candidate);
        const pub = await crypto.subtle.importKey('spki', candidate.spki, params, false, ['verify']);
        const probe = new Uint8Array([1, 2, 3, 4]);
        const algo = candidate.keyAlgorithm === 'RSA' ? 'RSASSA-PKCS1-v1_5' : { name: 'ECDSA', hash: 'SHA-256' };
        const sig = await crypto.subtle.sign(algo, key, probe);
        if (await crypto.subtle.verify(algo, pub, sig, probe)) {
          const chain = orderChain(candidate, certs).map((c) => c.der);
          return makeSigner({ id: crypto.randomUUID(), source: 'p12', key, chain });
        }
      } catch {
        // no es su pareja: probar el siguiente
      }
    }
  }
  throw new CertError('unsupportedKey');
}

// ---------------------------------------------------------------- identidad propia

/** Crea una clave RSA y un certificado autofirmado a nombre de `name`. */
export async function createOwnIdentity(name) {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    false, ['sign', 'verify'],
  );
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const subject = seq(set(seq(oid('2.5.4.3'), utf8(name))));
  const serial = crypto.getRandomValues(new Uint8Array(12));
  serial[0] = (serial[0] & 0x7f) | 0x01;
  const from = new Date(Date.now() - 3600e3);
  const to = new Date(from.getTime() + 5 * 365.25 * 24 * 3600e3);
  const sigAlg = seq(oid('1.2.840.113549.1.1.11'), nul());
  const extensions = der(0xa3, seq(
    // keyUsage (crítica): firma digital + compromiso con el contenido
    seq(oid('2.5.29.15'), der(0x01, Uint8Array.of(0xff)), der(0x04, der(0x03, Uint8Array.of(6, 0xc0)))),
  ));
  const tbs = seq(
    der(0xa0, smallInt(2)), uint(serial), sigAlg, subject,
    seq(utcTime(from), utcTime(to)), subject, spki, extensions,
  );
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, tbs));
  const cert = seq(tbs, sigAlg, der(0x03, concat([Uint8Array.of(0), signature])));
  return makeSigner({ id: crypto.randomUUID(), source: 'own', key: pair.privateKey, chain: [cert] });
}

// ---------------------------------------------------------------- Android (KeyChain)

/**
 * Firmante respaldado por un certificado instalado en Android. La clave
 * privada no sale del almacén del sistema: se le pide la firma a la carcasa.
 * `nativeSign(alias, bytes)` devuelve la firma (Uint8Array).
 */
export function keychainSigner(alias, chainBase64, nativeSign) {
  const chain = chainBase64.map(fromBase64);
  const parsed = chain.map(parseCertificate);
  const leaf = parsed[0];
  if (leaf.keyAlgorithm === 'other') throw new CertError('unsupportedKey');
  return {
    id: `keychain:${alias}`,
    source: 'keychain',
    alias,
    chain: orderChain(leaf, parsed).map((c) => c.der),
    leaf,
    info: describe(leaf),
    sign: (data) => nativeSign(alias, data),
  };
}

// ---------------------------------------------------------------- guardados en la app

/** Lo que se guarda en IndexedDB: la CryptoKey no es extraíble. */
export function toStored(signer) {
  return { id: signer.id, source: signer.source, key: signer.key, chain: signer.chain, added: Date.now() };
}

export function fromStored(record) {
  return makeSigner(record);
}

export async function fingerprint(derBytes) {
  return toBase64(await sha256(derBytes));
}
