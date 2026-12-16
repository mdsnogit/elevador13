// Tabuleiro interativo em canvas: toque, arrasto, promocao e premove.
import { drawPiece } from "./pieces.js";
import { legalMoves, pseudoMoves, colorOf, sqName, PROMOS, inCheck, kingSquare } from "./engine.js";
import { BOARDS } from "./theme.js";

export function makeBoardView(opts = {}) {
  return {
    pos: null, x: 0, y: 0, size: 560, flipped: false, theme: "verde",
    selected: -1, legal: [], lastMove: null, premove: null, premoveColor: "",
    pendingPromo: null, drag: null, autoQueen: false, coords: true, legalDots: true, interactive: true,
    onMove: opts.onMove || (() => {}), onSelect: opts.onSelect || (() => {}), onPremove: opts.onPremove || (() => {}),

    setPosition(pos, o = {}) {
      this.pos = pos;
      if (o.flipped != null) this.flipped = !!o.flipped;
      if (o.lastMove !== undefined) this.lastMove = o.lastMove;
      if (this.selected >= 0 && !this.pos.b[this.selected]) this.selected = -1;
      this.legal = [];
    },
    colorAt(sq) { return this.pos && colorOf(this.pos.b[sq]); },
    squareFromPoint(px, py) {
      if (px < this.x || py < this.y || px >= this.x + this.size || py >= this.y + this.size) return -1;
      let c = Math.floor((px - this.x) / (this.size / 8)), r = Math.floor((py - this.y) / (this.size / 8));
      if (this.flipped) { c = 7 - c; r = 7 - r; }
      return r * 8 + c;
    },
    squareRect(sq) {
      let r = Math.floor(sq / 8), c = sq % 8;
      if (this.flipped) { r = 7 - r; c = 7 - c; }
      const s = this.size / 8;
      return { x: this.x + c * s, y: this.y + r * s, s };
    },
    premoveActive() { return !!(this.premoveColor && this.pos && this.pos.turn !== this.premoveColor); },
    myTurn() { return !this.premoveActive(); },
    select(sq) {
      const pos = this.pos; if (!pos) return;
      const color = this.premoveActive() ? this.premoveColor : pos.turn;
      if (this.colorAt(sq) !== color) { this.selected = -1; this.legal = []; return; }
      this.selected = sq;
      if (this.premoveActive()) {
        this.legal = pseudoMoves({ ...pos, turn: color }, color).filter((m) => m.from === sq && !(pos.b[m.to] && colorOf(pos.b[m.to]) === color) && (pos.b[m.to] || "").toLowerCase() !== "k");
      } else this.legal = legalMoves(pos).filter((m) => m.from === sq);
      this.onSelect(sq, this.legal);
    },
    tryMove(to) {
      const m = this.legal.find((x) => x.to === to);
      if (!m) { this.selected = -1; this.legal = []; this.premove = null; return false; }
      if (this.premoveActive()) {
        this.premove = { from: m.from, to: m.to, promo: m.promo || null };
        this.onPremove(this.premove);
        this.selected = -1; this.legal = [];
        return true;
      }
      const p = this.pos.b[m.from];
      if (p && p.toLowerCase() === "p" && (to < 8 || to >= 56)) {
        if (this.autoQueen) { this.onMove(m.from, to, "q"); this.selected = -1; this.legal = []; return true; }
        this.pendingPromo = { from: m.from, to: to, color: colorOf(p) };
        this.selected = -1; this.legal = [];
        return true;
      }
      this.onMove(m.from, to, null);
      this.selected = -1; this.legal = [];
      return true;
    },
    down(px, py) {
      if (!this.interactive || !this.pos) return;
      if (this.pendingPromo) {
        const size = this.size / 8, x0 = this.x + this.size / 2 - size * 2, y0 = this.y + this.size / 2 - size / 2;
        if (py >= y0 && py <= y0 + size) {
          const i = Math.floor((px - x0) / size);
          if (i >= 0 && i < 4) { const pr = PROMOS[i]; this.onMove(this.pendingPromo.from, this.pendingPromo.to, pr); this.pendingPromo = null; }
        }
        return;
      }
      const sq = this.squareFromPoint(px, py); if (sq < 0) return;
      if (this.selected >= 0) {
        if (sq === this.selected) { this.selected = -1; this.legal = []; return; }
        if (this.tryMove(sq)) return;
      }
      if (this.colorAt(sq)) { this.select(sq); this.drag = { sq, x: px, y: py }; }
    },
    move(px, py) { if (this.drag) { this.drag.x = px; this.drag.y = py; } },
    up(px, py) {
      if (!this.drag) return;
      const sq = this.squareFromPoint(px, py);
      const d = this.drag; this.drag = null;
      if (sq >= 0 && sq !== d.sq) this.tryMove(sq);
    },
    clearPremove() { this.premove = null; this.onPremove(null); },

    draw(ctx) {
      if (!this.pos) return;
      const theme = BOARDS.find((b) => b.id === this.theme) || BOARDS[0];
      const s = this.size / 8;
      ctx.save();
      ctx.shadowColor = "rgba(40,30,20,.25)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6;
      ctx.fillStyle = theme.light; ctx.fillRect(this.x, this.y, this.size, this.size);
      ctx.shadowColor = "transparent";
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 0) continue;
        ctx.fillStyle = theme.dark; ctx.fillRect(this.x + c * s, this.y + r * s, s + 0.5, s + 0.5);
      }
      const rect = (sq) => this.squareRect(sq);
      if (this.lastMove) for (const sq of [this.lastMove.from, this.lastMove.to]) {
        const q = rect(sq); ctx.fillStyle = "rgba(255,214,0,.38)"; ctx.fillRect(q.x, q.y, q.s, q.s);
      }
      if (this.premove) for (const sq of [this.premove.from, this.premove.to]) {
        const q = rect(sq); ctx.fillStyle = "rgba(206,130,255,.42)"; ctx.fillRect(q.x, q.y, q.s, q.s);
      }
      if (this.selected >= 0) { const q = rect(this.selected); ctx.fillStyle = "rgba(88,204,2,.42)"; ctx.fillRect(q.x, q.y, q.s, q.s); }
      if (inCheck(this.pos)) {
        const k = kingSquare(this.pos, this.pos.turn); if (k >= 0) {
          const q = rect(k), g = ctx.createRadialGradient(q.x + q.s / 2, q.y + q.s / 2, 2, q.x + q.s / 2, q.y + q.s / 2, q.s * 0.55);
          g.addColorStop(0, "rgba(234,43,43,.75)"); g.addColorStop(1, "rgba(234,43,43,0)");
          ctx.fillStyle = g; ctx.fillRect(q.x, q.y, q.s, q.s);
        }
      }
      if (this.legalDots) for (const m of this.legal) {
        const q = rect(m.to);
        if (this.pos.b[m.to] || m.flag === "e") { ctx.strokeStyle = "rgba(30,30,30,.32)"; ctx.lineWidth = q.s * 0.08; ctx.beginPath(); ctx.arc(q.x + q.s / 2, q.y + q.s / 2, q.s * 0.43, 0, 7); ctx.stroke(); }
        else { ctx.fillStyle = "rgba(30,30,30,.20)"; ctx.beginPath(); ctx.arc(q.x + q.s / 2, q.y + q.s / 2, q.s * 0.15, 0, 7); ctx.fill(); }
      }
      for (let sq = 0; sq < 64; sq++) {
        const p = this.pos.b[sq]; if (!p) continue;
        if (this.drag && this.drag.sq === sq) continue;
        const q = rect(sq); drawPiece(ctx, p, q.x, q.y, q.s);
      }
      if (this.drag) {
        const p = this.pos.b[this.drag.sq];
        if (p) drawPiece(ctx, p, this.drag.x - s / 2, this.drag.y - s / 2, s * 1.08);
      }
      if (this.coords) {
        ctx.fillStyle = "rgba(30,30,30,.55)"; ctx.font = "700 " + Math.max(9, s * 0.16) + "px Nunito, sans-serif";
        for (let i = 0; i < 8; i++) {
          const c = this.flipped ? 7 - i : i, r = this.flipped ? i : 7 - i;
          ctx.textAlign = "left"; ctx.textBaseline = "bottom";
          ctx.fillText("abcdefgh"[c], this.x + i * s + 3, this.y + this.size - 3);
          ctx.textAlign = "left"; ctx.textBaseline = "top";
          ctx.fillText(String(r + 1), this.x + 3, this.y + i * s + 2);
        }
      }
      if (this.pendingPromo) {
        const cw = s, x0 = this.x + this.size / 2 - cw * 2, y0 = this.y + this.size / 2 - cw / 2;
        ctx.fillStyle = "rgba(20,16,12,.82)"; ctx.fillRect(this.x, this.y, this.size, this.size);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = "#FFFDF8"; ctx.fillRect(x0 + i * cw + 3, y0 + 3, cw - 6, cw - 6);
          drawPiece(ctx, (this.pendingPromo.color === "w" ? "Q" : "q").replace("Q", PROMOS[i].toUpperCase()).replace("q", PROMOS[i]), x0 + i * cw, y0, cw);
        }
      }
      ctx.restore();
    },
  };
}
