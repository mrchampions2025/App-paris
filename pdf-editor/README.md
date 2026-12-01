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
| Firma e imágenes | Firma con el dedo (se puede recordar) e inserción de imágenes. |
| Páginas | Girar, reordenar, duplicar, borrar, extraer a un PDF nuevo, añadir páginas en blanco, de otro PDF, de imágenes o de la cámara. |
| Crear | Imágenes o fotos de la cámara → PDF; documento en blanco. |
| Otros | Búsqueda sin distinguir acentos, zoom con dos dedos, deshacer/rehacer, PDF con contraseña, recientes con autoguardado, tema claro/oscuro, guardar, compartir e imprimir, «Abrir con…» desde otras apps. |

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
  de otras apps, y guardar / compartir / imprimir el resultado.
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
  cifrados y OCR.
- **Interfaz** (`tests/ui.mjs`): el recorrido completo de un usuario, de abrir
  un PDF a guardarlo, incluyendo zoom con dos dedos, páginas giradas y OCR.
- **Producción** (`tests/smoke-dist.mjs`): el paquete final servido como lo
  hace la app, comprobando que no hace ninguna petición de red; lo exportado se
  verifica con Poppler (`pdftotext`).

La carcasa Kotlin no tiene pruebas instrumentadas: conviene probar en un
dispositivo real abrir, guardar, compartir, imprimir, cámara y «Abrir con…».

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
idioma (Apache-2.0), fuentes Liberation (SIL OFL 1.1, ver
`web/public/fonts/LICENSE.txt`).
