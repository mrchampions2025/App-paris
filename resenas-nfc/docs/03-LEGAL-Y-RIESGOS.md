# 3. Legal, normas de Google y riesgos

> Esto es orientación práctica, no asesoramiento jurídico. Antes de lanzar, revisa estos puntos con un abogado o gestor.

## Normas de reseñas de Google (lo más importante)

Google prohíbe **"desalentar o prohibir las reseñas negativas, o solicitar selectivamente reseñas positivas"** ("review gating"). Por ejemplo: preguntar "¿Cuántas estrellas nos darías?" y mandar a Google solo a quien dice 4–5 y a un formulario privado a los demás. Las sanciones posibles incluyen eliminar reseñas o restringir la ficha. ([Search Engine Land](https://searchengineland.com/google-review-guidelines-say-discouraging-negative-or-selectively-soliciting-positive-reviews-is-not-allowed-388541), [BrightLocal](https://www.brightlocal.com/learn/review-management/dos-and-donts/review-gating/))

**Cómo lo cumple esta app:** la mini-web enseña **a todos** el botón de Google primero y, debajo, un buzón privado opcional. No hay ningún filtro por puntuación. **No añadas** un filtro de estrellas aunque un cliente te lo pida.

Tampoco se permite **incentivar reseñas** (descuentos, sorteos, regalos a cambio). Inclúyelo en las instrucciones del embalaje.

En la UE, la Directiva Ómnibus y en España la normativa de consumo consideran práctica desleal publicar reseñas falsas o manipularlas: otra razón para no ofrecer gating.

## Marcas registradas

- "Google" y su logotipo "G" multicolor son marcas de Google. Las pegatinas de la competencia usan el logotipo y el anillo de colores: **riesgo** de reclamación o de retirada en Amazon.
- **Esta app genera un diseño propio**: estrellas + texto "¡Valóranos en Google!" (uso descriptivo del nombre), sin el logotipo ni los colores de marca de Google.
- Registra **tu propia marca** en la OEPM (España) o EUIPO (UE) antes de invertir en Amazon.

## Protección de datos (RGPD / LOPDGDD)

- **Visitantes que escanean:** la app **no guarda IPs**; usa un identificador anónimo que cambia cada día para contar visitantes únicos. No usa cookies en la mini-web pública. Aun así, publica una **política de privacidad** en tu web.
- **Tus clientes (los negocios):** eres **encargado del tratamiento** de los mensajes del buzón privado → necesitas un contrato de encargo (DPA) en tus condiciones de uso.
- Aloja el servidor en la UE.

## Google Maps Platform

- La búsqueda de negocios y el contador de reseñas en vivo usan Places API (opcional, con tu clave). Las condiciones de Google limitan **guardar** datos de Places: la app solo guarda el Place ID y cachea el resto **en memoria** durante 1 h. Revisa las condiciones vigentes antes de añadir un histórico de reseñas.
- Facturación: Places API tiene coste por petición por encima de los umbrales gratuitos. Configura límites de cuota en Google Cloud.

## Abuso del redireccionador

Un enlace editable puede usarse para phishing. Mitigaciones incluidas: solo destinos `https/http/tel/mailto`, y en `/admin` puedes **bloquear** cualquier pegatina al instante. Recomendado: condiciones de uso que prohíban destinos fraudulentos.

## Continuidad del servicio

Miles de pegatinas dependen de tu dominio y servidor. Si se cae, dejan de funcionar todas:
- Renovación automática del dominio a 5–10 años.
- Copias de seguridad diarias de `data/app.db` (SQLite) fuera del servidor.
- Monitor de disponibilidad sobre `/healthz`.

## Checklist antes de vender

- [ ] Marca registrada y dominio definitivo comprado
- [ ] Aviso legal, política de privacidad, condiciones de uso y DPA publicados
- [ ] Alta como autónomo/sociedad, IVA intracomunitario si vendes en Amazon UE
- [ ] Marcado/etiquetado del producto y datos del fabricante/importador (normativa de seguridad de productos de la UE)
- [ ] Copias de seguridad y monitorización activas
