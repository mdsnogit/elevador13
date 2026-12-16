// Helpers visuais do Mittens Chess.
import { W, H, C, F } from "./theme.js";
import { rr, txt, button, panel, wrap } from "./ui.js";

export const hbtn = (ctx, label, x, y, w, h, fill, fn, o = {}) =>
  button(ctx, label, x, y, w, h, { fill, size: o.size || 20, disabled: o.disabled, r: o.r ?? 18, ink: o.ink, stroke: o.stroke, onClick: fn });

export function bgDoodles(ctx, t = 0) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const cols = [C.greenSoft, "#FDE8C8", "#DCEFFF", "#F3DDFF"];
  for (let i = 0; i < 26; i++) {
    const x = ((i * 137 + 40) % W), y = ((i * 211 + 60 + Math.sin(t * 0.2 + i) * 8) % H);
    ctx.globalAlpha = 0.5; ctx.fillStyle = cols[i % cols.length];
    if (i % 3 === 0) { ctx.beginPath(); ctx.arc(x, y, 9 + (i % 4) * 3, 0, 7); ctx.fill(); }
    else if (i % 3 === 1) { rr(ctx, x, y, 14 + (i % 3) * 6, 14, 4); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y + 7); ctx.lineTo(x, y + 14); ctx.closePath(); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

export function catMascot(ctx, cx, cy, size = 1, mood = "happy") {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(size, size);
  // corpo
  ctx.fillStyle = C.cat; ctx.beginPath(); ctx.ellipse(0, 52, 46, 50, 0, 0, 7); ctx.fill();
  ctx.fillStyle = C.catCream; ctx.beginPath(); ctx.ellipse(0, 64, 28, 32, 0, 0, 7); ctx.fill();
  // cauda
  ctx.strokeStyle = C.cat; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(38, 78); ctx.quadraticCurveTo(74, 70, 62, 30); ctx.stroke();
  // orelhas
  ctx.fillStyle = C.cat;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 18, -42); ctx.lineTo(s * 44, -70); ctx.lineTo(s * 46, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#F7B6B6"; ctx.beginPath(); ctx.moveTo(s * 26, -42); ctx.lineTo(s * 40, -56); ctx.lineTo(s * 40, -34); ctx.closePath(); ctx.fill(); ctx.fillStyle = C.cat;
  }
  // cabeca
  ctx.fillStyle = C.cat; ctx.beginPath(); ctx.ellipse(0, -10, 48, 42, 0, 0, 7); ctx.fill();
  // listras
  ctx.strokeStyle = C.catD; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, -48); ctx.lineTo(s * 14, -36); ctx.stroke(); }
  // olhos
  ctx.fillStyle = "#2C2A26";
  if (mood === "wow") { ctx.beginPath(); ctx.arc(-17, -12, 8, 0, 7); ctx.arc(17, -12, 8, 0, 7); ctx.fill(); }
  else if (mood === "sad") { ctx.lineWidth = 5; ctx.strokeStyle = "#2C2A26"; ctx.beginPath(); ctx.moveTo(-25, -14); ctx.lineTo(-11, -8); ctx.moveTo(25, -14); ctx.lineTo(11, -8); ctx.stroke(); }
  else { ctx.beginPath(); ctx.ellipse(-17, -12, 6, 8, 0, 0, 7); ctx.ellipse(17, -12, 6, 8, 0, 0, 7); ctx.fill(); }
  // nariz e boca
  ctx.fillStyle = "#E8836F"; ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(5, 2); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7A4A22"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-8, 16, -14, 9); ctx.moveTo(0, 8); ctx.quadraticCurveTo(8, 16, 14, 9); ctx.stroke();
  // bigodes
  ctx.strokeStyle = "rgba(90,60,30,.6)"; ctx.lineWidth = 2;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * 12, 2 + i * 4); ctx.lineTo(s * (42 + i * 3), -2 + i * 8); ctx.stroke(); }
  // peito
  ctx.fillStyle = C.catCream; ctx.beginPath(); ctx.ellipse(0, 10, 18, 12, 0, 0, 7); ctx.fill();
  ctx.restore();
}

export function topBar(ctx, title, back, right = null) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, 92);
  if (back) hbtn(ctx, "<", 22, 22, 64, 52, C.card, back, { size: 28, ink: C.ink2, stroke: C.line, r: 16 });
  txt(ctx, title, W / 2, 56, 28, C.ink, { align: "center", font: F.d, weight: 700 });
  if (right) right(ctx);
}

export function formatClock(sec) {
  sec = Math.max(0, sec);
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  if (sec < 20) return m + ":" + String(s).padStart(2, "0") + "." + Math.floor((sec % 1) * 10);
  return m + ":" + String(s).padStart(2, "0");
}

export function chip(ctx, label, x, y, w, active, fn, h = 44) {
  hbtn(ctx, label, x, y, w, h, active ? C.green : C.card, fn, { size: 15, ink: active ? C.white : C.ink2, stroke: active ? C.green : C.line, r: 22 });
}
