import { W, H, C, F } from "../theme.js";
import { txt, panel, wrap, ui } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, topBar, hbtn, catMascot, bottomNav } from "../ui2.js";

const LESSONS = [
  { id: "pecas", n: "As pecas", text: "Peao anda 1 (ou 2 no inicio) e captura na diagonal. Cavalo pula em L. Bispo anda na diagonal. Torre reta. Dama tudo. Rei 1 casa.", tip: "O cavalo e a unica peca que pula por cima." },
  { id: "roque", n: "Roque", text: "Rei e torre se movem juntos, se ninguem saiu do lugar, se as casas entre eles estao vazias e se o rei nao esta em xeque nem passa por casa atacada.", tip: "Roque cedo: protege o rei e ativa a torre." },
  { id: "garfo", n: "Garfo", text: "Uma peca ataca duas ao mesmo tempo. Cavalo e o mestre do garfo: ele pula e pode atacar rei e dama juntos.", tip: "Procure garfo de cavalo em finais." },
  { id: "mate", n: "Mate do corredor", text: "Rei preso atras dos proprios peoes. Torre ou dama entra na ultima fileira e da mate. Muitas vezes vale sacrificar material para abrir a coluna.", tip: "Nao deixe a ultima fileira fraca." },
  { id: "tempo", n: "Tempo", text: "Cada lance vale tempo. Desenvolva pecas, coloque o rei em seguranca e so depois ataque. Lance de peca que nao desenvolve pode custar a iniciativa.", tip: "No inicio: centro, desenvolvimento, roque." },
];
const TIPS = [
  "Antes de mover, olhe o lance do oponente. Ele ameacou algo?",
  "Peca pendurada: sempre confira quem defende quem.",
  "No final, o rei vira peca ativa. Traga ele para o centro.",
  "Xeque nem sempre e bom. Pergunte: o que eu ganho?",
];

export const trainerScene = {
  enter() { this.open = null; this.t = 0; this.tip = TIPS[Math.floor(Math.random() * TIPS.length)]; },
  update(dt) { this.t += dt; },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    topBar(ctx, "Aprender", () => go("home"));
    const bob = Math.sin(this.t * 2) * 4;
    catMascot(ctx, 360, 200 + bob, 1.15, "happy");
    panel(ctx, 50, 330, W - 100, 118, { r: 22, fill: C.card, stroke: C.line, shadow: false });
    txt(ctx, "Mittens diz:", 74, 368, 16, C.orange, { weight: 800 });
    wrap(ctx, this.tip, 74, 396, W - 150, 15, 22, C.ink2, { weight: 700 });
    txt(ctx, "Aulas rapidas", 40, 486, 25, C.ink, { font: F.d, weight: 700 });
    LESSONS.forEach((l, i) => {
      const y = 510 + i * 106;
      panel(ctx, 40, y, W - 80, 90, { r: 18, fill: C.card, stroke: C.line, shadow: false });
      ctx.fillStyle = [C.greenSoft, "#FDE8C8", "#DCEFFF", "#F3DDFF", "#FFE4DE"][i % 5];
      ctx.beginPath(); ctx.arc(84, y + 45, 26, 0, 7); ctx.fill();
      txt(ctx, String(i + 1), 84, y + 55, 22, C.ink, { align: "center", font: F.d, weight: 700 });
      txt(ctx, l.n, 126, y + 38, 19, C.ink, { weight: 800 });
      txt(ctx, l.tip, 126, y + 63, 13, C.ink2, { weight: 700 });
      hbtn(ctx, "ABRIR", W - 170, y + 22, 116, 46, C.bg2, () => { this.open = l; sfx.click(); }, { size: 14, ink: C.ink2 });
    });
    hbtn(ctx, "TREINAR COM PUZZLES", 80, 1080, W - 160, 70, C.purple, () => { sfx.click(); go("puzzles"); }, { size: 20 });
    bottomNav(ctx, "learn", (id) => { if (id === "home" || id === "play" || id === "puzzles" || id === "profile") go(id); });
    if (this.open) {
      ui.zone(0, 0, W, H, () => {}, { silent: true });
      ctx.fillStyle = "rgba(20,16,12,.55)"; ctx.fillRect(0, 0, W, H);
      panel(ctx, 48, 380, W - 96, 420, { r: 24, fill: C.card, stroke: C.line });
      txt(ctx, this.open.n, 80, 438, 30, C.ink, { font: F.d, weight: 700 });
      wrap(ctx, this.open.text, 80, 482, W - 160, 16, 25, C.ink2, { weight: 700 });
      hbtn(ctx, "ENTENDI", 180, 690, 360, 64, C.green, () => { this.open = null; sfx.click(); }, { size: 20 });
    }
  },
};
