'use strict';
// Plantillas HTML renderizadas en servidor (sin framework). `html` escapa todo por defecto.

class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = (s) => new Safe(String(s));
function esc(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(esc).join('');
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => { out += esc(v) + strings[i + 1]; });
  return new Safe(out);
}

const fmtDate = (ts, tz = 'Europe/Madrid') =>
  ts ? new Intl.DateTimeFormat('es-ES', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts)) : '—';
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : '—');
const MODE_LABEL = { review: 'Directo a reseña de Google', landing: 'Mini-web del negocio', url: 'Enlace personalizado' };
const SOURCE_LABEL = { nfc: 'NFC', qr: 'QR pegatina', poster: 'QR cartel', link: 'Enlace' };
const DEVICE_LABEL = { mobile: 'Móvil', tablet: 'Tablet', desktop: 'Ordenador' };

// ---------- Gráficos SVG ----------
function barChart(items, { height = 140, width = 600, color = '#1a73e8', labelEvery = 1, labelFmt = (k) => k } = {}) {
  const max = Math.max(1, ...items.map((i) => i.n));
  const n = items.length || 1;
  const W = width; const H = height; const pad = 18;
  const bw = W / n;
  let bars = '';
  items.forEach((it, i) => {
    const h = ((H - pad - 14) * it.n) / max;
    const x = i * bw + bw * 0.12;
    bars += `<rect x="${x.toFixed(1)}" y="${(H - pad - h).toFixed(1)}" width="${(bw * 0.76).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${color}"><title>${esc(labelFmt(it.k))}: ${it.n}</title></rect>`;
    if (it.n && n <= 31) bars += `<text x="${(x + bw * 0.38).toFixed(1)}" y="${(H - pad - h - 3).toFixed(1)}" font-size="10" text-anchor="middle" fill="#555">${it.n}</text>`;
    if (i % labelEvery === 0) bars += `<text x="${(x + bw * 0.38).toFixed(1)}" y="${H - 4}" font-size="10" text-anchor="middle" fill="#888">${esc(labelFmt(it.k))}</text>`;
  });
  return raw(`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${bars}</svg>`);
}

function hbars(items, labels = {}) {
  const total = items.reduce((a, i) => a + i.n, 0) || 1;
  return html`<ul class="hbars">${items.slice(0, 8).map((i) => html`<li><span>${labels[i.k] || i.k}</span><b style="width:${raw(Math.max(2, (i.n / total) * 100).toFixed(1))}%"></b><em>${i.n} · ${pct(i.n, total)}</em></li>`)}</ul>`;
}

// ---------- Layout ----------
function layout({ title, user, brand, body, bare = false }) {
  return html`<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · ${brand}</title>
<link rel="stylesheet" href="/static/style.css">
<link rel="manifest" href="/static/manifest.webmanifest">
<meta name="theme-color" content="#1a73e8">
</head><body>
${bare ? '' : html`<header class="top"><a class="logo" href="/">★ ${brand}</a><nav>
${user ? html`<a href="/panel">Mi panel</a>${user.is_admin ? html`<a href="/admin">Fábrica</a>` : ''}<form method="post" action="/logout" class="inline"><button class="link">Salir</button></form>`
    : html`<a href="/login">Entrar</a><a class="btn small" href="/registro">Crear cuenta</a>`}
</nav></header>`}
<main class="${bare ? 'bare' : 'wrap'}">${body}</main>
</body></html>`;
}

// ---------- Páginas públicas ----------
function homePage({ brand, user }) {
  return layout({ title: 'Más reseñas en Google con un toque', brand, user, body: html`
<section class="hero">
  <h1>Más reseñas en Google<br>con un simple toque</h1>
  <p class="lead">Pegatinas y placas NFC + QR para tu mostrador. El cliente acerca el móvil y aparece directamente el formulario de reseña de tu negocio. Sin apps.</p>
  <p><a class="btn" href="/registro">Activar mi pegatina</a> <a class="btn ghost" href="#como">Cómo funciona</a></p>
</section>
<section id="como" class="grid3">
  <div class="card"><h3>1 · Escanea</h3><p>Escanea el QR de tu pegatina nueva o acércale el móvil.</p></div>
  <div class="card"><h3>2 · Regístrate</h3><p>Crea tu cuenta e introduce el PIN de 6 cifras que viene en el embalaje.</p></div>
  <div class="card"><h3>3 · Busca tu negocio</h3><p>Elige tu ficha de Google y listo: cada toque abre tu formulario de reseña.</p></div>
</section>
<section class="grid3">
  <div class="card"><h3>📊 Analíticas reales</h3><p>Toques NFC vs QR, horas punta, dispositivos, idiomas y qué pegatina o empleado rinde más.</p></div>
  <div class="card"><h3>🔁 Enlace dinámico</h3><p>Cambia el destino cuando quieras: Google, TripAdvisor, tu carta, Instagram… sin cambiar la pegatina.</p></div>
  <div class="card"><h3>🌍 Multi-idioma</h3><p>La mini-web se muestra en el idioma del móvil del cliente (7 idiomas). Ideal para zonas turísticas.</p></div>
  <div class="card"><h3>💬 Buzón privado</h3><p>Todos los clientes ven el botón de Google y, además, un buzón para sugerencias privadas.</p></div>
  <div class="card"><h3>🧾 Cartel gratis</h3><p>Genera e imprime carteles A5/A6 con tu QR para mesas y escaparates.</p></div>
  <div class="card"><h3>🏢 Multi-local</h3><p>Gestiona varios negocios desde una cuenta. Perfecto para agencias y franquicias.</p></div>
</section>`});
}

function authPage({ mode, error, next, email, brand, intro }) {
  const isReg = mode === 'registro';
  return layout({ title: isReg ? 'Crear cuenta' : 'Entrar', brand, user: null, body: html`
<section class="narrow card">
  <h1>${isReg ? 'Crear cuenta' : 'Entrar'}</h1>
  ${intro ? html`<p class="muted">${intro}</p>` : ''}
  ${error ? html`<p class="error">${error}</p>` : ''}
  <form method="post" action="/${isReg ? 'registro' : 'login'}">
    <input type="hidden" name="next" value="${next || ''}">
    ${isReg ? html`<label>Nombre<input name="name" autocomplete="name"></label>` : ''}
    <label>Email<input name="email" type="email" required autocomplete="email" value="${email || ''}"></label>
    <label>Contraseña<input name="password" type="password" required minlength="8" autocomplete="${isReg ? 'new-password' : 'current-password'}"></label>
    <button class="btn full">${isReg ? 'Crear cuenta' : 'Entrar'}</button>
  </form>
  <p class="muted small">${isReg ? html`¿Ya tienes cuenta? <a href="/login?next=${encodeURIComponent(next || '')}">Entra</a>` : html`¿No tienes cuenta? <a href="/registro?next=${encodeURIComponent(next || '')}">Créala gratis</a>`}</p>
</section>`});
}

function messagePage({ title, msg, brand, user, link }) {
  return layout({ title, brand, user, body: html`<section class="narrow card center"><h1>${title}</h1><p>${msg}</p>${link ? html`<p><a class="btn" href="${link.href}">${link.text}</a></p>` : ''}</section>` });
}

function activatePage({ tag, user, businesses, error, brand }) {
  return layout({ title: 'Activar pegatina', brand, user, body: html`
<section class="narrow card">
  <h1>Activar pegatina <code>${tag.code}</code></h1>
  <p class="muted">Introduce el PIN de 6 cifras impreso en la tarjeta que viene en el embalaje. Así nadie más puede apropiarse de tu pegatina.</p>
  ${error ? html`<p class="error">${error}</p>` : ''}
  <form method="post" action="/activar/${tag.code}">
    <label>PIN<input name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code"></label>
    ${businesses.length ? html`<label>Negocio<select name="business_id">
        ${businesses.map((b) => html`<option value="${b.id}">${b.name}</option>`)}
        <option value="new">+ Nuevo negocio…</option></select></label>` : html`<input type="hidden" name="business_id" value="new">`}
    <label>Nombre del nuevo negocio <span class="muted">(si aplica)</span><input name="business_name" placeholder="Ej.: Bar La Plaza"></label>
    <label>Etiqueta de esta pegatina <span class="muted">(opcional)</span><input name="label" placeholder="Ej.: Barra, Mesa 4, Camarero Juan"></label>
    <button class="btn full">Activar</button>
  </form>
</section>`});
}

// ---------- Panel ----------
function panelHome({ user, businesses, brand }) {
  return layout({ title: 'Mi panel', brand, user, body: html`
<div class="row between"><h1>Mis negocios</h1><a class="btn small" href="/panel/nuevo">+ Añadir negocio</a></div>
${businesses.length ? html`<div class="grid3">${businesses.map((b) => html`
  <a class="card biz" href="/panel/n/${b.id}">
    <h3>${b.name}</h3>
    <p class="muted">${b.tags} pegatina(s) · ${b.scans30} escaneos (30 días)</p>
    ${b.review_url ? html`<span class="ok">✔ Enlace de reseña configurado</span>` : html`<span class="warn">⚠ Falta el enlace de reseña</span>`}
  </a>`)}</div>`
    : html`<div class="card center"><p>Todavía no tienes negocios. Escanea tu pegatina nueva para activarla, o crea un negocio.</p><a class="btn" href="/panel/nuevo">Crear negocio</a></div>`}
`});
}

function statBlock(stats, { showTags = true, tagLabels = {} } = {}) {
  const T = stats.totals;
  const labelEvery = stats.days > 31 ? 7 : stats.days > 14 ? 3 : 1;
  return html`
<div class="kpis">
  <div><b>${T.scans}</b><span>Escaneos</span></div>
  <div><b>${T.unique}</b><span>Visitantes únicos</span></div>
  <div><b>${T.nfc}</b><span>Toques NFC</span></div>
  <div><b>${T.qr + T.poster}</b><span>Escaneos QR</span></div>
  <div><b>${T.reviewClicks}</b><span>Clics a reseña*</span></div>
  <div><b>${T.feedback}</b><span>Mensajes privados</span></div>
</div>
<div class="card"><h3>Escaneos por día</h3>${barChart(stats.byDay.map((x) => ({ k: x.d, n: x.n })), { width: 1000, height: 200, labelEvery, labelFmt: (d) => d.slice(8) + '/' + d.slice(5, 7) })}</div>
<div class="grid2">
  <div class="card"><h3>Horas punta</h3>${barChart(stats.byHour.map((n, h) => ({ k: String(h), n })), { color: '#34a853', labelEvery: 3, height: 170, width: 380 })}</div>
  <div class="card"><h3>Día de la semana</h3>${barChart(stats.byWeekday, { color: '#fbbc04', height: 170, width: 380 })}</div>
  <div class="card"><h3>Origen</h3>${hbars(stats.bySource, SOURCE_LABEL)}</div>
  <div class="card"><h3>Sistema</h3>${hbars(stats.byOS)}</div>
  <div class="card"><h3>Dispositivo</h3>${hbars(stats.byDevice, DEVICE_LABEL)}</div>
  <div class="card"><h3>Idioma del cliente</h3>${hbars(stats.byLang)}</div>
  ${stats.byCountry.length ? html`<div class="card"><h3>País</h3>${hbars(stats.byCountry)}</div>` : ''}
  ${showTags ? html`<div class="card"><h3>Ranking de pegatinas</h3>${hbars(stats.byTag, tagLabels)}</div>` : ''}
</div>
<p class="muted small">* Los clics a reseña se miden cuando la pegatina usa la mini-web. En modo "directo", cada escaneo abre ya el formulario de reseña.</p>`;
}

function daysSwitch(base, days) {
  return html`<div class="tabs">${[7, 30, 90, 365].map((d) => html`<a class="${d === days ? 'on' : ''}" href="${base}?dias=${d}">${d === 365 ? '1 año' : `${d} días`}</a>`)}</div>`;
}

function businessPage({ biz, tags, stats, feedback, live, brand, user, days }) {
  const tagLabels = Object.fromEntries(tags.map((t) => [t.code, t.label ? `${t.label} (${t.code})` : t.code]));
  const gained = live && biz.baseline_reviews != null && live.count != null ? live.count - biz.baseline_reviews : null;
  return layout({ title: biz.name, brand, user, body: html`
<div class="row between"><h1>${biz.name}</h1><div><a class="btn ghost small" href="/panel/n/${biz.id}/ajustes">Ajustes y mini-web</a> <a class="btn ghost small" href="/panel/n/${biz.id}/export.csv">Exportar CSV</a></div></div>
${!biz.review_url ? html`<p class="warn card">⚠ Aún no has configurado el enlace de reseña de Google. <a href="/panel/n/${biz.id}/ajustes">Configúralo ahora</a>.</p>` : ''}
${live ? html`<div class="card live"><span class="big">${live.rating != null ? live.rating.toFixed(1) : '—'} ★</span>
  <span>${live.count ?? '—'} reseñas en Google ahora mismo</span>
  ${gained !== null ? html`<span class="ok">${gained >= 0 ? '+' : ''}${gained} desde que instalaste las pegatinas</span>` : ''}</div>` : ''}
${daysSwitch(`/panel/n/${biz.id}`, days)}
${statBlock(stats, { tagLabels })}
<h2>Pegatinas</h2>
<div class="card table"><table><thead><tr><th>Código</th><th>Etiqueta</th><th>Destino</th><th>Escaneos</th><th>Estado</th><th></th></tr></thead><tbody>
${tags.map((t) => html`<tr><td><code>${t.code}</code></td><td>${t.label || '—'}</td><td>${MODE_LABEL[t.mode]}</td><td>${(stats.byTag.find((x) => x.k === t.code) || { n: 0 }).n}</td><td>${t.active ? html`<span class="ok">Activa</span>` : html`<span class="warn">Pausada</span>`}</td><td><a href="/panel/t/${t.code}">Editar</a></td></tr>`)}
</tbody></table>${!tags.length ? html`<p class="muted">Sin pegatinas. Escanea una pegatina nueva para vincularla a este negocio.</p>` : ''}</div>
<h2>Buzón privado</h2>
<div class="card">${feedback.length ? html`<ul class="feedback">${feedback.map((f) => html`<li><p>${f.message}</p><small>${fmtDate(f.ts, biz.timezone)} · ${f.contact || 'anónimo'} · ${f.lang || ''} ${f.code ? html`· ${tagLabels[f.code] || f.code}` : ''}</small></li>`)}</ul>` : html`<p class="muted">Aún no hay mensajes.</p>`}</div>
`});
}

function businessSettings({ biz, links, error, saved, placesEnabled, brand, user, isNew }) {
  const b = biz || { name: '', accent: '#1a73e8', timezone: 'Europe/Madrid', feedback_enabled: 1 };
  const action = isNew ? '/panel/nuevo' : `/panel/n/${b.id}/ajustes`;
  return layout({ title: isNew ? 'Nuevo negocio' : `Ajustes · ${b.name}`, brand, user, body: html`
<h1>${isNew ? 'Nuevo negocio' : html`Ajustes · ${b.name}`}</h1>
${error ? html`<p class="error">${error}</p>` : ''}${saved ? html`<p class="ok card">Cambios guardados.</p>` : ''}
<form method="post" action="${action}" class="card">
  <label>Nombre del negocio<input name="name" required value="${b.name}"></label>
  <fieldset><legend>Enlace de reseña de Google</legend>
    ${placesEnabled ? html`<div class="row"><input id="q" placeholder="Busca tu negocio: nombre y ciudad"><button type="button" class="btn small" id="buscar">Buscar</button></div><ul id="res" class="results"></ul>`
      : html`<p class="muted small">Pega tu <b>Place ID</b> o el enlace "Pedir reseñas" de tu Perfil de Empresa de Google (Google → tu negocio → "Pedir reseñas" → copiar enlace). <a href="https://developers.google.com/maps/documentation/places/web-service/place-id" target="_blank" rel="noopener">Buscador de Place ID</a>.</p>`}
    <label>Place ID o enlace de reseña<input name="review_input" id="review_input" value="${b.google_place_id || b.review_url || ''}" placeholder="ChIJ... o https://g.page/r/.../review"></label>
    ${b.review_url ? html`<p class="small">Destino actual: <a href="${b.review_url}" target="_blank" rel="noopener">${b.review_url}</a></p>` : ''}
  </fieldset>
  <div class="grid2">
    <label>Color de marca<input type="color" name="accent" value="${b.accent}"></label>
    <label>Zona horaria<input name="timezone" value="${b.timezone}"></label>
    <label>URL del logo (opcional)<input name="logo_url" value="${b.logo_url || ''}" placeholder="https://..."></label>
    <label>Nº de reseñas antes de instalar (para medir el ROI)<input name="baseline_reviews" type="number" min="0" value="${b.baseline_reviews ?? ''}"></label>
  </div>
  <label class="check"><input type="checkbox" name="feedback_enabled" value="1" ${b.feedback_enabled ? 'checked' : ''}> Mostrar buzón de sugerencias privado en la mini-web</label>
  <label>Webhook de avisos (opcional: Slack, Make, Zapier…)<input name="notify_webhook" value="${b.notify_webhook || ''}" placeholder="https://hooks..."></label>
  <button class="btn">${isNew ? 'Crear negocio' : 'Guardar'}</button>
</form>
${!isNew ? html`
<h2>Botones de la mini-web</h2>
<p class="muted">Se muestran debajo del botón de reseña cuando una pegatina está en modo "Mini-web". Ej.: Instagram, carta, TripAdvisor, reservas, WhatsApp.</p>
<div class="card">
  <ul class="links">${links.map((l) => html`<li><span><b>${l.label}</b> <small class="muted">${l.url}</small></span>
    <form method="post" action="/panel/n/${b.id}/links/${l.id}/borrar" class="inline"><button class="link danger">Quitar</button></form></li>`)}</ul>
  <form method="post" action="/panel/n/${b.id}/links" class="row wrap">
    <input name="label" placeholder="Texto del botón" required maxlength="60">
    <input name="url" placeholder="https://..." required>
    <button class="btn small">Añadir</button>
  </form>
</div>
<form method="post" action="/panel/n/${b.id}/borrar" class="danger-zone" onsubmit="return confirm('¿Borrar el negocio? Sus pegatinas quedarán libres para volver a activarse.')"><button class="link danger">Borrar negocio</button></form>
` : ''}
${placesEnabled ? raw(`<script src="/static/places.js" defer></script>`) : ''}
`});
}

function tagPage({ tag, biz, businesses, stats, urls, brand, user, saved, days }) {
  return layout({ title: `Pegatina ${tag.code}`, brand, user, body: html`
<p><a href="/panel/n/${biz.id}">← ${biz.name}</a></p>
<h1>Pegatina <code>${tag.code}</code> ${tag.label ? html`· ${tag.label}` : ''}</h1>
${saved ? html`<p class="ok card">Cambios guardados. El cambio es inmediato: no hace falta tocar la pegatina.</p>` : ''}
<div class="grid2">
<form method="post" action="/panel/t/${tag.code}" class="card">
  <label>Etiqueta (zona, mesa, empleado…)<input name="label" value="${tag.label || ''}" maxlength="60"></label>
  <label>Negocio<select name="business_id">${businesses.map((b) => html`<option value="${b.id}" ${b.id === tag.business_id ? 'selected' : ''}>${b.name}</option>`)}</select></label>
  <fieldset><legend>Al escanear…</legend>
    ${['review', 'landing', 'url'].map((m) => html`<label class="check"><input type="radio" name="mode" value="${m}" ${tag.mode === m ? 'checked' : ''}> ${MODE_LABEL[m]}</label>`)}
    <label>Enlace personalizado (modo "Enlace personalizado")<input name="target_url" value="${tag.target_url || ''}" placeholder="https://..."></label>
  </fieldset>
  <label class="check"><input type="checkbox" name="active" value="1" ${tag.active ? 'checked' : ''}> Pegatina activa</label>
  <button class="btn">Guardar</button>
</form>
<div class="card">
  <h3>Tu QR</h3>
  <img class="qr" src="/panel/t/${tag.code}/qr.svg" alt="QR">
  <p><a class="btn small" href="/panel/t/${tag.code}/qr.svg" download="qr-${tag.code}.svg">Descargar QR</a>
     <a class="btn small ghost" href="/panel/t/${tag.code}/cartel" target="_blank">Imprimir cartel</a></p>
  <p class="small muted">URL NFC: <code>${urls.nfc}</code><br>URL QR: <code>${urls.qr}</code></p>
</div>
</div>
${daysSwitch(`/panel/t/${tag.code}`, days)}
${statBlock(stats, { showTags: false })}
`});
}

function posterPage({ biz, tag, qrSvg, brand }) {
  return html`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cartel ${tag.code}</title>
<style>
@page{size:A5;margin:0}body{margin:0;font-family:Helvetica,Arial,sans-serif}
.p{width:148mm;height:210mm;box-sizing:border-box;padding:16mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;border-top:6mm solid ${raw(biz.accent)}}
h1{font-size:30pt;margin:0}.stars{font-size:34pt;color:#f5b301;letter-spacing:4pt}.qr{width:95mm}.qr svg{width:100%;height:auto}
p{font-size:15pt;margin:0;color:#333}small{color:#888}
@media screen{body{background:#eee}.p{background:#fff;margin:10mm auto;box-shadow:0 2px 10px #0002}.print{display:block;margin:10px auto}}
@media print{.print{display:none}}
</style></head><body>
<button class="print" onclick="print()">Imprimir</button>
<div class="p">
  <div><div class="stars">★★★★★</div><h1>${biz.name}</h1></div>
  <p>¿Te ha gustado? Escanea y déjanos tu reseña en Google</p>
  <div class="qr">${raw(qrSvg)}</div>
  <p>Scan to leave us a Google review</p>
  <small>${brand}</small>
</div></body></html>`;
}

// ---------- Admin / fábrica ----------
function adminPage({ batches, brand, user, found, shapes }) {
  return layout({ title: 'Fábrica', brand, user, body: html`
<h1>Fábrica de pegatinas</h1>
<p class="muted">Genera lotes de códigos únicos para fabricar. Cada código lleva un PIN de activación que se imprime en la tarjeta del embalaje.</p>
<form method="post" action="/admin/lotes" class="card row wrap">
  <label>Cantidad<input type="number" name="size" min="1" max="5000" value="100" required></label>
  <label>Formato<select name="product">${Object.entries(shapes).map(([k, s]) => html`<option value="${k}">${s.label}</option>`)}</select></label>
  <label>Nota<input name="note" placeholder="Ej.: Pedido Amazon enero"></label>
  <button class="btn">Generar lote</button>
</form>
<div class="card table"><table><thead><tr><th>Lote</th><th>Formato</th><th>Nota</th><th>Unidades</th><th>Activadas</th><th>Fecha</th><th></th></tr></thead><tbody>
${batches.map((b) => html`<tr><td>#${b.id}</td><td>${shapes[b.product] ? shapes[b.product].label : b.product}</td><td>${b.note || ''}</td><td>${b.size}</td><td>${b.claimed} (${pct(b.claimed, b.size)})</td><td>${fmtDate(b.created_at)}</td><td><a href="/admin/lotes/${b.id}">Ver</a></td></tr>`)}
</tbody></table></div>
<h2>Buscar / bloquear pegatina</h2>
<form method="get" action="/admin" class="card row"><input name="codigo" placeholder="Código" value="${found ? found.code : ''}"><button class="btn small">Buscar</button></form>
${found ? html`<div class="card"><p><code>${found.code}</code> · PIN ${found.pin} · ${found.business_id ? `vinculada al negocio #${found.business_id}` : 'sin activar'} · ${found.active ? 'activa' : 'BLOQUEADA'}</p>
  <form method="post" action="/admin/tag/${found.code}/toggle"><button class="btn small ${found.active ? 'danger' : ''}">${found.active ? 'Bloquear (abuso/phishing)' : 'Desbloquear'}</button></form>
  ${found.business_id ? html`<form method="post" action="/admin/tag/${found.code}/liberar" onsubmit="return confirm('¿Liberar? El cliente perderá el control de esta pegatina.')"><button class="link danger">Liberar (soporte: cambio de titular)</button></form>` : ''}</div>` : ''}
`});
}

function batchPage({ batch, tags, urls, brand, user }) {
  return layout({ title: `Lote #${batch.id}`, brand, user, body: html`
<p><a href="/admin">← Fábrica</a></p>
<div class="row between"><h1>Lote #${batch.id}</h1><div>
<a class="btn small" href="/admin/lotes/${batch.id}.csv">CSV para imprenta / grabado NFC</a>
<a class="btn small ghost" href="/admin/lotes/${batch.id}/hoja" target="_blank">Hoja de impresión</a></div></div>
<div class="card table"><table><thead><tr><th>Código</th><th>PIN</th><th>URL NFC</th><th>Estado</th><th>Arte</th></tr></thead><tbody>
${tags.map((t) => html`<tr><td><code>${t.code}</code></td><td>${t.pin}</td><td class="small">${urls(t.code).nfc}</td><td>${t.business_id ? 'Activada' : 'Libre'}</td><td><a href="/admin/arte/${t.code}.svg?formato=${batch.product}" target="_blank">SVG</a></td></tr>`)}
</tbody></table></div>`});
}

function printSheet({ batch, items }) {
  return html`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Lote ${batch.id}</title>
<style>body{font-family:Helvetica,Arial,sans-serif;margin:8mm}.g{display:flex;flex-wrap:wrap;gap:4mm}
.i{break-inside:avoid;text-align:center;font-size:8pt}.pin{border:1px dashed #999;padding:2mm;margin-top:1mm}
@media print{button{display:none}}</style></head><body>
<button onclick="print()">Imprimir</button>
<div class="g">${items.map((i) => html`<div class="i">${raw(i.svg)}<div class="pin">Código ${i.code} · PIN de activación <b>${i.pin}</b></div></div>`)}</div>
</body></html>`;
}

// ---------- Mini-web pública del negocio ----------
function landing({ biz, tag, links, L, lang, sent }) {
  const accent = biz.accent;
  return html`<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${biz.name}</title><link rel="stylesheet" href="/static/style.css">
<style>:root{--accent:${raw(accent)}}</style></head>
<body class="landing"><main>
  ${biz.logo_url ? html`<img class="logo-img" src="${biz.logo_url}" alt="">` : ''}
  <h1>${biz.name}</h1>
  <p class="muted">${L.thanks_intro}</p>
  ${biz.review_url ? html`<a class="btn big full accent" href="/go/${tag.code}/review"><span class="stars">★★★★★</span><br>${L.review}</a><p class="small muted">${L.review_hint}</p>` : ''}
  ${links.map((l) => html`<a class="btn full ghost" href="/go/${tag.code}/${l.id}">${l.label}</a>`)}
  ${biz.feedback_enabled ? (sent ? html`<p class="ok card">${L.fb_thanks}</p>` : html`
  <details class="card fb"><summary>${L.fb_title}</summary>
    <p class="small muted">${L.fb_hint}</p>
    <form method="post" action="/f/${tag.code}">
      <input type="hidden" name="lang" value="${lang}">
      <textarea name="message" required maxlength="2000" placeholder="${L.fb_msg}"></textarea>
      <input name="contact" maxlength="200" placeholder="${L.fb_contact}">
      <input name="website" class="hp" tabindex="-1" autocomplete="off">
      <button class="btn full">${L.send}</button>
    </form></details>`) : ''}
</main></body></html>`;
}

module.exports = {
  html, raw, esc, layout, homePage, authPage, messagePage, activatePage, panelHome, businessPage,
  businessSettings, tagPage, posterPage, adminPage, batchPage, printSheet, landing,
};
