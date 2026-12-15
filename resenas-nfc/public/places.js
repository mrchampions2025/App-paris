// Buscador de negocios con Google Places (solo si el servidor tiene GOOGLE_PLACES_API_KEY).
(function () {
  const q = document.getElementById('q'), btn = document.getElementById('buscar'),
    res = document.getElementById('res'), input = document.getElementById('review_input');
  if (!q) return;
  async function search() {
    res.innerHTML = '<li>Buscando…</li>';
    try {
      const r = await fetch('/api/places?q=' + encodeURIComponent(q.value));
      const list = await r.json();
      res.innerHTML = '';
      if (!Array.isArray(list) || !list.length) { res.innerHTML = '<li>Sin resultados</li>'; return; }
      for (const p of list) {
        const li = document.createElement('li');
        const b = document.createElement('b'); b.textContent = p.name || '';
        const s = document.createElement('div'); s.className = 'small muted';
        s.textContent = (p.address || '') + (p.rating ? ` · ${p.rating}★ (${p.count})` : '');
        li.append(b, s);
        li.onclick = () => { input.value = p.id; res.innerHTML = ''; const ok = document.createElement('li'); ok.className = 'ok'; ok.textContent = '✔ Seleccionado: ' + p.name + '. Pulsa Guardar.'; res.append(ok); };
        res.append(li);
      }
    } catch (e) { res.innerHTML = '<li class="error">Error al buscar</li>'; }
  }
  btn.onclick = search;
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
})();
