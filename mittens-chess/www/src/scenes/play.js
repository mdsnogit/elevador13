import { W, H, C, F } from "../theme.js";
import { txt, wrap } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, topBar, hbtn, chip, catMascot, card, sectionTitle, segmented, bottomNav, icon } from "../ui2.js";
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
    topBar(ctx, "Jogar");
    sectionTitle(ctx, "Modo", 104);
    segmented(ctx, [["bot", "Contra bot"], ["local", "Presencial"]], this.mode, 20, 132, W - 40, (id) => { this.mode = id; sfx.click(); });
    if (this.mode === "bot") {
      card(ctx, 20, 204, W - 40, 152);
      txt(ctx, "Nivel do bot", 40, 238, 16, C.ink2, { weight: 800 });
      txt(ctx, LEVEL_NAMES[this.level - 1], 40, 282, 30, C.ink, { font: F.d, weight: 700 });
      txt(ctx, "Nivel " + this.level + "/10", 40, 312, 13, C.ink3, { weight: 700 });
      hbtn(ctx, "-", W - 150, 232, 56, 56, C.card2, () => { this.level = Math.max(1, this.level - 1); sfx.click(); }, { size: 28, ink: C.ink2, r: 28 });
      hbtn(ctx, "+", W - 84, 232, 56, 56, C.card2, () => { this.level = Math.min(10, this.level + 1); sfx.click(); }, { size: 28, ink: C.ink2, r: 28 });
      // barra de nivel
      ctx.fillStyle = C.bg2; ctx.beginPath(); ctx.roundRect(40, 330, W - 100, 8, 4); ctx.fill();
      ctx.fillStyle = C.green; ctx.beginPath(); ctx.roundRect(40, 330, (W - 100) * this.level / 10, 8, 4); ctx.fill();
      sectionTitle(ctx, "Sua cor", 396);
      [["w", "Brancas"], ["b", "Pretas"], ["random", "Aleatoria"]].forEach(([id, n], i) => chip(ctx, n, 20 + i * 230, 424, 216, this.color === id, () => { this.color = id; sfx.click(); }, 46));
    } else {
      card(ctx, 20, 204, W - 40, 120);
      txt(ctx, "Dois jogadores, um celular", 40, 244, 21, C.ink, { font: F.d, weight: 700 });
      wrap(ctx, "O tabuleiro vira a cada lance. Brancas comecam.", 40, 276, W - 80, 14, 20, C.ink2, { weight: 700 });
    }
    sectionTitle(ctx, "Tempo", 520);
    TIMES.forEach((t, i) => {
      const x = 20 + (i % 3) * 228, y = 548 + Math.floor(i / 3) * 58;
      chip(ctx, t, x, y, 212, this.tc === t, () => { this.tc = t; sfx.click(); }, 46);
    });
    // mittens fala
    catMascot(ctx, 96, 780, .45, "happy");
    card(ctx, 150, 720, W - 170, 118);
    txt(ctx, "Mittens diz:", 172, 754, 14, C.greenD, { weight: 800 });
    wrap(ctx, this.mode === "bot" ? "Nivel alto pensa mais. Se travar, abaixe um pouco." : "No presencial, cada jogador ve o tabuleiro da sua cor.", 172, 778, W - 220, 13, 19, C.ink2, { weight: 700 });
    hbtn(ctx, "COMECAR", 20, 1028, W - 40, 72, C.green, () => this.start(), { size: 23, r: 14 });
    bottomNav(ctx, "play", (id) => { sfx.click(); go(id === "learn" ? "trainer" : id === "profile" ? "profile" : id); });
  },
};
