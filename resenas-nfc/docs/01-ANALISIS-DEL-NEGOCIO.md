# 1. Cómo funciona el negocio que has visto (análisis de MESSAGENES)

## Lo que venden realmente

| Lo que se ve | Lo que es en realidad |
|---|---|
| Pegatina "Review us on Google" con NFC + QR | Un trozo de PVC impreso con un chip **NTAG213** (≈0,20–0,40 $ a volumen) y un QR. |
| "QR dinámico editable" | El chip y el QR **no** apuntan a Google: apuntan a **su propio servidor** (`shop.messagenes.com/...CODIGO`). Su servidor redirige (HTTP 302) al destino que el cliente elija. Por eso se puede cambiar el enlace "cuantas veces quieras" sin tocar la pegatina. |
| "Analíticas de escaneo / Conoce a tu público" | Como cada toque pasa por su servidor, registran fecha, hora, móvil, sistema, idioma… |
| "Plataforma gratis de por vida, sin app" | Un panel web. El coste de servidor por cliente es casi nulo (céntimos/año), así que pueden regalarlo. |
| "Configura en 3 pasos: escanea → regístrate → busca tu negocio" | Cada pegatina sale de fábrica con un código único **sin dueño**. El primer escaneo lleva a una página de activación; el cliente crea cuenta y vincula el código a su ficha de Google. |

**Conclusión:** el producto físico es barato y fácil de copiar; el **valor** (y la barrera de entrada) es la **plataforma de redirección + panel**. Eso es exactamente lo que está construido en `resenas-nfc/`.

## Economía unitaria estimada (pack de 2 a 34,90 €)

Las cifras son **estimaciones** para orientarte; pide presupuestos reales antes de decidir.

| Concepto | Estimación por pack de 2 |
|---|---|
| 2 tarjetas PVC impresas con NFC NTAG213 (a 1.000+ uds) | 1,5 – 3 € |
| Embalaje + tarjeta con PIN de activación | 0,3 – 0,6 € |
| Comisión Amazon (~15 % en la mayoría de categorías) | ≈ 5,2 € |
| Logística FBA (sobre pequeño y ligero) | ≈ 3 – 4 € |
| Publicidad Amazon (PPC) — la gran variable | 3 – 8 € |
| IVA (21 % incluido en el PVP) | ≈ 6,1 € |
| **Margen bruto aproximado** | **≈ 8 – 14 €** |

Referencias de precio del chip: tarjetas NTAG213 blancas desde ~0,20 $/ud a 50.000 uds y ~0,27 $ a 1.000 uds; tarjetas impresas ~1,30 $ a 1.000 uds y ~0,80 $ a 10.000+ ([GoToTags](https://store.gototags.com/nfc-pvc-card-ntag213/), [impresas](https://store.gototags.com/printed-nfc-pvc-badge-ntag213)). Fabricantes asiáticos suelen pedir mínimo 500 uds para logo personalizado.

El anuncio que viste tiene **545 valoraciones** y dicen tener **15.000+ clientes**: el mercado existe y paga.

## Puntos débiles de la competencia (= tus oportunidades)

1. **Diseño que imita la marca Google** (logotipo y anillo de colores de Google). Riesgo de reclamación de marca y de retirada en Amazon. → Tú: diseño propio, solo el nombre "Google" en texto (ver `03-LEGAL.md`).
2. **Solo español/inglés en la pegatina.** → Tú: mini-web en 7 idiomas automática (clave en costa y zonas turísticas).
3. **Analíticas genéricas.** → Tú: ranking por pegatina/mesa/**empleado**, horas punta, NFC vs QR vs cartel, y **ROI** (reseñas ganadas desde la instalación).
4. **Activación sin PIN** (cualquiera que escanee una pegatina sin activar podría reclamarla). → Tú: PIN de 6 cifras en el embalaje.
5. **Una sola cuenta = un negocio.** → Tú: multi-negocio para **agencias, franquicias y revendedores** (canal B2B muy rentable).

## Mejoras ya implementadas en esta app frente al modelo original

| Mejora | Por qué vende |
|---|---|
| PIN de activación por pegatina | Seguridad; argumento de venta frente a la competencia. |
| 3 modos por pegatina: directo a reseña / mini-web / enlace libre | Flexibilidad: la misma pegatina sirve para carta, WiFi, Instagram, reservas… |
| Mini-web multi-idioma (es, en, fr, de, it, pt, ca) | Turistas → más reseñas, y reseñas en varios idiomas. |
| Origen del escaneo: NFC / QR pegatina / QR cartel | El cliente sabe qué soporte funciona mejor. |
| Etiquetas por pegatina (Barra, Mesa 4, Camarero Juan) | Competición entre empleados → incentivo interno (¡sin incentivar al cliente!). |
| Buzón de sugerencias privado (visible para todos) | Capta quejas antes de que acaben en Google, **sin** "review gating" ilegal. |
| Contador en vivo de reseñas de Google + "+N desde la instalación" | Demuestra el ROI → renovaciones y recomendaciones. |
| Carteles A5 imprimibles gratis con QR | Más puntos de contacto por cliente sin coste de hardware. |
| Webhook de avisos (Slack, Make, Zapier, WhatsApp vía integraciones) | El dueño se entera al instante de una queja. |
| Exportar CSV | Para agencias y cadenas. |
| Fábrica: lotes, CSV para grabado NFC, arte de impresión en SVG | Operación propia sin depender de la plataforma de otro. |
| Bots/previsualizaciones (WhatsApp, etc.) no cuentan; visitante único con hash diario sin IP | Datos limpios y enfoque RGPD. |

## Modelo de ingresos recomendado

1. **Hardware (Amazon + web propia):** pack 2 uds 29–35 €, pack 5 uds 59 €, placa de mostrador 39 €.
2. **Freemium SaaS (lo que te diferencia a largo plazo):**
   - **Gratis**: redirección, cambio de enlace, analíticas de 30 días (igual que la competencia).
   - **Pro – 6–9 €/mes por local**: historial ilimitado, mini-web con logo y botones, buzón privado + avisos, ranking de empleados, informe mensual por email, contador de ROI.
   - **Agencia – 49 €/mes**: multi-cliente, marca blanca (su logo y dominio), pegatinas con su marca.
3. **B2B / marca blanca:** vender lotes de pegatinas a agencias de marketing local, gestorías, proveedores de TPV y distribuidores de bebidas (ya visitan cientos de bares).

## Plan de lanzamiento (90 días)

| Semana | Acción |
|---|---|
| 1–2 | Registrar marca (OEPM/EUIPO), dominio corto (p. ej. `tudominio.es` — cuanto más corta la URL, QR menos denso). Desplegar la app (ver README). |
| 2–4 | Pedir muestras a 3 fabricantes (Alibaba / proveedores europeos). Probar lectura NFC en iPhone y Android, y QR a 30–50 cm. |
| 4–6 | Primer lote de 500–1.000 uds. Grabar chips con el CSV (ver `02-FABRICACION-NFC.md`). Bloquear los chips (solo lectura). |
| 4–8 | **Venta directa en tu ciudad**: 30 bares/restaurantes/peluquerías. Regala 1 pegatina 15 días y enseña el panel. Consigue 10 casos de éxito con cifras. |
| 6–10 | Amazon (FBA) con fotos que muestren el panel y las mejoras (multi-idioma, PIN, ROI). |
| 8–12 | Canal agencias/revendedores con plan Agencia y marca blanca. Activar plan Pro de pago. |

## Métricas a vigilar

- % de pegatinas activadas (en el panel de Fábrica): si < 70 %, mejorar instrucciones del embalaje.
- Escaneos / pegatina / semana y reseñas ganadas por local (casos de éxito).
- Conversión gratis → Pro y churn mensual.
- Coste de adquisición en Amazon (ACoS) vs margen.
