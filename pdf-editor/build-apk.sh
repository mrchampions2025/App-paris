#!/usr/bin/env bash
# Compila la interfaz web y la empaqueta en el APK de Android.
# Requisitos: Node 20+, JDK 17+, Android SDK (ANDROID_HOME) con platform 35 y build-tools 35.
set -euo pipefail
cd "$(dirname "$0")"

echo "› Interfaz web"
(cd web && npm ci && npm run build)

echo "› APK"
(cd android && ./gradlew --no-daemon assembleRelease)

mkdir -p build
cp android/app/build/outputs/apk/release/app-release.apk build/PliegoPDF.apk
echo "✓ build/PliegoPDF.apk"
