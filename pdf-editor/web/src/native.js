// Puente con la carcasa Android (window.PliegoNative). En un navegador normal
// todo tiene alternativa web, así la app también sirve para desarrollo.
const native = window.PliegoNative || null;

export const isNative = !!native;

const listeners = new Set();
let exportWaiter = null;
let certWaiter = null;
const signWaiters = new Map();

window.__pliegoNative = (json) => {
  let event;
  try {
    event = JSON.parse(json);
  } catch {
    return;
  }
  if (event.type === 'exportDone' && exportWaiter) {
    const waiter = exportWaiter;
    exportWaiter = null;
    waiter(event);
  }
  if (event.type === 'certChosen' && certWaiter) {
    const waiter = certWaiter;
    certWaiter = null;
    waiter(event);
  }
  if (event.type === 'signed' && signWaiters.has(event.id)) {
    const waiter = signWaiters.get(event.id);
    signWaiters.delete(event.id);
    waiter(event);
  }
  for (const fn of listeners) fn(event);
};

export function onNativeEvent(fn) {
  listeners.add(fn);
}

/** Archivos que otra app nos ha pasado ("Abrir con", "Compartir"): [{url, name, mime}]. */
export function takePendingOpen() {
  if (!native) return [];
  try {
    return JSON.parse(native.takePendingOpen() || '[]');
  } catch {
    return [];
  }
}

function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

const yieldToUi = () => new Promise((resolve) => setTimeout(resolve));

/**
 * Entrega un archivo generado. action: 'save' | 'share' | 'print'.
 * Resuelve con {ok, cancelled?, name?, error?}.
 */
export async function deliverFile(bytes, name, mime, action) {
  if (native) {
    const id = native.beginExport(name, mime);
    const CHUNK = 384 * 1024; // múltiplo de 3: cada trozo es base64 válido por sí mismo
    for (let offset = 0; offset < bytes.length; offset += CHUNK) {
      if (!native.appendExport(id, toBase64(bytes.subarray(offset, offset + CHUNK)))) {
        return { ok: false, error: 'write' };
      }
      await yieldToUi();
    }
    const result = new Promise((resolve) => { exportWaiter = resolve; });
    if (!native.finishExport(id, action)) {
      exportWaiter = null;
      return { ok: false, error: 'finish' };
    }
    return result;
  }

  const blob = new Blob([bytes], { type: mime });
  if (action === 'share' && navigator.canShare) {
    const file = new File([blob], name, { type: mime });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: name });
        return { ok: true };
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: false, cancelled: true };
      }
    }
  }
  const url = URL.createObjectURL(blob);
  if (action === 'print') {
    window.open(url, '_blank');
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { ok: true, name };
}

export async function copyText(text) {
  if (native) {
    native.copyText(text);
    return true;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function canShareText() {
  return !!native || !!navigator.share;
}

export async function shareText(text, title) {
  if (native) native.shareText(text, title);
  else await navigator.share?.({ text, title }).catch(() => {});
}

/** Ajusta los iconos de las barras del sistema al tema claro/oscuro. */
export function syncTheme() {
  if (!native) return;
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (dark ? '#111514' : '#f4f6f5');
  native.setTheme(dark, bg);
}

export function appVersion() {
  try {
    return native ? native.appVersion() : 'web';
  } catch {
    return '';
  }
}

// ---- certificados instalados en Android (almacén de claves del sistema)

export const hasSystemCertificates = !!native?.chooseCertificate;

/**
 * Abre el selector de certificados de Android. Resuelve con
 * {alias, chain:[base64 DER…]} o null si se cancela.
 */
export function chooseSystemCertificate() {
  if (!hasSystemCertificates) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    certWaiter = (event) => {
      if (event.ok) resolve({ alias: event.alias, chain: event.chain });
      else if (event.cancelled) resolve(null);
      else reject(new Error(event.error || 'certificate'));
    };
    native.chooseCertificate();
  });
}

/** Pide al sistema que firme `bytes` (SHA-256) con la clave del alias dado. */
export function systemSign(alias, bytes) {
  return new Promise((resolve, reject) => {
    const id = Math.random().toString(36).slice(2);
    signWaiters.set(id, (event) => {
      if (event.ok) resolve(Uint8Array.from(atob(event.signature), (c) => c.charCodeAt(0)));
      else reject(new Error(event.error || 'sign'));
    });
    native.signWithCertificate(id, alias, toBase64(bytes));
  });
}
