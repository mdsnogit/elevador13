import { W, H, C, F } from "../theme.js";
import { txt, panel, wrap } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { fromFen, makeMove, moveToUci } from "../engine.js";
import { PUZZLES } from "../puzzles.js";
import { makeBoardView } from "../boardview.js";
import { bgDoodles, topBar, hbtn, catMascot, bottomNav } from "../ui2.js";

export const puzzlesScene = {
  enter() { this.i = 0; this.msg = ""; this.ok = false; this.hint = false; this.load(); },
  load() {
    const p = PUZZLES[this.i];
    this.pos = fromFen(p.fen);
    this.board = makeBoardView({ onMove: (from, to, promo) => this.tryMove(from, to, promo) });
    Object.assign(this.board, { x: 60, y: 196, size: 600, theme: store.settings.board, coords: store.settings.coords, legalDots: store.settings.legal, flipped: this.pos.turn === "b" });
    this.board.setPosition(this.pos);
    this.msg = ""; this.ok = false; this.hint = false;
  },
  tryMove(from, to, promo) {
    if (this.ok) return;
    const p = PUZZLES[this.i];
    const uci = (from >= 0 ? "abcdefgh"[from % 8] + (8 - Math.floor(from / 8)) : "") + "abcdefgh"[to % 8] + (8 - Math.floor(to / 8)) + (promo || "");
    if (p.sol.includes(uci)) {
      const m = this.pos && this.board.legal.find((x) => x.from === from && x.to === to);
      this.pos = makeMove(this.pos, m || { from, to, promo, flag: "n" });
      this.board.setPosition(this.pos, { lastMove: { from, to } });
      this.ok = true; this.msg = "Isso! " + p.n + " resolvido.";
      if (!store.solvedPuzzles.includes(p.id)) store.solvedPuzzles.push(p.id);
      store.stats.puzzles++; store.write(); sfx.ok();
    } else {
      this.msg = "Quase. Mittens balancou a cabeca. Tente outra ideia.";
      this.board.selected = -1; this.board.legal = [];
      sfx.error();
    }
  },
  next() { this.i = (this.i + 1) % PUZZLES.length; this.load(); },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    topBar(ctx, "PUZZLES", () => go("home"));
    const p = PUZZLES[this.i];
    txt(ctx, "Puzzle " + (this.i + 1) + "/" + PUZZLES.length + "  •  " + p.theme, W / 2, 140, 16, C.orange, { align: "center", weight: 800 });
    this.board.draw(ctx);
    panel(ctx, 40, 820, W - 80, 150, { r: 18, fill: C.card, stroke: C.line, shadow: false });
    txt(ctx, p.n, 64, 858, 24, C.ink, { font: F.d, weight: 700 });
    wrap(ctx, this.msg || (this.hint ? p.hint : "Jogue o melhor lance. Mate o rei preto."), 64, 890, W - 320, 14, 20, this.ok ? C.greenD : this.msg ? C.redD : C.ink2, { weight: 700 });
    catMascot(ctx, W - 104, 900, 0.42, this.ok ? "happy" : this.msg ? "sad" : "happy");
    hbtn(ctx, "DICA", 60, 1000, 180, 64, C.gold, () => { this.hint = true; sfx.click(); }, { size: 17, ink: C.ink });
    hbtn(ctx, "REINICIAR", 260, 1000, 200, 64, C.bg2, () => { this.load(); sfx.click(); }, { size: 17, ink: C.ink2 });
    hbtn(ctx, "PROXIMO", W - 240, 1000, 180, 64, C.green, () => { this.next(); sfx.click(); }, { size: 17 });
    txt(ctx, "Resolvidos: " + (store.solvedPuzzles || []).length + "/" + PUZZLES.length, W / 2, 1110, 14, C.ink2, { align: "center", weight: 700 });
    bottomNav(ctx, "puzzles", (id) => { if (id === "learn") go("trainer"); else if (id === "profile") go("profile"); else go(id); });
  },
};
