// Partida: presencial, contra bot e online. Inclui premove (lance na vez do oponente).
import { W, H, C, F } from "../theme.js";
import { txt, panel, wrap, ui } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { initialPos, makeMove, legalMoves, san, gameStatus, uciToMove, moveToUci, other, sqName } from "../engine.js";
import { chooseMove, bestHint, LEVEL_NAMES } from "../ai.js";
import { makeBoardView } from "../boardview.js";
import { bgDoodles, hbtn, catMascot, formatClock, icon, card } from "../ui2.js";
import { NET, closeRoom } from "../share.js";

const BX = 48, BY = 166, BS = 624;

function parseTc(s) {
  if (!s || s === "sem tempo") return { base: 0, inc: 0 };
  const [m, i] = String(s).split("+");
  return { base: Math.max(30, Number(m) * 60 || 600), inc: Number(i) || 0 };
}

export const gameScene = {
  enter(p = {}) {
    this.mode = p.mode || "bot";
    this.playerColor = p.color === "b" ? "b" : "w";
    this.level = p.level || store.botLevel || 5;
    this.tcText = p.tc || store.timeControl || "10+0";
    const tc = parseTc(this.tcText);
    this.clocks = { w: tc.base, b: tc.base };
    this.inc = tc.inc;
    this.clockOn = tc.base > 0;
    this.pos = initialPos();
    this.moves = [];
    this.premove = null;
    this.over = null;
    this.confirmExit = false;
    this.paused = false;
    this.drawOffer = false;
    this.opponentLeft = false;
    this.thinking = false;
    this.hint = null;
    this.coach = "";
    this.coachT = 0;
    this.roomCode = p.roomCode || "";
    this.opponent = p.opponent || (this.mode === "bot" ? "Bot " + this.level : this.mode === "local" ? "Jogador 2" : "Oponente");
    this.board = makeBoardView({
      onMove: (from, to, promo) => this.onBoardMove(from, to, promo),
      onPremove: (pm) => { this.premove = pm; this.coachMsg(pm ? "Premove armado. Se for legal, sai sozinho." : "Premove cancelado."); },
    });
    Object.assign(this.board, {
      x: BX, y: BY, size: BS, theme: store.settings.board, coords: store.settings.coords,
      legalDots: store.settings.legal, autoQueen: store.settings.autoQueen,
      flipped: (this.playerColor === "b") !== !!store.settings.flip,
      premoveColor: this.mode === "local" ? "" : this.playerColor,
    });
    this.board.setPosition(this.pos);
    if (this.mode === "online") this.bindOnline();
    this.coachMsg(this.mode === "local" ? "Brancas comecam. O tabuleiro vira a cada lance." : this.playerColor === this.pos.turn ? "Sua vez. Mittens observa." : "O oponente pensa. Voce pode armar um premove.");
    if (this.mode === "bot" && this.pos.turn !== this.playerColor) this.scheduleBot();
  },
  leave() {
    clearTimeout(this._botTimer);
    if (this.mode === "online") { try { NET.onData = null; NET.onClose = null; NET.destroy(); closeRoom(this.roomCode); } catch (e) {} }
  },
  bindOnline() {
    NET.onData = (d) => this.onNet(d);
    NET.onClose = () => { this.opponentLeft = true; this.confirmExit = false; };
    NET.onError = (m) => this.coachMsg(m);
  },
  onNet(d) {
    if (!d) return;
    if (d.t === "move") {
      if (this.over || !this.pos || this.pos.turn === this.playerColor) return;
      if (d.clocks) this.clocks = { w: Number(d.clocks.w) || 0, b: Number(d.clocks.b) || 0 };
      const m = uciToMove(this.pos, d.uci);
      if (m) this.applyMove(m, { net: true, noInc: true });
    } else if (d.t === "resign") this.finish(this.playerColor, "o oponente desistiu");
    else if (d.t === "result") this.finish(d.winner || null, d.reason || "resultado", { fromNet: true });
    else if (d.t === "drawOffer") { this.drawOffer = true; this.coachMsg("O oponente ofereceu empate."); }
    else if (d.t === "drawAccept") this.finish(null, "empate acordado");
    else if (d.t === "drawDecline") { this.drawOffer = false; this.coachMsg("Empate recusado."); }
    else if (d.t === "chat") this.coachMsg((d.nick || "Oponente") + ": " + String(d.text || "").slice(0, 80));
    else if (d.t === "ping") this.coachMsg("Ping do oponente: " + (d.label || "?"));
  },
  sendNet(o) { if (this.mode === "online") NET.send(o); },
  coachMsg(s) { this.coach = s; this.coachT = 5; },
  onBoardMove(from, to, promo) {
    if (this.over) return;
    if (this.mode !== "local" && this.pos.turn !== this.playerColor) return;
    const m = legalMoves(this.pos).find((x) => x.from === from && x.to === to && (!promo || x.promo === promo));
    if (!m) return;
    this.premove = null;
    this.applyMove(m);
  },
  applyMove(m, opts = {}) {
    if (!m || this.over) return;
    const mover = this.pos.turn;
    const s = san(this.pos, m);
    this.pos = makeMove(this.pos, m);
    this.moves.push({ san: s, color: mover, uci: moveToUci(m) });
    this.board.premove = null;
    this.board.setPosition(this.pos, { lastMove: { from: m.from, to: m.to } });
    this.hint = null;
    if (this.clockOn && !opts.noInc && this.inc) this.clocks[mover] = Math.max(0, this.clocks[mover] + this.inc);
    if (opts.net !== true && this.mode === "online") this.sendNet({ t: "move", uci: moveToUci(m), clocks: { ...this.clocks } });
    if (this.mode === "local") this.board.flipped = this.pos.turn === "b";
    const st = gameStatus(this.pos);
    if (st.over) {
      if (st.result === "checkmate") this.finish(st.winner, "xeque-mate");
      else this.finish(null, st.reason || "empate");
      return;
    }
    if (st.check) this.coachMsg("Xeque! " + (this.pos.turn === this.playerColor || this.mode === "local" ? "Defenda o rei." : "Boa."));
    if (!opts.fromPremove) this.tryPremove();
    if (this.mode === "bot" && this.pos.turn !== this.playerColor) this.scheduleBot();
  },
  tryPremove() {
    if (!this.premove || this.over) return;
    if (this.mode === "local") { this.premove = null; return; }
    if (this.pos.turn !== this.playerColor) return;
    const pm = this.premove;
    const m = uciToMove(this.pos, sqName(pm.from) + sqName(pm.to) + (pm.promo || ""));
    this.premove = null; this.board.premove = null;
    if (m) { this.coachMsg("Premove encaixou!"); this.applyMove(m, { fromPremove: true }); }
    else this.coachMsg("Premove cancelado: nao era legal.");
  },
  scheduleBot() {
    if (this.over || this.mode !== "bot") return;
    this.thinking = true;
    clearTimeout(this._botTimer);
    this._botTimer = setTimeout(() => this.botNow(), 260);
  },
  botNow() {
    this.thinking = false;
    if (this.over || this.mode !== "bot" || this.pos.turn === this.playerColor) return;
    const m = chooseMove(this.pos, this.level);
    if (m) this.applyMove(m, { fromBot: true });
  },
  finish(winner, reason, opts = {}) {
    if (this.over) return;
    this.over = { winner, reason: reason || "fim" };
    this.clockOn = false; clearTimeout(this._botTimer); this.thinking = false;
    this.board.interactive = false;
    if (this.mode === "online" && !opts.fromNet) this.sendNet({ t: "result", winner: winner || null, reason: this.over.reason });
    if (this.mode === "local") { store.stats.games++; store.write(); }
    else store.result(winner ? (winner === this.playerColor ? "win" : "loss") : "draw");
    if (winner && winner !== this.playerColor && this.mode !== "local") sfx.error(); else sfx.ok();
  },
  resign() {
    if (this.over) return;
    if (this.mode === "online") { this.sendNet({ t: "resign" }); this.finish(other(this.playerColor), "voce desistiu"); }
    else if (this.mode === "local") this.finish(other(this.pos.turn), "desistencia");
    else this.finish(other(this.playerColor), "voce desistiu");
  },
  offerDraw() {
    if (this.over) return;
    if (this.mode === "online") { this.sendNet({ t: "drawOffer" }); this.coachMsg("Oferta de empate enviada."); return; }
    if (this.mode === "local") { this.finish(null, "empate acordado"); return; }
    // bot aceita se a posicao estiver equilibrada
    const st = gameStatus(this.pos);
    if (st.over) return;
    const diff = Math.abs(this.clocks.w - this.clocks.b);
    if (diff < 30 && Math.random() < 0.5) this.finish(null, "Mittens aceitou o empate");
    else this.coachMsg("Mittens recusou. Ele quer jogar.");
  },
  hintMove() {
    if (this.over) return;
    const m = bestHint(this.pos);
    if (!m) return;
    this.hint = m;
    this.coachMsg("Dica: tente " + san(this.pos, m) + ". Depois confere se da xeque.");
    sfx.ding();
  },
  modalDown(x, y) {
    const hit = (rx, ry, rw, rh) => x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
    if (this.over) {
      if (hit(120, 580, 220, 66) && this.mode !== "online") {
        sfx.click();
        go("game", { mode: this.mode, level: this.level, color: this.playerColor, tc: this.tcText });
      } else if (hit(380, 580, 220, 66)) { sfx.click(); go("home"); }
    } else if (this.drawOffer) {
      if (hit(120, 580, 220, 66)) { this.sendNet({ t: "drawAccept" }); this.drawOffer = false; this.finish(null, "empate acordado"); }
      else if (hit(380, 580, 220, 66)) { this.sendNet({ t: "drawDecline" }); this.drawOffer = false; }
    } else if (this.opponentLeft) {
      if (hit(200, 580, 320, 66)) go("home");
    } else if (this.confirmExit) {
      if (hit(120, 580, 220, 66)) this.confirmExit = false;
      else if (hit(380, 580, 220, 66)) go("home");
    }
  },
  down(x, y, id) {
    if (this.over || this.opponentLeft || this.confirmExit || this.drawOffer) { this.modalDown(x, y); return; }
    this.board.down(x, y);
  },
  move(x, y, id) {
    if (this.over || this.opponentLeft || this.confirmExit || this.drawOffer) return;
    this.board.move(x, y);
  },
  up(x, y, id) {
    if (this.over || this.opponentLeft || this.confirmExit || this.drawOffer) return;
    this.board.up(x, y);
  },
  update(dt) {
    if (!this.over && !this.paused && this.clockOn) {
      const t = this.pos.turn;
      this.clocks[t] -= dt;
      if (this.clocks[t] <= 0) {
        this.clocks[t] = 0;
        if (this.mode === "local") this.finish(other(t), "tempo esgotado");
        else this.finish(t === this.playerColor ? other(this.playerColor) : this.playerColor, "tempo esgotado");
      }
    }
    if (this.coachT > 0) this.coachT -= dt;
  },
  drawClock(ctx, x, y, w, h, color, active) {
    panel(ctx, x, y, w, h, { r: 14, fill: active ? C.greenSoft : C.card, stroke: active ? C.green : C.line, shadow: false, lw: active ? 3 : 2 });
    txt(ctx, this.clockOn ? formatClock(this.clocks[color]) : "∞", x + w / 2, y + h / 2 + 10, 24, active ? C.greenD : C.ink, { align: "center", font: F.d, weight: 700 });
  },
  drawPlayerCard(ctx, y, color, name) {
    const active = !this.over && this.pos.turn === color;
    panel(ctx, 40, y, W - 80, 66, { r: 16, fill: C.card, stroke: active ? C.green : C.line, shadow: false, lw: active ? 3 : 2 });
    ctx.fillStyle = color === "w" ? "#F3EBDD" : "#3A3630"; ctx.beginPath(); ctx.arc(78, y + 33, 22, 0, 7); ctx.fill();
    txt(ctx, color === "w" ? "♙" : "♟", 78, y + 41, 24, color === "w" ? C.ink : C.white, { align: "center", weight: 800 });
    txt(ctx, name, 112, y + 31, 18, C.ink, { weight: 800 });
    txt(ctx, active ? "sua vez" : "aguardando", 112, y + 52, 12, active ? C.greenD : C.ink3, { weight: 700 });
    this.drawClock(ctx, W - 190, y + 10, 130, 46, color, active);
  },
  drawMoves(ctx) {
    panel(ctx, 40, 880, W - 80, 168, { r: 16, fill: C.card, stroke: C.line, shadow: false });
    txt(ctx, "Lances", 60, 910, 16, C.ink, { weight: 800 });
    if (this.premove) txt(ctx, "premove: " + sqName(this.premove.from) + "→" + sqName(this.premove.to), W - 60, 910, 12, C.purpleD, { align: "right", weight: 800 });
    const rows = Math.ceil(this.moves.length / 2), start = Math.max(0, rows - 4);
    for (let i = start; i < rows; i++) {
      const y = 940 + (i - start) * 22;
      const wi = i * 2, bi = i * 2 + 1;
      txt(ctx, (i + 1) + ".", 62, y, 13, C.ink3, { weight: 700 });
      if (this.moves[wi]) txt(ctx, this.moves[wi].san, 100, y, 14, C.ink, { weight: 800 });
      if (this.moves[bi]) txt(ctx, this.moves[bi].san, 250, y, 14, C.ink, { weight: 800 });
    }
    if (!this.moves.length) txt(ctx, "Nenhum lance ainda. Brancas comecam.", 60, 940, 14, C.ink2, { weight: 700 });
    if (this.coach) txt(ctx, this.coach, 60, 1026, 12, this.coachT > 0 ? C.orangeD : C.ink3, { weight: 800 });
  },
  drawArrow(ctx) {
    if (!this.hint) return;
    const a = this.board.squareRect(this.hint.from), b = this.board.squareRect(this.hint.to);
    const x1 = a.x + a.s / 2, y1 = a.y + a.s / 2, x2 = b.x + b.s / 2, y2 = b.y + b.s / 2;
    ctx.save(); ctx.strokeStyle = "rgba(206,130,255,.9)"; ctx.fillStyle = "rgba(206,130,255,.9)"; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1), L = 22;
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(ang - 0.5) * L, y2 - Math.sin(ang - 0.5) * L); ctx.lineTo(x2 - Math.cos(ang + 0.5) * L, y2 - Math.sin(ang + 0.5) * L); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  drawOver(ctx) {
    if (!this.over && !this.opponentLeft && !this.confirmExit && !this.drawOffer) return;
    ui.zone(0, 0, W, H, () => {}, { silent: true });
    ctx.fillStyle = "rgba(20,16,12,.55)"; ctx.fillRect(0, 0, W, H);
    panel(ctx, 70, 400, W - 140, 370, { r: 24, fill: C.card, stroke: C.line });
    if (this.over) {
      const win = this.over.winner;
      const t = !win ? "EMPATE" : this.mode === "local" ? (win === "w" ? "BRANCAS VENCEM" : "PRETAS VENCEM") : win === this.playerColor ? "VITORIA!" : "DERROTA";
      txt(ctx, t, W / 2, 478, 36, win && win !== this.playerColor && this.mode !== "local" ? C.redD : C.greenD, { align: "center", font: F.d, weight: 700 });
      txt(ctx, this.over.reason, W / 2, 520, 16, C.ink2, { align: "center", weight: 700 });
      hbtn(ctx, "REVANCHE", 120, 580, 220, 66, C.green, () => {}, { size: 18, disabled: this.mode === "online" });
      hbtn(ctx, "SAIR", 380, 580, 220, 66, C.bg2, () => {}, { size: 18, ink: C.ink2 });
    } else if (this.drawOffer) {
      txt(ctx, "Empate?", W / 2, 480, 32, C.ink, { align: "center", font: F.d, weight: 700 });
      txt(ctx, "O oponente ofereceu empate.", W / 2, 518, 15, C.ink2, { align: "center", weight: 700 });
      hbtn(ctx, "ACEITAR", 120, 580, 220, 66, C.green, () => {}, { size: 18 });
      hbtn(ctx, "RECUSAR", 380, 580, 220, 66, C.bg2, () => {}, { size: 18, ink: C.ink2 });
    } else if (this.opponentLeft) {
      txt(ctx, "Oponente saiu", W / 2, 480, 30, C.ink, { align: "center", font: F.d, weight: 700 });
      txt(ctx, "A conexao caiu ou ele fechou o app.", W / 2, 518, 15, C.ink2, { align: "center", weight: 700 });
      hbtn(ctx, "VOLTAR AO MENU", 200, 580, 320, 66, C.green, () => {}, { size: 18 });
    } else if (this.confirmExit) {
      txt(ctx, "Sair da partida?", W / 2, 480, 30, C.ink, { align: "center", font: F.d, weight: 700 });
      hbtn(ctx, "CONTINUAR", 120, 580, 220, 66, C.green, () => {}, { size: 18 });
      hbtn(ctx, "SAIR", 380, 580, 220, 66, C.red, () => {}, { size: 18 });
    }
  },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    hbtn(ctx, "<", 20, 12, 56, 44, C.card, () => { if (this.over || this.opponentLeft) go("home"); else this.confirmExit = true; }, { size: 26, ink: C.ink2, stroke: C.line, r: 14 });
    txt(ctx, this.mode === "local" ? "PRESENCIAL" : this.mode === "bot" ? "VS BOT " + this.level : "ONLINE " + (this.roomCode || ""), W / 2, 44, 20, C.ink, { align: "center", font: F.d, weight: 700 });
    txt(ctx, this.tcText, W - 26, 44, 13, C.ink3, { align: "right", weight: 700 });
    const oppColor = other(this.playerColor);
    this.drawPlayerCard(ctx, 74, this.mode === "local" ? other(this.pos.turn) : oppColor, this.mode === "local" ? (other(this.pos.turn) === "w" ? "Brancas" : "Pretas") : this.opponent);
    this.board.draw(ctx);
    this.drawArrow(ctx);
    this.drawPlayerCard(ctx, 800, this.mode === "local" ? this.pos.turn : this.playerColor, this.mode === "local" ? (this.pos.turn === "w" ? "Brancas" : "Pretas") : (store.nick || "Voce"));
    this.drawMoves(ctx);
    const acts = [
      ["bulb", "Dica", C.gold, () => this.hintMove()],
      ["handshake", "Empate", C.ink2, () => this.offerDraw()],
      ["flag", "Desistir", C.redD, () => this.resign()],
      ["flip", "Virar", C.blueD, () => { this.board.flipped = !this.board.flipped; sfx.click(); }],
    ];
    acts.forEach(([ic, label, col, fn], i) => {
      const x = 20 + i * 172;
      card(ctx, x, 1064, 164, 64, { fill: C.card });
      icon(ctx, ic, x + 18, 1084, 24, col, 2.1);
      txt(ctx, label, x + 50, 1098, 13, C.ink2, { weight: 800 });
      ui.zone(x, 1064, 164, 64, fn, { silent: true });
    });
    if (this.thinking) txt(ctx, "Mittens pensando...", W / 2, 1158, 14, C.orangeD, { align: "center", weight: 800 });
    else if (!this.over && this.mode !== "local" && this.pos.turn !== this.playerColor) txt(ctx, "Vez do oponente  •  toque para armar premove", W / 2, 1158, 13, C.purpleD, { align: "center", weight: 800 });
    else txt(ctx, this.pos.turn === "w" ? "Vez das brancas" : "Vez das pretas", W / 2, 1158, 13, C.ink2, { align: "center", weight: 700 });
    txt(ctx, LEVEL_NAMES[(this.level || 1) - 1] + "  •  " + this.tcText, 20, 1220, 11, C.ink3, { weight: 700 });
    txt(ctx, this.premove ? "PREMOVE ARMADO" : "Mittens Chess v1", W - 20, 1220, 11, this.premove ? C.purpleD : C.ink3, { align: "right", weight: 700 });
    this.drawOver(ctx);
  },
};
