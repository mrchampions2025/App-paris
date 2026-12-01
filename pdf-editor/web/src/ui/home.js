// Pantalla inicial: acciones para empezar y documentos recientes.
import { h, fmtBytes, fmtDate } from '../util.js';
import { t, locale } from '../i18n.js';
import { icon } from './icons.js';
import { confirmDialog, pickFiles } from './sheets.js';
import { listDocs, deleteDoc } from '../store.js';

const LOGO = `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
  <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#12957b"/><stop offset="1" stop-color="#0a5c4d"/></linearGradient></defs>
  <rect width="48" height="48" rx="12" fill="url(#lg)"/>
  <path d="M15 10h12l7 7v19a2.500 2.500 0 01-2.500 2.500h-16.500a2.500 2.500 0 01-2.500-2.500v-23.500a2.500 2.500 0 012.500-2.500z" fill="#fff"/>
  <path d="M27 10l7 7h-5a2 2 0 01-2-2z" fill="#bfe8dd"/>
  <rect x="17" y="21" width="11" height="2" rx="1" fill="#0e7c66"/><rect x="17" y="26" width="7" height="2" rx="1" fill="#0e7c66"/><rect x="17" y="31" width="5" height="2" rx="1" fill="#0e7c66"/>
  <path d="M26.500 25.500h4M28.500 25.500v9M26.500 34.500h4" stroke="#f5a524" stroke-width="1.800" stroke-linecap="round" fill="none"/>
</svg>`;

export class Home {
  constructor(app) {
    this.app = app;
    this.list = h('div', { class: 'recents' });
    const quick = (iconName, label, onClick) => h('button', { onClick }, icon(iconName, 26), h('span', null, label));
    this.el = h('div', { class: 'home' },
      h('div', { class: 'brand' }, h('span', { class: 'logo', html: LOGO }), h('h1', null, t('appName'))),
      h('p', { class: 'tagline' }, t('tagline')),
      h('button', { class: 'hero-btn', onClick: () => this.pick('application/pdf', false) }, icon('file', 26), t('openPdf')),
      h('div', { class: 'quick' },
        quick('camera', t('scan'), () => this.pick('image/*', false, true)),
        quick('image', t('fromImages'), () => this.pick('image/*', true)),
        quick('blank', t('blankDoc'), () => app.newBlank()),
      ),
      h('h2', { class: 'section' }, t('recents')),
      this.list,
      h('p', { class: 'privacy' }, icon('shield', 18), t('privacy')),
    );
  }

  async pick(accept, multiple, capture = false) {
    const files = await pickFiles({ accept, multiple, capture });
    if (files.length) this.app.openFiles(files);
  }

  async refresh() {
    const docs = await listDocs();
    if (!docs.length) {
      this.list.replaceChildren(h('div', { class: 'empty' }, t('noRecents')));
      return;
    }
    this.list.replaceChildren(...docs.map((doc) => h('div', { class: 'recent' },
      h('button', { class: 'recent-open', onClick: () => this.app.openRecent(doc.id) },
        h('span', { class: 'thumb', style: doc.thumb ? { backgroundImage: `url("${doc.thumb}")` } : null }),
        h('span', { class: 'meta' },
          h('span', { class: 'name' }, doc.name),
          h('span', { class: 'sub' }, `${t('pagesCount', doc.pages)} · ${fmtBytes(doc.size)} · ${fmtDate(doc.updated, locale)}`),
        ),
      ),
      h('button', {
        class: 'icon-btn', 'aria-label': t('remove'), title: t('remove'),
        onClick: async () => {
          const ok = await confirmDialog({ title: t('removeRecentQ'), body: t('removeRecentBody'), okLabel: t('remove'), danger: true });
          if (ok) {
            await deleteDoc(doc.id);
            this.refresh();
          }
        },
      }, icon('trash', 20)),
    )));
  }
}
