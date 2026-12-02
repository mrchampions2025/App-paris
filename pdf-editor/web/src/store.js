// Copias de trabajo en IndexedDB: permiten retomar un documento desde
// "Recientes" con todos sus cambios, aunque Android cierre la app.
import { Doc } from './pdf/doc.js';

const DB_NAME = 'pliego';
const MAX_RECENTS = 12;
let dbPromise = null;

function db() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      const d = req.result;
      const ensure = (name, options) => { if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, options); };
      ensure('docs', { keyPath: 'id' }); // ficha para la lista
      ensure('state'); // páginas, objetos, OCR (cambia a menudo)
      ensure('blobs'); // bytes de PDF fuente e imágenes (se escriben una vez)
      ensure('certs', { keyPath: 'id' }); // certificados guardados (clave no extraíble)
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

const wrap = (req) => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const txDone = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error);
});

export async function listDocs() {
  try {
    const d = await db();
    const all = await wrap(d.transaction('docs').objectStore('docs').getAll());
    return all.sort((a, b) => b.updated - a.updated);
  } catch {
    return [];
  }
}

const written = new Map(); // docId → Set de claves de blob ya guardadas en esta sesión

/** Guarda el documento. `thumb` es una miniatura (data URL) opcional. */
export async function saveDoc(doc, thumb) {
  const d = await db();
  const done = written.get(doc.id) || new Set();
  written.set(doc.id, done);
  const tx = d.transaction(['docs', 'state', 'blobs'], 'readwrite');
  const blobs = tx.objectStore('blobs');
  let size = 0;
  for (const src of doc.sources.values()) {
    size += src.bytes.length;
    const key = `${doc.id}/src/${src.id}`;
    if (!done.has(key)) {
      blobs.put(src.bytes, key);
      done.add(key);
    }
  }
  for (const asset of doc.assets.values()) {
    const key = `${doc.id}/asset/${asset.id}`;
    if (!done.has(key)) {
      blobs.put(asset.bytes, key);
      done.add(key);
    }
  }
  tx.objectStore('state').put({
    name: doc.name,
    // El sello de firma que se está colocando es provisional: no se guarda.
    pages: doc.pages.map((p) => ({ ...p, objects: p.objects.filter((o) => o.type !== 'sigfield') })),
    // Las contraseñas no se guardan: se vuelven a pedir al reabrir.
    sources: [...doc.sources.values()].map((s) => ({ id: s.id, locked: !!s.password })),
    assets: [...doc.assets.values()].map((a) => ({ id: a.id, mime: a.mime, w: a.w, h: a.h })),
    ocr: [...doc.ocr.entries()],
  }, doc.id);
  const docs = tx.objectStore('docs');
  const previous = await wrap(docs.get(doc.id));
  docs.put({
    id: doc.id,
    name: doc.name,
    updated: Date.now(),
    pages: doc.pages.length,
    size,
    thumb: thumb || previous?.thumb || null,
  });
  await txDone(tx);
  await prune();
}

async function prune() {
  const all = await listDocs();
  for (const old of all.slice(MAX_RECENTS)) await deleteDoc(old.id);
}

export async function deleteDoc(id) {
  const d = await db();
  const tx = d.transaction(['docs', 'state', 'blobs'], 'readwrite');
  tx.objectStore('docs').delete(id);
  tx.objectStore('state').delete(id);
  tx.objectStore('blobs').delete(IDBKeyRange.bound(`${id}/`, `${id}/￿`));
  written.delete(id);
  await txDone(tx);
}

/**
 * Reconstruye un documento guardado. `askPassword(wrong)` se llama si alguna
 * fuente está cifrada y debe devolver la contraseña (o null para abandonar).
 */
export async function loadDoc(id, askPassword) {
  const d = await db();
  const tx = d.transaction(['state', 'blobs']);
  const state = await wrap(tx.objectStore('state').get(id));
  if (!state) return null;
  const blobs = tx.objectStore('blobs');
  const sourceBytes = await Promise.all(state.sources.map((s) => wrap(blobs.get(`${id}/src/${s.id}`))));
  const assetBytes = await Promise.all(state.assets.map((a) => wrap(blobs.get(`${id}/asset/${a.id}`))));

  const doc = new Doc(state.name);
  doc.id = id;
  const done = new Set();
  for (let i = 0; i < state.sources.length; i++) {
    const bytes = sourceBytes[i];
    if (!bytes) return null;
    let password;
    for (;;) {
      try {
        await doc.addSource(new Uint8Array(bytes), password, state.sources[i].id);
        break;
      } catch (err) {
        if (err?.name !== 'PasswordError') throw err;
        password = await askPassword(err.wrong);
        if (password == null) {
          doc.destroy();
          return null;
        }
      }
    }
    done.add(`${id}/src/${state.sources[i].id}`);
  }
  state.assets.forEach((a, i) => {
    if (assetBytes[i]) {
      doc.addAsset(new Uint8Array(assetBytes[i]), a.mime, a.w, a.h, a.id);
      done.add(`${id}/asset/${a.id}`);
    }
  });
  doc.pages = state.pages.filter((p) => doc.sources.has(p.src) && doc.sources.get(p.src).pages[p.index]);
  for (const page of doc.pages) {
    page.objects = page.objects.filter((o) => o.type !== 'image' || doc.assets.has(o.asset));
  }
  doc.ocr = new Map(state.ocr || []);
  written.set(id, done);
  doc.resetHistory();
  return doc;
}

// ---- certificados guardados en la app

export async function listCerts() {
  try {
    const d = await db();
    const all = await wrap(d.transaction('certs').objectStore('certs').getAll());
    return all.sort((a, b) => b.added - a.added);
  } catch {
    return [];
  }
}

export async function saveCert(record) {
  const d = await db();
  const tx = d.transaction('certs', 'readwrite');
  tx.objectStore('certs').put(record);
  await txDone(tx);
}

export async function deleteCert(id) {
  const d = await db();
  const tx = d.transaction('certs', 'readwrite');
  tx.objectStore('certs').delete(id);
  await txDone(tx);
}
