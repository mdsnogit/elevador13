// Contas: login por nick, nuvem Firebase (quando configurado) e fallback local.
// Seguranca: senha nunca e salva em texto. No modo local o hash e apenas ofuscacao;
// no modo Firebase o Auth faz o hash de verdade.
import { firebaseConfig } from "../config.js";
import { store, SKINS, CATS } from "./progress.js";

export const CDXIZZ_NICK = "cdxizz";
export const CDXIZZ_EMAIL = "mendescontatos2026@gmail.com";
const LS_ACCOUNTS = "elevador13_accounts_v1";
const LS_SESSION = "elevador13_session_v1";
const V = "../../vendor/firebase/";

let fb = null, auth = null, db = null;
let cloudTried = false;
let current = null;
let saveTimer = 0;
let originalWrite = null;

function nowIso() { return new Date().toISOString(); }
function normNick(v) { return String(v || "").trim().toLowerCase(); }
function validNick(v) {
  const n = String(v || "").trim();
  if (n.length < 3 || n.length > 18) return "O nick precisa ter de 3 a 18 caracteres.";
  if (!/^[A-Za-z0-9_]+$/.test(n)) return "Use apenas letras, numeros e _ no nick.";
  return "";
}
function validPass(v) {
  if (String(v || "").length < 6) return "A senha precisa ter pelo menos 6 caracteres.";
  return "";
}
function simpleHash(s) {
  let a = 2166136261, b = 2246822519;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ (c + i), 3266489917) >>> 0;
  }
  return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
}
async function hashPass(pass, salt) {
  const text = String(salt) + "::" + String(pass);
  try {
    if (globalThis.crypto && globalThis.crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, "0")).join("");
    }
  } catch (e) {}
  return simpleHash(text);
}
function loadAccounts() {
  try { const d = JSON.parse(localStorage.getItem(LS_ACCOUNTS) || "{}"); return d && typeof d === "object" ? d : {}; }
  catch (e) { return {}; }
}
function saveAccounts(d) { try { localStorage.setItem(LS_ACCOUNTS, JSON.stringify(d)); } catch (e) {} }
function profileFromStore(nick, extra = {}) {
  return Object.assign({}, store.export(), {
    nick, name: nick, lastSeen: nowIso(), createdAt: extra.createdAt || nowIso(),
  }, extra);
}

async function initCloud() {
  if (cloudTried) return !!fb;
  cloudTried = true;
  if (!firebaseConfig || !firebaseConfig.apiKey) return false;
  try {
    const appMod = await import(new URL(V + "firebase-app.js", import.meta.url).href);
    const authMod = await import(new URL(V + "firebase-auth.js", import.meta.url).href);
    const fsMod = await import(new URL(V + "firebase-firestore.js", import.meta.url).href);
    const app = appMod.getApps && appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
    fb = { ...appMod, ...authMod, ...fsMod };
    auth = fb.getAuth(app);
    db = fb.getFirestore(app);
    return true;
  } catch (e) {
    console.warn("Firebase indisponivel; usando conta local.", e && e.message);
    fb = null; auth = null; db = null;
    return false;
  }
}

async function cloudGetProfile(uid) {
  const ref = fb.doc(db, "profiles", uid);
  const snap = await fb.getDoc(ref);
  return snap.exists() ? snap.data() : null;
}
async function cloudSaveProfile() {
  if (!fb || !auth || !auth.currentUser || !current || !current.cloud) return;
  const ref = fb.doc(db, "profiles", auth.currentUser.uid);
  const p = profileFromStore(current.nick);
  try { await fb.setDoc(ref, p, { merge: true }); }
  catch (e) { console.warn("Falha ao salvar perfil:", e && e.message); }
}
function scheduleCloudSave() {
  if (!fb || !current || !current.cloud) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { cloudSaveProfile(); }, 900);
}
function hookStore() {
  if (originalWrite) return;
  originalWrite = store.write.bind(store);
  store.write = () => {
    originalWrite();
    if (current) {
      current.progress = store.export();
      if (!current.cloud) {
        const all = loadAccounts();
        if (all[current.nickLower]) { all[current.nickLower].progress = current.progress; all[current.nickLower].lastSeen = nowIso(); saveAccounts(all); }
      }
      scheduleCloudSave();
    }
  };
}

function setSession(nickLower) {
  try { localStorage.setItem(LS_SESSION, nickLower || ""); } catch (e) {}
}
function getSession() {
  try { return localStorage.getItem(LS_SESSION) || ""; } catch (e) { return ""; }
}

function applyCurrent(acc) {
  current = acc;
  store.name = acc.nick;
  if (acc.cloud) {
    if (acc.progress) store.mergeCloud(acc.progress);
    else store.mergeCloud(acc);
  } else {
    if (acc.progress) store.applyCloud(acc.progress);
    else store.applyCloud(acc);
  }
  store.write();
}

export const account = {
  get current() { return current; },
  get nick() { return current ? current.nick : ""; },
  get logged() { return !!current; },
  get cloud() { return !!(current && current.cloud); },
  isAdmin() { return !!(current && current.admin); },

  async init() {
    hookStore();
    const hasCloud = await initCloud();
    const sess = getSession();
    if (hasCloud && auth) {
      const u = auth.currentUser;
      if (u) {
        try {
          const prof = await cloudGetProfile(u.uid);
          if (prof) {
            const adm = await fb.getDoc(fb.doc(db, "admins", u.uid)).catch(() => null);
            applyCurrent({ uid: u.uid, nick: prof.nick || u.displayName || store.name, nickLower: normNick(prof.nick || store.name), email: u.email, cloud: true, admin: !!(adm && adm.exists()), progress: prof });
            return;
          }
        } catch (e) {}
      }
    }
    if (sess) {
      const all = loadAccounts();
      const acc = all[sess];
      if (acc) applyCurrent({ ...acc, nickLower: sess, cloud: false });
    }
    return current;
  },

  async signup(nick, pass, pass2, recoveryEmail = "") {
    const nickErr = validNick(nick); if (nickErr) return { ok: false, error: nickErr };
    const passErr = validPass(pass); if (passErr) return { ok: false, error: passErr };
    if (pass !== pass2) return { ok: false, error: "As senhas nao conferem." };
    const lower = normNick(nick);
    if (lower === CDXIZZ_NICK && String(recoveryEmail || "").trim().toLowerCase() !== CDXIZZ_EMAIL) {
      return { ok: false, error: "O nick cdxizz exige o e-mail de recuperacao " + CDXIZZ_EMAIL + "." };
    }
    const hasCloud = await initCloud();
    if (hasCloud) {
      try {
        const email = lower === CDXIZZ_NICK ? CDXIZZ_EMAIL : lower + "@elevador13.app";
        const cred = await fb.createUserWithEmailAndPassword(auth, email, pass);
        const uid = cred.user.uid;
        const uref = fb.doc(db, "usernames", lower);
        await fb.runTransaction(db, async (tx) => {
          const snap = await tx.get(uref);
          if (snap.exists()) throw new Error("Este nick ja esta em uso.");
          tx.set(uref, { uid, nick, createdAt: nowIso() });
          tx.set(fb.doc(db, "profiles", uid), profileFromStore(nick, { uid, admin: false, recoveryEmail: lower === CDXIZZ_NICK ? CDXIZZ_EMAIL : "" }));
        });
        const prof = await cloudGetProfile(uid);
        const adm = await fb.getDoc(fb.doc(db, "admins", uid)).catch(() => null);
        applyCurrent({ uid, nick, nickLower: lower, email, cloud: true, admin: !!(adm && adm.exists()), progress: prof });
        setSession(lower);
        return { ok: true, cloud: true };
      } catch (e) {
        try { if (auth.currentUser) await fb.deleteUser(auth.currentUser); } catch (x) {}
        return { ok: false, error: (e && e.message) || "Nao foi possivel criar a conta." };
      }
    }
    const all = loadAccounts();
    if (all[lower]) return { ok: false, error: "Este nick ja esta em uso." };
    const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const passHash = await hashPass(pass, salt);
    const acc = {
      nick, nickLower: lower, salt, passHash, recoveryEmail: lower === CDXIZZ_NICK ? CDXIZZ_EMAIL : String(recoveryEmail || ""),
      admin: lower === CDXIZZ_NICK, createdAt: nowIso(), lastSeen: nowIso(), progress: store.export(),
    };
    all[lower] = acc; saveAccounts(all);
    applyCurrent({ ...acc, cloud: false });
    setSession(lower);
    return { ok: true, cloud: false };
  },

  async login(nick, pass) {
    const lower = normNick(nick);
    if (!lower) return { ok: false, error: "Digite seu nick." };
    if (!pass) return { ok: false, error: "Digite sua senha." };
    const hasCloud = await initCloud();
    if (hasCloud) {
      try {
        const uref = fb.doc(db, "usernames", lower);
        const snap = await fb.getDoc(uref);
        if (!snap.exists()) return { ok: false, error: "Nick nao encontrado." };
        const data = snap.data();
        const email = lower === CDXIZZ_NICK ? CDXIZZ_EMAIL : lower + "@elevador13.app";
        const cred = await fb.signInWithEmailAndPassword(auth, email, pass);
        const prof = await cloudGetProfile(cred.user.uid);
        const adm = await fb.getDoc(fb.doc(db, "admins", cred.user.uid)).catch(() => null);
        applyCurrent({ uid: cred.user.uid, nick: data.nick || nick, nickLower: lower, email, cloud: true, admin: !!(adm && adm.exists()), progress: prof });
        setSession(lower);
        return { ok: true, cloud: true };
      } catch (e) {
        return { ok: false, error: (e && e.message) || "Nick ou senha invalidos." };
      }
    }
    const all = loadAccounts();
    const acc = all[lower];
    if (!acc) return { ok: false, error: "Nick nao encontrado." };
    const h = await hashPass(pass, acc.salt);
    if (h !== acc.passHash) return { ok: false, error: "Senha incorreta." };
    acc.lastSeen = nowIso();
    saveAccounts(all);
    applyCurrent({ ...acc, cloud: false });
    setSession(lower);
    return { ok: true, cloud: false };
  },

  async recoverCdxizz(newPass, newPass2) {
    if (validPass(newPass)) return { ok: false, error: validPass(newPass) };
    if (newPass !== newPass2) return { ok: false, error: "As senhas nao conferem." };
    const hasCloud = await initCloud();
    if (hasCloud) {
      try {
        await fb.sendPasswordResetEmail(auth, CDXIZZ_EMAIL);
        return { ok: true, message: "Enviamos o link de recuperacao para " + CDXIZZ_EMAIL + ". Confira a caixa de entrada." };
      } catch (e) { return { ok: false, error: (e && e.message) || "Falha ao enviar o e-mail." }; }
    }
    const all = loadAccounts();
    const acc = all[CDXIZZ_NICK];
    if (!acc) return { ok: false, error: "A conta cdxizz ainda nao foi criada neste aparelho." };
    const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    acc.salt = salt; acc.passHash = await hashPass(newPass, salt); acc.lastSeen = nowIso();
    saveAccounts(all);
    return { ok: true, message: "Senha local do cdxizz alterada. (No modo local a recuperacao e do aparelho.)" };
  },

  logout() {
    if (fb && auth) { try { fb.signOut(auth); } catch (e) {} }
    current = null; setSession("");
  },

  async grant(nick, payload = {}) {
    const lower = normNick(nick);
    if (!lower) return { ok: false, error: "Digite o nick do alvo." };
    const coupons = Math.max(0, Number(payload.coupons) || 0);
    const frags = Math.max(0, Number(payload.frags) || 0);
    const skinCat = payload.skinCat, skinId = payload.skinId;
    const tapeId = typeof payload.tapeId === "string" && /^[A-Za-z0-9_]{1,20}$/.test(payload.tapeId) ? payload.tapeId : "";
    const stats = payload.stats && typeof payload.stats === "object" ? payload.stats : null;
    if (!coupons && !frags && !skinId && !tapeId && !stats) return { ok: false, error: "Nada para entregar." };
    const hasCloud = await initCloud();
    if (hasCloud) {
      try {
        const us = await fb.getDoc(fb.doc(db, "usernames", lower));
        if (!us.exists()) return { ok: false, error: "Nick nao encontrado na nuvem." };
        const uid = us.data().uid;
        const ref = fb.doc(db, "profiles", uid);
        const upd = {};
        if (coupons) upd.coupons = fb.increment(coupons);
        if (frags) upd.frags = fb.increment(frags);
        if (skinId && SKINS[skinCat] && SKINS[skinCat].some((s) => s.id === skinId)) upd["owned." + skinCat] = fb.arrayUnion(skinId);
        if (tapeId) upd.tapes = fb.arrayUnion(tapeId);
        if (stats) for (const k of Object.keys(stats)) { const v = Number(stats[k]) || 0; if (v > 0 && /^[A-Za-z0-9_]{1,24}$/.test(k)) upd["stats." + k] = fb.increment(v); }
        await fb.updateDoc(ref, upd);
        if (current && current.uid === uid) {
          if (coupons) store.coupons += coupons;
          if (frags) store.frags += frags;
          if (skinId && !store.owned[skinCat].includes(skinId)) store.owned[skinCat].push(skinId);
          if (tapeId && !store.tapes.includes(tapeId)) store.tapes.push(tapeId);
          if (stats) for (const k of Object.keys(stats)) store.stats[k] = (store.stats[k] || 0) + (Number(stats[k]) || 0);
          store.write();
        }
        return { ok: true, message: "Entregue para " + nick + "." };
      } catch (e) { return { ok: false, error: (e && e.message) || "Falha ao entregar." }; }
    }
    const all = loadAccounts();
    const acc = all[lower];
    if (!acc) return { ok: false, error: "Nick local nao encontrado." };
    if (!acc.progress) acc.progress = {};
    const p = acc.progress;
    p.coupons = (p.coupons || 0) + coupons;
    p.frags = (p.frags || 0) + frags;
    if (skinId && SKINS[skinCat] && SKINS[skinCat].some((s) => s.id === skinId)) {
      p.owned = p.owned || {}; p.owned[skinCat] = p.owned[skinCat] || []; if (!p.owned[skinCat].includes(skinId)) p.owned[skinCat].push(skinId);
    }
    if (tapeId) { p.tapes = Array.isArray(p.tapes) ? p.tapes : []; if (!p.tapes.includes(tapeId)) p.tapes.push(tapeId); }
    if (stats) { p.stats = p.stats || {}; for (const k of Object.keys(stats)) p.stats[k] = (Number(p.stats[k]) || 0) + (Number(stats[k]) || 0); }
    saveAccounts(all);
    if (current && current.nickLower === lower) {
      store.applyCloud(p); store.write();
    }
    return { ok: true, message: "Entregue para " + nick + " (conta local)." };
  },

  async flush() { if (fb && current && current.cloud) await cloudSaveProfile(); },
};

export default account;
