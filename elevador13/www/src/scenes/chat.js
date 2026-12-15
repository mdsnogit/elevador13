import { C, F, W, H } from "../theme.js";
import { rr, txt, button, panel, iconBtn, wrap, ui, clamp, dot, line, measure } from "../ui.js";
import { mascot, petDraw } from "../art.js";
import { save } from "../save.js";
import { net } from "../net.js";
import { PETS } from "../data.js";
import { go, sfx, core, setTyper, blurTyper } from "../core.js";
import { pageBg, topBar, modal } from "./common.js";

const ADMIN_COMMAND = "/elevador13 --override";
const NAME_COLS = ["#C45843", "#6F9A66", "#7FA2BE", "#B98AA8", "#C27E1C", "#6E7C8A"];
const nameColor = (s) => NAME_COLS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % NAME_COLS.length];
const hhmm = (ts) => { const d = new Date(ts || Date.now()); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

export const chatScene = {
  enter() {
    this.msgs = [];
    this.input = "";
    this.scroll = 0;
    this.dragY = null;
    this.dragStart = 0;
    this.toast = "";
    this.toastT = 0;
    this.unsub = null;
    this.loading = true;
    this.unsub = net.onChat((ev, data) => {
      if (ev === "reset") { this.msgs = data.slice(); this.loading = false; this.stickBottom(); }
      else if (ev === "error") { this.toast = "Chat indisponível. Modo local."; this.toastT = 3; this.loading = false; }
    });
    this.setupTyper();
  },
  leave() { blurTyper(); if (this.unsub) this.unsub(); },
  setupTyper() {
    // input nativo invisível em cima do campo: o toque cai direto nele,
    // então o teclado abre e continua aberto.
    setTyper({
      value: this.input,
      placeholder: "Diga algo à oficina…",
      rect: { x: 68, y: 604, w: 640, h: 66 },
      onInput: (v) => { this.input = v; },
      onEnter: () => this.send(),
    });
  },
  stickBottom() { this.scroll = 0; },
  maxScroll() { return Math.max(0, this.msgs.length - 7); },
  down(x, y) { this.dragY = y; this.dragStart = this.scroll; },
  move(x, y) {
    if (this.dragY == null) return;
    const d = Math.round((y - this.dragY) / 46);
    this.scroll = clamp(this.dragStart - d, 0, this.maxScroll());
  },
  up() { this.dragY = null; },
  async send() {
    const text = this.input.trim();
    if (!text) return;
    this.input = "";
    const el = document.getElementById("typer");
    if (el) el.value = "";
    if (text.toLowerCase().replace(/\s+/g, " ").trim() === ADMIN_COMMAND) { this.input = ""; this.openAdmin(); return; }
    if (net.mode === "firebase" && !net.online) {
      this.toast = "Entre com Google para falar no chat global.";
      this.toastT = 3;
      return;
    }
    const chk = await net.chatWritable();
    if (!chk.ok) { this.toast = chk.reason || "Não foi possível enviar."; this.toastT = 3; return; }
    const r = await net.sendChat(text);
    if (!r.ok) { this.toast = r.reason || "Não deu. Tente de novo."; this.toastT = 3; }
    this.stickBottom();
  },
  openAdmin() {
    if (!net.canAdmin) {
      this.toast = "Comando reconhecido. Falta permissão de administrador.";
      this.toastT = 3.2;
      sfx.error();
      return;
    }
    sfx.ding();
    go("admin");
  },
  draw(ctx) {
    const t = core.t;
    pageBg(ctx, 3, t);
    topBar(ctx, "CHAT GLOBAL", { back: "menu" });
    // status
    const online = net.online;
    panel(ctx, W - 300, 22, 262, 44, { r: 22, fill: online ? "rgba(168,200,160,.9)" : "rgba(255,253,248,.9)", shadow: false });
    dot(ctx, W - 278, 44, 6, online ? "#3C6136" : C.ink3);
    txt(ctx, online ? `${net.user.name.slice(0, 16)}` : net.mode === "firebase" ? "visitante" : "modo local", W - 264, 50, 14, online ? "#28401F" : C.ink2, { weight: 800 });
    if (!online) {
      button(ctx, net.configured ? "ENTRAR" : "OFFLINE", W - 150, 27, 104, 34, {
        fill: net.configured ? C.gold : "#C9BCAC", size: 12, disabled: !net.configured,
        onClick: async () => {
          const r = await net.signIn();
          if (!r.ok) { this.toast = r.reason || "Login falhou."; this.toastT = 3; }
        },
      });
    }

    // lista
    panel(ctx, 56, 96, 800, 592, { r: 22, fill: "rgba(255,253,248,.96)" });
    txt(ctx, "OFICINA GLOBAL", 80, 126, 13, C.coralD, { weight: 800 });
    txt(ctx, online ? "mensagens de verdade, de gente de verdade" : net.mode === "firebase" ? "leia à vontade. entre para falar." : "modo simulado: só você e os bots", 80, 148, 11, C.ink3, { weight: 700 });
    ctx.save();
    rr(ctx, 68, 162, 776, 424, 14); ctx.clip();
    ctx.fillStyle = "rgba(239,225,200,.35)"; ctx.fillRect(68, 162, 776, 424);
    if (this.loading) {
      txt(ctx, "conectando…", 456, 360, 18, C.ink3, { align: "center", weight: 700 });
    }
    const start = clamp(this.msgs.length - 7 - this.scroll, 0, Math.max(0, this.msgs.length - 1));
    const list = this.msgs.slice(start, start + 7);
    list.forEach((m, i) => {
      const y = 176 + i * 58;
      const mine = online && m.uid === net.user?.uid || (!online && m.uid === "me");
      const system = m.uid === "system";
      const name = system ? "SISTEMA" : mine ? (net.user?.name || "Você") : (m.name || "Engenheiro");
      if (!system) txt(ctx, name, 92, y + 14, 12, system ? C.coralD : nameColor(name), { weight: 800 });
      txt(ctx, system ? "sistema" : hhmm(m.ts), 92, y + 30, 10, C.ink3, { weight: 700 });
      const bw = Math.min(600, measure(ctx, m.text, 14, { weight: 600 }) + 34);
      rr(ctx, 210, y + 6, Math.max(150, bw), 42, 14);
      ctx.fillStyle = system ? "rgba(232,163,61,.2)" : mine ? "rgba(168,200,160,.35)" : "rgba(255,253,248,.95)";
      ctx.fill();
      txt(ctx, m.text, 224, y + 33, 14, C.ink, { weight: 600, maxWidth: 560 });
      if (net.canAdmin && !system && m.id) {
        ctx.fillStyle = "rgba(196,88,67,.12)";
        rr(ctx, 790, y + 12, 26, 26, 13); ctx.fill();
        txt(ctx, "×", 803, y + 31, 16, C.coralD, { align: "center", weight: 800 });
        ui.zone(786, y + 6, 34, 38, async () => {
          await net.deleteMsg(m.id);
          this.msgs = this.msgs.filter((x) => x.id !== m.id);
          this.toast = "Mensagem removida."; this.toastT = 2.5;
        }, { silent: true });
      }
    });
    if (!this.msgs.length && !this.loading) txt(ctx, "ninguém falou nada ainda. seja o primeiro.", 456, 360, 16, C.ink3, { align: "center", weight: 600 });
    ctx.restore();
    // barra de rolagem fake
    if (this.msgs.length > 7) {
      const maxS = this.maxScroll();
      const k = clamp(this.scroll / Math.max(1, maxS), 0, 1);
      ctx.fillStyle = "rgba(91,58,37,.14)";
      rr(ctx, 826, 174, 8, 400, 4); ctx.fill();
      ctx.fillStyle = C.wood; rr(ctx, 826, 174 + (400 - 90) * (1 - k), 8, 90, 4); ctx.fill();
      txt(ctx, "arraste", 812, 590, 10, C.ink3, { align: "center", weight: 700 });
    }

    // rodapé / input
    const fy = 604;
    panel(ctx, 68, fy, 640, 66, { r: 18, fill: "#FFF" });
    const ph = "Fale com a oficina…";
    if (this.input) txt(ctx, this.input, 90, fy + 41, 16, C.ink, { weight: 700, maxWidth: 590 });
    else txt(ctx, ph, 90, fy + 41, 16, C.ink3, { weight: 600 });
    if (Math.sin(t * 4) > 0) { ctx.fillStyle = C.woodD; ctx.fillRect(90 + Math.min(560, measure(ctx, this.input, 16, { weight: 700 })) + 2, fy + 22, 2, 24); }
    button(ctx, "ENVIAR", 720, fy, 136, 66, { fill: C.gold, size: 17, onClick: () => this.send() });

    // lateral direita
    panel(ctx, 872, 96, 352, 592, { r: 22, fill: "#FFFDF8" });
    txt(ctx, "A OFICINA", 896, 128, 13, C.coralD, { weight: 800 });
    mascot(ctx, 1048, 322, 158, "happy", t);
    wrap(ctx, "Dica: o contrapeso alivia o motor. Cabo fino é a ruína do estagiário.", 896, 356, 304, 15, 22, C.ink2, { weight: 600 });
    if (save.activePetDef()) {
      petDraw(ctx, save.activePetDef().id, 940, 446, 44, t);
      txt(ctx, save.activePetDef().name, 980, 452, 15, C.ink, { weight: 800 });
    }
    // regras
    ctx.fillStyle = "rgba(91,58,37,.1)"; ctx.fillRect(896, 478, 304, 1);
    txt(ctx, "regras do chat", 896, 500, 13, C.ink, { weight: 800 });
    ["Sem ofensa e sem spam.", "4 segundos entre mensagens.", "Ban pode durar de segundos a sempre.", "Comando secreto? Talvez exista."].forEach((s, i) => {
      txt(ctx, "• " + s, 896, 524 + i * 22, 12, C.ink2, { weight: 600 });
    });
    button(ctx, "VOLTAR AO MENU", 896, 626, 304, 48, { fill: C.wood, size: 15, onClick: () => go("menu") });

    if (this.toast) {
      const a = clamp(this.toastT, 0, 1);
      ctx.globalAlpha = a;
      panel(ctx, W / 2 - 260, 700, 520, 0, { shadow: false });
      ctx.globalAlpha = 1;
      const w2 = Math.min(600, measure(ctx, this.toast, 14, { weight: 700 }) + 40);
      rr(ctx, W / 2 - w2 / 2, 92, w2, 38, 19);
      ctx.fillStyle = "rgba(46,42,51,.92)"; ctx.fill();
      txt(ctx, this.toast, W / 2, 116, 14, "#FFF", { align: "center", weight: 700 });
      this.toastT -= 0.016;
      if (this.toastT <= 0) this.toast = "";
    }
  },
};

// ------------------------- PAINEL ADMIN -------------------------
const TABS = ["BANIR", "AVISOS", "JOGADORES", "CHAT", "LOG"];
const DURATIONS = [
  ["30s", 30e3], ["5min", 300e3], ["30min", 1800e3], ["1h", 3600e3], ["24h", 86400e3], ["permanente", 0],
];

export const adminScene = {
  enter() {
    this.tab = 0;
    this.target = "all";
    this.targetName = "TODOS";
    this.dur = 3600e3;
    this.customN = "1";
    this.unit = 60000;
    this.reason = "Violação das regras da oficina";
    this.noticeText = "Você foi banido por tempo indeterminado. Fale com a administração.";
    this.noticeDur = 300e3;
    this.broadcast = "";
    this.search = "";
    this.players = [];
    this.bans = [];
    this.notices = [];
    this.logs = [];
    this.msg = "";
    this.msgT = 0;
    this.field = null;
    this.loading = true;
    this.load();
  },
  leave() { blurTyper(); },
  async load() {
    this.loading = true;
    try {
      const [p, b, n, l] = await Promise.all([net.listPlayers(), net.listBans(), net.listNotices(), net.listLogs()]);
      this.players = p; this.bans = b; this.notices = n; this.logs = l;
    } catch (e) { this.toast("Falha ao carregar: " + e.message); }
    this.loading = false;
  },
  toast(m) { this.msg = m; this.msgT = 3.4; },

  // campo de texto com o input nativo
  fieldDraw(ctx, key, x, y, w, h, label, placeholder) {
    panel(ctx, x, y, w, h, { r: 12, fill: "#FFF", shadow: false, stroke: this.field === key ? C.gold : "rgba(91,58,37,.16)", lw: this.field === key ? 3 : 1.6 });
    txt(ctx, label, x + 12, y - 6, 10, C.ink3, { weight: 800 });
    const v = this[key];
    if (v) txt(ctx, v, x + 14, y + h / 2 + 6, 14, C.ink, { weight: 700, maxWidth: w - 28 });
    else txt(ctx, placeholder, x + 14, y + h / 2 + 6, 13, C.ink3, { weight: 600 });
    if (this.field === key) { ctx.strokeStyle = C.gold; rr(ctx, x - 3, y - 3, w + 6, h + 6, 14); ctx.lineWidth = 2; ctx.stroke(); }
    ui.zone(x, y, w, h, () => this.focus(key));
  },
  focus(key) {
    this.field = key;
    setTyper({
      value: this[key], placeholder: "",
      onInput: (v) => { this[key] = v; },
      onEnter: () => { this.field = null; blurTyper(); },
    });
    focusTyper();
  },

  draw(ctx) {
    const t = core.t;
    pageBg(ctx, 3, t);
    topBar(ctx, "PAINEL ADMIN", { back: "chat" });
    // aviso
    panel(ctx, 300, 20, 660, 46, { r: 22, fill: "rgba(232,163,61,.92)", shadow: false });
    txt(ctx, net.canAdmin ? (net.mode === "offline" ? "MODO LOCAL — ações valem só neste aparelho" : "ADMIN VERIFICADO • Google") : "SEM PERMISSÃO", 630, 48, 14, "#3B2417", { align: "center", weight: 800 });
    if (!net.canAdmin) { this.drawLocked(ctx); return; }

    TABS.forEach((label, i) => {
      const x = 60 + i * 196, y = 86, w = 184, h = 48;
      panel(ctx, x, y, w, h, { r: 21, fill: this.tab === i ? C.coral : "rgba(255,253,248,.9)", shadow: false, stroke: "rgba(91,58,37,.12)" });
      txt(ctx, label, x + w / 2, y + 30, 14, this.tab === i ? "#FFF" : C.ink2, { align: "center", weight: 800 });
      ui.zone(x, y, w, h, () => { this.tab = i; sfx.click(); }, { silent: true });
    });

    panel(ctx, 60, 146, 1160, 554, { r: 22, fill: "rgba(255,253,248,.96)" });
    if (this.tab === 0) this.drawBan(ctx);
    if (this.tab === 1) this.drawNotice(ctx);
    if (this.tab === 2) this.drawPlayers(ctx);
    if (this.tab === 3) this.drawChat(ctx);
    if (this.tab === 4) this.drawLog(ctx);

    if (this.msg) {
      const w = Math.min(900, measure(ctx, this.msg, 14, { weight: 700 }) + 44);
      rr(ctx, W / 2 - w / 2, 690, w, 26, 13);
      ctx.fillStyle = "rgba(46,42,51,.9)"; ctx.fill();
      txt(ctx, this.msg, W / 2, 707, 13, "#FFF", { align: "center", weight: 700 });
      this.msgT -= 0.016; if (this.msgT <= 0) this.msg = "";
    }
  },

  drawLocked(ctx) {
    panel(ctx, 290, 200, 700, 380, { r: 26, fill: C.cream2 });
    mascot(ctx, 430, 520, 190, "worried", core.t);
    txt(ctx, "Acesso restrito", 610, 268, 34, C.ink, { font: F.d, weight: 700 });
    wrap(ctx, "O comando abriu o painel, mas falta login de administrador. Entre com a conta Google cadastrada na coleção admins do Firestore.", 610, 306, 330, 16, 24, C.ink2, { weight: 600 });
    button(ctx, "ENTRAR COM GOOGLE", 610, 440, 300, 56, {
      fill: C.gold, size: 16,
      onClick: async () => {
        const r = await net.signIn();
        if (r.ok) { await net.checkAdmin(); this.toast(net.admin ? "Admin verificado." : "Conta sem permissão."); }
        else this.toast(r.reason || "Login falhou.");
      },
    });
    if (net.configured) txt(ctx, "Dica: adicione seu UID em admins/{uid} no console.", 610, 524, 12, C.ink3, { weight: 700 });
  },

  chips(ctx, items, x, y, h, perRow = 6) {
    items.forEach((it, i) => {
      const w = it.w || 150;
      const cx = x + (i % perRow) * (w + 8), cy = y + Math.floor(i / perRow) * (h + 8);
      const active = it.active;
      panel(ctx, cx, cy, w, h, { r: 12, fill: active ? C.gold : "rgba(239,225,200,.7)", shadow: false, stroke: active ? C.goldD : "rgba(91,58,37,.12)" });
      txt(ctx, it.label, cx + w / 2, cy + h / 2 + 5, 12, active ? "#FFF" : C.ink2, { align: "center", weight: 800, maxWidth: w - 10 });
      ui.zone(cx, cy, w, h, it.fn);
    });
  },

  drawBan(ctx) {
    txt(ctx, "BANIR JOGADOR", 92, 190, 22, C.ink, { font: F.d, weight: 600 });
    txt(ctx, "alvo", 92, 220, 11, C.ink3, { weight: 800 });
    const targets = [{ label: "TODOS", active: this.target === "all", w: 118, fn: () => { this.target = "all"; this.targetName = "TODOS"; } }];
    this.players.slice(0, 5).forEach((p) => targets.push({
      label: (p.name || p.uid).slice(0, 15), active: this.target === p.uid, w: 164,
      fn: () => { this.target = p.uid; this.targetName = p.name || p.uid; },
    }));
    this.chips(ctx, targets, 92, 230, 40, 7);

    txt(ctx, "duração", 92, 306, 11, C.ink3, { weight: 800 });
    this.chips(ctx, DURATIONS.map(([label, ms]) => ({
      label, active: this.dur === ms, w: 108,
      fn: () => { this.dur = ms; },
    })), 92, 316, 40, 8);

    this.fieldDraw(ctx, "customN", 92, 382, 116, 44, "personalizado", "1");
    this.chips(ctx, [["seg", 1000], ["min", 60000], ["hora", 3600000]].map(([label, u]) => ({
      label, active: this.unit === u, w: 78, fn: () => { this.unit = u; },
    })), 218, 382, 44, 3);
    button(ctx, "APLICAR", 462, 382, 118, 44, {
      fill: C.wood, size: 13,
      onClick: () => {
        const n = parseFloat(this.customN.replace(",", ".")) || 0;
        if (n > 0) this.dur = Math.max(1000, Math.round(n * this.unit));
        this.toast(`Duração: ${this.durExibicao()}`);
      },
    });
    this.fieldDraw(ctx, "reason", 92, 450, 700, 46, "motivo", "motivo do banimento");

    button(ctx, `BANIR ${this.dur === 0 ? "PARA SEMPRE" : "POR " + this.durExibicao().toUpperCase()}`, 92, 512, 330, 54, {
      fill: C.coralD, size: 16,
      onClick: () => this.doBan(),
    });
    txt(ctx, `alvo: ${this.targetName}`, 440, 546, 14, C.ink2, { weight: 700 });

    // resumo no canto direito
    const totals = [["jogadores", this.players.length], ["bans", this.bans.length], ["avisos", this.notices.length]];
    totals.forEach(([label, val], i) => {
      const x = 800 + i * 132;
      panel(ctx, x, 220, 120, 62, { r: 12, fill: "rgba(239,225,200,.55)", shadow: false });
      txt(ctx, String(val), x + 14, 256, 24, C.woodD, { weight: 800 });
      txt(ctx, label, x + 14, 274, 10, C.ink3, { weight: 700 });
    });
    panel(ctx, 800, 296, 388, 258, { r: 14, fill: "rgba(232,163,61,.1)", shadow: false, stroke: "rgba(232,163,61,.3)" });
    txt(ctx, "como o ban funciona", 818, 324, 13, C.woodD, { weight: 800 });
    wrap(ctx, "A conta Google é a identidade. Ban permanente sobrevive a reinstalar o app. Para voltar antes do prazo, use DESBANIR. Banir TODOS cria um bloqueio global temporário. Avatares e nomes vêm do chat.", 818, 346, 352, 12, 18, C.ink2, { weight: 600 });
    button(ctx, "ATUALIZAR DADOS", 818, 490, 352, 44, { fill: C.wood, size: 13, onClick: async () => { await this.load(); this.toast("Dados atualizados."); } });

    // lista
    ctx.fillStyle = "rgba(91,58,37,.1)"; ctx.fillRect(92, 574, 1080, 1);
    txt(ctx, "BANS ATIVOS", 92, 602, 12, C.ink3, { weight: 800 });
    if (!this.bans.length) txt(ctx, "nenhum banimento ativo.", 92, 632, 14, C.ink3, { weight: 600 });
    this.bans.slice(0, 2).forEach((b, i) => {
      const y = 634 + i * 30;
      const until = b.until?.toMillis?.() ?? b.until ?? 0;
      txt(ctx, `${b.name || b.uid}`, 92, y, 13, C.ink, { weight: 800, maxWidth: 250 });
      txt(ctx, b.permanent ? "permanente" : `até ${new Date(until).toLocaleString("pt-BR")}`, 350, y, 12, C.ink2, { weight: 600, maxWidth: 300 });
      button(ctx, "DESBANIR", 1000, y - 18, 120, 28, { fill: C.mintD, size: 11, onClick: () => this.doUnban(b.uid) });
    });
  },

  durExibicao() {
    if (this.dur === 0) return "permanente";
    if (this.dur < 60000) return Math.round(this.dur / 1000) + "s";
    if (this.dur < 3600000) return Math.round(this.dur / 60000) + "min";
    return Math.round(this.dur / 3600000) + "h";
  },

  async doBan() {
    try {
      await net.ban(this.target, this.dur, this.reason || "Sem motivo informado.", this.targetName);
      this.toast(this.target === "all" ? "Banimento global aplicado." : `Ban aplicado em ${this.targetName}.`);
      this.bans = await net.listBans();
    } catch (e) { this.toast(e.message); }
  },
  async doUnban(uid) {
    try { await net.unban(uid); this.bans = await net.listBans(); this.toast("Ban removido."); }
    catch (e) { this.toast(e.message); }
  },

  drawNotice(ctx) {
    txt(ctx, "AVISO FALSO DE BAN", 92, 186, 20, C.ink, { font: F.d, weight: 600 });
    txt(ctx, "Aparece ao abrir o jogo. Dura no máximo 30 minutos.", 92, 208, 12, C.ink2, { weight: 700 });
    this.fieldDraw(ctx, "noticeText", 92, 236, 760, 52, "mensagem", "texto do aviso");
    txt(ctx, "duração", 92, 306, 11, C.ink3, { weight: 800 });
    this.chips(ctx, [["1min", 60e3], ["5min", 300e3], ["10min", 600e3], ["30min", 1800e3]].map(([l, ms]) => ({
      label: l, active: this.noticeDur === ms, w: 92, fn: () => { this.noticeDur = ms; },
    })), 92, 314, 34, 5);
    txt(ctx, "alvo", 560, 306, 11, C.ink3, { weight: 800 });
    this.chips(ctx, [{ label: "TODOS", active: this.target === "all", w: 110, fn: () => { this.target = "all"; this.targetName = "TODOS"; } }].concat(
      this.players.slice(0, 3).map((p) => ({
        label: (p.name || p.uid).slice(0, 12), active: this.target === p.uid, w: 130,
        fn: () => { this.target = p.uid; this.targetName = p.name || p.uid; },
      }))
    ), 560, 314, 34, 4);
    button(ctx, "PUBLICAR AVISO", 92, 376, 260, 50, {
      fill: C.coral, size: 16,
      onClick: async () => {
        try {
          await net.notice(this.noticeText, this.noticeDur, this.target === "all" ? "all" : this.target, this.targetName);
          this.notices = await net.listNotices();
          this.toast("Aviso publicado.");
        } catch (e) { this.toast(e.message); }
      },
    });
    ctx.fillStyle = "rgba(91,58,37,.1)"; ctx.fillRect(92, 450, 1080, 1);
    txt(ctx, "AVISOS ATIVOS", 92, 480, 12, C.ink3, { weight: 800 });
    if (!this.notices.length) txt(ctx, "nenhum aviso ativo.", 92, 508, 13, C.ink3, { weight: 600 });
    this.notices.slice(0, 5).forEach((n, i) => {
      const y = 500 + i * 34;
      txt(ctx, (n.text || "").slice(0, 60), 92, y, 13, C.ink, { weight: 700, maxWidth: 700 });
      txt(ctx, n.target === "all" ? "todos" : (n.targetName || "um jogador"), 830, y, 12, C.ink2, { weight: 700 });
      button(ctx, "REMOVER", 1000, y - 19, 120, 28, { fill: C.coralD, size: 11, onClick: async () => { await net.delNotice(n.id); this.notices = await net.listNotices(); } });
    });
  },

  drawPlayers(ctx) {
    txt(ctx, "JOGADORES", 92, 186, 20, C.ink, { font: F.d, weight: 600 });
    this.fieldDraw(ctx, "search", 700, 166, 460, 40, "buscar", "nome do jogador");
    const q = (this.search || "").toLowerCase();
    const list = this.players.filter((p) => !q || (p.name || "").toLowerCase().includes(q)).slice(0, 7);
    if (!list.length) txt(ctx, this.loading ? "carregando…" : "ninguém encontrado. o chat precisa de login Google.", 92, 260, 14, C.ink3, { weight: 600 });
    list.forEach((p, i) => {
      const y = 216 + i * 52;
      panel(ctx, 92, y, 1080, 44, { r: 10, fill: i % 2 ? "rgba(239,225,200,.4)" : "rgba(255,255,255,.7)", shadow: false });
      txt(ctx, (p.name || "sem nome").slice(0, 22), 106, y + 28, 14, C.ink, { weight: 800 });
      txt(ctx, p.uid.slice(0, 10) + "…", 360, y + 28, 11, C.ink3, { weight: 600 });
      txt(ctx, p.lastSeen ? "visto " + new Date(p.lastSeen.toMillis?.() || p.lastSeen).toLocaleDateString("pt-BR") : "", 500, y + 28, 11, C.ink3, { weight: 600 });
      button(ctx, "BANIR 1h", 720, y + 6, 104, 32, { fill: C.coralD, size: 11, onClick: () => net.ban(p.uid, 3600e3, "Banimento manual", p.name).then(async () => { this.bans = await net.listBans(); this.toast("Banido: " + p.name); }) });
      button(ctx, "MUTE 1h", 832, y + 6, 104, 32, { fill: C.wood, size: 11, onClick: () => net.mute(p.uid, 3600e3, p.name).then(() => this.toast("Silenciado.")).catch((e) => this.toast(e.message)) });
      button(ctx, "DAR", 944, y + 6, 90, 32, { fill: C.mintD, size: 12, onClick: () => { this.giftTarget = p; sfx.click(); } });
      button(ctx, "PERMA", 1042, y + 6, 110, 32, { fill: "#8E3B2C", size: 11, onClick: () => net.ban(p.uid, 0, "Banimento permanente", p.name).then(async () => { this.bans = await net.listBans(); this.toast("Ban permanente: " + p.name); }) });
    });
    if (this.giftTarget) this.drawGift(ctx);
  },

  drawGift(ctx) {
    const p = this.giftTarget;
    ctx.fillStyle = "rgba(30,24,32,.5)"; ctx.fillRect(0, 0, W, H);
    panel(ctx, 350, 190, 580, 340, { r: 22, fill: C.cream2 });
    txt(ctx, "PRESENTE PARA", 630, 240, 13, C.ink3, { align: "center", weight: 800 });
    txt(ctx, (p.name || p.uid).slice(0, 26), 630, 278, 26, C.ink, { align: "center", font: F.d, weight: 600 });
    txt(ctx, "Chega no próximo login do jogador.", 630, 306, 12, C.ink3, { align: "center", weight: 600 });
    const give = async (payload, label) => {
      try { await net.grant(p.uid, payload); this.toast(label + " enviado."); this.giftTarget = null; }
      catch (e) { this.toast(e.message); }
    };
    button(ctx, "+500 moedas", 388, 336, 244, 52, { fill: C.gold, size: 15, onClick: () => give({ coins: 500 }, "Presente") });
    button(ctx, "+2000 moedas", 644, 336, 244, 52, { fill: C.goldD, size: 15, onClick: () => give({ coins: 2000 }, "Presente") });
    PETS.slice(0, 4).forEach((pet, i) => {
      button(ctx, pet.name, 388 + i * 130, 400, 122, 40, { fill: C.mintD, size: 12, onClick: () => give({ pet: pet.id }, "Pet") });
    });
    button(ctx, "FECHAR", 518, 460, 244, 42, { fill: C.wood, size: 13, onClick: () => { this.giftTarget = null; } });
  },

  drawLog(ctx) {
    txt(ctx, "REGISTRO DE AUDITORIA", 92, 186, 20, C.ink, { font: F.d, weight: 600 });
    txt(ctx, "toda ação de admin fica registrada", 92, 208, 12, C.ink2, { weight: 700 });
    if (!this.logs.length) txt(ctx, "nada registrado ainda.", 92, 260, 14, C.ink3, { weight: 600 });
    this.logs.slice(0, 12).forEach((l, i) => {
      const y = 238 + i * 32;
      const d = new Date(l.at || Date.now());
      txt(ctx, `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, 92, y, 12, C.ink3, { weight: 700 });
      txt(ctx, (l.action || "").slice(0, 110), 146, y, 12, C.ink, { weight: 600, maxWidth: 760 });
      txt(ctx, (l.byName || l.by || "").slice(0, 18), 1060, y, 11, C.ink3, { align: "right", weight: 700 });
    });
    button(ctx, "RECARREGAR", 1010, 176, 150, 38, { fill: C.wood, size: 13, onClick: async () => { this.logs = await net.listLogs(); this.bans = await net.listBans(); this.notices = await net.listNotices(); this.toast("Atualizado."); } });
  },

  drawChat(ctx) {
    txt(ctx, "CHAT GLOBAL", 92, 186, 20, C.ink, { font: F.d, weight: 600 });
    txt(ctx, "Mensagem como SISTEMA, para todos.", 92, 208, 12, C.ink2, { weight: 700 });
    this.fieldDraw(ctx, "broadcast", 92, 232, 760, 48, "mensagem", "ex.: manutenção no elevador 13 às 18h");
    button(ctx, "ENVIAR", 866, 232, 200, 48, {
      fill: C.gold, size: 15,
      onClick: async () => {
        if (!this.broadcast.trim()) return;
        try { await net.broadcast(this.broadcast.trim()); this.broadcast = ""; this.toast("Broadcast enviado."); }
        catch (e) { this.toast(e.message); }
      },
    });
    txt(ctx, "atalhos", 92, 310, 11, C.ink3, { weight: 800 });
    const quick = [
      "Servidor em manutenção. Voltamos já.",
      "Novo hotel liberado: Hotel Céu.",
      "Atualização disponível. Baixe a nova versão.",
      "Bom turno, engenheiros.",
    ];
    quick.forEach((q, i) => {
      button(ctx, q, 92, 324 + i * 52, 700, 40, {
        fill: "rgba(239,225,200,.9)", ink: C.ink, size: 13, flat: true, shadow: false,
        onClick: async () => { await net.broadcast(q); this.toast("Broadcast enviado."); },
      });
    });
    // moderação rápida do chat
    txt(ctx, "últimas mensagens", 826, 310, 11, C.ink3, { weight: 800 });
    panel(ctx, 826, 320, 346, 320, { r: 14, fill: "rgba(239,225,200,.35)", shadow: false });
    txt(ctx, "No chat global, cada mensagem tem um × para remover.", 846, 352, 13, C.ink2, { weight: 600 });
    txt(ctx, "Ações de ban, mute e aviso ficam nas outras abas.", 846, 376, 12, C.ink3, { weight: 600 });
  },
};
