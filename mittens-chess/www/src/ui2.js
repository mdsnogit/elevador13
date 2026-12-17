// Componentes visuais do Mittens Chess: tema escuro, icones e navegacao.
import { W, H, C, F } from "./theme.js";
import { rr, txt, button, panel, ui, clamp } from "./ui.js";

export const hbtn = (ctx, label, x, y, w, h, fill, fn, o = {}) =>
  button(ctx, label, x, y, w, h, {
    fill, size: o.size || 20, disabled: o.disabled, r: o.r ?? 12, ink: o.ink, stroke: o.stroke,
    onClick: fn, flat: o.flat, weight: o.weight,
  });

export function bgDoodles(ctx, t = 0) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, -160, 20, W / 2, -160, 700);
  g.addColorStop(0, "rgba(129,182,76,.14)"); g.addColorStop(1, "rgba(129,182,76,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // xadrez ambiente bem discreto
  ctx.fillStyle = "rgba(255,255,255,.018)";
  const s = 120;
  for (let r = 0; r < 12; r++) for (let c = 0; c < 7; c++) if ((r + c) % 2 === 0) ctx.fillRect(c * s - 30, r * s - 40, s, s);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * .28, W / 2, H / 2, H * .82);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.35)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

export function card(ctx, x, y, w, h, o = {}) {
  panel(ctx, x, y, w, h, { r: o.r ?? 14, fill: o.fill || C.card, stroke: o.stroke || C.line, shadow: false, lw: o.lw || 1.5 });
}
export function sectionTitle(ctx, s, y, o = {}) {
  txt(ctx, s, o.x ?? 24, y, o.size || 21, o.color || C.ink, { font: F.d, weight: 700, align: o.align });
}

// ---------------- icones lineares ----------------
export function icon(ctx, name, x, y, size, color = C.ink, lw = 2) {
  const s = size / 24;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  if (name === "home") { ctx.moveTo(3, 11); ctx.lineTo(12, 3); ctx.lineTo(21, 11); ctx.moveTo(5, 10); ctx.lineTo(5, 21); ctx.lineTo(19, 21); ctx.lineTo(19, 10); ctx.moveTo(10, 21); ctx.lineTo(10, 14); ctx.lineTo(14, 14); ctx.lineTo(14, 21); }
  else if (name === "play") { ctx.moveTo(7, 4); ctx.lineTo(20, 12); ctx.lineTo(7, 20); ctx.closePath(); }
  else if (name === "puzzles") { ctx.moveTo(4, 13); ctx.lineTo(4, 20); ctx.lineTo(20, 20); ctx.lineTo(20, 13); ctx.moveTo(9, 20); ctx.lineTo(9, 15); ctx.quadraticCurveTo(9, 12, 12, 12); ctx.quadraticCurveTo(15, 12, 15, 15); ctx.lineTo(15, 20); ctx.moveTo(4, 13); ctx.lineTo(8, 13); ctx.moveTo(16, 13); ctx.lineTo(20, 13); }
  else if (name === "learn") { ctx.moveTo(4, 5); ctx.lineTo(4, 20); ctx.lineTo(12, 20); ctx.lineTo(12, 5); ctx.closePath(); ctx.moveTo(20, 5); ctx.lineTo(20, 20); ctx.lineTo(12, 20); }
  else if (name === "profile") { ctx.arc(12, 8, 4, 0, 7); ctx.moveTo(4, 21); ctx.quadraticCurveTo(4, 14, 12, 14); ctx.quadraticCurveTo(20, 14, 20, 21); }
  else if (name === "back") { ctx.moveTo(15, 5); ctx.lineTo(8, 12); ctx.lineTo(15, 19); }
  else if (name === "settings") { ctx.arc(12, 12, 3, 0, 7); ctx.moveTo(12, 2); ctx.lineTo(12, 5); ctx.moveTo(12, 19); ctx.lineTo(12, 22); ctx.moveTo(2, 12); ctx.lineTo(5, 12); ctx.moveTo(19, 12); ctx.lineTo(22, 12); ctx.moveTo(5, 5); ctx.lineTo(7, 7); ctx.moveTo(17, 17); ctx.lineTo(19, 19); ctx.moveTo(19, 5); ctx.lineTo(17, 7); ctx.moveTo(7, 17); ctx.lineTo(5, 19); }
  else if (name === "flag") { ctx.moveTo(6, 21); ctx.lineTo(6, 3); ctx.moveTo(6, 4); ctx.lineTo(18, 8); ctx.lineTo(6, 12); }
  else if (name === "handshake") { ctx.moveTo(3, 11); ctx.lineTo(7, 7); ctx.lineTo(11, 10); ctx.lineTo(13, 8); ctx.lineTo(17, 12); ctx.lineTo(21, 9); ctx.moveTo(8, 16); ctx.lineTo(12, 20); ctx.lineTo(16, 16); ctx.moveTo(11, 10); ctx.lineTo(8, 13); }
  else if (name === "bulb") { ctx.moveTo(9, 17); ctx.lineTo(9, 20); ctx.lineTo(15, 20); ctx.lineTo(15, 17); ctx.moveTo(12, 3); ctx.arc(12, 10, 6, Math.PI, 0); ctx.moveTo(6, 10); ctx.lineTo(6, 14); ctx.lineTo(18, 14); ctx.lineTo(18, 10); }
  else if (name === "clock") { ctx.arc(12, 12, 9, 0, 7); ctx.moveTo(12, 7); ctx.lineTo(12, 12); ctx.lineTo(16, 14); }
  else if (name === "users") { ctx.arc(9, 9, 3.4, 0, 7); ctx.moveTo(2, 20); ctx.quadraticCurveTo(2, 14, 9, 14); ctx.quadraticCurveTo(16, 14, 16, 20); ctx.moveTo(16, 6); ctx.arc(17.5, 9, 2.8, 0, 7); ctx.moveTo(18, 14); ctx.quadraticCurveTo(22, 15, 22, 20); }
  else if (name === "plus") { ctx.moveTo(12, 5); ctx.lineTo(12, 19); ctx.moveTo(5, 12); ctx.lineTo(19, 12); }
  else if (name === "refresh") { ctx.arc(12, 12, 8, 0.4, 5.6); ctx.moveTo(19, 5); ctx.lineTo(19, 10); ctx.lineTo(14, 10); }
  else if (name === "sound") { ctx.moveTo(4, 9); ctx.lineTo(8, 9); ctx.lineTo(13, 5); ctx.lineTo(13, 19); ctx.lineTo(8, 15); ctx.lineTo(4, 15); ctx.closePath(); ctx.moveTo(16, 9); ctx.quadraticCurveTo(19, 12, 16, 15); }
  else if (name === "flip") { ctx.arc(12, 12, 8, 0, 7); ctx.moveTo(8, 8); ctx.lineTo(8, 14); ctx.lineTo(14, 14); ctx.moveTo(16, 16); ctx.lineTo(16, 10); ctx.lineTo(10, 10); }
  else if (name === "check") { ctx.moveTo(5, 13); ctx.lineTo(10, 18); ctx.lineTo(19, 6); }
  else if (name === "x") { ctx.moveTo(6, 6); ctx.lineTo(18, 18); ctx.moveTo(18, 6); ctx.lineTo(6, 18); }
  else if (name === "chevron") { ctx.moveTo(9, 5); ctx.lineTo(16, 12); ctx.lineTo(9, 19); }
  else if (name === "sword") { ctx.moveTo(5, 19); ctx.lineTo(16, 8); ctx.moveTo(14, 5); ctx.lineTo(20, 4); ctx.lineTo(19, 10); ctx.moveTo(4, 15); ctx.lineTo(9, 20); }
  ctx.stroke();
  ctx.restore();
}

// ---------------- navegacao ----------------
const NAV = [["home", "Inicio", "home"], ["play", "Jogar", "play"], ["puzzles", "Puzzles", "puzzles"], ["learn", "Aprender", "learn"], ["profile", "Perfil", "profile"]];
export function bottomNav(ctx, active, onGo) {
  const y = H - 80;
  ctx.fillStyle = C.bg2; ctx.fillRect(0, y, W, 80);
  ctx.fillStyle = C.line; ctx.fillRect(0, y, W, 1);
  NAV.forEach(([id, label, ico], i) => {
    const x = i * (W / 5), on = id === active;
    icon(ctx, ico, x + W / 10 - 11, y + 12, 22, on ? C.green : C.ink3, 2.1);
    txt(ctx, label, x + W / 10, y + 54, 11, on ? C.green : C.ink3, { align: "center", weight: 800 });
    ui.zone(x, y, W / 5, 80, () => onGo(id), { silent: true });
  });
}

// ---------------- topo ----------------
export function topBar(ctx, title, back, right = null) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, 66);
  if (back) {
    icon(ctx, "back", 26, 22, 22, C.ink2, 2.4);
    ui.zone(12, 8, 56, 50, back, { silent: true });
  }
  txt(ctx, title, back ? W / 2 : 24, 43, 25, C.ink, { align: back ? "center" : "left", font: F.d, weight: 700 });
  if (right) right(ctx);
}

export function avatar(ctx, cx, cy, r, label, color = C.green) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  txt(ctx, String(label || "?").slice(0, 1).toUpperCase(), cx, cy + r * .34, r * 1.05, "#fff", { align: "center", font: F.d, weight: 700 });
}

export function toggle(ctx, x, y, on) {
  ctx.fillStyle = on ? C.green : "#5A5652"; ctx.beginPath(); ctx.roundRect(x, y, 64, 30, 15); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + (on ? 49 : 15), y + 15, 11, 0, 7); ctx.fill();
}

export function chip(ctx, label, x, y, w, active, fn, h = 42) {
  hbtn(ctx, label, x, y, w, h, active ? C.green : C.card2, fn, { size: 14, ink: active ? "#fff" : C.ink2, r: h / 2, stroke: active ? C.green : C.line });
}

export function segmented(ctx, items, value, x, y, w, fn) {
  const h = 46, cw = w / items.length;
  ctx.fillStyle = C.bg2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  items.forEach(([id, label], i) => {
    const on = id === value;
    if (on) { ctx.fillStyle = C.card2; ctx.beginPath(); ctx.roundRect(x + i * cw + 3, y + 3, cw - 6, h - 6, 9); ctx.fill(); }
    txt(ctx, label, x + i * cw + cw / 2, y + 30, 14, on ? C.ink : C.ink3, { align: "center", weight: 800 });
    ui.zone(x + i * cw, y, cw, h, () => fn(id), { silent: true });
  });
}

export function catMascot(ctx, cx, cy, size = 1, mood = "happy") {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(size, size);
  ctx.fillStyle = C.cat; ctx.beginPath(); ctx.ellipse(0, 52, 46, 50, 0, 0, 7); ctx.fill();
  ctx.fillStyle = C.catCream; ctx.beginPath(); ctx.ellipse(0, 64, 28, 32, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = C.cat; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(38, 78); ctx.quadraticCurveTo(74, 70, 62, 30); ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.fillStyle = C.cat; ctx.beginPath(); ctx.moveTo(s * 18, -42); ctx.lineTo(s * 44, -70); ctx.lineTo(s * 46, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#F7B6B6"; ctx.beginPath(); ctx.moveTo(s * 26, -42); ctx.lineTo(s * 40, -56); ctx.lineTo(s * 40, -34); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = C.cat; ctx.beginPath(); ctx.ellipse(0, -10, 48, 42, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = C.catD; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, -48); ctx.lineTo(s * 14, -36); ctx.stroke(); }
  ctx.fillStyle = "#2C2A26";
  if (mood === "wow") { ctx.beginPath(); ctx.arc(-17, -12, 8, 0, 7); ctx.arc(17, -12, 8, 0, 7); ctx.fill(); }
  else if (mood === "sad") { ctx.lineWidth = 5; ctx.strokeStyle = "#2C2A26"; ctx.beginPath(); ctx.moveTo(-25, -14); ctx.lineTo(-11, -8); ctx.moveTo(25, -14); ctx.lineTo(11, -8); ctx.stroke(); }
  else { ctx.beginPath(); ctx.ellipse(-17, -12, 6, 8, 0, 0, 7); ctx.ellipse(17, -12, 6, 8, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#E8836F"; ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(5, 2); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7A4A22"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-8, 16, -14, 9); ctx.moveTo(0, 8); ctx.quadraticCurveTo(8, 16, 14, 9); ctx.stroke();
  ctx.strokeStyle = "rgba(90,60,30,.6)"; ctx.lineWidth = 2;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * 12, 2 + i * 4); ctx.lineTo(s * (42 + i * 3), -2 + i * 8); ctx.stroke(); }
  ctx.fillStyle = C.catCream; ctx.beginPath(); ctx.ellipse(0, 10, 18, 12, 0, 0, 7); ctx.fill();
  ctx.restore();
}

export function formatClock(sec) {
  sec = Math.max(0, sec);
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  if (sec < 20) return m + ":" + String(s).padStart(2, "0") + "." + Math.floor((sec % 1) * 10);
  return m + ":" + String(s).padStart(2, "0");
}
