# Pliego PDF

Editor de PDF para Android pensado para el móvil: editar el texto que ya tiene
el documento, añadir texto, anotar, firmar, organizar páginas y reconocer texto
(OCR). Funciona **sin conexión**: el APK no declara el permiso de Internet, así
que los documentos no pueden salir del dispositivo.

## Qué hace

| Función | Detalle |
| --- | --- |
| Editar texto existente | Toca una línea y cámbiala. Se respetan posición, línea base, cuerpo, negrita/cursiva, familia (sans/serif/mono) y color. El texto original se **elimina** del PDF, no solo se tapa. |
| Añadir texto | Toca donde quieras escribir. Fuente, tamaño, negrita, cursiva y color; se mueve y se escala arrastrando. |
| OCR | Tesseract en el dispositivo (español, inglés, catalán, portugués, francés, italiano y alemán). El texto reconocido se puede buscar, copiar, **editar** y se guarda como capa invisible (PDF buscable). |
| Anotar | Resaltar, subrayar y tachar (se ajustan a las líneas de texto), dibujo a mano alzada, rectángulos, elipses, líneas y flechas. |
| Tapar | Rectángulo del color del fondo (automático) o del que elijas. El texto vectorial que queda debajo se elimina del archivo. |
| Firma digital | Firma electrónica con certificado (PAdES): certificado de la **FNMT** u otro instalado en Android, archivo `.p12`/`.pfx` o identidad propia autofirmada. Sello visible opcional, varias firmas en un mismo PDF. |
| Firma manuscrita e imágenes | Firma con el dedo (se puede recordar) e inserción de imágenes. |
| Páginas | Girar, reordenar, duplicar, borrar, extraer a un PDF nuevo, añadir páginas en blanco, de otro PDF, de imágenes o de la cámara. |
| Crear | Imágenes o fotos de la cámara → PDF; documento en blanco. |
| Otros | Búsqueda sin distinguir acentos, zoom con dos dedos, deshacer/rehacer, PDF con contraseña, recientes con autoguardado, tema claro/oscuro, guardar, compartir e imprimir, «Abrir con…» desde otras apps. |

## Firma digital con certificado

En **Firma → Firma digital con certificado** (o en el menú) se elige el certificado:

- **Certificado instalado en el teléfono** — el que deja la app oficial de la
  FNMT, o cualquiera instalado en Android. La clave privada no sale del almacén
  del sistema: la app solo le pide la firma.
- **Archivo `.p12` / `.pfx`** — la copia de seguridad del certificado (la que
  se exporta desde el navegador o desde Windows «con clave privada»). Se pide
  su contraseña y, si se quiere, se guarda en la app para no repetir el paso;
  guardada, la clave no es extraíble.
- **Identidad propia** — un certificado autofirmado, sin validez oficial, para
  uso personal.

La firma es PAdES básica (`ETSI.CAdES.detached`, SHA-256, RSA o ECDSA) y se
añade como actualización incremental: el archivo original queda intacto byte a
byte, así que un PDF que ya estuviera firmado conserva sus firmas. Si el
documento se ha modificado en la app, primero se genera el PDF con los cambios
y se firma el resultado (y se avisa de que las firmas anteriores se pierden).

Lo que **no** hace, porque la app no tiene acceso a Internet: sello de tiempo de
una autoridad (TSA), validación a largo plazo (LTV) ni comprobación de
revocación del certificado. Tampoco valida las firmas que ya trae un PDF (solo
las cuenta y avisa) ni usa el DNIe por NFC.

## Instalar el APK

1. Copia `PliegoPDF-x.y.z.apk` al teléfono (o descárgalo en él).
2. Ábrelo y permite «instalar aplicaciones desconocidas» para la app desde la que lo abres.
3. Requisitos: Android 8.0 o superior con *Android System WebView* actualizado
   (versión 100 o posterior; se actualiza solo desde Google Play).

Para actualizar encima de una versión instalada, el APK nuevo debe ir firmado
con la **misma clave** (ver «Firma»).

## Arquitectura

```
pdf-editor/
├─ web/                 Interfaz y motor de edición (JavaScript, Vite)
│  ├─ src/pdf/          Motor: modelo, render, texto, exportación, OCR
│  ├─ src/ui/           Pantallas y herramientas
│  ├─ public/fonts/     Fuentes Liberation (SIL OFL) usadas al editar
│  └─ tests/            Pruebas automáticas (Playwright)
└─ android/             Carcasa nativa (Kotlin): WebView + puente con el sistema
```

- **Carcasa Android** (`android/`): una actividad con un `WebView` que sirve la
  interfaz desde los assets bajo un origen `https` local. Aporta lo que el
  WebView no puede hacer solo: selector de archivos y cámara, recibir archivos
  de otras apps, guardar / compartir / imprimir el resultado y firmar con los
  certificados del almacén de Android (KeyChain).
- **Motor** (`web/src/pdf/`):
  - `doc.js` — modelo no destructivo: las páginas apuntan a PDF «fuente» y
    llevan encima objetos del usuario; todo se aplica al exportar.
  - `engine.js`, `textlines.js` — [pdf.js](https://mozilla.github.io/pdf.js/)
    para dibujar y para localizar las líneas de texto y su estilo.
  - `exporter.js` — [pdf-lib](https://github.com/cantoo-scribe/pdf-lib) para
    escribir el PDF final. El original se modifica «en sitio», de modo que se
    conservan marcadores, formularios y metadatos.
  - `textremove.js` — reescribe el flujo de contenido de la página para quitar
    los glifos sustituidos o tapados sin mover el resto del texto.
  - `ocr.js` — [Tesseract.js](https://github.com/naptha/tesseract.js) con los
    datos de idioma empaquetados.
  - `certs.js`, `sign.js`, `der.js` — certificados (X.509, PKCS#12 con
    [node-forge](https://github.com/digitalbazaar/forge), claves WebCrypto no
    extraíbles) y firma CMS/PAdES escrita como actualización incremental.

Lo que se ve en pantalla y lo que se guarda usan las mismas fuentes y las
mismas métricas, así que el texto exportado cae exactamente donde se editó.

## Compilar

Requisitos: Node 20+, JDK 17+ y Android SDK (`ANDROID_HOME`) con
`platforms;android-35` y `build-tools;35.0.0`.

```bash
./build-apk.sh          # deja el resultado en build/PliegoPDF.apk
```

O por partes:

```bash
cd web && npm ci && npm run build        # genera web/dist
cd ../android && ./gradlew assembleRelease
```

Durante el desarrollo, `cd web && npm run dev` abre el editor en el navegador
(todo funciona también ahí; guardar descarga el archivo).

El flujo de GitHub Actions `.github/workflows/pliego-apk.yml` compila el APK en
cada cambio y lo publica como artefacto.

### Firma

Sin configuración, el APK de release se firma con la clave de depuración de la
máquina que compila: se puede instalar, pero no actualiza una instalación
firmada con otra clave. Para usar una clave propia crea
`android/keystore.properties` (no se versiona):

```properties
storeFile=mi-clave.jks
storePassword=…
keyAlias=…
keyPassword=…
```

En CI, los secretos equivalentes son `PLIEGO_KEYSTORE_BASE64`,
`PLIEGO_KEYSTORE_PASSWORD`, `PLIEGO_KEY_ALIAS` y `PLIEGO_KEY_PASSWORD`.

## Pruebas

```bash
cd web && npm test
```

Ejecuta, en Chromium con un Pixel 7 emulado (toques y gestos reales):

- **Motor** (`tests/core.mjs`): extracción de líneas, sustitución de texto con
  comparación a píxeles entre pantalla y PDF, eliminación real del texto
  (operadores `Tj`, `TJ`, `'`, `"`, fuentes de 1 y 2 bytes), páginas, PDF
  cifrados, OCR y firma digital. Las firmas se verifican fuera de la app, con
  `pdfsig` (Poppler) y `openssl cms -verify`, usando certificados de prueba
  generados en local con la misma forma que los de la FNMT.
- **Interfaz** (`tests/ui.mjs`): el recorrido completo de un usuario, de abrir
  un PDF a guardarlo, incluyendo zoom con dos dedos, páginas giradas y OCR.
- **Producción** (`tests/smoke-dist.mjs`): el paquete final servido como lo
  hace la app, comprobando que no hace ninguna petición de red; lo exportado se
  verifica con Poppler. Incluye la firma con un certificado «del sistema»
  simulando el puente de Android.

Las pruebas necesitan `openssl`, `pdfsig`, `pdftotext` y `pdftoppm` instalados.

La carcasa Kotlin no tiene pruebas instrumentadas: conviene probar en un
dispositivo real abrir, guardar, compartir, imprimir, cámara, «Abrir con…» y la
firma con un certificado instalado en Android.

## Limitaciones conocidas

- La edición de texto es **por líneas**: no hay reajuste automático de
  párrafos. El texto nuevo usa fuentes Liberation (equivalentes métricos de
  Arial, Times y Courier), no la fuente original incrustada en el PDF.
- Solo se edita texto horizontal. El texto girado o dentro de formularios
  XObject se puede tapar, pero no editar ni eliminar del contenido.
- «Tapar» elimina el texto vectorial que hay debajo, pero una **imagen** (por
  ejemplo, una página escaneada) solo queda cubierta: no es una herramienta de
  censura certificada.
- No se rellenan campos de formulario interactivos (se puede escribir encima
  con «Texto»).
- Con zoom muy alto las páginas se dibujan a una resolución máxima fija.
- Los PDF que pdf-lib no consigue interpretar se exportan en modo de
  compatibilidad (páginas convertidas en imagen).

## Licencias de terceros

pdf.js (Apache-2.0), pdf-lib y fontkit (MIT), Tesseract.js y sus datos de
idioma (Apache-2.0), node-forge (BSD-3-Clause), fuentes Liberation (SIL OFL 1.1, ver
`web/public/fonts/LICENSE.txt`).
