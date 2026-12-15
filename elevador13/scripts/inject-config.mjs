// Preenche www/config.js com o Firebase vindo do secret FIREBASE_WEB_CONFIG.
// Uso: FIREBASE_WEB_CONFIG='{"apiKey":"..."}' node scripts/inject-config.mjs
import { readFileSync, writeFileSync } from "node:fs";

const raw = process.env.FIREBASE_WEB_CONFIG || "";
if (!raw.trim()) {
  console.log("FIREBASE_WEB_CONFIG vazio; mantendo config local.");
  process.exit(0);
}

let cfg;
try {
  cfg = JSON.parse(raw);
} catch (e) {
  console.error("FIREBASE_WEB_CONFIG não é JSON válido:", e.message);
  process.exit(1);
}

const required = ["apiKey", "authDomain", "projectId", "appId"];
const missing = required.filter((k) => !cfg[k]);
if (missing.length) {
  console.error("Faltam campos no Firebase web config:", missing.join(", "));
  process.exit(1);
}

const path = new URL("../www/config.js", import.meta.url);
let src = readFileSync(path, "utf8");
const block = `export const firebaseConfig = ${JSON.stringify(cfg, null, 2)};`;
src = src.replace(/export const firebaseConfig = \{[\s\S]*?\};/, block);
src = src.replace(/export const DEV_ADMIN = true;/, "export const DEV_ADMIN = false;");
writeFileSync(path, src);
console.log("Firebase web config aplicado. DEV_ADMIN = false.");
