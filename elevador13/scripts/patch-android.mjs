// Ajusta o projeto Android gerado pelo `cap add android`:
// orientação paisagem, assinatura de release estável e (opcional) Google Auth.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const p = (rel) => `${root}${rel}`;
const read = (rel) => readFileSync(p(rel), "utf8");
const save = (rel, s) => writeFileSync(p(rel), s);

function patchManifest() {
  const rel = "android/app/src/main/AndroidManifest.xml";
  let s = read(rel);
  if (!/android:screenOrientation=/.test(s)) {
    s = s.replace(/(<activity\b[^>]*?)(>)/, '$1 android:screenOrientation="sensorLandscape"$2');
  }
  if (!/android:configChanges=/.test(s)) {
    s = s.replace(/(<activity\b[^>]*?)(>)/, '$1 android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"$2');
  }
  save(rel, s);
  console.log("manifest: paisagem aplicada");
}

function patchGradle() {
  const rel = "android/app/build.gradle";
  let s = read(rel);

  if (!s.includes("signingConfigs")) {
    s = s.replace(/android\s*\{/, `android {
    signingConfigs {
        release {
            storeFile file("../../signing/elevador13.p12")
            storePassword "elevador13"
            keyAlias "elevador13"
            keyPassword "elevador13"
            storeType "PKCS12"
        }
    }
`);
  }

  if (!/signingConfig\s+signingConfigs\.release/.test(s)) {
    s = s.replace(/buildTypes\s*\{[\s\S]*?release\s*\{/, (m) => `${m}\n            signingConfig signingConfigs.release`);
  }

  save(rel, s);
  console.log("gradle: assinatura de release aplicada");
}

function patchFirebase() {
  // Variável que liga o Google Sign-In nativo do plugin.
  const vars = "android/variables.gradle";
  if (existsSync(p(vars))) {
    let v = read(vars);
    if (!v.includes("rgcfaIncludeGoogle")) {
      v = v.replace(/ext\s*\{/, "ext {\n    rgcfaIncludeGoogle = true");
      save(vars, v);
      console.log("variables.gradle: rgcfaIncludeGoogle = true");
    }
  }

  // Plugin google-services no buildscript raiz.
  const rootGradle = "android/build.gradle";
  let g = read(rootGradle);
  if (!g.includes("com.google.gms:google-services")) {
    if (/buildscript\s*\{[\s\S]*?dependencies\s*\{/.test(g)) {
      g = g.replace(/(buildscript\s*\{[\s\S]*?dependencies\s*\{)/, "$1\n        classpath 'com.google.gms:google-services:4.6.0'");
    } else if (/plugins\s*\{/.test(g)) {
      g = g.replace(/plugins\s*\{/, "plugins {\n    id 'com.google.gms.google-services' version '4.6.0' apply false");
    }
    save(rootGradle, g);
    console.log("build.gradle: google-services classpath");
  }

  const app = "android/app/build.gradle";
  let a = read(app);
  if (!a.includes("com.google.gms.google-services")) {
    if (/apply plugin:\s*'com\.android\.application'/.test(a)) {
      a = a.replace(/(apply plugin:\s*'com\.android\.application')/, "$1\napply plugin: 'com.google.gms.google-services'");
    } else {
      a = a.replace(/plugins\s*\{/, "plugins {\n    id 'com.google.gms.google-services'");
    }
    save(app, a);
    console.log("app/build.gradle: google-services aplicado");
  }
}

patchManifest();
patchGradle();
if (process.env.FIREBASE_NATIVE === "1") patchFirebase();
console.log("patch-android concluído");
