// Genera los PDF de muestra que usan las pruebas de interfaz.
import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(out, { recursive: true });

const pdf = await PDFDocument.create();
const helv = await pdf.embedFont(StandardFonts.Helvetica);
const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
const times = await pdf.embedFont(StandardFonts.TimesRoman);
for (let n = 1; n <= 3; n++) {
  const p = pdf.addPage([595.28, 841.89]);
  p.drawRectangle({ x: 0, y: 771.89, width: 595.28, height: 70, color: rgb(0.06, 0.3, 0.42) });
  p.drawText('Reformas Albaicin S.L.', { x: 48, y: 797, size: 22, font: bold, color: rgb(1, 1, 1) });
  p.drawText(`Presupuesto n.º 2024-0${n}`, { x: 48, y: 730, size: 16, font: bold });
  p.drawText('Cliente: Juan Garcia Lopez', { x: 48, y: 700, size: 12, font: helv });
  p.drawText('Fecha: 12 de marzo de 2024', { x: 360, y: 700, size: 12, font: helv });
  p.drawText('Direccion: Calle Mayor 14, 2.º B, 18010 Granada', { x: 48, y: 682, size: 12, font: helv });
  const rows = [['Pintura de salon y pasillo', '480,00'], ['Cambio de suelo laminado', '1.250,00'], ['Instalacion electrica cocina', '390,00']];
  rows.forEach(([a, b], i) => {
    p.drawText(a, { x: 48, y: 630 - i * 22, size: 11, font: helv });
    p.drawText(`${b} EUR`, { x: 440, y: 630 - i * 22, size: 11, font: helv });
  });
  p.drawLine({ start: { x: 48, y: 560 }, end: { x: 547, y: 560 }, thickness: 0.8 });
  p.drawText('Total: 2.120,00 EUR', { x: 400, y: 538, size: 13, font: bold, color: rgb(0.7, 0.1, 0.1) });
  const body = ['Este presupuesto tiene una validez de treinta dias naturales desde', 'la fecha de emision. Los trabajos comenzaran en un plazo maximo', 'de dos semanas tras la aceptacion por escrito del cliente.'];
  body.forEach((line, i) => p.drawText(line, { x: 48, y: 480 - i * 17, size: 12, font: times }));
  p.drawText(`Pagina ${n} de 3`, { x: 265, y: 40, size: 9, font: helv, color: rgb(0.4, 0.4, 0.4) });
}
writeFileSync(join(out, 'presupuesto.pdf'), await pdf.save());
// Certificados de prueba con la misma forma que los de persona física de la
// FNMT (nombre "APELLIDOS NOMBRE - NIF", emisor intermedio). Son locales y
// ficticios: sirven solo para verificar la firma con openssl y pdfsig.
const certs = join(out, 'certs');
if (!existsSync(join(certs, 'usuario.p12'))) {
  mkdirSync(certs, { recursive: true });
  const ssl = (...args) => execFileSync('openssl', args, { cwd: certs, stdio: ['ignore', 'ignore', 'pipe'] });
  writeFileSync(join(certs, 'ca.ext'), 'basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\n');
  writeFileSync(join(certs, 'user.ext'), 'basicConstraints=CA:FALSE\nkeyUsage=critical,digitalSignature,nonRepudiation\n');
  ssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'raiz.key', '-out', 'raiz.pem', '-days', '3650', '-utf8',
    '-subj', '/C=ES/O=PRUEBAS LOCALES PLIEGO/CN=AC RAIZ DE PRUEBA', '-addext', 'basicConstraints=critical,CA:TRUE');
  ssl('req', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'ac.key', '-out', 'ac.csr', '-utf8',
    '-subj', '/C=ES/O=PRUEBAS LOCALES PLIEGO/OU=Ceres/CN=AC FNMT Usuarios (PRUEBA LOCAL)');
  ssl('x509', '-req', '-in', 'ac.csr', '-CA', 'raiz.pem', '-CAkey', 'raiz.key', '-CAcreateserial', '-out', 'ac.pem', '-days', '3000', '-extfile', 'ca.ext');
  const subject = '/C=ES/serialNumber=IDCES-00000000T/GN=JUAN/SN=ESPAÑOL ESPAÑOL/CN=ESPAÑOL ESPAÑOL JUAN - 00000000T';
  ssl('req', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'usuario.key', '-out', 'usuario.csr', '-utf8', '-subj', subject);
  ssl('x509', '-req', '-in', 'usuario.csr', '-CA', 'ac.pem', '-CAkey', 'ac.key', '-CAcreateserial', '-out', 'usuario.pem', '-days', '1400', '-extfile', 'user.ext');
  ssl('pkcs12', '-export', '-inkey', 'usuario.key', '-in', 'usuario.pem', '-certfile', 'ac.pem', '-name', 'ESPAÑOL ESPAÑOL JUAN', '-out', 'usuario.p12', '-passout', 'pass:1234');
  // Formato antiguo (3DES/RC2), el que generan Windows y Firefox al exportar.
  try {
    ssl('pkcs12', '-export', '-legacy', '-inkey', 'usuario.key', '-in', 'usuario.pem', '-certfile', 'ac.pem', '-out', 'usuario-antiguo.p12', '-passout', 'pass:clave antigua');
  } catch {
    console.log('aviso: openssl sin proveedor "legacy"; se omite el .p12 antiguo');
  }
  // Certificado caducado.
  writeFileSync(join(certs, 'ca.cnf'), '[ca]\ndefault_ca=d\n[d]\ndir=.\ndatabase=index.txt\nnew_certs_dir=.\nserial=serie.txt\ndefault_md=sha256\npolicy=p\nunique_subject=no\n' +
    '[p]\ncountryName=optional\nserialNumber=optional\ngivenName=optional\nsurname=optional\ncommonName=supplied\n');
  writeFileSync(join(certs, 'index.txt'), '');
  writeFileSync(join(certs, 'serie.txt'), '1000\n');
  ssl('ca', '-batch', '-config', 'ca.cnf', '-utf8', '-cert', 'ac.pem', '-keyfile', 'ac.key', '-in', 'usuario.csr', '-out', 'caducado.pem',
    '-startdate', '20220101000000Z', '-enddate', '20240101000000Z', '-extfile', 'user.ext', '-notext');
  ssl('pkcs12', '-export', '-inkey', 'usuario.key', '-in', 'caducado.pem', '-out', 'caducado.p12', '-passout', 'pass:1234');
  // Clave de curva elíptica.
  ssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', 'ec.key');
  ssl('req', '-new', '-key', 'ec.key', '-out', 'ec.csr', '-utf8', '-subj', '/C=ES/CN=PRUEBA CURVA ELIPTICA');
  ssl('x509', '-req', '-in', 'ec.csr', '-CA', 'ac.pem', '-CAkey', 'ac.key', '-CAcreateserial', '-out', 'ec.pem', '-days', '1400', '-extfile', 'user.ext');
  ssl('pkcs12', '-export', '-inkey', 'ec.key', '-in', 'ec.pem', '-certfile', 'ac.pem', '-out', 'ec.p12', '-passout', 'pass:1234');
  ssl('pkcs8', '-topk8', '-nocrypt', '-in', 'usuario.key', '-outform', 'DER', '-out', 'usuario.pk8');
  writeFileSync(join(certs, 'cadena.pem'), readFileSync(join(certs, 'ac.pem')) + '' + readFileSync(join(certs, 'raiz.pem')));
}
console.log('muestras en', out);
