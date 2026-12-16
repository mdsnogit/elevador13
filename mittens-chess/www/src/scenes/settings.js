import { W, H, C, F, BOARDS } from "../theme.js";
import { txt, panel, ui } from "../ui.js";
import { core, go, sfx, setTyper, focusTyper, blurTyper } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, topBar, hbtn, chip } from "../ui2.js";

export const settingsScene = {
  enter() { this.confirm = false; this.field = null; },
  leave() { blurTyper(); },
  focusNick() {
    this.field = "nick";
    setTyper({
      value: store.nick, placeholder: "Seu nick", rect: { x: 40, y: 128, w: W - 80, h: 64 },
      onInput: (v) => { store.nick = String(v || "").slice(0, 14) || "Jogador"; store.write(); },
      onEnter: () => { this.field = null; blurTyper(); },
    });
    focusTyper();
  },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    topBar(ctx, "AJUSTES", () => go("home"));
    panel(ctx, 40, 118, W - 80, 84, { r: 16, fill: C.card, stroke: this.field === "nick" ? C.green : C.line, shadow: false, lw: this.field === "nick" ? 3 : 2 });
    txt(ctx, "NICK", 60, 146, 11, C.ink3, { weight: 800 });
    txt(ctx, store.nick || "Jogador", 60, 180, 22, C.ink, { weight: 800 });
    ui.zone(40, 118, W - 80, 84, () => this.focusNick(), { silent: true });
    txt(ctx, "Tabuleiro", 40, 238, 22, C.ink, { font: F.d, weight: 700 });
    BOARDS.forEach((b, i) => chip(ctx, b.n, 40 + i * 164, 258, 152, store.settings.board === b.id, () => { store.settings.board = b.id; store.write(); sfx.click(); }, 46));
    txt(ctx, "Opcoes", 40, 338, 22, C.ink, { font: F.d, weight: 700 });
    const opts = [
      ["coords", "Coordenadas", "mostra a-h e 1-8"],
      ["legal", "Lances legais", "pontinhos nas casas"],
      ["sound", "Som", "efeitos do jogo"],
      ["autoQueen", "Auto-dama", "promocao vira dama"],
      ["flip", "Virar tabuleiro", "jogue de pretas"],
    ];
    opts.forEach(([k, n, sub], i) => {
      const y = 360 + i * 80;
      panel(ctx, 40, y, W - 80, 68, { r: 16, fill: C.card, stroke: C.line, shadow: false });
      txt(ctx, n, 60, y + 30, 17, C.ink, { weight: 800 });
      txt(ctx, sub, 60, y + 50, 12, C.ink2, { weight: 700 });
      const on = !!store.settings[k], tx = W - 132, ty = y + 19;
      ctx.fillStyle = on ? C.green : "#D8D2C8"; ctx.beginPath(); ctx.roundRect(tx, ty, 68, 30, 15); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(tx + (on ? 50 : 18), ty + 15, 12, 0, 7); ctx.fill();
      ui.zone(40, y, W - 80, 68, () => { store.settings[k] = !on; if (k === "sound") core.muted = !store.settings.sound; store.write(); sfx.click(); }, { silent: true });
    });
    hbtn(ctx, "APAGAR PROGRESSO", 40, 790, W - 80, 64, "#FFE4DE", () => { this.confirm = true; sfx.click(); }, { size: 17, ink: C.redD });
    txt(ctx, "Mittens Chess v1 • engine propria • Firebase elevador13dd", W / 2, H - 24, 12, C.ink3, { align: "center", weight: 700 });
    if (this.confirm) {
      ui.zone(0, 0, W, H, () => {}, { silent: true });
      ctx.fillStyle = "rgba(20,16,12,.55)"; ctx.fillRect(0, 0, W, H);
      panel(ctx, 70, 480, W - 140, 280, { r: 22, fill: C.card, stroke: C.line });
      txt(ctx, "Apagar tudo?", W / 2, 540, 28, C.ink, { align: "center", font: F.d, weight: 700 });
      txt(ctx, "Progresso, ajustes e streak somem deste aparelho.", W / 2, 576, 14, C.ink2, { align: "center", weight: 700 });
      hbtn(ctx, "CANCELAR", 110, 640, 220, 64, C.bg2, () => { this.confirm = false; }, { size: 16, ink: C.ink2 });
      hbtn(ctx, "APAGAR", 390, 640, 220, 64, C.red, () => {
        try { localStorage.removeItem("mittens_chess_v1"); } catch (e) {}
        this.confirm = false;
        try { if (typeof location !== "undefined" && location.reload) location.reload(); else go("home"); } catch (e) { go("home"); }
      }, { size: 16 });
    }
  },
};
