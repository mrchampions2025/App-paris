# Guía París · app Android

`assets/index.html` es la página que va dentro del APK de Guía París. El código Java original no está en el repositorio; `smali/` tiene su versión desensamblada (con baksmali 2.5.2, de Maven Central) con dos cambios para el traductor:

- `MainActivity`: campos estáticos `sLang` y `sPrompt`; el dictado usa `sLang` (por defecto `es-ES`) y su texto de aviso.
- `Bridge`: `Android.setLang(idioma, aviso)` cambia el idioma del dictado y de la voz, y `Android.ttsLang(idioma)` dice si el móvil tiene esa voz (como `TextToSpeech.isLanguageAvailable`).

## Planes editables por el asistente

- El asistente tiene la herramienta `guardar_plan`. Cuando le pides cambiar el plan o hacer uno nuevo, propone el plan completo y en el chat aparece una tarjeta con **Aplicar** y **Descartar**.
- «Modificar» cambia el plan activo. Si el plan activo es el original, se guarda como plan nuevo: el original no se borra nunca.
- En la pestaña Plan, el botón «📋 … · Cambiar» abre **Mis planes** para elegir el plan activo o borrar planes.
- En Mis planes, 📤 comparte un plan (o todos) como un mensaje de texto con el plan comprimido (`GUIAPARIS1:` + deflate en base64url), por WhatsApp o copiándolo. En el otro móvil, 📥 Importar lo añade a Mis planes.
- **Sincronización entre móviles** (⚙️ del asistente › Sincronizar entre móviles): usa una Firebase Realtime Database por REST, sin SDK. Todo va en `/sync/<código>.json`: `plans/<id>` `{t,name,s}`, `deleted/<id>`, `active` `{t,id}`, `done/<id>` `{t,v}` y `chat` `{t,s}`. Gana el cambio más reciente de cada dato. Escucha en directo con `EventSource` y, además, comprueba cada 30 s y al volver a la app. Prueba: `node tests/test3.js <ruta>/assets/index.html <carpeta>` (usa `tests/fbmock.js`, un servidor que imita a Firebase).
- Cada parada lleva su fecha (`date`, AAAA-MM-DD), así que un plan puede tener cualquier número de días. Los planes guardados con el formato antiguo (`day` 1 o 2) se convierten solos al 29 y 30 de noviembre.
- Los planes se guardan en el móvil (`localStorage`). Las paradas usan marcas de texto: `{M6}` metro, `{RERC}` RER, `{B42}` bus y `**negrita**`.

## Adjuntos

El 📎 del asistente permite hacer una foto, elegir varias fotos o varios documentos (PDF y texto). `java/com/guia/paris/Files.java` abre el selector de Android con selección múltiple y pasa cada archivo a la página con `onFile(nombre, tipo, base64)` (hasta 12 MB por archivo); `MainActivity.onActivityResult` llama a `Files.result` y el puente añade `Android.pickFiles(soloFotos)`. Las fotos las reduce Android a 1568 px en JPEG (`Files.jpegB64`; el canvas del WebView las devolvía en negro en algunos móviles) y la página manda a Claude las fotos como `image`, los PDF como `document` y los textos como documento de texto. Los adjuntos del último mensaje que los tenga se reenvían en cada turno (en caché) y no se guardan en el móvil.

Para compilar `Files.java`: `javac --release 8 -cp android-4.1.1.4.jar -d cls java/.../Files.java java-stub/.../MainActivity.java`, quitar `MainActivity.class`, pasarlo a dex con `dalvik-dx` 16.0.1 (`com.android.dx.command.Main --dex`) y a smali con baksmali. Ambos están en Maven Central.

## Traductor

Pantalla 🌐 Traductor (desde Inicio o el asistente): «Yo hablo» dicta en español y lee la traducción en francés; «Il/Elle parle» dicta en francés y lee la traducción en español. También se puede escribir en cualquiera de los dos idiomas: Claude detecta el idioma y contesta con `[fr]` o `[es]` en la primera línea. «Conversación por turnos» vuelve a escuchar al otro tras cada lectura.

## Reconstruir el APK

```bash
# 1. Sustituir assets/index.html dentro del APK original, con resources.arsc alineado a 4 bytes
java -cp 'smali-libs/*' org.jf.smali.Main a smali -o classes.dex --api 24
python3 tools/build_apk.py GuiaParis-original.apk assets/index.html unsigned.apk classes.dex
# 2. Firmar con apksig 2.3.0 (Maven Central), firma v2 (minSdk 24)
javac -cp apksig-2.3.0.jar tools/Sign.java -d tools
java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED \
     --add-exports java.base/sun.security.util=ALL-UNNAMED -cp apksig-2.3.0.jar:tools \
     Sign guiaparis.p12 <contraseña> unsigned.apk GuiaParis-planes.apk 24
```

Usa siempre el mismo almacén de claves (`guiaparis.p12`, no está en el repositorio) para que las actualizaciones se instalen sin desinstalar.
