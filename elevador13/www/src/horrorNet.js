// Camada online P2P (PeerJS/WebRTC) com host autoritativo.
export const NET = {
  peer: null, conns: new Map(), isHost: false, myId: "local", code: "", ready: false,
  roster: [],
  onLobby: null, onStart: null, onState: null,
  load() {
    if (typeof window === "undefined" || window.Peer) return Promise.resolve(!!(typeof window !== "undefined" && window.Peer));
    return new Promise((res) => {
      const s = document.createElement("script");
      s.src = "https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js";
      s.onload = () => res(true); s.onerror = () => res(false);
      document.head.appendChild(s);
    });
  },
  sendAll(obj) { for (const c of this.conns.values()) { try { c.send(obj); } catch (e) {} } },
  sendTo(id, obj) { const c = this.conns.get(id); if (c) { try { c.send(obj); } catch (e) {} } },
  async createRoom(name) {
    if (!await this.load()) throw new Error("PeerJS nao carregou. Confira a internet.");
    this.destroy();
    const code = Array.from({ length: 4 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ"[Math.floor(Math.random() * 23)]).join("");
    this.code = code + String(Math.floor(Math.random() * 90 + 10));
    const peer = new window.Peer("e13h-" + this.code.toLowerCase(), { debug: 0 });
    this.peer = peer; this.isHost = true; this.myId = "host";
    this.roster = [{ id: "host", name, isHost: true }];
    peer.on("open", () => { this.ready = true; this.onLobby && this.onLobby(); });
    peer.on("error", (e) => { this.err = String(e.type || e); this.onLobby && this.onLobby(); });
    peer.on("connection", (c) => {
      this.conns.set(c.peer, c);
      c.on("data", (d) => this.handleData(c.peer, d));
      c.on("close", () => { this.conns.delete(c.peer); this.roster = this.roster.filter((r) => r.id !== c.peer); this.broadcastLobby(); });
    });
    return code;
  },
  async joinRoom(code, name) {
    if (!await this.load()) throw new Error("PeerJS nao carregou. Confira a internet.");
    this.destroy();
    this.code = code.toUpperCase(); this.isHost = false;
    const peer = new window.Peer({ debug: 0 });
    this.peer = peer;
    peer.on("open", (id) => {
      this.myId = id;
      const conn = peer.connect("e13h-" + this.code.toLowerCase(), { reliable: true });
      this.conns.set("host", conn);
      conn.on("open", () => { this.ready = true; conn.send({ t: "hello", name }); this.onLobby && this.onLobby(); });
      conn.on("data", (d) => this.handleData("host", d));
      conn.on("error", () => { this.err = "Nao achei a sala " + this.code; this.onLobby && this.onLobby(); });
    });
    peer.on("error", () => { this.err = "Falha de conexao. Confira codigo e internet."; this.onLobby && this.onLobby(); });
  },
  handleData(fromId, d) {
    if (!d || typeof d !== "object") return;
    if (this.isHost) {
      if (d.t === "hello") {
        if (!this.roster.some((r) => r.id === fromId) && this.roster.length < 4) this.roster.push({ id: fromId, name: String(d.name || "Jogador").slice(0, 14), isHost: false });
        this.broadcastLobby();
      } else if (d.t === "pos" || d.t === "act") {
        d.from = fromId; this.onState && this.onState(d);
      }
    } else {
      if (d.t === "lobby") { this.roster = d.roster || this.roster; this.onLobby && this.onLobby(); }
      else if (d.t === "start") { this.onStart && this.onStart(d); }
      else if (d.t === "state" || d.t === "floor" || d.t === "event") { this.onState && this.onState(d); }
    }
  },
  broadcastLobby() {
    this.sendAll({ t: "lobby", roster: this.roster });
    this.onLobby && this.onLobby();
  },
  destroy() {
    try { this.peer && this.peer.destroy(); } catch (e) {}
    this.peer = null; this.conns.clear(); this.roster = []; this.ready = false; this.isHost = false;
  },
};
