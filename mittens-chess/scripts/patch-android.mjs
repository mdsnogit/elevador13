// Ajusta o Android gerado: retrato, assinatura de release e tela cheia.
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../", import.meta.url).pathname;
const p = (rel) => `${root}${rel}`;
const read = (rel) => readFileSync(p(rel), "utf8");
const save = (rel, s) => writeFileSync(p(rel), s);

const manifestRel = "android/app/src/main/AndroidManifest.xml";
let m = read(manifestRel);
if (!/android:screenOrientation=/.test(m)) m = m.replace(/(<activity\b[^>]*?)(>)/, '$1 android:screenOrientation="sensorPortrait"$2');
if (!/android:configChanges=/.test(m)) m = m.replace(/(<activity\b[^>]*?)(>)/, '$1 android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"$2');
save(manifestRel, m);
console.log("manifest: retrato aplicado");

const gradleRel = "android/app/build.gradle";
let g = read(gradleRel);
if (!g.includes("signingConfigs")) {
  g = g.replace(/android\s*\{/, `android {
    signingConfigs {
        release {
            storeFile file("../../signing/mittens.p12")
            storePassword "elevador13"
            keyAlias "elevador13"
            keyPassword "elevador13"
            storeType "PKCS12"
        }
    }
`);
}
if (!/signingConfig\s+signingConfigs\.release/.test(g)) {
  g = g.replace(/buildTypes\s*\{[\s\S]*?release\s*\{/, (x) => `${x}\n            signingConfig signingConfigs.release`);
}
save(gradleRel, g);
console.log("gradle: assinatura aplicada");
