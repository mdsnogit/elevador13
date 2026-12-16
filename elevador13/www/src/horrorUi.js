// Componentes de interface do horror: sliders, logo da Udac, moedas e efeitos.
import { W, H, F } from "./theme.js";
import { panel, txt, rr, clamp, easeBack, easeOut } from "./ui.js";

export function makeSlider(key, x, y, w, label, min, max, fmt) {
  return { key, x, y, w, label, min, max, fmt, h: 20 };
}
export function drawSlider(ctx, s, val) {
  const k = clamp((val - s.min) / (s.max - s.min), 0, 1);
  txt(ctx, s.label, s.x, s.y - 20, 13, "#E8A33D", { weight: 800 });
  txt(ctx, s.fmt ? s.fmt(val) : String(Math.round(val * 100) / 100), s.x + s.w, s.y - 20, 13, "#F7EFE1", { align: "right", weight: 800 });
  panel(ctx, s.x, s.y - 7, s.w, 16, { r: 8, fill: "rgba(8,5,12,.78)", shadow: false, stroke: "rgba(232,163,61,.35)" });
  if (k > 0) { ctx.fillStyle = "#E8A33D"; rr(ctx, s.x + 2, s.y - 5, Math.max(4, (s.w - 4) * k), 12, 6); ctx.fill(); }
  const kx = s.x + 2 + (s.w - 4) * k;
  ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.arc(kx, s.y + 2, 12, 0, 7); ctx.fill();
  ctx.fillStyle = "#F7EFE1"; ctx.beginPath(); ctx.arc(kx, s.y, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = "#C27E1C"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#E8A33D"; ctx.beginPath(); ctx.arc(kx, s.y, 4, 0, 7); ctx.fill();
}
export function sliderHit(s, x, y) {
  return x >= s.x - 16 && x <= s.x + s.w + 16 && y >= s.y - 30 && y <= s.y + 24;
}
export function sliderValue(s, x) {
  const k = clamp((x - s.x) / s.w, 0, 1);
  const raw = s.min + (s.max - s.min) * k;
  return s.step ? Math.round(raw / s.step) * s.step : raw;
}

export function coinIcon(ctx, x, y, r) {
  ctx.save();
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  g.addColorStop(0, "#FFE08A"); g.addColorStop(0.55, "#E8A33D"); g.addColorStop(1, "#9C5E15");
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.18); ctx.strokeStyle = "#FFF1C2"; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.58, 0, Math.PI * 2); ctx.strokeStyle = "rgba(90,50,10,.7)"; ctx.lineWidth = Math.max(1, r * 0.13); ctx.stroke();
  txt(ctx, "C", x, y + r * 0.36, r * 1.05, "#5A320A", { align: "center", font: F.d, weight: 700 });
  ctx.restore();
}

export function fragIcon(ctx, x, y, r, color = "#C58CE8") {
  ctx.save();
  ctx.beginPath();
  const pts = [[0, -1], [0.8, -0.25], [0.45, 0.9], [-0.55, 0.8], [-0.85, -0.15]];
  pts.forEach((p, i) => i ? ctx.lineTo(x + p[0] * r, y + p[1] * r) : ctx.moveTo(x + p[0] * r, y + p[1] * r));
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = Math.max(1, r * 0.12); ctx.stroke();
  ctx.restore();
}

export function badge(ctx, x, y, n, color = "#D9573F") {
  if (!n) return;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2; ctx.stroke();
  txt(ctx, String(n), x, y + 5, 13, "#FFF", { align: "center", weight: 800 });
}

export function drawUdacLogo(ctx, t, dur = 2.8) {
  const k = clamp(t / dur, 0, 1);
  const fadeIn = clamp(t / 0.35, 0, 1);
  const fadeOut = t > dur - 0.45 ? clamp((dur - t) / 0.45, 0, 1) : 1;
  const a = fadeIn * fadeOut;
  ctx.save();
  const bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 760);
  bg.addColorStop(0, "#2A1620"); bg.addColorStop(0.55, "#100910"); bg.addColorStop(1, "#050307");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // embers
  for (let i = 0; i < 36; i++) {
    const ex = (i * 173.7 + t * (12 + i % 5 * 7)) % W;
    const ey = H - ((t * (26 + (i * 53) % 36) + i * 71) % (H + 60));
    ctx.globalAlpha = a * (0.12 + (i % 4) * 0.08);
    ctx.fillStyle = i % 3 ? "#E8A33D" : "#D9573F";
    ctx.beginPath(); ctx.arc(ex, ey, 1.5 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = a;
  const cx = W / 2, cy = H / 2 - 42;
  // anel/emblema
  const pulse = 0.86 + 0.14 * clamp(t / 0.9, 0, 1) + Math.sin(t * 3.2) * 0.015;
  const sc = easeBack(clamp(t / 0.8, 0, 1)) * pulse;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(sc, sc);
  ctx.shadowColor = "rgba(232,163,61,.7)"; ctx.shadowBlur = 34;
  ctx.strokeStyle = "#E8A33D"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 86, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(247,239,225,.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke();
  // letra U estilizada / porta de elevador
  ctx.fillStyle = "#F7EFE1"; rr(ctx, -30, -46, 22, 82, 6); ctx.fill();
  rr(ctx, 8, -46, 22, 82, 6); ctx.fill();
  ctx.strokeStyle = "#E8A33D"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 8, 36, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = "#D9573F"; ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(13, -48); ctx.lineTo(-13, -48); ctx.closePath(); ctx.fill();
  // brilho varrendo
  const sweepX = -160 + ((t * 190) % 520);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 84, 0, 7); ctx.clip();
  const sh = ctx.createLinearGradient(sweepX - 60, -80, sweepX + 60, 80);
  sh.addColorStop(0, "rgba(255,255,255,0)"); sh.addColorStop(0.5, "rgba(255,240,200,.35)"); sh.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sh; ctx.fillRect(-100, -100, 200, 200);
  ctx.restore();
  ctx.restore();
  // texto
  const textA = clamp((t - 0.55) / 0.5, 0, 1);
  const spacing = 10 + (1 - easeOut(textA)) * 26;
  ctx.globalAlpha = a * textA;
  ctx.font = `700 58px ${F.d}`;
  const word = "UDAC GAMES";
  const widths = [...word].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((s, w) => s + w, 0) + spacing * (word.length - 1);
  let tx = cx - total / 2;
  ctx.textBaseline = "alphabetic";
  [...word].forEach((ch, i) => {
    ctx.fillStyle = i < 4 ? "#F7EFE1" : "#E8A33D";
    ctx.fillText(ch, tx, cy + 152);
    tx += widths[i] + spacing;
  });
  ctx.globalAlpha = a * clamp((t - 1.05) / 0.6, 0, 1);
  txt(ctx, "APRESENTA", cx, cy + 190, 16, "rgba(247,239,225,.68)", { align: "center", weight: 800 });
  ctx.restore();
}

export function drawVignette(ctx, strength = 0.5) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.86);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

export function keyCap(ctx, x, y, w, label, active) {
  panel(ctx, x, y, w, 30, { r: 8, fill: active ? "#E8A33D" : "rgba(12,9,16,.72)", shadow: false, stroke: "rgba(232,163,61,.35)" });
  txt(ctx, label, x + w / 2, y + 20, 12, active ? "#2E1B0E" : "#F7EFE1", { align: "center", weight: 800 });
}
