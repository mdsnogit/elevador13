// Online: PeerJS para a partida P2P + Firestore para o diretorio "Jogos agora".
import { firebaseConfig } from "../config.js";

const ROOMS = "chess_rooms";
const PEER_PREFIX = "mittens-chess-";
const V = "../vendor/firebase/";
let cloudP = null;

export async function initCloud() {
  if (cloudP) return cloudP;
  cloudP = (async () => {
    if (!firebaseConfig || !firebaseConfig.apiKey) return { ok: false, error: "Firebase sem config." };
    try {
      const appMod = await import(new URL(V + "firebase-app.js", import.meta.url).href);
      const authMod = await import(new URL(V + "firebase-auth.js", import.meta.url).href);
      const fsMod = await import(new URL(V + "firebase-firestore.js", import.meta.url).href);
      const app = appMod.getApps && appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app);
      let uid = "";
      try {
        if (authMod.setPersistence && authMod.browserLocalPersistence) await authMod.setPersistence(auth, authMod.browserLocalPersistence);
      } catch (e) {}
      try {
        if (auth.authStateReady) await auth.authStateReady();
        if (!auth.currentUser) await authMod.signInAnonymously(auth);
        uid = auth.currentUser ? auth.currentUser.uid : "";
      } catch (e) {
        return { ok: false, db, auth, mods: { ...appMod, ...authMod, ...fsMod }, error: "Ative login anonimo no Firebase Auth para listar salas." };
      }
      return { ok: true, db, auth, uid, mods: { ...appMod, ...authMod, ...fsMod } };
    } catch (e) {
      return { ok: false, error: e && e.message || "Firebase indisponivel." };
    }
  })();
  return cloudP;
}

export function newRoomCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let c = "";
  for (let i = 0; i < 4; i++) c += chars[(Math.random() * chars.length) | 0];
  return c;
}

export async function publishRoom({ code, host, timeControl, hostColor = "w", isPublic = true }) {
  const cl = await initCloud();
  if (!cl.ok || !cl.db) return { ok: false, error: cl.error || "Sem conexao." };
  if (!isPublic) return { ok: true, private: true };
  const { mods, db } = cl;
  try {
    await mods.setDoc(mods.doc(db, ROOMS, code), {
      code, host: String(host || "Jogador").slice(0, 18), timeControl: String(timeControl || "10+0"),
      hostColor, status: "open", hostUid: cl.uid || "",
      createdAt: Date.now(), expiresAt: Date.now() + 120000,
    });
    return { ok: true };
  } catch (e) { return { ok: false, error: e && e.message || "Falha ao publicar sala." }; }
}

export async function touchRoom(code) {
  const cl = await initCloud();
  if (!cl.ok || !cl.db || !code) return;
  try { await cl.mods.updateDoc(cl.mods.doc(cl.db, ROOMS, code), { expiresAt: Date.now() + 120000 }); } catch (e) {}
}
export async function closeRoom(code) {
  const cl = await initCloud();
  if (!cl.ok || !cl.db || !code) return;
  try { await cl.mods.deleteDoc(cl.mods.doc(cl.db, ROOMS, code)); } catch (e) {}
}
export async function markRoomPlaying(code) {
  const cl = await initCloud();
  if (!cl.ok || !cl.db || !code) return;
  try { await cl.mods.updateDoc(cl.mods.doc(cl.db, ROOMS, code), { status: "playing", expiresAt: Date.now() + 120000 }); } catch (e) {}
}

export async function watchRooms(cb) {
  const cl = await initCloud();
  if (!cl.ok || !cl.db) { cb([], cl.error || "Sem conexao."); return () => {}; }
  const { mods, db } = cl;
  try {
    const q = mods.query(mods.collection(db, ROOMS), mods.orderBy("createdAt", "desc"), mods.limit(30));
    return mods.onSnapshot(q, (snap) => {
      const now = Date.now();
      const rows = snap.docs.map((d) => d.data()).filter((r) => r.status === "open" && (r.expiresAt || 0) > now);
      cb(rows, "");
    }, (e) => cb([], e && e.message || "Falha ao ler salas."));
  } catch (e) { cb([], e && e.message || "Falha ao ler salas."); return () => {}; }
}

// ---------------- PeerJS ----------------
export const NET = {
  peer: null, conn: null, code: "", isHost: false, ready: false,
  onData: null, onOpen: null, onClose: null, onError: null,
  host(code, handlers = {}) {
    this.destroy();
    this.code = code; this.isHost = true;
    Object.assign(this, handlers);
    if (!window.Peer) { this.onError && this.onError("PeerJS nao carregou."); return; }
    const peer = new window.Peer(PEER_PREFIX + code.toLowerCase(), { debug: 0 });
    this.peer = peer;
    peer.on("open", () => { this.ready = true; this.onPeerOpen && this.onPeerOpen(); });
    peer.on("connection", (conn) => this.bindConn(conn));
    peer.on("error", (e) => this.onError && this.onError(e && e.message || "Erro de conexao."));
    peer.on("disconnected", () => { try { peer.reconnect(); } catch (e) {} });
  },
  join(code, handlers = {}) {
    this.destroy();
    this.code = code; this.isHost = false;
    Object.assign(this, handlers);
    if (!window.Peer) { this.onError && this.onError("PeerJS nao carregou."); return; }
    const peer = new window.Peer({ debug: 0 });
    this.peer = peer;
    peer.on("open", () => {
      const conn = peer.connect(PEER_PREFIX + code.toLowerCase(), { reliable: true });
      this.bindConn(conn);
    });
    peer.on("error", (e) => this.onError && this.onError(e && e.type === "peer-unavailable" ? "Sala nao encontrada." : (e && e.message || "Erro de conexao.")));
    peer.on("disconnected", () => { try { peer.reconnect(); } catch (e) {} });
  },
  bindConn(conn) {
    this.conn = conn;
    conn.on("open", () => { this.ready = true; this.onOpen && this.onOpen(); });
    conn.on("data", (d) => { try { this.onData && this.onData(typeof d === "string" ? JSON.parse(d) : d); } catch (e) {} });
    conn.on("close", () => { this.ready = false; this.onClose && this.onClose(); });
    conn.on("error", (e) => this.onError && this.onError(e && e.message || "Erro na conexao."));
  },
  send(obj) { if (this.conn && this.conn.open) this.conn.send(JSON.stringify(obj)); },
  destroy() {
    try { if (this.conn) this.conn.close(); } catch (e) {}
    try { if (this.peer) this.peer.destroy(); } catch (e) {}
    this.peer = null; this.conn = null; this.ready = false; this.code = "";
  },
};
