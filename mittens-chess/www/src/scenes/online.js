import { W, H, C, F } from "../theme.js";
import { txt, panel, wrap, ui } from "../ui.js";
import { core, go, sfx, setTyper, focusTyper, blurTyper } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, topBar, hbtn, chip, bottomNav, avatar, icon } from "../ui2.js";
import { NET, newRoomCode, publishRoom, touchRoom, closeRoom, markRoomPlaying, watchRooms } from "../share.js";

const TIMES = ["5+0", "10+0", "10+5", "15+10"];

export const onlineScene = {
  enter() {
    this.tc = store.timeControl || "10+0";
    this.isPublic = true;
    this.nickDraft = store.nick || "Jogador";
    this.codeDraft = "";
    this.rooms = []; this.roomErr = ""; this.status = "";
    this.waiting = null; this.remoteNick = ""; this.dead = false;
    this.field = null; this._hb = null; this._unsub = null; this.handoff = false;
    watchRooms((rows, err) => { if (this.dead) return; this.rooms = rows; this.roomErr = err || ""; }).then((un) => { if (this.dead) { try { un && un(); } catch (e) {} } else this._unsub = un; });
  },
  leave() {
    this.dead = true;
    try { this._unsub && this._unsub(); } catch (e) {}
    clearInterval(this._hb);
    if (this.handoff) { blurTyper(); return; }
    if (this.waiting) closeRoom(this.waiting.code);
    NET.destroy(); blurTyper();
  },
  focusField(key) {
    this.field = key;
    const rects = { nick: { x: 64, y: 616, w: 592, h: 52 }, code: { x: 64, y: 954, w: 360, h: 52 } };
    setTyper({
      value: key === "nick" ? this.nickDraft : this.codeDraft,
      placeholder: key === "nick" ? "Seu nick" : "CODIGO",
      rect: rects[key],
      onInput: (v) => {
        if (key === "nick") { this.nickDraft = String(v || "").slice(0, 14); store.nick = this.nickDraft || "Jogador"; store.write(); }
        else this.codeDraft = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      },
      onEnter: () => { this.field = null; blurTyper(); },
    });
    focusTyper();
  },
  async createRoom() {
    if (this.waiting) return;
    blurTyper(); this.field = null;
    const code = newRoomCode();
    this.waiting = { code, public: this.isPublic };
    this.status = "Criando sala...";
    NET.host(code, {
      onPeerOpen: () => this.publishWaiting(),
      onOpen: () => { this.status = "Oponente conectou. Preparando..."; },
      onData: (d) => this.hostData(d),
      onClose: () => { this.status = "Oponente saiu."; },
      onError: (m) => { this.status = m; },
    });
  },
  async publishWaiting() {
    if (!this.waiting) return;
    const r = await publishRoom({ code: this.waiting.code, host: this.nickDraft, timeControl: this.tc, isPublic: this.waiting.public });
    if (this.waiting) this.status = this.waiting.public ? (r.ok ? "Sala publica na lista: " + this.waiting.code : (r.error || "Falha ao listar sala.")) : "Sala privada: " + this.waiting.code;
    clearInterval(this._hb);
    if (this.waiting && this.waiting.public) this._hb = setInterval(() => { if (this.waiting) touchRoom(this.waiting.code); }, 60000);
  },
  hostData(d) {
    if (!d) return;
    if (d.t === "hello") {
      this.remoteNick = String(d.nick || "Oponente").slice(0, 14);
      NET.send({ t: "start", color: "b", tc: this.tc, hostNick: this.nickDraft });
      markRoomPlaying(this.waiting && this.waiting.code);
      clearInterval(this._hb);
      const code = this.waiting ? this.waiting.code : "";
      this.waiting = null;
      this.handoff = true;
      sfx.ding();
      go("game", { mode: "online", color: "w", tc: this.tc, roomCode: code, opponent: this.remoteNick });
    }
  },
  joinRoom(code) {
    code = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (code.length < 4) { this.status = "Digite o codigo da sala."; return; }
    blurTyper(); this.field = null;
    this.status = "Conectando na sala " + code + "...";
    this.joinCode = code;
    NET.join(code, {
      onOpen: () => { NET.send({ t: "hello", nick: this.nickDraft }); this.status = "Conectado. Esperando inicio..."; },
      onData: (d) => this.joinData(d),
      onClose: () => { this.status = "Conexao encerrada."; },
      onError: (m) => { this.status = m; },
    });
  },
  joinData(d) {
    if (!d) return;
    if (d.t === "start") {
      this.handoff = true;
      sfx.ding();
      go("game", { mode: "online", color: d.color === "w" ? "w" : "b", tc: d.tc || this.tc, roomCode: this.joinCode, opponent: d.hostNick || "Host" });
    }
  },
  cancelWaiting() {
    if (this.waiting) closeRoom(this.waiting.code);
    clearInterval(this._hb); this.waiting = null; this.status = "Sala cancelada."; NET.destroy();
  },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    topBar(ctx, "Jogar online", () => go("home"));
    txt(ctx, "Jogos agora", 40, 136, 24, C.ink, { font: F.d, weight: 700 });
    txt(ctx, String(this.roomErr || "salas publicas abertas").slice(0, 48), W - 40, 134, 11, this.roomErr ? C.redD : C.ink3, { align: "right", weight: 700 });
    panel(ctx, 40, 152, W - 80, 360, { r: 18, fill: C.card, stroke: C.line, shadow: false });
    if (!this.rooms.length) {
      txt(ctx, this.roomErr ? "Diretorio indisponivel. Entrar por codigo ainda funciona." : "Nenhuma sala publica agora.", W / 2, 330, 15, C.ink2, { align: "center", weight: 700 });
      txt(ctx, this.roomErr ? this.roomErr : "Crie uma sala publica para aparecer aqui.", W / 2, 358, 12, C.ink3, { align: "center", weight: 700 });
    }
    this.rooms.slice(0, 5).forEach((r, i) => {
      const y = 168 + i * 66;
      avatar(ctx, 86, y + 33, 20, r.host, C.blue);
      txt(ctx, String(r.host || "Jogador").slice(0, 14), 116, y + 30, 16, C.ink, { weight: 800 });
      txt(ctx, (r.timeControl || "10+0") + "  •  sala " + r.code, 116, y + 50, 11, C.ink2, { weight: 700 });
      hbtn(ctx, "ENTRAR", W - 190, y + 10, 126, 46, C.blue, () => this.joinRoom(r.code), { size: 14 });
    });

    panel(ctx, 40, 530, W - 80, 630, { r: 20, fill: C.card, stroke: C.line, shadow: false });
    txt(ctx, "Criar sala", 64, 576, 23, C.ink, { font: F.d, weight: 700 });
    txt(ctx, "NICK", 64, 606, 11, C.ink3, { weight: 800 });
    panel(ctx, 64, 616, 592, 52, { r: 12, fill: C.bg2, stroke: this.field === "nick" ? C.green : C.line, shadow: false, lw: this.field === "nick" ? 3 : 2 });
    txt(ctx, this.nickDraft || "Jogador", 84, 650, 18, C.ink, { weight: 700 });
    ui.zone(64, 616, 592, 52, () => this.focusField("nick"), { silent: true });
    txt(ctx, "TEMPO", 64, 692, 11, C.ink3, { weight: 800 });
    TIMES.forEach((t, i) => chip(ctx, t, 64 + i * 150, 702, 136, this.tc === t, () => { this.tc = t; sfx.click(); }, 44));
    panel(ctx, 64, 766, 592, 58, { r: 14, fill: C.bg2, stroke: C.line, shadow: false });
    txt(ctx, this.isPublic ? "Sala publica (aparece em Jogos agora)" : "Sala privada (so por codigo)", 84, 802, 14, C.ink, { weight: 800 });
    const tx = 576, ty = 782;
    ctx.fillStyle = this.isPublic ? C.green : "#D8D2C8"; ctx.beginPath(); ctx.roundRect(tx, ty, 62, 28, 14); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(tx + (this.isPublic ? 46 : 16), ty + 14, 11, 0, 7); ctx.fill();
    ui.zone(64, 766, 592, 58, () => { this.isPublic = !this.isPublic; sfx.click(); }, { silent: true });
    hbtn(ctx, "CRIAR SALA", 64, 840, 592, 64, C.green, () => this.createRoom(), { size: 20 });
    txt(ctx, "ou entre com um codigo", 64, 934, 15, C.ink2, { weight: 700 });
    panel(ctx, 64, 954, 360, 52, { r: 12, fill: C.bg2, stroke: this.field === "code" ? C.green : C.line, shadow: false, lw: this.field === "code" ? 3 : 2 });
    txt(ctx, this.codeDraft || "CODIGO", 84, 988, 18, this.codeDraft ? C.ink : C.ink3, { weight: 800 });
    ui.zone(64, 954, 360, 52, () => this.focusField("code"), { silent: true });
    hbtn(ctx, "ENTRAR", 440, 954, 216, 52, C.blue, () => this.joinRoom(this.codeDraft), { size: 16 });
    if (this.status) wrap(ctx, this.status, 64, 1040, 592, 13, 18, this.status.includes("criada") || this.status.includes("lista") ? C.greenD : C.ink2, { weight: 700 });
    bottomNav(ctx, "play", (id) => { if (id === "learn") go("trainer"); else if (id === "profile") go("profile"); else go(id); });
    if (this.waiting) this.drawWaiting(ctx);
  },
  drawWaiting(ctx) {
    ui.zone(0, 0, W, H, () => {}, { silent: true });
    ctx.fillStyle = "rgba(20,16,12,.6)"; ctx.fillRect(0, 0, W, H);
    panel(ctx, 80, 420, W - 160, 360, { r: 24, fill: C.card, stroke: C.line });
    txt(ctx, "Sala criada", W / 2, 480, 30, C.ink, { align: "center", font: F.d, weight: 700 });
    txt(ctx, this.waiting.code, W / 2, 580, 76, C.green, { align: "center", font: F.d, weight: 700 });
    txt(ctx, this.waiting.public ? "publica • aparece em Jogos agora" : "privada • passe o codigo", W / 2, 620, 14, C.ink2, { align: "center", weight: 700 });
    txt(ctx, this.remoteNick ? "Conectando " + this.remoteNick + "..." : "aguardando oponente...", W / 2, 660, 15, C.orangeD, { align: "center", weight: 800 });
    hbtn(ctx, "CANCELAR SALA", 210, 700, 300, 58, "#FFE4DE", () => this.cancelWaiting(), { size: 16, ink: C.redD });
  },
};
