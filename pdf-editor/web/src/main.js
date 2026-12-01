import './styles.css';
import { fileBaseName, readFileBytes } from './util.js';
import { t } from './i18n.js';
import { loadFonts } from './pdf/fonts.js';
import { Doc } from './pdf/doc.js';
import { blankPdf, imagesToPdf } from './pdf/exporter.js';
import { Home } from './ui/home.js';
import { Editor } from './ui/editor.js';
import { toast, progress, closeTopLayer } from './ui/sheets.js';
import { loadDoc } from './store.js';
import { addSourceInteractive, askPassword, isPdfBytes } from './open.js';
import { onNativeEvent, takePendingOpen, syncTheme } from './native.js';

class App {
  constructor(root) {
    this.root = root;
    this.home = new Home(this);
    this.editor = null;
    this.opening = false;
  }

  async start() {
    this.showHome();
    syncTheme();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);
    // Botón Atrás de Android: lo gestiona la web y avisa a la carcasa de si lo ha usado.
    window.__pliegoBack = () => {
      if (closeTopLayer()) return true;
      if (this.editor) return this.editor.handleBack();
      return false;
    };
    onNativeEvent((event) => { if (event.type === 'open') this.openIncoming(); });
    await loadFonts().catch((err) => console.error('fonts', err));
    this.openIncoming();
  }

  showHome() {
    this.editor = null;
    this.root.replaceChildren(this.home.el);
    this.home.refresh();
  }

  openEditor(doc) {
    this.editor?.destroy();
    doc.resetHistory();
    this.editor = new Editor(this, doc);
    this.root.replaceChildren();
    this.editor.mount(this.root);
  }

  /** Archivos recibidos desde otra app a través de la carcasa Android. */
  async openIncoming() {
    const pending = takePendingOpen();
    if (!pending.length) return;
    const files = [];
    for (const item of pending) {
      try {
        const res = await fetch(item.url);
        if (!res.ok) throw new Error(String(res.status));
        files.push(new File([await res.blob()], item.name || 'documento.pdf', { type: item.mime || '' }));
      } catch (err) {
        console.error('incoming', err);
      }
    }
    if (files.length) this.openFiles(files);
    else toast(t('cantOpen'));
  }

  /** Abre PDF (uno o varios, unidos) o convierte imágenes en un PDF nuevo. */
  async openFiles(files) {
    if (this.opening) return;
    this.opening = true;
    if (this.editor) await this.editor.persist(true).catch(() => {});
    const busy = progress(t('opening'));
    let doc = null;
    try {
      const pdfs = [];
      const images = [];
      for (const file of files) {
        const bytes = await readFileBytes(file);
        if (isPdfBytes(bytes)) pdfs.push({ file, bytes });
        else if (/^image\//.test(file.type) || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(file.name)) images.push(file);
      }
      if (pdfs.length) {
        doc = new Doc(fileBaseName(pdfs[0].file.name) || t('untitled'));
        for (const { bytes } of pdfs) {
          let source;
          try {
            source = await doc.addSource(bytes);
          } catch (err) {
            if (err?.name !== 'PasswordError') throw err;
            busy.close();
            source = await addSourceInteractive(doc, bytes);
          }
          if (source) doc.pages.push(...doc.makePages(source));
        }
      } else if (images.length) {
        doc = new Doc(`${t('scanName')} ${new Date().toLocaleDateString()}`.replace(/\//g, '-'));
        const source = await doc.addSource(await imagesToPdf(images, (a, b) => busy.update(null, a / b)));
        doc.pages.push(...doc.makePages(source));
      } else {
        toast(t('notSupported'));
      }
      if (doc && doc.pages.length) {
        this.openEditor(doc);
        doc = null;
      }
    } catch (err) {
      console.error('open', err);
      toast(t('cantOpen'));
    } finally {
      doc?.destroy();
      busy.close();
      this.opening = false;
    }
  }

  async openRecent(id) {
    if (this.opening) return;
    this.opening = true;
    const busy = progress(t('opening'));
    try {
      const doc = await loadDoc(id, (wrong) => { busy.close(); return askPassword(wrong); });
      if (doc && doc.pages.length) this.openEditor(doc);
      else if (doc) doc.destroy();
    } catch (err) {
      console.error('recent', err);
      toast(t('cantOpen'));
    } finally {
      busy.close();
      this.opening = false;
    }
  }

  async newBlank() {
    try {
      const doc = new Doc(t('untitled'));
      const source = await doc.addSource(await blankPdf());
      doc.pages.push(...doc.makePages(source));
      this.openEditor(doc);
    } catch (err) {
      console.error('blank', err);
      toast(t('cantOpen'));
    }
  }
}

const app = new App(document.getElementById('app'));
window.pliego = app;
app.start();
// Evita el menú contextual del WebView al mantener pulsado fuera de campos de texto.
document.addEventListener('contextmenu', (e) => {
  if (!e.target.closest?.('input, textarea, [contenteditable]')) e.preventDefault();
});
