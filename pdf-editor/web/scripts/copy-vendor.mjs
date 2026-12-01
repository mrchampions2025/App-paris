// Copia a public/vendor los ficheros que las librerías cargan en tiempo de
// ejecución (no pasan por el empaquetador): datos de pdf.js y motor + idiomas
// de Tesseract. Así la app funciona 100 % sin conexión.
import { cpSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(root, 'node_modules');
const out = join(root, 'public', 'vendor');

export const OCR_LANGS = ['spa', 'eng', 'fra', 'por', 'deu', 'ita', 'cat'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// pdf.js: mapas de caracteres CJK, fuentes estándar y decodificadores wasm.
const pdfjs = join(nm, 'pdfjs-dist');
cpSync(join(pdfjs, 'cmaps'), join(out, 'pdfjs', 'cmaps'), { recursive: true });
cpSync(join(pdfjs, 'standard_fonts'), join(out, 'pdfjs', 'standard_fonts'), { recursive: true });
cpSync(join(pdfjs, 'iccs'), join(out, 'pdfjs', 'iccs'), { recursive: true });
mkdirSync(join(out, 'pdfjs', 'wasm'), { recursive: true });
for (const f of readdirSync(join(pdfjs, 'wasm'))) {
  if (/\.(wasm|js)$/.test(f) && !f.startsWith('quickjs')) {
    cpSync(join(pdfjs, 'wasm', f), join(out, 'pdfjs', 'wasm', f));
  }
}

// Tesseract: worker, núcleos LSTM (con y sin SIMD) y datos de idioma.
const tess = join(out, 'tesseract');
mkdirSync(join(tess, 'core'), { recursive: true });
mkdirSync(join(tess, 'lang'), { recursive: true });
cpSync(join(nm, 'tesseract.js', 'dist', 'worker.min.js'), join(tess, 'worker.min.js'));
for (const f of readdirSync(join(nm, 'tesseract.js-core'))) {
  if (/-lstm\.wasm\.js$/.test(f)) cpSync(join(nm, 'tesseract.js-core', f), join(tess, 'core', f));
}
for (const lang of OCR_LANGS) {
  const src = join(nm, '@tesseract.js-data', lang, '4.0.0_best_int', `${lang}.traineddata.gz`);
  if (!existsSync(src)) throw new Error(`Falta el idioma OCR ${lang}: ejecuta npm install`);
  cpSync(src, join(tess, 'lang', `${lang}.traineddata.gz`));
}
console.log('vendor: listo →', out);
