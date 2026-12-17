import { W, H, C, F } from "../theme.js";
import { txt, wrap, ui } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, topBar, hbtn, card, sectionTitle, bottomNav, avatar, icon, catMascot } from "../ui2.js";
import { LEVEL_NAMES } from "../ai.js";

export const profileScene = {
  draw(ctx) {
    bgDoodles(ctx, core.t);
    topBar(ctx, "Perfil", () => go("home"), (c) => {
      icon(c, "settings", W - 46, 22, 22, C.ink2, 2.2);
      c.fillStyle = "rgba(0,0,0,0)"; c.fillRect(W - 58, 8, 50, 50);
      ui.zone(W - 58, 8, 50, 50, () => { sfx.click(); go("settings", { from: "profile" }); }, { silent: true });
    });
    avatar(ctx, 70, 140, 38, store.nick, C.green);
    txt(ctx, store.nick || "Jogador", 124, 136, 27, C.ink, { font: F.d, weight: 700 });
    txt(ctx, "Nivel do bot: " + LEVEL_NAMES[(store.botLevel || 1) - 1], 124, 162, 13, C.ink2, { weight: 700 });
    // streak
    card(ctx, 20, 204, W - 40, 92);
    txt(ctx, "🔥", 46, 258, 34, C.orange);
    txt(ctx, (store.stats.streak || 0) + " dias seguidos", 94, 244, 21, C.ink, { font: F.d, weight: 700 });
    txt(ctx, "melhor: " + (store.stats.bestStreak || 0), 94, 270, 12, C.ink2, { weight: 700 });
    // stats
    sectionTitle(ctx, "Estatisticas", 336);
    const st = [["Vitorias", store.stats.wins, C.green], ["Derrotas", store.stats.losses, C.redD], ["Empates", store.stats.draws, C.ink2], ["Puzzles", store.stats.puzzles, C.purple]];
    st.forEach(([n, v, col], i) => {
      const x = 20 + (i % 2) * 348, y = 360 + Math.floor(i / 2) * 112;
      card(ctx, x, y, 332, 96);
      txt(ctx, String(v || 0), x + 22, y + 48, 32, col, { font: F.d, weight: 700 });
      txt(ctx, n, x + 22, y + 74, 12, C.ink2, { weight: 700 });
    });
    // conquistas
    sectionTitle(ctx, "Conquistas", 606);
    const ach = [
      ["Primeira vitoria", store.stats.wins >= 1, "sword"],
      ["10 puzzles", store.stats.puzzles >= 10, "puzzles"],
      ["Streak 7", store.stats.bestStreak >= 7, "clock"],
      ["Bot nivel 10", store.botLevel >= 10, "users"],
    ];
    ach.forEach(([n, on, ic], i) => {
      const y = 630 + i * 72;
      card(ctx, 20, y, W - 40, 60, { fill: on ? C.card : C.bg2 });
      ctx.fillStyle = on ? C.green + "33" : "rgba(255,255,255,.05)"; ctx.beginPath(); ctx.roundRect(34, y + 10, 40, 40, 10); ctx.fill();
      icon(ctx, ic, 45, y + 21, 18, on ? C.green : C.ink3, 2);
      txt(ctx, n, 88, y + 36, 15, on ? C.ink : C.ink3, { weight: 800 });
      txt(ctx, on ? "desbloqueada" : "bloqueada", W - 38, y + 36, 11, on ? C.greenD : C.ink3, { align: "right", weight: 700 });
    });
    hbtn(ctx, "AJUSTES", 20, 944, W - 40, 62, C.card2, () => { sfx.click(); go("settings"); }, { size: 17, ink: C.ink2 });
    catMascot(ctx, W - 90, 1070, .34, "happy");
    txt(ctx, "Mittens aprova seu progresso.", W - 150, 1100, 11, C.ink3, { align: "right", weight: 700 });
    bottomNav(ctx, "profile", (id) => { if (id === "learn") go("trainer"); else go(id); });
  },
};
