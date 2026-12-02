// Firma digital con certificado: elegir el certificado y las opciones.
// Colocar el sello y firmar lo hace el editor (ver Editor.beginStamp / signAndDeliver).
import { h, readFileBytes } from '../util.js';
import { t, locale } from '../i18n.js';
import { icon } from './icons.js';
import { sheet, toast, promptDialog, confirmDialog, pickFiles, progress } from './sheets.js';
import { importP12, createOwnIdentity, keychainSigner, toStored, fromStored } from '../pdf/certs.js';
import { listCerts, saveCert, deleteCert } from '../store.js';
import { hasSystemCertificates, chooseSystemCertificate, systemSign } from '../native.js';

const day = (date) => (date ? date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

/** Líneas descriptivas de un certificado: emisor y validez. */
function validityLine(info) {
  if (info.expired) return { text: t('certExpired', day(info.notAfter)), bad: true };
  if (info.notYetValid) return { text: t('certNotYet', day(info.notBefore)), bad: true };
  return { text: t('certValidUntil', day(info.notAfter)), bad: false };
}

function certMeta(signer) {
  const { info } = signer;
  const validity = validityLine(info);
  return h('span', { class: 'cert-meta' },
    h('b', null, info.name, info.fnmt && h('span', { class: 'badge' }, 'FNMT')),
    h('small', null, t('certIssuedBy', info.selfSigned ? info.name : info.issuer)),
    h('small', { class: validity.bad ? 'bad' : '' }, validity.text),
  );
}

const ERRORS = { badFile: 'certBadFile', noKey: 'certNoKey', unsupportedKey: 'certUnsupported' };

async function fromFile() {
  const [file] = await pickFiles({ accept: '*/*' });
  if (!file) return null;
  const bytes = await readFileBytes(file);
  let wrong = false;
  for (;;) {
    const password = await promptDialog({
      title: t('certPasswordTitle'),
      body: t('certPasswordBody'),
      error: wrong ? t('certWrongPassword') : null,
      type: 'password',
      placeholder: t('password'),
    });
    if (password == null) return null;
    try {
      return await importP12(bytes, password);
    } catch (err) {
      if (err?.code === 'password') {
        wrong = true;
        continue;
      }
      toast(t(ERRORS[err?.code] || 'certBadFile'), 4200);
      return null;
    }
  }
}

async function fromSystem() {
  try {
    const picked = await chooseSystemCertificate();
    if (!picked) return null;
    return keychainSigner(picked.alias, picked.chain, systemSign);
  } catch (err) {
    console.error('system certificate', err);
    toast(t(err?.code === 'unsupportedKey' ? 'certUnsupported' : 'certSystemFailed'), 4200);
    return null;
  }
}

async function ownIdentity() {
  const name = await promptDialog({ title: t('certOwn'), body: t('certSelfSigned'), placeholder: t('certOwnName') });
  if (!name || !name.trim()) return null;
  const busy = progress(t('opening'));
  try {
    const signer = await createOwnIdentity(name.trim());
    await saveCert(toStored(signer)); // una identidad propia solo sirve si se conserva
    signer.stored = true;
    return signer;
  } catch (err) {
    console.error('own identity', err);
    toast(t('certUnsupported'));
    return null;
  } finally {
    busy.close();
  }
}

/** Paso 1: lista de certificados disponibles. Resuelve con un firmante o null. */
function pickSigner() {
  return new Promise((resolve) => {
    const saved = h('div', { class: 'cert-list' });
    const savedBlock = h('div', { class: 'form', hidden: true }, h('label', null, t('certSaved')), saved);
    let done = false;
    const finish = (signer) => {
      if (done) return;
      done = true;
      layer.close();
      resolve(signer);
    };
    const source = (iconName, label, sub, load) => h('button', {
      class: 'action-item',
      onClick: async () => {
        const signer = await load();
        if (signer) finish(signer);
      },
    }, icon(iconName), h('span', { class: 'action-text' }, h('span', null, label), h('small', null, sub)));

    const paintSaved = async () => {
      const records = await listCerts();
      const items = [];
      for (const record of records) {
        let signer;
        try {
          signer = fromStored(record);
          signer.stored = true;
        } catch {
          continue;
        }
        items.push(h('div', { class: 'cert-item' },
          h('button', { class: 'cert-pick', onClick: () => finish(signer) }, icon('certificate'), certMeta(signer)),
          h('button', {
            class: 'icon-btn', 'aria-label': t('remove'),
            onClick: async () => {
              if (await confirmDialog({ title: t('certDeleteQ'), body: signer.info.name, okLabel: t('remove'), danger: true })) {
                await deleteCert(record.id);
                paintSaved();
              }
            },
          }, icon('trash', 20)),
        ));
      }
      saved.replaceChildren(...items);
      savedBlock.hidden = items.length === 0;
    };

    const layer = sheet({
      title: t('certTitle'),
      content: h('div', { class: 'form' },
        savedBlock,
        h('div', { class: 'action-list' },
          hasSystemCertificates && source('phone', t('certSystem'), t('certSystemSub'), fromSystem),
          source('key', t('certFile'), t('certFileSub'), fromFile),
          source('idcard', t('certOwn'), t('certOwnSub'), ownIdentity),
        ),
      ),
    });
    paintSaved();
    layer.closed.then(() => finish(null));
  });
}

/** Paso 2: resumen del certificado y opciones. Resuelve con {reason, visible} o null. */
function pickOptions(signer) {
  return new Promise((resolve) => {
    const { info } = signer;
    const blocked = info.expired || info.notYetValid;
    const reason = h('input', { class: 'field', type: 'text', placeholder: t('signReason'), maxlength: 80, autocomplete: 'off' });
    const visible = h('input', { type: 'checkbox', checked: true });
    const remember = h('input', { type: 'checkbox' });
    const canRemember = signer.source === 'p12' && !signer.stored;
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      layer.close();
      resolve(value);
    };
    const go = h('button', {
      class: 'btn primary wide',
      disabled: blocked,
      onClick: async () => {
        if (canRemember && remember.checked) {
          try {
            await saveCert(toStored(signer));
            signer.stored = true;
          } catch (err) {
            console.warn('save certificate', err);
          }
        }
        finish({ reason: reason.value.trim(), visible: visible.checked });
      },
    }, icon('certificate', 20), visible.checked ? t('signContinue') : t('signNow'));
    visible.addEventListener('change', () => { go.lastChild.textContent = visible.checked ? t('signContinue') : t('signNow'); });

    const layer = sheet({
      title: t('signOptions'),
      content: h('div', { class: 'form' },
        h('div', { class: 'cert-card' }, icon('certificate', 26), certMeta(signer)),
        info.selfSigned && h('p', { class: 'note' }, t('certSelfSigned')),
        reason,
        h('label', { class: 'switch' }, visible, h('span', null, t('signVisible'))),
        canRemember && h('label', { class: 'switch' }, remember, h('span', null, t('signRemember'), h('small', null, t('signRememberNote')))),
        go,
      ),
    });
    layer.closed.then(() => finish(null));
  });
}

/** Recorre los dos pasos. Resuelve con {signer, reason, visible} o null si se cancela. */
export async function chooseSignature() {
  const signer = await pickSigner();
  if (!signer) return null;
  const options = await pickOptions(signer);
  if (!options) return null;
  return { signer, ...options };
}
