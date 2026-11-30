# Guía París · app Android

`assets/index.html` es la página que va dentro del APK de Guía París. El código Java del APK (WebView, puente `window.Android`, voz, fotos y llamada a la API de Claude) no está en este repositorio: se reutiliza tal cual del APK original.

## Planes editables por el asistente

- El asistente tiene la herramienta `guardar_plan`. Cuando le pides cambiar el plan o hacer uno nuevo, propone el plan completo y en el chat aparece una tarjeta con **Aplicar** y **Descartar**.
- «Modificar» cambia el plan activo. Si el plan activo es el original, se guarda como plan nuevo: el original no se borra nunca.
- En la pestaña Plan, el botón «📋 … · Cambiar» abre **Mis planes** para elegir el plan activo o borrar planes.
- En Mis planes, 📤 comparte un plan (o todos) como un mensaje de texto con el plan comprimido (`GUIAPARIS1:` + deflate en base64url), por WhatsApp o copiándolo. En el otro móvil, 📥 Importar lo añade a Mis planes.
- **Sincronización entre móviles** (⚙️ del asistente › Sincronizar entre móviles): usa una Firebase Realtime Database por REST, sin SDK. Todo va en `/sync/<código>.json`: `plans/<id>` `{t,name,s}`, `deleted/<id>`, `active` `{t,id}`, `done/<id>` `{t,v}` y `chat` `{t,s}`. Gana el cambio más reciente de cada dato. Escucha en directo con `EventSource` y, además, comprueba cada 30 s y al volver a la app. Prueba: `node tests/test3.js <ruta>/assets/index.html <carpeta>` (usa `tests/fbmock.js`, un servidor que imita a Firebase).
- Cada parada lleva su fecha (`date`, AAAA-MM-DD), así que un plan puede tener cualquier número de días. Los planes guardados con el formato antiguo (`day` 1 o 2) se convierten solos al 29 y 30 de noviembre.
- Los planes se guardan en el móvil (`localStorage`). Las paradas usan marcas de texto: `{M6}` metro, `{RERC}` RER, `{B42}` bus y `**negrita**`.

## Reconstruir el APK

```bash
# 1. Sustituir assets/index.html dentro del APK original, con resources.arsc alineado a 4 bytes
python3 tools/build_apk.py GuiaParis-original.apk assets/index.html unsigned.apk
# 2. Firmar con apksig 2.3.0 (Maven Central), firma v2 (minSdk 24)
javac -cp apksig-2.3.0.jar tools/Sign.java -d tools
java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED \
     --add-exports java.base/sun.security.util=ALL-UNNAMED -cp apksig-2.3.0.jar:tools \
     Sign guiaparis.p12 <contraseña> unsigned.apk GuiaParis-planes.apk 24
```

Usa siempre el mismo almacén de claves (`guiaparis.p12`, no está en el repositorio) para que las actualizaciones se instalen sin desinstalar.
