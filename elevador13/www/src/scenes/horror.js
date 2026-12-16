import { C, F, W, H } from "../theme.js";
import { rr, txt, button, panel, ui, clamp, lerp, offscreen, wrap } from "../ui.js";
import { go, sfx, core, setTyper, focusTyper, blurTyper } from "../core.js";

// ============================= base / save =============================
const SAVE_KEY = "elevador13_horror_v2";
const store = {
  name: "Tecnico", fov: 78, sens: 1, wins: 0, best: 0, diff: 0,
  load() { try { Object.assign(this, JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")); } catch (e) {} },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ name: this.name, fov: this.fov, sens: this.sens, wins: this.wins, best: this.best, diff: this.diff })); } catch (e) {} },
};
store.load();

const DIFFS = [
  { n: "Normal", speed: 1, drain: 1 },
  { n: "Pesadelo", speed: 1.18, drain: 1.45 },
  { n: "Sem Saida", speed: 1.38, drain: 1.9 },
];
const BOT_NAMES = [["Lia", "#7FA2BE"], ["Joao", "#E8836F"], ["Celia", "#A8C8A0"]];
const PART_NAMES = ["Motor", "Cabo de aco", "Fusivel", "Chave do 13"];
const FLOOR_NAMES = ["Terreo que nao acaba", "Andar dos Hospedes", "ANDAR 13"];

// ============================= mapa / util =============================
const TEMPLATE = [
  "##################",
  "#....#......#....#",
  "#....#......#....#",
  "#....##.##......##",
  "#..........##....#",
  "#..#..##..#......#",
  "#..#.....##..#...#",
  "#..####.....##...#",
  "#......#....#....#",
  "###.####....#....#",
  "#.....#.....##.###",
  "#..##.#..##......#",
  "#..#..E.....#....#",
  "#..#..EE....#....#",
  "##################",
];
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const tileAt = (g, x, y) => (y < 0 || x < 0 || y >= g.length || x >= g[0].length) ? 1 : g[y][x];
const passable = (g, x, y) => { const t = tileAt(g, x, y); return t === 0 || t === 3; };
function bfs(g, sx, sy) {
  const h = g.length, w = g[0].length;
  const dist = Array.from({ length: h }, () => Array(w).fill(-1));
  const prev = new Map();
  const q = [[sx, sy]];
  dist[sy][sx] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (dist[ny][nx] !== -1 || !passable(g, nx, ny)) continue;
      dist[ny][nx] = dist[y][x] + 1;
      prev.set(nx + "," + ny, [x, y]);
      q.push([nx, ny]);
    }
  }
  return { dist, prev };
}
function pathTo(b, tx, ty) {
  const key = tx + "," + ty;
  if (!b.prev.has(key) && !(tx === b.sx && ty === b.sy)) return [];
  const out = [];
  let cur = [tx, ty];
  while (cur) { out.unshift({ x: cur[0] + 0.5, y: cur[1] + 0.5 }); if (cur[0] === b.sx && cur[1] === b.sy) break; cur = b.prev.get(cur[0] + "," + cur[1]); }
  return out;
}
const normA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ============================= texturas/sombras (cache, anti-lag) =============================
let TEX = null, SPR = null, BG = null;
function makeCanvas(w, h, fn) {
  const c = offscreen(w, h);
  if (!c) return null;
  const g = c.getContext("2d");
  fn(g, w, h);
  return c;
}
function wallTexture(kind, rng) {
  return makeCanvas(128, 128, (g) => {
    if (kind === 3) { // metal elevador
      const gr = g.createLinearGradient(0, 0, 128, 0);
      gr.addColorStop(0, "#6E6258"); gr.addColorStop(0.5, "#B9A98F"); gr.addColorStop(1, "#776853");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(10, 0, 14, 128);
      g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(62, 0, 4, 128);
      g.fillStyle = "#3A3340"; g.fillRect(42, 14, 44, 22);
      g.fillStyle = "#F2C063"; g.font = "700 16px Fredoka, sans-serif"; g.textAlign = "center"; g.fillText("13", 64, 31);
    } else if (kind === 2) { // porta madeira
      g.fillStyle = "#6B4A32"; g.fillRect(0, 0, 128, 128);
      g.fillStyle = "#7D5638"; for (let i = 0; i < 5; i++) g.fillRect(8 + i * 24, 0, 3, 128);
      g.strokeStyle = "rgba(232,207,168,.65)"; g.lineWidth = 4; g.strokeRect(20, 16, 88, 40);
      g.strokeRect(20, 70, 88, 38);
      g.fillStyle = "#E8A33D"; g.beginPath(); g.arc(104, 66, 6, 0, 7); g.fill();
    } else if (kind === 4) { // pedra escura / movel
      g.fillStyle = "#4A4038"; g.fillRect(0, 0, 128, 128);
      g.fillStyle = "#57493E"; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 32 + 3, y * 32 + 3, 26, 26);
      g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 104, 128, 24);
    } else { // papel de parede sujo
      const base = kind === 5 ? "#8A6F5E" : "#A08B6D";
      g.fillStyle = base; g.fillRect(0, 0, 128, 128);
      g.fillStyle = "rgba(91,58,37,.16)";
      for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 3, 128);
      g.fillStyle = "rgba(255,253,248,.14)"; g.fillRect(0, 0, 128, 10);
      g.fillStyle = "rgba(59,36,23,.55)"; g.fillRect(0, 104, 128, 24);
      for (let i = 0; i < 14; i++) { // manchas e rachaduras
        g.fillStyle = `rgba(46,32,22,${0.08 + rng() * 0.22})`;
        g.beginPath(); g.ellipse(rng() * 128, rng() * 110, 4 + rng() * 16, 3 + rng() * 9, rng() * 3, 0, 7); g.fill();
      }
      g.strokeStyle = "rgba(46,32,22,.5)"; g.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) {
        g.beginPath(); let x = rng() * 128, y = rng() * 40; g.moveTo(x, y);
        for (let j = 0; j < 4; j++) { x += (rng() - 0.5) * 22; y += 12 + rng() * 18; g.lineTo(x, y); }
        g.stroke();
      }
      if (kind === 1) { g.fillStyle = "rgba(180,64,44,.5)"; g.beginPath(); g.ellipse(88, 42, 10, 5, 0.4, 0, 7); g.fill(); }
    }
  });
}
function humanSprite(col) {
  return makeCanvas(128, 192, (g) => {
    g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.ellipse(64, 182, 34, 8, 0, 0, 7); g.fill();
    g.fillStyle = "#2E2A33"; g.fillRect(46, 138, 15, 42); g.fillRect(68, 138, 15, 42);
    g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(40, 74, 48, 70, 14) : g.rect(40, 74, 48, 70); g.fill();
    g.fillStyle = col; g.fillRect(28, 80, 13, 52); g.fillRect(87, 80, 13, 52);
    g.fillStyle = "#E8B98E"; g.beginPath(); g.arc(64, 52, 24, 0, 7); g.fill();
    g.fillStyle = "#3E7C6A"; g.beginPath(); g.arc(64, 42, 24, Math.PI, 0); g.fill();
    g.fillStyle = "#19151C"; g.beginPath(); g.arc(56, 53, 3, 0, 7); g.arc(72, 53, 3, 0, 7); g.fill();
    g.strokeStyle = "#7A4030"; g.lineWidth = 3; g.beginPath(); g.arc(64, 63, 8, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = "#FFE9A8"; g.beginPath(); g.arc(96, 104, 7, 0, 7); g.fill();
    g.fillStyle = "rgba(255,233,168,.35)"; g.beginPath(); g.arc(96, 104, 17, 0, 7); g.fill();
  });
}
function entitySprite() {
  return makeCanvas(160, 256, (g) => {
    g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.ellipse(80, 244, 44, 10, 0, 0, 7); g.fill();
    g.fillStyle = "#0E0B12";
    g.beginPath(); g.moveTo(48, 250); g.lineTo(58, 74); g.quadraticCurveTo(80, 50, 102, 74); g.lineTo(112, 250); g.closePath(); g.fill();
    g.fillStyle = "#17121E"; g.fillRect(34, 86, 17, 112); g.fillRect(109, 86, 17, 112);
    g.fillStyle = "#E8E0D0"; g.beginPath(); g.ellipse(68, 92, 6, 9, 0, 0, 7); g.ellipse(94, 92, 6, 9, 0, 0, 7); g.fill();
    g.fillStyle = "#0E0B12"; g.beginPath(); g.arc(68, 94, 2.5, 0, 7); g.arc(94, 94, 2.5, 0, 7); g.fill();
    g.strokeStyle = "#E8E0D0"; g.lineWidth = 4; g.beginPath(); g.ellipse(81, 112, 11, 17, 0, 0, 7); g.stroke();
    g.fillStyle = "#E8A33D"; g.fillRect(56, 58, 48, 8);
    g.fillStyle = "rgba(217,87,63,.8)"; g.beginPath(); g.ellipse(81, 150, 14, 24, 0, 0, 7); g.fill();
  });
}
function itemSprite(kind) {
  return makeCanvas(96, 96, (g) => {
    g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.ellipse(48, 86, 28, 7, 0, 0, 7); g.fill();
    if (kind === "part") {
      g.fillStyle = "#C08A5E"; g.beginPath(); g.arc(48, 46, 26, 0, 7); g.fill();
      g.fillStyle = "#8B5E3C"; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.save(); g.translate(48 + Math.cos(a) * 28, 46 + Math.sin(a) * 28); g.rotate(a); g.fillRect(-5, -6, 10, 12); g.restore(); }
      g.fillStyle = "#F7EFE1"; g.beginPath(); g.arc(48, 46, 10, 0, 7); g.fill();
      g.fillStyle = "#E8A33D"; g.beginPath(); g.arc(48, 46, 20, 0, 7); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
    } else if (kind === "battery") {
      g.fillStyle = "#3C6136"; g.fillRect(34, 24, 28, 52);
      g.fillStyle = "#A8C8A0"; g.fillRect(34, 24, 28, 12); g.fillRect(30, 32, 36, 8);
      g.fillStyle = "#F2C063"; g.font = "700 26px Fredoka"; g.textAlign = "center"; g.fillText("+", 48, 62);
    } else {
      g.fillStyle = "#FCF7EE"; g.beginPath(); g.arc(48, 48, 28, 0, 7); g.fill();
      g.fillStyle = "#C45843"; g.fillRect(42, 28, 12, 40); g.fillRect(28, 42, 40, 12);
    }
  });
}
function darknessCanvas(r) {
  return makeCanvas(640, 360, (g) => {
    const gr = g.createRadialGradient(320, 190, r * 0.35, 320, 190, r * 3.1);
    gr.addColorStop(0, "rgba(4,3,8,.05)");
    gr.addColorStop(0.35, "rgba(4,3,8,.55)");
    gr.addColorStop(0.65, "rgba(3,2,7,.93)");
    gr.addColorStop(1, "rgba(2,2,6,.99)");
    g.fillStyle = gr; g.fillRect(0, 0, 640, 360);
  });
}
function coneCanvas() {
  return makeCanvas(640, 360, (g) => {
    const gr = g.createRadialGradient(320, 225, 12, 320, 225, 300);
    gr.addColorStop(0, "rgba(255,224,150,.30)"); gr.addColorStop(0.55, "rgba(255,214,130,.12)"); gr.addColorStop(1, "rgba(255,214,130,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 640, 360);
  });
}
function backgroundCanvas(floor) {
  const tints = [["#241D22", "#5A4A3C", "#2E211A"], ["#1C2226", "#4A4A3E", "#241E18"], ["#191019", "#4A2430", "#1E1218"]];
  const c = tints[Math.min(2, floor)] || tints[0];
  return makeCanvas(W, H, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, c[0]); gr.addColorStop(0.5, c[1]); gr.addColorStop(0.52, c[2]); gr.addColorStop(1, "#17100D");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,.035)";
    for (let i = 0; i < 9; i++) g.fillRect(0, H * 0.56 + i * 22, W, 2);
  });
}
function initArt() {
  if (TEX) return;
  const rng = mulberry(777);
  TEX = { 1: wallTexture(1, rng), 2: wallTexture(2, rng), 3: wallTexture(3, rng), 4: wallTexture(4, rng), 5: wallTexture(5, rng), 6: wallTexture(5, rng) };
  SPR = {
    humans: [humanSprite("#C9793F"), humanSprite("#7FA2BE"), humanSprite("#E8836F"), humanSprite("#A8C8A0")],
    entity: entitySprite(), part: itemSprite("part"), battery: itemSprite("battery"), pill: itemSprite("pill"),
    darkOn: darknessCanvas(110), darkOff: darknessCanvas(66), cone: coneCanvas(),
  };
  BG = [backgroundCanvas(0), backgroundCanvas(1), backgroundCanvas(2)];
}

// ============================= online PeerJS (P2P, host) =============================
const NET = {
  peer: null, conns: new Map(), isHost: false, myId: "local", code: "", ready: false,
  roster: [], // {id,name,isHost}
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
      // host id tem sufixo numerico; tenta localizar via codigo generico nao funciona,
      // por isso o codigo de sala inclui o sufixo exibido pelo host.
      const conn = peer.connect("e13h-" + this.code.toLowerCase(), { reliable: true });
      this.conns.set("host", conn);
      conn.on("open", () => { this.ready = true; conn.send({ t: "hello", name }); this.onLobby && this.onLobby(); });
      conn.on("data", (d) => this.handleData("host", d));
      conn.on("error", (e) => { this.err = "Nao achei a sala " + this.code; this.onLobby && this.onLobby(); });
    });
    peer.on("error", () => { this.err = "Falha de conexao. Confira codigo e internet."; this.onLobby && this.onLobby(); });
  },
  // O codigo exibido inclui sufixo (ex.: ABCD-42): host velho usa id exato.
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
      else if (d.t === "state" || d.t === "floor") { this.onState && this.onState(d); }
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

// ============================= cenas simples =============================
function corridorBg(ctx, t) {
  initArt();
  const floor = Math.floor(t / 4) % 3;
  if (BG[floor]) ctx.drawImage(BG[floor], 0, 0);
  else { ctx.fillStyle = "#141016"; ctx.fillRect(0, 0, W, H); }
  ctx.strokeStyle = "rgba(232,163,61,.20)"; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = W / 2 + (i - 3) * (W * 0.24);
    ctx.beginPath(); ctx.moveTo(W / 2, H * 0.52); ctx.lineTo(x, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2, H * 0.52); ctx.lineTo(x, 0); ctx.stroke();
  }
  ctx.fillStyle = "rgba(0,0,0,.35)";
  for (let i = 0; i < 5; i++) ctx.fillRect(0, (t * 47 + i * 173) % H, W, 2);
  // porta do 13 ao fundo, piscando
  const flick = Math.sin(t * 7) > -0.88 ? 1 : 0.25;
  ctx.fillStyle = `rgba(232,163,61,${0.55 * flick})`;
  rr(ctx, W / 2 - 52, H * 0.34, 104, 150, 8); ctx.fill();
  ctx.fillStyle = "#120D14";
  txt(ctx, "13", W / 2, H * 0.42, 44, `rgba(255,240,200,${flick})`, { align: "center", font: F.d, weight: 700 });
}

function bigTitle(ctx, title, sub) {
  txt(ctx, title, W / 2, 118, 58, "#F7EFE1", { align: "center", font: F.d, weight: 700, shadow: "rgba(0,0,0,.7)", shadowY: 3 });
  if (sub) txt(ctx, sub, W / 2, 152, 16, "rgba(247,239,225,.72)", { align: "center", weight: 700 });
}
function horrorBtn(ctx, label, x, y, w, h, fill, fn, opts = {}) {
  return button(ctx, label, x, y, w, h, { fill, size: opts.size || 18, disabled: opts.disabled, r: 16, onClick: fn });
}

export const splashScene = {
  enter() { this.t = 0; this.done = false; blurTyper(); initArt(); },
  update(dt) { this.t += dt; if (this.t > 2.2 && !this.done) { this.done = true; go("menu"); } },
  draw(ctx) {
    corridorBg(ctx, this.t);
    ctx.fillStyle = "rgba(8,5,12,.55)"; ctx.fillRect(0, 0, W, H);
    txt(ctx, "ELEVADOR 13", W / 2, 330, 92, "#F7EFE1", { align: "center", font: F.d, weight: 700, shadow: "rgba(0,0,0,.8)", shadowY: 4 });
    txt(ctx, "O ULTIMO ANDAR", W / 2, 380, 26, "#E8A33D", { align: "center", weight: 800 });
    txt(ctx, "terror cooperativo ate 4 jogadores", W / 2, 420, 16, "rgba(247,239,225,.65)", { align: "center", weight: 600 });
    txt(ctx, "Feito com Capacitor", W / 2, H - 26, 13, "rgba(247,239,225,.4)", { align: "center", weight: 600 });
    ui.zone(0, 0, W, H, () => go("menu"), { silent: true });
  },
};

export const menuScene = {
  enter() { blurTyper(); },
  draw(ctx) {
    const t = core.t;
    corridorBg(ctx, t);
    ctx.fillStyle = "rgba(8,5,12,.45)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, "ELEVADOR 13", "O ULTIMO ANDAR — ate 4 jogadores, se todos sobreviverem");
    const bx = W / 2 - 230, bw = 460;
    horrorBtn(ctx, "JOGAR OFFLINE (BOTS)", bx, 196, bw, 62, "#C27E1C", () => { sfx.click(); go("lobby", { mode: "offline" }); });
    horrorBtn(ctx, "ONLINE — SALA 4P", bx, 270, bw, 62, "#7FA2BE", () => { sfx.click(); go("lobby", { mode: "online" }); });
    horrorBtn(ctx, "COMO JOGAR", bx, 344, bw, 56, "#5B4A5E", () => go("how"));
    horrorBtn(ctx, "CREDITOS", bx, 412, bw, 56, "#4A423E", () => go("credits"));
    // FOV
    panel(ctx, W / 2 - 230, 492, 460, 74, { r: 16, fill: "rgba(20,16,24,.82)", stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "FOV (campo de visao)", W / 2, 520, 14, "#E8A33D", { align: "center", weight: 800 });
    horrorBtn(ctx, "-", W / 2 - 150, 532, 54, 28, "#C27E1C", () => { store.fov = clamp(store.fov - 5, 60, 110); store.write(); sfx.click(); }, { size: 18 });
    txt(ctx, store.fov + "°", W / 2, 554, 22, "#FFF", { align: "center", font: F.d, weight: 700 });
    horrorBtn(ctx, "+", W / 2 + 96, 532, 54, 28, "#C27E1C", () => { store.fov = clamp(store.fov + 5, 60, 110); store.write(); sfx.click(); }, { size: 18 });
    txt(ctx, `Andar max: ${store.best || 0}   |   Fugas: ${store.wins || 0}   |   ${store.name}`, W / 2, 606, 15, "rgba(247,239,225,.6)", { align: "center", weight: 700 });
    txt(ctx, "Toque em qualquer lugar para entrar na oficina", W / 2, H - 18, 12, "rgba(247,239,225,.35)", { align: "center", weight: 600 });
  },
};

export const howScene = {
  enter() { blurTyper(); },
  draw(ctx) {
    corridorBg(ctx, core.t);
    ctx.fillStyle = "rgba(8,5,12,.62)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, "COMO JOGAR", "ache as 4 pecas, instale no elevador, fuja pelo 13");
    panel(ctx, 190, 180, 900, 430, { r: 20, fill: "rgba(18,14,22,.92)", stroke: "rgba(232,163,61,.3)" });
    const lines = [
      ["Stick esquerdo", "analógico: anda para qualquer lado"],
      ["Arrastar direita", "gira a camera. FOV no menu, 60° a 110°"],
      ["CORRER", "segura o botao: mais rapido, mais barulho, cansa"],
      ["AGACHAR", "devagar e silencioso. Sanidade cai menos"],
      ["LANTERNA", "gasta bateria. Pilhas pelo mapa restauram"],
      ["INTERAGIR", "pegar peca/pilha, reviver, instalar, sair"],
      ["GRITAR", "chama aliados... e ele tambem"],
      ["Sanidade", "zero = REWIND. O andar recomeca. Voce lembra."],
      ["Online", "crie a sala, passe o codigo aos brothers, PRONTO inicia"],
    ];
    lines.forEach(([a, b], i) => {
      const y = 222 + i * 42;
      txt(ctx, a, 226, y, 17, "#E8A33D", { weight: 800 });
      txt(ctx, b, 470, y, 16, "#F7EFE1", { weight: 600 });
    });
    horrorBtn(ctx, "VOLTAR", W / 2 - 120, 636, 240, 54, "#C27E1C", () => { sfx.click(); go("menu"); });
  },
};

export const creditsScene = {
  enter() { blurTyper(); },
  draw(ctx) {
    corridorBg(ctx, core.t * 0.4);
    ctx.fillStyle = "rgba(8,5,12,.6)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, "CREDITOS", "quem consertou o elevador desta vez");
    panel(ctx, 290, 190, 700, 360, { r: 20, fill: "rgba(18,14,22,.92)", stroke: "rgba(232,163,61,.3)" });
    const rows = [
      ["Capacitor", "empacotamento Android do APK"],
      ["Canvas 2D raycast", "perspectiva 2.5D pseudo-3D"],
      ["PeerJS / WebRTC", "sala online 4P sem servidor proprio"],
      ["Web Audio", "ambiente, batimento e sustos sintetizados"],
      ["Zé do Motor", "ainda preso no andar 13"],
    ];
    rows.forEach(([a, b], i) => {
      const y = 246 + i * 58;
      txt(ctx, a, 340, y, 19, "#E8A33D", { weight: 800 });
      txt(ctx, b, 340, y + 24, 14, "rgba(247,239,225,.7)", { weight: 600 });
    });
    horrorBtn(ctx, "VOLTAR", W / 2 - 120, 586, 240, 54, "#C27E1C", () => go("menu"));
  },
};


// ============================= lobby =============================
export const lobbyScene = {
  enter(p = {}) {
    this.mode = p.mode === "online" ? "online" : "offline";
    this.field = null;
    this.status = this.mode === "offline" ? "Offline: bots completam o grupo ate 4." : "Online: crie ou entre numa sala. Precisa de internet.";
    this.busy = false;
    NET.onLobby = () => { this.refresh(); };
    this.refresh();
    this.focusField("name");
  },
  leave() { blurTyper(); NET.onLobby = null; },
  refresh() { this.statusTick = Date.now(); },
  focusField(key) {
    this.field = key;
    const rects = {
      name: { x: 390, y: 196, w: 500, h: 52 },
      code: { x: 390, y: 286, w: 500, h: 52 },
    };
    setTyper({
      value: key === "name" ? store.name : (this.codeText || ""),
      placeholder: key === "name" ? "Seu nome" : "Codigo da sala",
      rect: rects[key],
      onInput: (v) => {
        if (key === "name") { store.name = v.slice(0, 14) || "Tecnico"; store.write(); }
        else this.codeText = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      },
      onEnter: () => { this.field = null; blurTyper(); },
    });
    focusTyper();
  },
  async createRoom() {
    this.busy = true; this.status = "Criando sala...";
    try {
      const code = await NET.createRoom(store.name || "Tecnico");
      this.status = "Sala " + code + " criada. Passe o codigo aos brothers.";
    } catch (e) { this.status = "Erro: " + (NET.err || e.message); }
    this.busy = false;
  },
  async joinRoom() {
    const code = (this.codeText || "").trim().toUpperCase();
    if (code.length < 5) { this.status = "Digite o codigo completo da sala (6 letras/numeros)."; return; }
    this.busy = true; this.status = "Entrando na sala " + code + "...";
    try { await NET.joinRoom(code, store.name || "Tecnico"); }
    catch (e) { this.status = "Erro: " + e.message; this.busy = false; }
  },
  startGame() {
    if (this.mode === "offline") {
      sfx.ding();
      go("game", { mode: "offline", diff: store.diff });
      return;
    }
    if (!NET.isHost) { this.status = "Espera o host iniciar."; return; }
    if (!NET.ready) { this.status = "Sala ainda conectando..."; return; }
    const seed = (Math.random() * 1e9) | 0;
    NET.sendAll({ t: "start", seed, floor: 1, roster: NET.roster, diff: store.diff });
    sfx.ding();
    go("game", { mode: "online", host: true, seed, floor: 1, diff: store.diff, roster: NET.roster.slice() });
  },
  draw(ctx) {
    corridorBg(ctx, core.t);
    ctx.fillStyle = "rgba(8,5,12,.55)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, this.mode === "offline" ? "JOGAR OFFLINE" : "SALA ONLINE 4P", this.status);
    // campo nome
    panel(ctx, 390, 196, 500, 52, { r: 14, fill: "rgba(255,253,248,.95)", stroke: this.field === "name" ? "#E8A33D" : "rgba(91,58,37,.2)", lw: this.field === "name" ? 3 : 2 });
    txt(ctx, store.name || "Tecnico", 410, 230, 18, "#4A3428", { weight: 700 });
    ui.zone(390, 196, 500, 52, () => this.focusField("name"), { silent: true });

    if (this.mode === "online") {
      panel(ctx, 390, 286, 500, 52, { r: 14, fill: "rgba(255,253,248,.95)", stroke: this.field === "code" ? "#E8A33D" : "rgba(91,58,37,.2)", lw: this.field === "code" ? 3 : 2 });
      txt(ctx, this.codeText || NET.code || "codigo da sala", 410, 320, 18, this.codeText || NET.code ? "#4A3428" : "#A78B75", { weight: 700 });
      ui.zone(390, 286, 500, 52, () => this.focusField("code"), { silent: true });
      horrorBtn(ctx, NET.ready && NET.isHost ? "SALA: " + NET.code : "CRIAR SALA", 270, 356, 250, 52, "#C27E1C", () => this.createRoom(), { disabled: this.busy });
      horrorBtn(ctx, "ENTRAR NA SALA", 760, 356, 250, 52, "#7FA2BE", () => this.joinRoom(), { disabled: this.busy });
    }

    // slots
    const humans = this.mode === "online" ? (NET.roster.length ? NET.roster : [{ id: "local", name: store.name || "Voce", isHost: false }]) : null;
    for (let i = 0; i < 4; i++) {
      const x = 240 + i * 210, y = this.mode === "online" ? 432 : 286;
      let label = "BOT", sub = "offline", fill = "rgba(18,14,22,.88)";
      if (this.mode === "offline") {
        if (i === 0) { label = store.name || "Voce"; sub = "voce"; }
        else { label = BOT_NAMES[i - 1][0]; sub = "bot IA"; }
      } else if (humans && humans[i]) {
        label = humans[i].name; sub = humans[i].isHost ? "host" : "jogador";
      } else { label = "VAZIO"; sub = "aguardando..."; }
      panel(ctx, x, y, 190, 92, { r: 16, fill, stroke: "rgba(232,163,61,.35)" });
      txt(ctx, label, x + 95, y + 40, 17, "#F7EFE1", { align: "center", weight: 800 });
      txt(ctx, sub, x + 95, y + 66, 12, "rgba(232,163,61,.8)", { align: "center", weight: 700 });
    }

    const diffY = this.mode === "online" ? 546 : 406;
    horrorBtn(ctx, "DIFICULDADE: " + DIFFS[store.diff].n.toUpperCase(), 380, diffY, 520, 46, "#5B4A5E", () => { store.diff = (store.diff + 1) % DIFFS.length; store.write(); sfx.click(); }, { size: 15 });
    horrorBtn(ctx, this.mode === "online" && !NET.isHost ? "AGUARDANDO HOST..." : "PRONTO — ENTRAR NO ELEVADOR", 340, diffY + 58, 600, 62, "#6F9A66", () => this.startGame(), { size: 17 });
    horrorBtn(ctx, "VOLTAR", 60, 636, 170, 50, "#4A423E", () => { NET.destroy(); blurTyper(); go("menu"); }, { size: 15 });
    txt(ctx, "FOV " + store.fov + "°  |  arraste no menu com - / +", W / 2, H - 16, 12, "rgba(247,239,225,.4)", { align: "center", weight: 600 });
  },
};

// ============================= jogo principal (raycast 2.5D) =============================
const COLS = 320, SLICE = W / COLS;
const BTN = {
  run: { x: 852, y: 548, w: 150, h: 78 },
  crouch: { x: 852, y: 638, w: 150, h: 66 },
  shout: { x: 1014, y: 638, w: 150, h: 66 },
  flash: { x: 1014, y: 452, w: 230, h: 84 },
  interact: { x: 1014, y: 548, w: 230, h: 78 },
  pause: { x: 18, y: 16, w: 58, h: 48 },
};
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const inAnyBtn = (x, y) => Object.values(BTN).some((r) => inRect(x, y, r));

function genGrid(seed, floorNum) {
  const rng = mulberry(seed);
  let rows = TEMPLATE.map((r) => [...r]);
  if (rng() < 0.5) rows = rows.map((r) => [...r].reverse());
  if (rng() < 0.5) rows.reverse();
  const g = rows.map((r) => r.map((ch) => ch === "#" ? 1 : ch === "E" ? 3 : ch === "D" ? 2 : 0));
  // pilares aleatorios que nao bloqueiam o essencial (spawn usa BFS depois)
  for (let y = 2; y < g.length - 2; y++) for (let x = 2; x < g[0].length - 2; x++)
    if (g[y][x] === 0 && rng() < 0.045) g[y][x] = 4;
  // portas decorativas em alguns vao
  for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++)
    if (g[y][x] === 1 && x > 1 && x < g[0].length - 2 && rng() < 0.10) g[y][x] = 2;
  return g;
}
function beep(freq, dur = 0.09, vol = 0.05, type = "sine") {
  const ac = core.audioCtx;
  if (!ac || core.muted) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur + 0.02);
  } catch (e) {}
}

export const gameScene = {
  enter(p = {}) {
    initArt();
    this.mode = p.mode === "online" ? "online" : "offline";
    this.online = this.mode === "online";
    this.authority = !this.online || !!p.host;
    this.floor = p.floor || 1;
    this.diff = DIFFS[p.diff ?? store.diff] || DIFFS[1];
    this.roster = p.roster || null;
    this.paused = false; this.phase = "play";
    this.runToggle = false; this.crouch = false; this.flash = true;
    this.queueInteract = false; this.reviveTarget = null; this.reviveProg = 0;
    this.stick = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
    this.look = { id: null, lx: 0 };
    this.keys = new Set();
    this.toasts = [];
    this.time = 0; this.bobT = 0; this.scareT = 0; this.invulnT = 0;
    this.sendT = 0; this.fovEff = store.fov * Math.PI / 180;
    this.zbuf = new Float32Array(COLS);
    this.startAmbient();
    this.bindKeys();
    this.bindNet();
    this.setupFloor(p.seed || ((Math.random() * 1e9) | 0), this.floor, false);
    if (this.online && NET.isHost) this.toast("Voce e o host. Boa caçada... para ele.");
    else if (this.online) this.toast("Online. Siga o grupo e nao fique sozinho.");
    else this.toast("Offline. Os bots vao com voce.");
  },
  leave() {
    this.stopAmbient(); this.unbindKeys();
    if (NET.onState === this._netHandler) NET.onState = null;
    if (NET.onStart === this._netStart) NET.onStart = null;
    blurTyper();
  },
  startAmbient() {
    const ac = core.audioCtx;
    if (!ac || this.amb) return;
    try {
      const g = ac.createGain(); g.gain.value = 0.016; g.connect(ac.destination);
      const o1 = ac.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 47; o1.connect(g); o1.start();
      const o2 = ac.createOscillator(); o2.type = "sine"; o2.frequency.value = 94;
      const g2 = ac.createGain(); g2.gain.value = 0.4; o2.connect(g2).connect(g); o2.start();
      this.amb = { o1, o2, g };
    } catch (e) {}
  },
  stopAmbient() {
    if (!this.amb) return;
    try { this.amb.o1.stop(); this.amb.o2.stop(); this.amb.g.disconnect(); } catch (e) {}
    this.amb = null;
  },
  bindKeys() {
    if (typeof document === "undefined" || !document.addEventListener) return;
    this._kd = (e) => { this.keys.add(e.code); if (e.code === "KeyF") this.flash = !this.flash; if (e.code === "KeyE") this.queueInteract = true; };
    this._ku = (e) => this.keys.delete(e.code);
    document.addEventListener("keydown", this._kd);
    document.addEventListener("keyup", this._ku);
  },
  unbindKeys() {
    if (this._kd && document.removeEventListener) { document.removeEventListener("keydown", this._kd); document.removeEventListener("keyup", this._ku); }
  },
  toast(s) { this.toasts.push({ text: s, t: 4.5 }); if (this.toasts.length > 4) this.toasts.shift(); },
  solid(x, y) { const t = tileAt(this.grid, Math.floor(x), Math.floor(y)); return t !== 0 && t !== 3; },
  moveActor(a, vx, vy, dt) {
    const r = 0.22;
    let nx = a.x + vx * dt;
    if (!(this.solid(nx + (vx > 0 ? r : -r), a.y - r) || this.solid(nx + (vx > 0 ? r : -r), a.y + r))) a.x = nx;
    let ny = a.y + vy * dt;
    if (!(this.solid(a.x - r, ny + (vy > 0 ? r : -r)) || this.solid(a.x + r, ny + (vy > 0 ? r : -r)))) a.y = ny;
  },
  makePlayer(id, name, colorIdx, opts = {}) {
    return {
      id, name, colorIdx, x: 0, y: 0, a: -Math.PI / 2, tx: 0, ty: 0, ta: -Math.PI / 2,
      down: false, carrying: [], isBot: !!opts.bot, isLocal: !!opts.local,
      sanity: 100, battery: 100, stamina: 100, path: [], repathT: Math.random() * 0.4, speedFac: 0.92 + Math.random() * 0.14,
    };
  },
  setupFloor(seed, floorNum, keep) {
    this.seed = seed; this.floor = floorNum;
    const rng = mulberry(seed ^ (floorNum * 7919));
    this.grid = genGrid(seed, floorNum);
    const elev = [];
    for (let y = 0; y < this.grid.length; y++) for (let x = 0; x < this.grid[0].length; x++) if (this.grid[y][x] === 3) elev.push({ x, y });
    const e0 = elev[0] || { x: 7, y: 12 };
    this.elevator = { x: e0.x + 0.5 + (elev.length > 1 ? 0.5 : 0), y: e0.y + 0.5, tiles: elev };
    // spawn: tile livre mais perto do centro adjacente ao elevador (flip pode inverter o mapa)
    let spawn = { x: e0.x + 0.5, y: e0.y + 0.5 };
    {
      const cx = this.grid[0].length / 2, cy = this.grid.length / 2;
      let bd = 1e9;
      for (let y = 0; y < this.grid.length; y++) for (let x = 0; x < this.grid[0].length; x++) {
        if (!passable(this.grid, x, y)) continue;
        const nearElev = elev.some((e) => Math.abs(e.x - x) + Math.abs(e.y - y) <= 2);
        if (!nearElev) continue;
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d < bd) { bd = d; spawn = { x: x + 0.5, y: y + 0.5 }; }
      }
    }
    this.spawn = spawn;
    const { dist } = bfs(this.grid, Math.floor(spawn.x), Math.floor(spawn.y));
    const reach = [];
    for (let y = 0; y < this.grid.length; y++) for (let x = 0; x < this.grid[0].length; x++) if (dist[y][x] > 2) reach.push({ x: x + 0.5, y: y + 0.5, d: dist[y][x] });
    reach.sort((a, b) => b.d - a.d);
    this.items = [];
    const far = reach.slice(0, Math.max(8, reach.length >> 1));
    const used = [];
    for (let i = 0; i < 4; i++) {
      let best = null, bestScore = -1;
      for (const c of far) {
        if (used.some((u) => Math.hypot(u.x - c.x, u.y - c.y) < 3)) continue;
        const score = c.d + rng() * 4;
        if (score > bestScore) { bestScore = score; best = c; }
      }
      if (!best) break;
      used.push(best);
      this.items.push({ id: "part" + i, partIdx: i, type: "part", name: PART_NAMES[i], x: best.x, y: best.y, taken: false });
    }
    for (let i = 0; i < 4 && far.length; i++) { const c = far[(rng() * far.length) | 0]; this.items.push({ id: "bat" + i, type: "battery", name: "Pilha", x: c.x, y: c.y, taken: false }); }
    for (let i = 0; i < 2 && far.length; i++) { const c = far[(rng() * far.length) | 0]; this.items.push({ id: "pill" + i, type: "pill", name: "Calmante", x: c.x, y: c.y, taken: false }); }
    const farTile = reach[0] || { x: spawn.x, y: spawn.y };
    this.entity = { x: farTile.x, y: farTile.y, path: [], repathT: 0, targetId: null, catchCd: 0,tx:farTile.x,ty:farTile.y };
    this.farSpawn = { x: farTile.x, y: farTile.y };
    this.installed = 0;
    this.takenIds = new Set();

    // jogadores
    const prevLocal = this.players && this.players.find((p) => p.isLocal);
    const roster = this.online ? (this.roster || NET.roster || []) : null;
    this.players = [];
    const local = this.makePlayer(this.online ? NET.myId : "local", store.name || "Tecnico", 0, { local: true });
    if (prevLocal && keep) { local.sanity = Math.min(100, prevLocal.sanity + 18); local.battery = Math.min(100, prevLocal.battery + 25); }
    this.players.push(local); this.me = local;
    if (this.online) {
      for (const r of (roster || [])) {
        if (r.id === NET.myId || (NET.isHost && r.id === "host")) continue;
        this.players.push(this.makePlayer(r.id, r.name, this.players.length % 4, {}));
      }
      if (this.authority) {
        while (this.players.length < 4) {
          const i = this.players.length - 1;
          this.players.push(this.makePlayer("bot" + i, BOT_NAMES[i - 1] ? BOT_NAMES[i - 1][0] : "Bot", i, { bot: true }));
        }
      }
    } else {
      BOT_NAMES.forEach(([n], i) => this.players.push(this.makePlayer("bot" + (i + 1), n, i + 1, { bot: true })));
    }
    const faceA = Math.atan2(this.grid.length / 2 - spawn.y, this.grid[0].length / 2 - spawn.x);
    const offs = [[0, 0], [-0.28, 0.18], [0.28, 0.18], [0, -0.28]];
    this.players.forEach((p, i) => {
      const o = offs[i % offs.length];
      p.x = p.tx = spawn.x + o[0]; p.y = p.ty = spawn.y + o[1]; p.a = p.ta = faceA;
      p.carrying = []; p.down = false;
    });
    this.phase = "play"; this.crouch = false; this.reviveTarget = null; this.reviveProg = 0;
    store.best = Math.max(store.best || 0, floorNum); store.write();
    this.toast("Andar " + floorNum + ": " + FLOOR_NAMES[Math.min(2, floorNum - 1)]);
    sfx.door();
  },
  nextFloor() {
    if (this.floor >= 3) { this.winGame(); return; }
    if (this.online && this.authority) {
      const seed = (Math.random() * 1e9) | 0, nf = this.floor + 1;
      NET.sendAll({ t: "floor", seed, floor: nf });
      this.setupFloor(seed, nf, true);
    } else if (!this.online) {
      this.setupFloor((Math.random() * 1e9) | 0, this.floor + 1, true);
    }
  },
  winGame() {
    this.phase = "won";
    store.wins = (store.wins || 0) + 1; store.write();
    sfx.ok();
  },
  dieRewind() {
    this.phase = "dead";
    sfx.error(); sfx.rewind();
  },
  rewind() {
    const nf = this.floor;
    if (this.online && this.authority) {
      const seed = (Math.random() * 1e9) | 0;
      NET.sendAll({ t: "floor", seed, floor: nf });
      this.setupFloor(seed, nf, false);
    } else if (!this.online) this.setupFloor((Math.random() * 1e9) | 0, nf, false);
    else this.toast("Espera o host reiniciar o andar...");
    if (this.me) { this.me.sanity = 72; this.me.battery = Math.max(35, this.me.battery); }
  },
  bindNet() {
    if (!this.online) return;
    this._netHandler = (d) => {
      if (!d) return;
      if (d.t === "floor") { this.setupFloor(d.seed, d.floor, true); this.toast("O andar mudou. Ninguem lembra de ter subido."); return; }
      if (d.t === "state") {
        this.installed = d.installed || 0;
        for (const it of this.items) it.taken = (d.taken || []).includes(it.id);
        if (d.entity) { this.entity.x = d.entity.x; this.entity.y = d.entity.y; this.entity.tx = d.entity.x; this.entity.ty = d.entity.y; }
        for (const sp of (d.players || [])) {
          let p = this.players.find((q) => q.id === sp.id);
          if (!p && sp.id !== NET.myId) {
            p = this.makePlayer(sp.id, sp.name || "Jogador", sp.colorIdx || 1, { bot: !!sp.bot });
            p.x = p.tx = sp.x; p.y = p.ty = sp.y;
            this.players.push(p);
          }
          if (p && !p.isLocal) { p.tx = sp.x; p.ty = sp.y; p.ta = sp.a; p.down = !!sp.down; p.carrying = sp.carrying || []; p.name = sp.name || p.name; }
        }
        return;
      }
      if (!this.authority) return;
      const from = d.from;
      const gp = this.players.find((p) => p.id === from);
      if (d.t === "pos" && gp && from !== NET.myId) { gp.tx = d.x; gp.ty = d.y; gp.ta = d.a; gp.carrying = d.carrying || gp.carrying; }
      if (d.t === "act") this.hostAct(from, d);
    };
    NET.onState = this._netHandler;
    this._netStart = () => {};
  },
  hostAct(fromId, d) {
    const p = this.players.find((q) => q.id === fromId);
    if (!p) return;
    if (d.kind === "take") {
      const it = this.items.find((i) => i.id === d.itemId);
      if (it && !it.taken && Math.hypot(it.x - p.x, it.y - p.y) < 2.4) { it.taken = true; this.takenIds.add(it.id); }
    } else if (d.kind === "install") {
      if (Math.hypot(this.elevator.x - p.x, this.elevator.y - p.y) < 2.2) {
        const n = p.carrying.filter((c) => PART_NAMES.includes(c)).length;
        if (n > 0) { this.installed = Math.min(4, this.installed + n); p.carrying = p.carrying.filter((c) => !PART_NAMES.includes(c)); }
      }
    } else if (d.kind === "exit") {
      if (this.installed >= 4 && Math.hypot(this.elevator.x - p.x, this.elevator.y - p.y) < 2.2) this.nextFloor();
    } else if (d.kind === "revive") {
      const t = this.players.find((q) => q.id === d.targetId);
      if (t && t.down && Math.hypot(t.x - p.x, t.y - p.y) < 2.2) t.down = false;
    } else if (d.kind === "shout") {
      this.entity.targetId = fromId; this.entity.repathT = 0;
    }
  },
  sendPos() {
    const obj = { t: "pos", x: this.me.x, y: this.me.y, a: this.me.a, carrying: this.me.carrying.slice() };
    if (this.authority) NET.sendAll(obj); else NET.sendTo("host", obj);
  },
  broadcastState() {
    if (!this.online || !this.authority) return;
    NET.sendAll({
      t: "state",
      players: this.players.filter((p) => p.id !== NET.myId).map((p) => ({ id: p.id, name: p.name, colorIdx: p.colorIdx, bot: p.isBot, x: p.x, y: p.y, a: p.a, down: p.down, carrying: p.carrying })),
      entity: { x: this.entity.x, y: this.entity.y },
      taken: this.items.filter((i) => i.taken).map((i) => i.id),
      installed: this.installed,
    });
  },
  nearestPlayerTo(x, y, excludeDown = true) {
    let best = null, bd = 1e9;
    for (const p of this.players) {
      if (excludeDown && p.down) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  },
  findInteract() {
    const me = this.me; if (!me || me.down) return null;
    let best = null, bd = 1.6;
    for (const it of this.items) {
      if (it.taken) continue;
      const d = Math.hypot(it.x - me.x, it.y - me.y);
      if (d < bd) { bd = d; best = { kind: "item", obj: it, label: it.type === "part" ? "PEGAR " + it.name.toUpperCase() : it.type === "battery" ? "PEGAR PILHA" : "PEGAR CALMANTE" }; }
    }
    for (const p of this.players) {
      if (p === me || !p.down) continue;
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      if (d < bd) { bd = d; best = { kind: "revive", obj: p, label: "REVIVER " + p.name.toUpperCase() }; }
    }
    const de = Math.hypot(this.elevator.x - me.x, this.elevator.y - me.y);
    if (de < 2.2) {
      if (this.installed >= 4) { if (!best) best = { kind: "exit", label: "SAIR DESTA REALIDADE" }; }
      else if (me.carrying.some((c) => PART_NAMES.includes(c))) best = { kind: "install", label: "INSTALAR PECAS" };
    }
    return best;
  },
  applyItem(it) {
    if (it.type === "part") { this.me.carrying.push(it.name); this.toast("Pegou: " + it.name + ". Leve ao elevador."); sfx.snap(); }
    else if (it.type === "battery") { this.me.battery = 100; this.toast("Pilhas novas."); sfx.coin(); }
    else { this.me.sanity = Math.min(100, this.me.sanity + 35); this.toast("Respira. A cabeca clareia."); sfx.ding(); }
  },
  doInteract() {
    const f = this.findInteract();
    if (!f) return;
    if (f.kind === "item") {
      const it = f.obj;
      if (this.online && !this.authority) { NET.sendTo("host", { t: "act", kind: "take", itemId: it.id }); it.taken = true; this.applyItem(it); }
      else { it.taken = true; this.takenIds.add(it.id); this.applyItem(it); }
    } else if (f.kind === "install") {
      const n = this.me.carrying.filter((c) => PART_NAMES.includes(c)).length;
      if (n <= 0) return;
      if (this.online && !this.authority) {
        NET.sendTo("host", { t: "act", kind: "install" });
        this.me.carrying = this.me.carrying.filter((c) => !PART_NAMES.includes(c));
        this.installed = Math.min(4, this.installed + n);
      } else {
        this.me.carrying = this.me.carrying.filter((c) => !PART_NAMES.includes(c));
        this.installed = Math.min(4, this.installed + n);
        this.toast("Pecas instaladas: " + this.installed + "/4");
        if (this.installed >= 4) { sfx.ding(); this.toast("O elevador acordou. Entrem e saiam."); }
      }
      sfx.snap();
    } else if (f.kind === "exit") {
      if (this.online && !this.authority) NET.sendTo("host", { t: "act", kind: "exit" });
      else this.nextFloor();
    } else if (f.kind === "revive") {
      this.reviveTarget = f.obj; this.reviveProg = 0;
    }
  },
  shout() {
    const me = this.me;
    if (!me) return;
    this.toast("Voce gritou!");
    sfx.error();
    if (this.online && !this.authority) NET.sendTo("host", { t: "act", kind: "shout" });
    else if (this.entity) { this.entity.targetId = me.id; this.entity.repathT = 0; }
    me.sanity = Math.max(0, me.sanity - 3);
  },
  catchPlayer(p) {
    const e = this.entity;
    e.catchCd = 5;
    e.x = this.farSpawn.x; e.y = this.farSpawn.y; e.path = []; e.targetId = null;
    if (p.isLocal) {
      this.scareT = 1.2; this.invulnT = 4;
      p.sanity = Math.max(0, p.sanity - 32);
      this.toast("ELE TE PEGOU. A mente racha.");
      sfx.error();
      if (p.sanity <= 0) this.dieRewind();
    } else {
      p.down = true;
      this.toast(p.name + " caiu!");
      sfx.error();
    }
  },
  updateBots(dt) {
    const e = this.entity;
    for (const b of this.players) {
      if (!b.isBot || b.down) continue;
      // reviver companheiro bot se estiver seguro
      for (const mate of this.players) {
        if (mate === b || !mate.down || !mate.isBot) continue;
        if (Math.hypot(mate.x - b.x, mate.y - b.y) < 1.6 && Math.hypot(e.x - b.x, e.y - b.y) > 4) {
          mate.down = false; this.toast(b.name + " levantou " + mate.name);
        }
      }
      b.repathT -= dt;
      const nearE = Math.hypot(e.x - b.x, e.y - b.y);
      let vx = 0, vy = 0, sp = 1.9 * b.speedFac;
      if (nearE < 3.4) {
        const a = Math.atan2(b.y - e.y, b.x - e.x);
        vx = Math.cos(a) * 3.1; vy = Math.sin(a) * 3.1; b.path = [];
      } else {
        if (b.repathT <= 0) {
          b.repathT = 0.45;
          let target = null;
          const carryingParts = b.carrying.filter((c) => PART_NAMES.includes(c)).length;
          if (carryingParts > 0 || this.installed >= 4) target = { x: Math.floor(this.elevator.x), y: Math.floor(this.elevator.y) };
          else {
            let bd = 1e9;
            const myIdx = this.players.indexOf(b) - 1;
            for (const it of this.items) if (it.type === "part" && !it.taken) {
              const d = Math.hypot(it.x - b.x, it.y - b.y) + (it.partIdx % 3 !== myIdx ? 2.2 : 0);
              if (d < bd) { bd = d; target = { x: Math.floor(it.x), y: Math.floor(it.y) }; }
            }
          }
          if (target) {
            const B = bfs(this.grid, Math.floor(b.x), Math.floor(b.y));
            B.sx = Math.floor(b.x); B.sy = Math.floor(b.y);
            b.path = pathTo(B, target.x, target.y);
          }
        }
        const pt = b.path && b.path[0];
        if (pt) {
          const dx = pt.x - b.x, dy = pt.y - b.y, d = Math.hypot(dx, dy);
          if (d < 0.25) b.path.shift();
          else { vx = dx / d * sp; vy = dy / d * sp; b.a = lerp(b.a, b.a + normA(Math.atan2(vy, vx) - b.a), clamp(dt * 6, 0, 1)); }
        }
      }
      this.moveActor(b, vx, vy, dt);
      b.tx = b.x; b.ty = b.y; b.ta = b.a;
      // pegar / instalar
      for (const it of this.items) {
        if (it.type === "part" && !it.taken && Math.hypot(it.x - b.x, it.y - b.y) < 0.8) {
          it.taken = true; this.takenIds.add(it.id); b.carrying.push(it.name);
          this.toast(b.name + " pegou " + it.name);
        }
      }
      if (Math.hypot(this.elevator.x - b.x, this.elevator.y - b.y) < 1.7) {
        const n = b.carrying.filter((c) => PART_NAMES.includes(c)).length;
        if (n > 0) {
          b.carrying = b.carrying.filter((c) => !PART_NAMES.includes(c));
          this.installed = Math.min(4, this.installed + n);
          this.toast(b.name + " instalou pecas (" + this.installed + "/4)");
          if (this.installed >= 4) sfx.ding();
          else if (this.floor >= 3 && this.installed >= 4) this.nextFloor();
        } else if (this.installed >= 4 && this.authority) {
          // bot nao sai sozinho: espera o jogador liderar a saida
        }
      }
    }
  },
  updateEntity(dt) {
    const e = this.entity;
    e.catchCd -= dt;
    e.repathT -= dt;
    let target = this.players.find((p) => p.id === e.targetId && !p.down);
    if (!target) target = this.nearestPlayerTo(e.x, e.y);
    if (!target) return;
    e.targetId = target.id;
    const d = Math.hypot(target.x - e.x, target.y - e.y);
    if (e.repathT <= 0) {
      e.repathT = 0.5;
      const B = bfs(this.grid, Math.floor(e.x), Math.floor(e.y));
      B.sx = Math.floor(e.x); B.sy = Math.floor(e.y);
      e.path = pathTo(B, Math.floor(target.x), Math.floor(target.y));
    }
    const pt = e.path && e.path[0];
    let vx = 0, vy = 0;
    const speed = (1.5 + this.floor * 0.14) * this.diff.speed * (d < 6 ? 1.22 : 1);
    if (pt) {
      const dx = pt.x - e.x, dy = pt.y - e.y, dd = Math.hypot(dx, dy);
      if (dd < 0.28) e.path.shift();
      else { vx = dx / dd * speed; vy = dy / dd * speed; }
    }
    this.moveActor(e, vx, vy, dt);
    e.tx = e.x; e.ty = e.y;
    if (d < 0.75 && e.catchCd <= 0) {
      if (target.isLocal && this.invulnT > 0) return;
      this.catchPlayer(target);
    }
  },
  update(dt) {
    this.time += dt;
    for (const t of this.toasts) t.t -= dt;
    this.toasts = this.toasts.filter((t) => t.t > 0);
    if (this.paused || this.phase !== "play") return;
    const me = this.me;
    if (!me) return;
    this.scareT = Math.max(0, this.scareT - dt);
    this.invulnT = Math.max(0, this.invulnT - dt);
    if (me.down) { /* local nao cai no online; offline bots caem */ }

    // entrada: teclas + stick
    let mx = 0, my = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) my -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) my += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;
    if (this.stick.id !== null) { mx += this.stick.dx; my += this.stick.dy; }
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    const sprintKey = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const sprinting = (this.runToggle || sprintKey) && mag > 0.1 && me.stamina > 1 && !this.crouch;
    let speed = this.crouch ? 1.15 : sprinting ? 3.55 : 2.2;
    if (sprinting) me.stamina = Math.max(0, me.stamina - dt * 26);
    else me.stamina = Math.min(100, me.stamina + dt * 15);
    const ca = Math.cos(me.a), sa = Math.sin(me.a);
    // my<0 = stick/key para cima = frente; mx>0 = direita
    const wx = (-my * ca - mx * sa) * speed;
    const wy = (-my * sa + mx * ca) * speed;
    // INTERAGIR / reviver
    if (this.queueInteract) { this.queueInteract = false; if (!me.down) this.doInteract(); }
    if (this.reviveTarget) {
      const t = this.reviveTarget;
      const d = t ? Math.hypot(t.x - me.x, t.y - me.y) : 99;
      if (!t || !t.down || d > 1.9 || mag > 0.35) { this.reviveTarget = null; this.reviveProg = 0; }
      else {
        this.reviveProg += dt / 1.1;
        if (this.reviveProg >= 1) {
          if (this.online && !this.authority) NET.sendTo("host", { t: "act", kind: "revive", targetId: t.id });
          else t.down = false;
          if (this.online && !this.authority) t.down = false;
          this.toast(t.name + " voltou!");
          this.reviveTarget = null; this.reviveProg = 0;
          sfx.ok();
        }
      }
    }
    if (!me.down) {
      this.moveActor(me, wx, wy, dt);
      this.bobT += dt * (mag > 0.1 ? (sprinting ? 11 : 7) : 0);
      if (mag > 0.1) this.bobPhase = (this.bobPhase || 0) + dt * (sprinting ? 10 : 6.5);
    }
    me.tx = me.x; me.ty = me.y; me.ta = me.a;

    // FOV efectivo (analogico): base + sprint
    const targetFov = (store.fov + (sprinting ? 9 : 0)) * Math.PI / 180;
    this.fovEff += (targetFov - this.fovEff) * clamp(dt * 6, 0, 1);

    // bateria / sanidade
    if (this.flash && me.battery > 0) me.battery = Math.max(0, me.battery - dt * 1.15);
    if (me.battery <= 0) this.flash = false;
    let drain = 0.55 * this.diff.drain * (this.crouch ? 0.55 : 1);
    if (this.flash) drain *= 0.45;
    const ed = this.entity ? Math.hypot(this.entity.x - me.x, this.entity.y - me.y) : 99;
    if (ed < 5) drain += (5 - ed) * 0.75;
    me.sanity = Math.max(0, me.sanity - drain * dt);
    if (me.sanity <= 0 && !me.down) this.dieRewind();

    // batimento conforme distancia da entidade
    this.heartT = (this.heartT || 0) - dt;
    if (ed < 8 && this.heartT <= 0) {
      this.heartT = clamp(ed * 0.16, 0.32, 1.2);
      beep(ed < 3 ? 120 : 85, 0.09, 0.05, "sine");
    }

    // bots e entidade
    if (!this.online || this.authority) {
      this.updateBots(dt);
      this.updateEntity(dt);
    } else {
      // cliente: suaviza remotos ate o alvo recebido
      for (const p of this.players) {
        if (p.isLocal) continue;
        p.x += (p.tx - p.x) * clamp(dt * 8, 0, 1);
        p.y += (p.ty - p.y) * clamp(dt * 8, 0, 1);
        p.a += normA(p.ta - p.a) * clamp(dt * 8, 0, 1);
      }
      if (this.entity) {
        this.entity.x += (this.entity.tx - this.entity.x) * clamp(dt * 8, 0, 1);
        this.entity.y += (this.entity.ty - this.entity.y) * clamp(dt * 8, 0, 1);
      }
      // reviver remoto local
      for (const p of this.players) if (p.isBot) { /* bots online sao do host */ }
    }

    // rede
    if (this.online) {
      this.sendT -= dt;
      if (this.sendT <= 0) {
        this.sendT = 0.12;
        this.sendPos();
        if (this.authority) this.broadcastState();
      }
    }
  },
  down(x, y) {
    if (this.paused || this.phase !== "play") return;
    if (x < 430 && y > 330 && this.stick.id === null) {
      this.stick.id = 1; this.stick.sx = x; this.stick.sy = y; this.stick.dx = 0; this.stick.dy = 0;
      return;
    }
    if (x > 560 && !inAnyBtn(x, y) && this.look.id === null) {
      this.look.id = 1; this.look.lx = x;
    }
  },
  move(x, y) {
    if (this.stick.id !== null) {
      let dx = (x - this.stick.sx) / 68, dy = (y - this.stick.sy) / 68;
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      this.stick.dx = dx; this.stick.dy = dy;
    }
    if (this.look.id !== null && this.me) {
      const d = x - this.look.lx;
      this.look.lx = x;
      this.me.a = normA(this.me.a + d * 0.0042 * (store.sens || 1));
    }
  },
  up() { this.stick.id = null; this.stick.dx = 0; this.stick.dy = 0; this.look.id = null; },

  // -------- desenho --------
  drawSpriteBillboard(ctx, wx, wy, img, worldH, worldW, yBase) {
    const me = this.me;
    const dx = wx - me.x, dy = wy - me.y;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const diff = normA(ang - me.a);
    const fov = this.fovEff;
    if (Math.abs(diff) > fov / 2 + 0.35 || dist < 0.15) return dist;
    const proj = (W / 2) / Math.tan(fov / 2);
    const perpD = Math.max(0.18, dist * Math.cos(diff));
    const hPx = proj * worldH / perpD;
    const wPx = proj * (worldW || worldH * 0.66) / perpD;
    const sx = W / 2 + (diff / fov) * W;
    const horizon = H * 0.52 + (this.bobPhase ? Math.sin(this.bobPhase) * 3 : 0);
    const col = clamp(Math.floor(sx / SLICE), 0, COLS - 1);
    if (perpD > this.zbuf[col] + 0.4) return dist;
    const y0 = horizon + proj * 0.5 / perpD - hPx + (yBase || 0);
    if (img) ctx.drawImage(img, sx - wPx / 2, y0, wPx, hPx);
    return dist;
  },
  draw(ctx) {
    initArt();
    const me = this.me;
    if (!me || !this.grid) return;
    const floorIdx = Math.min(2, this.floor - 1);
    if (BG[floorIdx]) ctx.drawImage(BG[floorIdx], 0, 0);
    const horizon = H * 0.52 + (this.bobPhase ? Math.sin(this.bobPhase) * 3 : 0);
    const fov = this.fovEff;
    const proj = (W / 2) / Math.tan(fov / 2);
    const cols = COLS;
    // raycast
    for (let i = 0; i < cols; i++) {
      const camX = 2 * (i / (cols - 1)) - 1;
      const rayA = me.a + camX * fov / 2;
      const rdx = Math.cos(rayA), rdy = Math.sin(rayA);
      let mapX = Math.floor(me.x), mapY = Math.floor(me.y);
      const ddx = Math.abs(1 / (rdx || 1e-9)), ddy = Math.abs(1 / (rdy || 1e-9));
      let stepX, stepY, sdx, sdy;
      if (rdx < 0) { stepX = -1; sdx = (me.x - mapX) * ddx; } else { stepX = 1; sdx = (mapX + 1 - me.x) * ddx; }
      if (rdy < 0) { stepY = -1; sdy = (me.y - mapY) * ddy; } else { stepY = 1; sdy = (mapY + 1 - me.y) * ddy; }
      let side = 0, hit = 0, guard = 0;
      while (!hit && guard++ < 64) {
        if (sdx < sdy) { sdx += ddx; mapX += stepX; side = 0; } else { sdy += ddy; mapY += stepY; side = 1; }
        const t = tileAt(this.grid, mapX, mapY);
        if (t !== 0 && t !== 3) hit = t;
      }
      let euclid;
      if (side === 0) euclid = (sdx - ddx); else euclid = (sdy - ddy);
      euclid = Math.max(0.06, euclid);
      const perp = Math.max(0.06, euclid * Math.cos(camX * fov / 2));
      this.zbuf[i] = perp;
      const wallH = proj / perp;
      const y0 = horizon - wallH / 2;
      const texType = side === 1 && hit === 1 ? 6 : hit;
      const tex = TEX[texType] || TEX[1];
      if (tex) {
        let wallX;
        if (side === 0) wallX = me.y + euclid * rdy; else wallX = me.x + euclid * rdx;
        wallX -= Math.floor(wallX);
        const texX = clamp(Math.floor(wallX * 128), 0, 126);
        ctx.drawImage(tex, texX, 0, 2, 128, i * SLICE, y0, SLICE + 0.6, wallH);
      } else { ctx.fillStyle = "#4A4038"; ctx.fillRect(i * SLICE, y0, SLICE, wallH); }
      const fog = clamp((euclid - 4) / 9, 0, 0.82) + (side === 1 ? 0.12 : 0);
      if (fog > 0.02) { ctx.fillStyle = `rgba(6,4,10,${fog.toFixed(3)})`; ctx.fillRect(i * SLICE, y0, SLICE + 0.6, wallH); }
    }
    // sprites ordenados por distancia (decrescente)
    const sprites = [];
    for (const it of this.items) if (!it.taken) sprites.push({ kind: "item", o: it, d: Math.hypot(it.x - me.x, it.y - me.y) });
    sprites.push({ kind: "elev", o: this.elevator, d: Math.hypot(this.elevator.x - me.x, this.elevator.y - me.y) });
    for (const p of this.players) if (!p.isLocal) sprites.push({ kind: "player", o: p, d: Math.hypot(p.x - me.x, p.y - me.y) });
    if (this.entity) sprites.push({ kind: "entity", o: this.entity, d: Math.hypot(this.entity.x - me.x, this.entity.y - me.y) });
    sprites.sort((a, b) => b.d - a.d);
    for (const s of sprites) {
      if (s.kind === "item") {
        const bob = Math.sin(core.t * 3 + s.o.x) * 0.05;
        this.drawSpriteBillboard(ctx, s.o.x, s.o.y, s.o.type === "part" ? SPR.part : s.o.type === "battery" ? SPR.battery : SPR.pill, 0.55, 0.55, -proj * 0.18 / Math.max(0.4, s.d) + bob * 12);
      } else if (s.kind === "elev") {
        this.drawSpriteBillboard(ctx, s.o.x, s.o.y, TEX[3], 1.55, 1.15, 0);
      } else if (s.kind === "player") {
        const p = s.o;
        const img = SPR.humans[p.colorIdx % SPR.humans.length];
        ctx.save();
        if (p.down) ctx.globalAlpha = 0.55;
        this.drawSpriteBillboard(ctx, p.x, p.y, img, 1.0, 0.67, 0);
        ctx.restore();
        if (s.d < 9 && Math.abs(normA(Math.atan2(p.y - me.y, p.x - me.x) - me.a)) < fov / 2) {
          const proj2 = (W / 2) / Math.tan(fov / 2);
          const sx = W / 2 + (normA(Math.atan2(p.y - me.y, p.x - me.x) - me.a) / fov) * W;
          const sy = horizon + proj2 * 0.5 / Math.max(0.4, s.d) - proj2 * 1.18 / Math.max(0.4, s.d);
          txt(ctx, p.down ? p.name + " (CAIDO)" : p.name, sx, sy, clamp(15 / Math.max(0.6, s.d) * 3, 9, 17), p.down ? "#E8836F" : "#FFFDF8", { align: "center", weight: 800, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
        }
      } else if (s.kind === "entity") {
        const e = s.o;
        const glitch = s.d < 4 ? (Math.random() - 0.5) * 8 : 0;
        ctx.save();
        ctx.translate(glitch, 0);
        this.drawSpriteBillboard(ctx, e.x, e.y, SPR.entity, 1.45, 0.9, 0);
        ctx.restore();
      }
    }
    // escuridao + lanterna
    const flick = me.battery < 18 && Math.random() < 0.22 ? 0.45 : 1;
    const dark = this.flash && me.battery > 0 ? SPR.darkOn : SPR.darkOff;
    if (dark) { ctx.globalAlpha = 0.97 * flick; ctx.drawImage(dark, 0, 0, W, H); ctx.globalAlpha = 1; }
    if (this.flash && me.battery > 0 && SPR.cone) { ctx.globalAlpha = 0.85 * flick; ctx.drawImage(SPR.cone, 0, 0, W, H); ctx.globalAlpha = 1; }
    // susto
    if (this.scareT > 0) {
      ctx.fillStyle = `rgba(160,20,10,${clamp(this.scareT, 0, 1) * 0.45})`; ctx.fillRect(0, 0, W, H);
      if (SPR.entity) {
        ctx.globalAlpha = clamp(this.scareT, 0, 1);
        const s = 520 * (1.15 - clamp(this.scareT, 0, 1) * 0.25);
        ctx.drawImage(SPR.entity, W / 2 - s * 0.32, H / 2 - s * 0.8, s * 0.64, s);
        ctx.globalAlpha = 1;
      }
    }
    this.drawHUD(ctx);
    if (this.paused) this.drawPause(ctx);
    if (this.phase === "dead") this.drawDead(ctx);
    if (this.phase === "won") this.drawWon(ctx);
  },
  bar(ctx, x, y, w, label, val, col) {
    txt(ctx, label, x, y - 6, 11, "rgba(255,253,248,.75)", { weight: 800 });
    panel(ctx, x, y, w, 14, { r: 7, fill: "rgba(8,5,12,.7)", shadow: false, stroke: "rgba(255,255,255,.18)" });
    ctx.fillStyle = col; rr(ctx, x + 2, y + 2, (w - 4) * clamp(val / 100, 0, 1), 10, 5); ctx.fill();
  },
  drawHUD(ctx) {
    const me = this.me;
    // pausa
    horrorBtn(ctx, "II", BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h, "rgba(20,16,24,.85)", () => { this.paused = true; sfx.click(); }, { size: 16 });
    // objetivo
    let obj = null, objLabel = "";
    if (this.installed >= 4) { obj = this.elevator; objLabel = "ELEVADOR"; }
    else if (me.carrying.some((c) => PART_NAMES.includes(c))) { obj = this.elevator; objLabel = "INSTALAR"; }
    else {
      let bd = 1e9;
      for (const it of this.items) if (it.type === "part" && !it.taken) { const d = Math.hypot(it.x - me.x, it.y - me.y); if (d < bd) { bd = d; obj = it; } }
      objLabel = "PECA";
    }
    panel(ctx, W / 2 - 250, 14, 500, 42, { r: 21, fill: "rgba(12,9,16,.78)", shadow: false, stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "ANDAR " + this.floor + " • " + FLOOR_NAMES[Math.min(2, this.floor - 1)].toUpperCase() + " • PECAS " + this.installed + "/4", W / 2, 34, 15, "#F7EFE1", { align: "center", weight: 800 });
    if (obj) {
      const rel = normA(Math.atan2(obj.y - me.y, obj.x - me.x) - me.a);
      const ax = W / 2 + clamp(rel / this.fovEff, -0.5, 0.5) * 300;
      const d = Math.hypot(obj.x - me.x, obj.y - me.y);
      ctx.fillStyle = this.installed >= 4 ? "#A8C8A0" : "#E8A33D";
      ctx.beginPath(); ctx.moveTo(ax, 74); ctx.lineTo(ax - 9, 58); ctx.lineTo(ax + 9, 58); ctx.closePath(); ctx.fill();
      txt(ctx, objLabel + " " + d.toFixed(0) + "m", ax, 92, 12, "#E8A33D", { align: "center", weight: 800 });
    }
    // barras
    this.bar(ctx, W - 330, 92, 300, "SANIDADE", me.sanity, me.sanity < 30 ? "#D9573F" : "#A8C8A0");
    this.bar(ctx, W - 330, 128, 300, "LANTERNA", me.battery, me.battery < 20 ? "#D9573F" : "#E8A33D");
    this.bar(ctx, W - 330, 164, 300, "FOLEGO", me.stamina, "#B8CFE0");
    const carried = me.carrying.join(", ");
    if (carried) txt(ctx, "Mochila: " + carried, W - 330, 196, 13, "#F2C063", { weight: 800 });
    // toasts
    this.toasts.forEach((t, i) => {
      ctx.globalAlpha = clamp(t.t, 0, 1);
      txt(ctx, t.text, 24, 120 + i * 24, 16, "#F7EFE1", { weight: 800, shadow: "rgba(0,0,0,.85)", shadowY: 2 });
      ctx.globalAlpha = 1;
    });
    // prompt interagir
    const f = this.phase === "play" && !this.paused ? this.findInteract() : null;
    if (f) {
      const label = f.kind === "revive" && this.reviveTarget ? "REVIVENDO... " + Math.round(this.reviveProg * 100) + "%" : f.label;
      panel(ctx, W / 2 - 210, 612, 420, 46, { r: 23, fill: "rgba(232,163,61,.92)", shadow: false });
      txt(ctx, label, W / 2, 641, 17, "#2E1B0E", { align: "center", weight: 800 });
      if (this.reviveTarget) { ctx.fillStyle = "rgba(0,0,0,.25)"; rr(ctx, W / 2 - 170, 650, 340 * clamp(this.reviveProg, 0, 1), 6, 3); ctx.fill(); }
    }
    // stick
    const bx = this.stick.id !== null ? this.stick.sx : 130, by = this.stick.id !== null ? this.stick.sy : 596;
    ctx.fillStyle = "rgba(255,253,248,.14)"; ctx.beginPath(); ctx.arc(bx, by, 62, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,253,248,.35)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "rgba(255,253,248,.5)";
    ctx.beginPath(); ctx.arc(bx + this.stick.dx * 38, by + this.stick.dy * 38, 28, 0, 7); ctx.fill();
    txt(ctx, "MOVER", bx, by + 86, 11, "rgba(255,253,248,.55)", { align: "center", weight: 800 });
    // botoes de acao
    horrorBtn(ctx, this.runToggle ? "CORRENDO" : "CORRER", BTN.run.x, BTN.run.y, BTN.run.w, BTN.run.h, this.runToggle ? "#D9573F" : "rgba(24,19,30,.88)", () => { this.runToggle = !this.runToggle; sfx.click(); }, { size: 17 });
    horrorBtn(ctx, this.crouch ? "AGACHADO" : "AGACHAR", BTN.crouch.x, BTN.crouch.y, BTN.crouch.w, BTN.crouch.h, this.crouch ? "#7FA2BE" : "rgba(24,19,30,.88)", () => { this.crouch = !this.crouch; sfx.click(); }, { size: 15 });
    horrorBtn(ctx, "GRITAR", BTN.shout.x, BTN.shout.y, BTN.shout.w, BTN.shout.h, "rgba(24,19,30,.88)", () => this.shout(), { size: 15 });
    horrorBtn(ctx, this.flash && me.battery > 0 ? "LANTERNA ON" : "LANTERNA", BTN.flash.x, BTN.flash.y, BTN.flash.w, BTN.flash.h, this.flash && me.battery > 0 ? "#C27E1C" : "rgba(24,19,30,.88)", () => { if (me.battery > 0) { this.flash = !this.flash; sfx.click(); } }, { size: 16 });
    horrorBtn(ctx, "INTERAGIR", BTN.interact.x, BTN.interact.y, BTN.interact.w, BTN.interact.h, "#E8A33D", () => { this.queueInteract = true; }, { size: 19 });
    if (me.down) txt(ctx, "VOCE CAIU", W / 2, 360, 34, "#E8836F", { align: "center", font: F.d, weight: 700 });
  },
  drawPause(ctx) {
    ctx.fillStyle = "rgba(6,4,10,.78)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, "PAUSADO", "a entidade espera. pacientemente.");
    horrorBtn(ctx, "CONTINUAR", W / 2 - 180, 230, 360, 58, "#C27E1C", () => { this.paused = false; sfx.click(); });
    horrorBtn(ctx, "FOV  -  " + store.fov + "°  +", W / 2 - 180, 306, 360, 52, "#5B4A5E", () => {}, { size: 16 });
    horrorBtn(ctx, "-", W / 2 - 180, 370, 80, 48, "#C27E1C", () => { store.fov = clamp(store.fov - 5, 60, 110); store.write(); sfx.click(); });
    horrorBtn(ctx, "+", W / 2 + 100, 370, 80, 48, "#C27E1C", () => { store.fov = clamp(store.fov + 5, 60, 110); store.write(); sfx.click(); });
    horrorBtn(ctx, core.muted ? "SOM: OFF" : "SOM: ON", W / 2 - 180, 430, 360, 52, "#5B4A5E", () => { core.muted = !core.muted; sfx.click(); }, { size: 16 });
    horrorBtn(ctx, "SAIR PARA O MENU", W / 2 - 180, 496, 360, 54, "#8E3B2C", () => { NET.destroy(); this.stopAmbient(); go("menu"); });
    txt(ctx, "Arrastar o lado direito gira a camera. Stick esquerdo anda.", W / 2, 592, 14, "rgba(247,239,225,.55)", { align: "center", weight: 600 });
  },
  drawDead(ctx) {
    ctx.fillStyle = "rgba(10,2,4,.82)"; ctx.fillRect(0, 0, W, H);
    txt(ctx, "REWIND", W / 2, 300, 84, "#F7EFE1", { align: "center", font: F.d, weight: 700 });
    txt(ctx, "sua mente nao aguenta este andar. o tempo volta.", W / 2, 348, 18, "rgba(232,163,61,.9)", { align: "center", weight: 700 });
    horrorBtn(ctx, "REWIND — RECOMECAR ANDAR", W / 2 - 220, 410, 440, 62, "#C27E1C", () => { sfx.rewind(); this.rewind(); });
    horrorBtn(ctx, "MENU", W / 2 - 120, 488, 240, 52, "#5B4A5E", () => { NET.destroy(); go("menu"); });
  },
  drawWon(ctx) {
    ctx.fillStyle = "rgba(10,14,8,.85)"; ctx.fillRect(0, 0, W, H);
    txt(ctx, "AMANHECER", W / 2, 290, 76, "#F7EFE1", { align: "center", font: F.d, weight: 700 });
    wrap(ctx, "Voces desceram pelo elevador 13 e o sol nasceu. O porteiro acenou na porta. Ele ainda esta la quando o grupo olhar para tras.", W / 2 - 320, 340, 640, 19, 28, "rgba(247,239,225,.85)", { weight: 600 });
    txt(ctx, "Fugas registradas: " + store.wins, W / 2, 452, 18, "#E8A33D", { align: "center", weight: 800 });
    horrorBtn(ctx, "JOGAR DE NOVO", W / 2 - 190, 492, 380, 60, "#6F9A66", () => { this.floor = 0; this.nextFloor(); });
    horrorBtn(ctx, "MENU", W / 2 - 120, 566, 240, 52, "#5B4A5E", () => { NET.destroy(); go("menu"); });
  },
};
