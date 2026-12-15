# 2. Fabricación de las pegatinas y grabado NFC

## Flujo de producción

```
Panel Fábrica (/admin) ──► "Generar lote" (N códigos + PIN)
        │
        ├─► CSV  (codigo, pin, url_nfc, url_qr, formato)  → imprenta + grabado NFC
        ├─► SVG por código (arte de impresión en mm, QR único incluido)
        └─► Hoja de impresión (pegatina + tarjeta con PIN para el embalaje)
```

También por consola: `npm run batch -- 1000 card "Pedido enero"` → crea `data/lote-N/lote.csv` y `data/lote-N/svg/*.svg`.

## Cada pegatina lleva 2 URLs distintas (misma pegatina)

| Soporte | URL | Para qué |
|---|---|---|
| Chip NFC | `https://TU-DOMINIO/t/CODIGO?s=n` | Contar toques NFC |
| QR impreso | `https://TU-DOMINIO/t/CODIGO?s=q` | Contar escaneos QR |
| Cartel que imprime el cliente | `https://TU-DOMINIO/t/CODIGO?s=p` | Contar escaneos del cartel |

**Importante:** el dominio de `PUBLIC_URL` queda grabado para siempre en miles de pegatinas. Elige un dominio definitivo y corto **antes** del primer lote y no lo dejes caducar.

## Especificaciones recomendadas

| Formato | Medidas | Material | Chip |
|---|---|---|---|
| `card` – pegatina/tarjeta | 55 × 86 mm | PVC blanco, adhesivo 3M por detrás | NTAG213 (144 bytes, suficiente para la URL) |
| `plate` – placa mostrador | 80 × 120 mm | PVC/acrílico 2–3 mm | NTAG213/215 |
| `round` – redonda | Ø 100 mm | Vinilo para cristal | NTAG213 |

- Antena del chip: **no** debe quedar debajo de metal (se puede pedir chip **anti-metal / on-metal** para superficies metálicas o TPV).
- Impresión QR: mínimo 2,5 cm de lado, corrección de errores M, contraste negro sobre blanco.
- Marca en la cara del NFC: el icono "))) NFC" para que el cliente sepa dónde acercar el móvil.

## Grabar los chips

### Pocas unidades (pruebas)
App gratuita **NFC Tools** (Android/iOS) → *Escribir* → *Añadir registro* → *URL* → pegar `url_nfc` → escribir. Luego *Otros* → *Bloquear etiqueta* (¡irreversible!) para que nadie pueda reescribirla.

### Producción
- Lo más eficiente: **que el fabricante codifique los chips** con tu CSV (lo hacen casi todos por un pequeño extra) y que imprima el QR variable desde el mismo CSV. Pide que bloqueen los chips.
- Alternativa propia: lector/grabador USB (p. ej. ACR122U) + software de codificación por lotes que lea un CSV.

### Control de calidad (cada lote)
1. Escanea 10 muestras al azar con iPhone y con Android (NFC y QR).
2. Comprueba que el QR y el NFC de la **misma** pieza llevan al **mismo código**.
3. En el panel `/admin` aparecerán como "Libre" hasta que el cliente las active.

## Embalaje (lo que hace que el cliente active la pegatina)
- Tarjeta con: **"1 · Escanea · 2 · Crea tu cuenta · 3 · Introduce tu PIN: 123456"** (la Hoja de impresión ya incluye código + PIN).
- Consejos de colocación: junto a la caja, en la cuenta/ticket, en mesas, en la puerta.
- Recordatorio legal para tu cliente: **no** ofrecer descuentos a cambio de reseñas.
