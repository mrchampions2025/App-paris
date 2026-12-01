// Apertura de archivos con petición de contraseña cuando hace falta.
import { promptDialog } from './ui/sheets.js';
import { t } from './i18n.js';

export function askPassword(wrong) {
  return promptDialog({
    title: t('passwordTitle'),
    body: t('passwordBody'),
    error: wrong ? t('passwordWrong') : null,
    type: 'password',
    placeholder: t('password'),
    okLabel: t('open'),
  });
}

/** Añade un PDF al documento; devuelve la fuente o null si el usuario cancela la contraseña. */
export async function addSourceInteractive(doc, bytes) {
  let password;
  for (;;) {
    try {
      return await doc.addSource(bytes, password);
    } catch (err) {
      if (err?.name !== 'PasswordError') throw err;
      password = await askPassword(err.wrong);
      if (password == null) return null;
    }
  }
}

export function isPdfBytes(bytes) {
  const head = String.fromCharCode(...bytes.subarray(0, Math.min(1024, bytes.length)));
  return head.includes('%PDF-');
}
