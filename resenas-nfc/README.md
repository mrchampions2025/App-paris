# Reseñalo — pegatinas NFC + QR para conseguir reseñas en Google

Plataforma completa para montar un negocio como el de las pegatinas "Review us on Google" con **QR/NFC dinámico**, **panel de analíticas** y **fábrica de lotes**, con mejoras sobre la competencia. "Reseñalo" es un nombre provisional (variable `BRAND_NAME`).

📚 Documentación de negocio:
1. [Análisis del negocio, economía unitaria, mejoras y plan de lanzamiento](docs/01-ANALISIS-DEL-NEGOCIO.md)
2. [Fabricación y grabado NFC](docs/02-FABRICACION-NFC.md)
3. [Legal, normas de Google y riesgos](docs/03-LEGAL-Y-RIESGOS.md)

Capturas: [panel](docs/capturas/panel.png) · [mini-web del cliente](docs/capturas/landing.png) · [hoja de impresión](docs/capturas/sheet.png)

## Cómo funciona

```
Chip NFC / QR ──► https://tudominio/t/CODIGO?s=n|q|p
                         │  (registra el escaneo: origen, móvil, idioma, hora…)
        ┌────────────────┼─────────────────────┬──────────────────────┐
   sin activar       modo "reseña"         modo "mini-web"        modo "enlace"
  /activar/CODIGO   302 → Google review   página del negocio     302 → cualquier URL
 (cuenta + PIN)                           (7 idiomas, botones,
                                           buzón privado)
```

## Funcionalidades

**Cliente (dueño del negocio)** — `/panel`
- Activación en 3 pasos: escanear → crear cuenta → PIN de 6 cifras + nombre del negocio.
- Enlace de reseña por Place ID, enlace "Pedir reseñas" de Google o buscador integrado (si hay clave de Places API).
- Por pegatina: etiqueta (Barra, Mesa 4, Camarero Juan), modo de destino, pausar/activar. El cambio es inmediato (302 sin caché).
- Analíticas: escaneos, visitantes únicos, NFC vs QR vs cartel, horas punta, día de la semana, sistema, dispositivo, idioma, país, ranking de pegatinas, clics a reseña; filtros 7/30/90/365 días; exportación CSV.
- Contador en vivo de reseñas y nota de Google + "+N desde la instalación".
- Mini-web con logo, color, botones (carta, Instagram, reservas…) y buzón privado; avisos por webhook.
- QR descargable y cartel A5 imprimible.
- Varios negocios por cuenta (agencias, franquicias). Instalable como app (PWA).

**Tú (fabricante)** — `/admin`
- Generar lotes de 1–5.000 códigos con PIN; CSV para la imprenta y el grabado NFC; arte SVG en mm (3 formatos); hoja de impresión con tarjetas de PIN.
- Buscar, bloquear (abuso) o liberar (cambio de titular) cualquier pegatina; % de activación por lote.

**Seguridad y privacidad**: contraseñas con scrypt, sesiones firmadas HMAC revocables, cookies HttpOnly/SameSite, comprobación de Origin en POST, rate-limit en login/PIN/buzón, escape de HTML, solo destinos http(s)/tel/mailto, CSV protegido contra inyección de fórmulas, sin IPs guardadas (hash diario anónimo), bots de previsualización excluidos.

## Puesta en marcha

Requiere **Node.js ≥ 22.13** (usa SQLite integrado en Node, sin dependencias nativas).

```bash
cd resenas-nfc
npm install
npm run seed     # opcional: datos de demo (demo@demo.com / demodemo)
npm start        # http://localhost:3000
npm test
```

El **primer usuario** que se registra es administrador. Configuración en [.env.example](.env.example) (exporta las variables o usa `node --env-file=.env`).

### Producción
- `docker build -t resenas . && docker run -p 3000:3000 -v resenas-data:/data --env-file .env resenas`
- O cualquier hosting Node con disco persistente (Fly.io, Render, Railway, un VPS de 5 €/mes). Pon HTTPS y `TRUST_PROXY=1`.
- Copia de seguridad diaria de `data/app.db`.

## Hoja de ruta sugerida
- Pagos del plan Pro/Agencia (Stripe Billing) y límites por plan.
- Informe mensual por email; avisos por WhatsApp/Telegram nativos.
- Marca blanca por dominio para agencias.
- Recuperación de contraseña por email (hoy: soporte manual).
- Histórico de reseñas (revisar antes las condiciones de Google Maps Platform).

## Estructura
```
src/server.js    rutas (escaneo, activación, panel, fábrica)
src/db.js        esquema SQLite
src/stats.js     analíticas por zona horaria
src/artwork.js   arte de impresión SVG + QR
src/views.js     HTML (escapado por defecto)
src/i18n.js      textos de la mini-web en 7 idiomas
src/places.js    Google Places API (opcional)
scripts/         generar lotes por consola, datos demo
test/            tests de integración (node:test)
```
