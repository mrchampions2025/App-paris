// Genera los PDF de muestra que usan las pruebas de interfaz.
import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import { mkdirSync, writeFileSync } from 'node:fs';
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
console.log('muestras en', out);
