import { W, H, C, F } from "../theme.js";
import { txt, panel, ui } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, topBar, hbtn, chip, catMascot } from "../ui2.js";
import { LEVEL_NAMES } from "../ai.js";

const TIMES = ["5+0", "10+0", "10+5", "15+10", "sem tempo"];

export const playScene = {
  enter() { this.mode = "bot"; this.color = "w"; this.tc = store.timeControl || "10+0"; this.level = store.botLevel || 5; },
  start() {
    store.timeControl = this.tc; store.botLevel = this.level; store.write();
    const color = this.color === "random" ? (Math.random() < 0.5 ? "w" : "b") : this.color;
    sfx.ding();
    go("game", { mode: this.mode, level: this.level, color, tc: this.tc });
  },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    topBar(ctx, "JOGAR", () => go("home"));
    catMascot(ctx, W - 110, 160, 0.55, "happy");
    txt(ctx, "Escolha o modo", 40, 160, 26, C.ink, { font: F.d, weight: 700 });
    // modo
    const modes = [["bot", "Contra bot", "Mittens joga com voce"], ["local", "Presencial", "dois jogadores, um celular"]];
    modes.forEach(([id, n, sub], i) => {
      const x = 40, y = 200 + i * 92, w = W - 80;
      const on = this.mode === id;
      panel(ctx, x, y, w, 76, { r: 18, fill: on ? C.greenSoft : C.card, stroke: on ? C.green : C.line, shadow: false, lw: on ? 3 : 2 });
      txt(ctx, n, x + 24, y + 32, 20, C.ink, { weight: 800 });
      txt(ctx, sub, x + 24, y + 56, 13, C.ink2, { weight: 700 });
      if (on) txt(ctx, "✓", x + w - 44, y + 48, 26, C.green, { weight: 800 });
      ui.zone(x, y, w, 76, () => { this.mode = id; sfx.click(); }, { silent: true });
    });
    let y = 400;
    if (this.mode === "bot") {
      panel(ctx, 40, y, W - 80, 160, { r: 18, fill: C.card, stroke: C.line, shadow: false });
      txt(ctx, "Nivel do bot", 64, y + 36, 18, C.ink, { weight: 800 });
      txt(ctx, this.level + " • " + LEVEL_NAMES[this.level - 1], 64, y + 72, 22, C.orange, { font: F.d, weight: 700 });
      hbtn(ctx, "-", 470, y + 40, 74, 64, C.bg2, () => { this.level = Math.max(1, this.level - 1); sfx.click(); }, { size: 30, ink: C.ink2 });
      hbtn(ctx, "+", 566, y + 40, 76, 64, C.bg2, () => { this.level = Math.min(10, this.level + 1); sfx.click(); }, { size: 30, ink: C.ink2 });
      txt(ctx, "Cor", 64, y + 126, 15, C.ink2, { weight: 700 });
      [["w", "Brancas"], ["b", "Pretas"], ["random", "Aleatoria"]].forEach(([id, n], i) => {
        chip(ctx, n, 140 + i * 160, y + 108, 148, this.color === id, () => { this.color = id; sfx.click(); }, 38);
      });
      y += 184;
    } else {
      panel(ctx, 40, y, W - 80, 88, { r: 18, fill: C.card, stroke: C.line, shadow: false });
      txt(ctx, "Dois jogadores alternam no mesmo tabuleiro.", 64, y + 34, 15, C.ink, { weight: 800 });
      txt(ctx, "O tabuleiro vira automaticamente a cada lance.", 64, y + 58, 13, C.ink2, { weight: 700 });
      y += 112;
    }
    txt(ctx, "Tempo", 40, y + 12, 20, C.ink, { font: F.d, weight: 700 });
    TIMES.forEach((t, i) => chip(ctx, t, 40 + i * 130, y + 30, 118, this.tc === t, () => { this.tc = t; sfx.click(); }, 46));
    hbtn(ctx, "COMECAR", 80, H - 150, W - 160, 82, C.green, () => this.start(), { size: 25 });
  },
};
