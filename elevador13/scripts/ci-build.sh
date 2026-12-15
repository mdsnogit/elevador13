#!/usr/bin/env bash
# Build completo do APK, executado pelo GitHub Actions.
set -euo pipefail
cd "$(dirname "$0")/.."

npm ci --no-audit --no-fund
npx cap add android
npx @capacitor/assets generate --android
node scripts/patch-android.mjs

if [ -n "${GOOGLE_SERVICES_JSON:-}" ] && [ -n "${FIREBASE_WEB_CONFIG:-}" ]; then
  printf '%s' "$GOOGLE_SERVICES_JSON" > android/app/google-services.json
  npm install --no-save --no-audit --no-fund @capacitor-firebase/authentication@9
  node scripts/inject-config.mjs
  FIREBASE_NATIVE=1 node scripts/patch-android.mjs
  npx cap sync android
fi

cd android
chmod +x gradlew
./gradlew assembleRelease --no-daemon
cd ..
cp android/app/build/outputs/apk/release/app-release.apk Elevador13.apk
ls -lh Elevador13.apk
