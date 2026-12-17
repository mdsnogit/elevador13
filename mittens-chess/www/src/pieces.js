// Pecas vetoriais desenhadas no canvas (sem imagens externas).
const OUT_W = "#3A322A", OUT_B = "#E9E2D6";

function shape(ctx, fill, stroke, lw, fn) {
  ctx.beginPath(); fn(); ctx.fillStyle = fill; ctx.fill();
  if (lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}
function base(ctx, fill, stroke, lw, y = 82, w = 34) {
  shape(ctx, fill, stroke, lw, () => ctx.roundRect(-w / 2, y, w, 9, 4));
}
function leg(ctx, fill, stroke, lw, x, y, w, h) { shape(ctx, fill, stroke, lw, () => ctx.roundRect(x, y, w, h, 3)); }

function pawn(ctx, fill, stroke) {
  base(ctx, fill, stroke, 2.6, 80, 30);
  shape(ctx, fill, stroke, 2.6, () => ctx.roundRect(-9, 56, 18, 24, 7));
  shape(ctx, fill, stroke, 2.6, () => ctx.arc(0, 45, 12, 0, 7));
}
function rook(ctx, fill, stroke) {
  base(ctx, fill, stroke, 2.6, 80, 36);
  shape(ctx, fill, stroke, 2.6, () => ctx.roundRect(-11, 52, 22, 30, 4));
  shape(ctx, fill, stroke, 2.6, () => ctx.roundRect(-15, 30, 30, 25, 3));
  for (const x of [-15, -5, 5]) shape(ctx, fill, stroke, 2.2, () => ctx.rect(x, 23, 8, 12));
}
function knight(ctx, fill, stroke) {
  base(ctx, fill, stroke, 2.6, 80, 34);
  shape(ctx, fill, stroke, 2.6, () => {
    ctx.moveTo(-10, 78); ctx.lineTo(-10, 58);
    ctx.quadraticCurveTo(-14, 44, -4, 34);
    ctx.quadraticCurveTo(2, 26, 4, 14);
    ctx.lineTo(10, 22); ctx.quadraticCurveTo(22, 26, 20, 40);
    ctx.quadraticCurveTo(20, 52, 12, 58);
    ctx.quadraticCurveTo(6, 64, 13, 78);
    ctx.closePath();
  });
  shape(ctx, fill, stroke, 2.2, () => { ctx.moveTo(3, 20); ctx.lineTo(-2, 30); ctx.lineTo(7, 27); ctx.closePath(); });
  ctx.beginPath(); ctx.arc(11, 38, 2.1, 0, 7); ctx.fillStyle = stroke; ctx.fill();
}
function bishop(ctx, fill, stroke) {
  base(ctx, fill, stroke, 2.6, 80, 32);
  shape(ctx, fill, stroke, 2.6, () => ctx.roundRect(-9, 58, 18, 24, 7));
  shape(ctx, fill, stroke, 2.6, () => {
    ctx.moveTo(0, 12); ctx.quadraticCurveTo(15, 30, 10, 50);
    ctx.quadraticCurveTo(6, 62, -6, 62); ctx.quadraticCurveTo(-16, 46, -10, 32);
    ctx.quadraticCurveTo(-7, 20, 0, 12); ctx.closePath();
  });
  shape(ctx, fill, stroke, 2.2, () => ctx.arc(0, 10, 5, 0, 7));
  ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, 44); ctx.moveTo(-6, 36); ctx.lineTo(6, 36); ctx.strokeStyle = stroke; ctx.lineWidth = 2.2; ctx.stroke();
}
function queen(ctx, fill, stroke) {
  base(ctx, fill, stroke, 2.6, 80, 36);
  shape(ctx, fill, stroke, 2.6, () => ctx.roundRect(-11, 54, 22, 28, 6));
  shape(ctx, fill, stroke, 2.6, () => {
    ctx.moveTo(-17, 56); ctx.lineTo(-20, 28); ctx.lineTo(-10, 38); ctx.lineTo(-4, 20);
    ctx.lineTo(4, 38); ctx.lineTo(14, 20); ctx.lineTo(18, 38); ctx.lineTo(20, 28);
    ctx.lineTo(17, 56); ctx.closePath();
  });
  for (const [x, y] of [[-20, 25], [-6, 17], [8, 17], [20, 25]]) shape(ctx, fill, stroke, 2, () => ctx.arc(x, y, 4, 0, 7));
}
function king(ctx, fill, stroke) {
  base(ctx, fill, stroke, 2.6, 80, 36);
  shape(ctx, fill, stroke, 2.6, () => ctx.roundRect(-11, 54, 22, 28, 6));
  shape(ctx, fill, stroke, 2.6, () => {
    ctx.moveTo(-15, 56); ctx.quadraticCurveTo(-18, 34, -12, 30); ctx.lineTo(12, 30);
    ctx.quadraticCurveTo(18, 34, 15, 56); ctx.closePath();
  });
  shape(ctx, fill, stroke, 2.2, () => ctx.rect(-3, 10, 6, 20));
  shape(ctx, fill, stroke, 2.2, () => ctx.rect(-10, 16, 20, 6));
}
const DRAW = { p: pawn, n: knight, b: bishop, r: rook, q: queen, k: king };

export function drawPiece(ctx, piece, x, y, size) {
  if (!piece) return;
  const type = piece.toLowerCase(), white = piece === piece.toUpperCase();
  const stroke = white ? OUT_W : OUT_B;
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2 - size * 0.02);
  const k = size / 100;
  ctx.scale(k, k);
  ctx.translate(0, -46);
  const grad = ctx.createLinearGradient(0, -48, 0, 48);
  if (white) { grad.addColorStop(0, "#FFFFFF"); grad.addColorStop(.55, "#F7F1E4"); grad.addColorStop(1, "#DED5C4"); }
  else { grad.addColorStop(0, "#4A4844"); grad.addColorStop(.5, "#2A2825"); grad.addColorStop(1, "#11100E"); }
  DRAW[type](ctx, grad, stroke);
  ctx.restore();
}
