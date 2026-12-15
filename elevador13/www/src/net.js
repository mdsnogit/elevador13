// Camada de rede: Firebase opcional, com fallback offline.
import { firebaseConfig, DEV_ADMIN } from "../config.js";

const V = "../../vendor/firebase/";
let fb = null, auth = null, db = null;

const BOTS = [
  ["ZéDoMotor", "cabo fino estoura no quarto andar, confia"],
  ["EngenheiraLia", "contrapeso resolve quase tudo"],
  ["Player_4271", "alguém sabe o código do elevador 13?"],
  ["DonaCélia", "o hóspede do 502 reclamou do barulho"],
  ["GraxaFC", "meu pet achou uma porca dentro do motor"],
  ["TurmaDoFreio", "freio ABS 13 é caro mas vale"],
  ["hospede_anon", "subi de escada, obrigado"],
  ["MecânicoJuca", "porta manual é vergonha profissional"],
  ["Elevador13_oficial", "checkpoint salvo. continue."],
  ["BitDrone", "peso da cabine: 118 kg. de nada."],
];

export const net = {
  mode: "offline",
  user: null,
  admin: false,
  _chatListeners: [],
  _offlineChat: [],
  _offlineNotices: [],
  _offlineLogs: [],
  _offlineBans: [],
  _offlineGlobalBan: null,
  _lastSend: 0,
  _unsub: [],

  get configured() { return !!(firebaseConfig && firebaseConfig.apiKey); },
  get online() { return this.mode === "firebase" && !!this.user; },
  get canAdmin() { return (this.mode === "firebase" && this.admin) || (this.mode === "offline" && DEV_ADMIN); },

  async init() {
    this._seedOffline();
    if (!this.configured) {
      this.mode = "offline";
      return this;
    }
    try {
      const appMod = await import(new URL(V + "firebase-app.js", import.meta.url).href);
      const authMod = await import(new URL(V + "firebase-auth.js", import.meta.url).href);
      fb = { ...appMod, ...authMod };
      const app = appMod.initializeApp(firebaseConfig);
      auth = authMod.getAuth(app);
      const fs = await import(new URL(V + "firebase-firestore.js", import.meta.url).href);
      fb.fs = fs;
      db = fs.getFirestore(app);
      this.mode = "firebase";
      authMod.onAuthStateChanged(auth, async (u) => {
        this.user = u ? { uid: u.uid, name: u.displayName || u.email || "Engenheiro", photo: u.photoURL || "" } : null;
        if (u) {
          this.ensurePlayer().catch(() => {});
          this.checkAdmin().catch(() => {});
        } else this.admin = false;
        this._emit("auth", this.user);
      });
      await authMod.getRedirectResult(auth).catch(() => {});
    } catch (e) {
      console.warn("Firebase indisponível, modo offline:", e.message);
      this.mode = "offline";
    }
    return this;
  },

  _seedOffline() {
    const now = Date.now();
    this._offlineChat = BOTS.slice(0, 8).map(([name, text], i) => ({
      id: "b" + i, name, text, uid: "bot" + i, ts: now - (8 - i) * 42000,
    }));
  },

  _emit(ev, data) { this._chatListeners.forEach((l) => l(ev, data)); },

  onAuth(fn) {
    fn(this.user);
    this._chatListeners.push((ev, data) => { if (ev === "auth") fn(data); });
  },

  onChat(fn) {
    this._chatListeners.push(fn);
    fn("reset", this.mode === "firebase" ? [] : this._offlineChat);
    if (this.mode !== "firebase") return () => {};
    const { fs } = fb;
    const q = fs.query(fs.collection(db, "chat_global"), fs.orderBy("ts", "desc"), fs.limit(80));
    const un = fs.onSnapshot(q, (snap) => {
      const arr = [];
      snap.forEach((d) => {
        const v = d.data();
        if (v.deleted) return;
        arr.push({ id: d.id, uid: v.uid, name: v.name, text: v.text, ts: v.ts?.toMillis?.() || v.ts || Date.now() });
      });
      fn("reset", arr.reverse());
    }, (e) => fn("error", e));
    return un;
  },

  async sendChat(text) {
    text = String(text || "").trim().slice(0, 120);
    if (!text) return { ok: false };
    const now = Date.now();
    if (now - this._lastSend < 4000) return { ok: false, reason: "Calma. 4 segundos entre mensagens." };
    this._lastSend = now;
    if (!this.online) {
      const msg = { id: "l" + now, uid: "me", name: "Você", text, ts: now };
      this._offlineChat.push(msg);
      this._emit("reset", this._offlineChat);
      setTimeout(() => {
        const [n, t] = BOTS[Math.floor(Math.random() * BOTS.length)];
        this._offlineChat.push({ id: "r" + Date.now(), uid: "bot", name: n, text: t, ts: Date.now() });
        this._emit("reset", this._offlineChat);
      }, 1400 + Math.random() * 1600);
      return { ok: true, offline: true };
    }
    const { fs } = fb;
    await fs.addDoc(fs.collection(db, "chat_global"), {
      uid: this.user.uid, name: this.user.name, text, ts: fs.serverTimestamp(), deleted: false,
    });
    return { ok: true };
  },

  async deleteMsg(id) {
    if (this.mode !== "firebase") return;
    const { fs } = fb;
    await fs.updateDoc(fs.doc(db, "chat_global", id), { deleted: true, text: "(removida)" });
  },

  async signIn() {
    if (this.mode !== "firebase") return { ok: false, reason: "Firebase não configurado." };
    try {
      const cap = globalThis.Capacitor?.Plugins?.FirebaseAuthentication;
      if (cap) {
        const res = await cap.signInWithGoogle();
        const idToken = res.credential?.idToken || null;
        const accessToken = res.credential?.accessToken || null;
        if (!idToken && !accessToken) return { ok: false, reason: "O Google não devolveu credencial. Verifique o SHA-1 no Firebase." };
        const cred = fb.GoogleAuthProvider.credential(idToken, accessToken);
        await fb.signInWithCredential(auth, cred);
        return { ok: true };
      }
      const provider = new fb.GoogleAuthProvider();
      await fb.signInWithPopup(auth, provider);
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: e.message || "Login cancelado." };
    }
  },

  async signOut() {
    if (auth) await fb.signOut(auth).catch(() => {});
  },

  // ---- jogador ----
  async ensurePlayer(extra = {}) {
    if (!this.online) return;
    const { fs } = fb;
    await fs.setDoc(fs.doc(db, "players", this.user.uid), {
      uid: this.user.uid, name: this.user.name, lastSeen: fs.serverTimestamp(), ...extra,
    }, { merge: true });
  },

  async loadRemotePlayer() {
    if (!this.online) return null;
    const { fs } = fb;
    const s = await fs.getDoc(fs.doc(db, "players", this.user.uid));
    return s.exists() ? s.data() : null;
  },

  async checkBan() {
    if (this.mode !== "firebase") return { banned: false };
    // administradores não ficam trancados fora do próprio painel
    await this.checkAdmin().catch(() => {});
    if (this.admin) return { banned: false, adminBypass: true };
    if (!this.online) return { banned: false };
    const { fs } = fb;
    const now = Date.now();
    const [self, glob] = await Promise.all([
      fs.getDoc(fs.doc(db, "bans", this.user.uid)).catch(() => null),
      fs.getDoc(fs.doc(db, "config", "global")).catch(() => null),
    ]);
    const list = [];
    if (self?.exists()) list.push(self.data());
    if (glob?.exists() && glob.data().ban) list.push(glob.data().ban);
    for (const b of list) {
      const until = b.until?.toMillis?.() ?? b.until ?? 0;
      if (b.permanent || until > now) return { banned: true, ...b, until, permanent: !!b.permanent };
    }
    return { banned: false };
  },

  async getNotices() {
    const now = Date.now();
    let arr = [];
    if (this.mode === "firebase") {
      const { fs } = fb;
      const snap = await fs.getDocs(fs.collection(db, "notices")).catch(() => null);
      if (snap) snap.forEach((d) => {
        const v = d.data();
        const exp = v.expiresAt?.toMillis?.() ?? v.expiresAt ?? 0;
        if (exp > now) arr.push({ id: d.id, ...v, expiresAt: exp });
      });
    } else {
      arr = this._offlineNotices.filter((n) => n.expiresAt > now);
    }
    const uid = this.user?.uid;
    return arr.filter((n) => !n.target || n.target === "all" || n.target === uid);
  },

  // ---- admin ----
  async checkAdmin() {
    if (!this.online) return false;
    const { fs } = fb;
    const s = await fs.getDoc(fs.doc(db, "admins", this.user.uid)).catch(() => null);
    this.admin = !!(s && s.exists());
    return this.admin;
  },

  async _adminWrite(collection, id, data) {
    if (!this.canAdmin) throw new Error("Sem permissão de admin.");
    if (this.mode !== "firebase") return true;
    const { fs } = fb;
    if (id) await fs.setDoc(fs.doc(db, collection, id), data, { merge: true });
    else await fs.addDoc(fs.collection(db, collection), data);
    return true;
  },

  async ban(target, ms, reason, targetName = "") {
    if (!this.canAdmin) throw new Error("Sem permissão.");
    const now = Date.now();
    const ban = { reason, by: this.user?.uid || "local", byName: this.user?.name || "local", name: targetName, createdAt: now };
    if (ms === 0) ban.permanent = true; else ban.until = now + ms;
    if (target === "all") {
      if (this.mode !== "firebase") { this._offlineGlobalBan = ban; }
      else {
        const { fs } = fb;
        await fs.setDoc(fs.doc(db, "config", "global"), { ban }, { merge: true });
      }
    } else {
      if (this.mode !== "firebase") {
        this._offlineBans = this._offlineBans.filter((b) => b.uid !== target);
        this._offlineBans.push({ ...ban, uid: target });
      } else {
        await this._adminWrite("bans", target, { ...ban, uid: target });
      }
    }
    await this.log(`ban ${target} ${ms ? ms / 1000 + "s" : "permanente"}: ${reason}`);
  },

  async unban(target) {
    if (!this.canAdmin) throw new Error("Sem permissão.");
    if (this.mode === "firebase") {
      const { fs } = fb;
      if (target === "all") await fs.setDoc(fs.doc(db, "config", "global"), { ban: null }, { merge: true });
      else await fs.deleteDoc(fs.doc(db, "bans", target));
    } else if (target === "all") {
      this._offlineGlobalBan = null;
    } else {
      this._offlineBans = this._offlineBans.filter((b) => b.uid !== target);
    }
    await this.log(`unban ${target}`);
  },

  async listBans() {
    const now = Date.now();
    if (this.mode !== "firebase") {
      const arr = this._offlineBans.slice();
      if (this._offlineGlobalBan && (this._offlineGlobalBan.permanent || this._offlineGlobalBan.until > now)) {
        arr.unshift({ uid: "all", name: "TODOS", ...this._offlineGlobalBan });
      }
      return arr;
    }
    const { fs } = fb;
    const [snap, glob] = await Promise.all([
      fs.getDocs(fs.collection(db, "bans")),
      fs.getDoc(fs.doc(db, "config", "global")).catch(() => null),
    ]);
    const arr = [];
    const g = glob?.exists?.() ? glob.data().ban : null;
    if (g && (g.permanent || (g.until?.toMillis?.() ?? g.until ?? 0) > now)) {
      arr.push({ ...g, uid: "all", name: "TODOS" });
    }
    snap.forEach((d) => {
      const v = d.data();
      const until = v.until?.toMillis?.() ?? v.until ?? 0;
      if (v.permanent || until > now) arr.push({ uid: d.id, ...v });
    });
    return arr;
  },

  async listPlayers() {
    if (this.mode !== "firebase") return [];
    const { fs } = fb;
    const snap = await fs.getDocs(fs.query(fs.collection(db, "players"), fs.limit(60)));
    const arr = [];
    snap.forEach((d) => arr.push({ uid: d.id, ...d.data() }));
    return arr;
  },

  async notice(text, ms, target = "all", targetName = "") {
    if (!this.canAdmin) throw new Error("Sem permissão.");
    ms = Math.min(ms, 30 * 60 * 1000);
    const data = { type: "fake_ban", text: String(text).slice(0, 140), expiresAt: Date.now() + ms, target, by: this.user?.uid || "local", targetName, createdAt: Date.now() };
    if (this.mode === "firebase") {
      const { fs } = fb;
      await fs.addDoc(fs.collection(db, "notices"), data);
    } else {
      this._offlineNotices.push({ id: "n" + Date.now(), ...data });
    }
    await this.log(`aviso ${target} ${ms / 60000}min: ${text}`);
  },

  async listNotices() {
    const now = Date.now();
    if (this.mode !== "firebase") return this._offlineNotices.filter((n) => n.expiresAt > now);
    const { fs } = fb;
    const snap = await fs.getDocs(fs.collection(db, "notices"));
    const arr = [];
    snap.forEach((d) => { const v = d.data(); if ((v.expiresAt?.toMillis?.() ?? v.expiresAt ?? 0) > now) arr.push({ id: d.id, ...v }); });
    return arr;
  },

  async delNotice(id) {
    if (this.mode === "firebase") {
      const { fs } = fb;
      await fs.deleteDoc(fs.doc(db, "notices", id));
    } else this._offlineNotices = this._offlineNotices.filter((n) => n.id !== id);
    await this.log("aviso removido " + id);
  },

  async mute(uid, ms, name) {
    if (!this.canAdmin) throw new Error("Sem permissão.");
    await this._adminWrite("mutes", uid, { uid, name, until: Date.now() + ms, by: this.user?.uid || "local" });
    await this.log(`mute ${name || uid} ${ms / 60000}min`);
  },

  async broadcast(text) {
    if (!this.canAdmin) throw new Error("Sem permissão.");
    if (this.mode === "firebase") {
      const { fs } = fb;
      await fs.addDoc(fs.collection(db, "chat_global"), {
        uid: "system", name: "SISTEMA", text: String(text).slice(0, 140), ts: fs.serverTimestamp(), deleted: false, system: true,
      });
    } else {
      this._offlineChat.push({ id: "s" + Date.now(), uid: "system", name: "SISTEMA", text, ts: Date.now(), system: true });
      this._emit("reset", this._offlineChat);
    }
    await this.log("broadcast: " + text);
  },

  async grant(uid, payload) {
    if (!this.canAdmin) throw new Error("Sem permissão.");
    if (this.mode === "firebase") {
      const { fs } = fb;
      await fs.setDoc(fs.doc(db, "players", uid), { grant: { ...payload, at: Date.now() } }, { merge: true });
    }
    await this.log(`grant ${uid} ${JSON.stringify(payload)}`);
  },

  async log(action) {
    const entry = { action, by: this.user?.uid || "local", byName: this.user?.name || "local", at: Date.now() };
    if (this.mode !== "firebase") { this._offlineLogs.unshift(entry); this._offlineLogs = this._offlineLogs.slice(0, 40); return; }
    const { fs } = fb;
    await fs.addDoc(fs.collection(db, "admin_log"), entry).catch(() => {});
  },

  async listLogs() {
    if (this.mode !== "firebase") return this._offlineLogs.slice(0, 12);
    const { fs } = fb;
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "admin_log"), fs.orderBy("at", "desc"), fs.limit(14)));
      const arr = [];
      snap.forEach((d) => arr.push(d.data()));
      return arr;
    } catch (e) { return []; }
  },

  isMuted: null,

  async checkMute() {
    if (!this.online) return false;
    const { fs } = fb;
    const s = await fs.getDoc(fs.doc(db, "mutes", this.user.uid)).catch(() => null);
    return !!(s && s.exists() && (s.data().until || 0) > Date.now());
  },

  async chatWritable() {
    if (this.mode !== "firebase") return { ok: true, offline: true };
    if (!this.online) return { ok: false, reason: "Entre com Google para falar no chat global." };
    if (await this.checkMute()) return { ok: false, reason: "Você está silenciado no chat." };
    const b = await this.checkBan();
    if (b.banned) return { ok: false, reason: "Sua conta está banida." };
    return { ok: true };
  },
};
