#!/usr/bin/env bash
# Build do APK do Mittens Chess no GitHub Actions.
set -euo pipefail
cd "$(dirname "$0")/.."

npm ci --no-audit --no-fund
npx cap add android
npx @capacitor/assets generate --android
node scripts/patch-android.mjs
npx cap sync android

cd android
chmod +x gradlew
./gradlew assembleRelease --no-daemon
cd ..
cp android/app/build/outputs/apk/release/app-release.apk MittensChess.apk
ls -lh MittensChess.apk
