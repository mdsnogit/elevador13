import { W, H, C, F } from "../theme.js";
import { txt } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, catMascot, hbtn } from "../ui2.js";

export const homeScene = {
  enter() { this.t = 0; },
  update(dt) { this.t += dt; },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    // perfil
    ctx.fillStyle = C.card; ctx.beginPath(); ctx.roundRect(24, 26, 300, 58, 29); ctx.fill();
    ctx.fillStyle = C.greenSoft; ctx.beginPath(); ctx.arc(56, 55, 20, 0, 7); ctx.fill();
    txt(ctx, (store.nick || "Jogador").slice(0, 14), 86, 62, 18, C.ink, { weight: 800 });
    ctx.fillStyle = C.card; ctx.beginPath(); ctx.roundRect(W - 210, 26, 186, 58, 29); ctx.fill();
    txt(ctx, "🔥 " + (store.stats.streak || 0), W - 186, 62, 18, C.orange, { weight: 800 });
    txt(ctx, "dias", W - 128, 62, 14, C.ink2, { weight: 700 });

    const bob = Math.sin(this.t * 2.2) * 5;
    catMascot(ctx, W / 2, 250 + bob, 1.45, "happy");
    txt(ctx, "MITTENS", W / 2, 410, 58, C.ink, { align: "center", font: F.d, weight: 700 });
    txt(ctx, "CHESS", W / 2, 462, 40, C.green, { align: "center", font: F.d, weight: 700 });
    txt(ctx, "jogue, aprenda e leve xeque-mate com estilo", W / 2, 496, 15, C.ink2, { align: "center", weight: 700 });

    const B = [
      ["JOGAR", C.green, () => go("play")],
      ["ONLINE", C.blue, () => go("online")],
      ["MITTENS", C.orange, () => go("trainer")],
      ["PUZZLES", C.purple, () => go("puzzles")],
      ["AJUSTES", C.card, () => go("settings"), C.ink2],
    ];
    B.forEach(([label, fill, fn, ink], i) => {
      hbtn(ctx, label, 80, 548 + i * 106, 560, 86, fill, () => { sfx.click(); fn(); }, { size: 24, ink });
    });
    txt(ctx, "v1 • feito no celular", W / 2, H - 24, 12, C.ink3, { align: "center", weight: 700 });
  },
};
