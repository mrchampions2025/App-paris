'use strict';
// Integración opcional con Google Places API (New). Sin clave, el usuario pega el enlace a mano.
// Nota: solo se cachea en memoria (1 h). No se almacena contenido de Google en la base de datos
// para respetar las condiciones de Google Maps Platform.

const API = 'https://places.googleapis.com/v1';
const cache = new Map();

async function searchText(key, query, lang = 'es') {
  const r = await fetch(`${API}/places:searchText`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount',
    },
    body: JSON.stringify({ textQuery: query, languageCode: lang }),
  });
  if (!r.ok) throw new Error(`Places API ${r.status}`);
  const j = await r.json();
  return (j.places || []).slice(0, 8).map((p) => ({
    id: p.id,
    name: p.displayName && p.displayName.text,
    address: p.formattedAddress,
    rating: p.rating,
    count: p.userRatingCount,
  }));
}

async function details(key, placeId) {
  const hit = cache.get(placeId);
  if (hit && Date.now() - hit.t < 3600e3) return hit.v;
  const r = await fetch(`${API}/places/${encodeURIComponent(placeId)}`, {
    headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'id,displayName,rating,userRatingCount' },
  });
  if (!r.ok) throw new Error(`Places API ${r.status}`);
  const p = await r.json();
  const v = { name: p.displayName && p.displayName.text, rating: p.rating, count: p.userRatingCount };
  cache.set(placeId, { t: Date.now(), v });
  return v;
}

const reviewUrl = (placeId) => `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;

// Acepta un Place ID suelto o pegado dentro de un enlace.
function extractPlaceId(text) {
  const m = String(text || '').match(/\b((?:ChIJ|GhIJ|EiI|Ei[A-Za-z])[\w-]{10,})\b/);
  return m ? m[1] : null;
}

module.exports = { searchText, details, reviewUrl, extractPlaceId };
