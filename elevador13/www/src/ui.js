import { C, F, W, H } from "./theme.js";

export const ui = {
  hits: [],
  pointer: { x: -1, y: -1, down: false },
  begin() { this.hits.length = 0; },
  zone(x, y, w, h, fn, opts = {}) { this.hits.push({ x, y, w, h, fn, opts }); },
  pick(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  },
  over(x, y, w, h) {
    const p = this.pointer;
    return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
  },
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeBack = (t) => { t = clamp(t, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// canvas auxiliar; devolve null quando não existe DOM (testes headless)
export function offscreen(w, h) {
  try {
    if (typeof document === "undefined" || !document.createElement) return null;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  } catch (e) { return null; }
}

export function rr(ctx, x, y, w, h, r) {
  r = Array.isArray(r) ? r[0] : Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const shadowCache = new Map();
const SHADOW_PAD = 28;

// sombra desenhada uma vez por tamanho e reaproveitada como imagem
function panelShadow(ctx, x, y, w, h, r) {
  const key = `${Math.round(w)}_${Math.round(h)}_${Math.round(r)}`;
  let img = shadowCache.get(key);
  if (img === undefined) {
    img = offscreen(w + SHADOW_PAD * 2, h + SHADOW_PAD * 2 + 8);
    if (img) {
      const g = img.getContext("2d");
      g.shadowColor = "rgba(74,52,40,.22)";
      g.shadowBlur = 14;
      g.shadowOffsetY = 6;
      rr(g, SHADOW_PAD, SHADOW_PAD, w, h, r);
      g.fillStyle = "#4A3428";
      g.fill();
    }
    if (shadowCache.size > 120) shadowCache.clear();
    shadowCache.set(key, img);
  }
  if (img) ctx.drawImage(img, x - SHADOW_PAD, y - SHADOW_PAD);
  else {
    rr(ctx, x + 2, y + 5, w, h, r);
    ctx.fillStyle = "rgba(74,52,40,.16)";
    ctx.fill();
  }
}

export function panel(ctx, x, y, w, h, o = {}) {
  const r = o.r ?? 20;
  if (o.shadow !== false) panelShadow(ctx, x, y, w, h, r);
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = o.fill || C.cream2;
  ctx.fill();
  if (o.stroke !== false) {
    rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
    ctx.strokeStyle = o.stroke || "rgba(91,58,37,.14)";
    ctx.lineWidth = o.lw || 2;
    ctx.stroke();
  }
}

export function txt(ctx, s, x, y, size, color = C.ink, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 700} ${size}px ${o.font || F.b}`;
  ctx.fillStyle = color;
  ctx.textAlign = o.align || "left";
  ctx.textBaseline = o.baseline || "alphabetic";
  if (o.shadow) {
    // sombra chapada: sem blur, muito mais barato no WebView
    const sy = o.shadowY || 2;
    ctx.fillStyle = o.shadow;
    if (o.maxWidth) ctx.fillText(s, x, y + sy, o.maxWidth);
    else ctx.fillText(s, x, y + sy);
    ctx.fillStyle = color;
  }
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.maxWidth) ctx.fillText(s, x, y, o.maxWidth);
  else ctx.fillText(s, x, y);
  ctx.restore();
}

const measureCache = new Map();
export function measure(ctx, s, size, o = {}) {
  const key = `${o.weight || 700}|${size}|${o.font || F.b}|${s}`;
  let w = measureCache.get(key);
  if (w != null) return w;
  ctx.save();
  ctx.font = `${o.weight || 700} ${size}px ${o.font || F.b}`;
  w = ctx.measureText(s).width;
  ctx.restore();
  if (measureCache.size > 900) measureCache.clear();
  measureCache.set(key, w);
  return w;
}

export function wrap(ctx, s, x, y, maxW, size, lh, color = C.ink, o = {}) {
  const words = String(s).split(" ");
  let line = "", yy = y;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (measure(ctx, test, size, o) > maxW && line) {
      txt(ctx, line, x, yy, size, color, o);
      line = w; yy += lh;
    } else line = test;
  }
  if (line) txt(ctx, line, x, yy, size, color, o);
  return yy;
}

const gradCache = new Map();
function buttonGradient(ctx, y, h, base, disabled) {
  const key = `${base}|${Math.round(y)}|${Math.round(h)}|${disabled ? 1 : 0}`;
  let g = gradCache.get(key);
  if (!g) {
    g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, disabled ? "#D6CABA" : lighten(base, 0.12));
    g.addColorStop(1, base);
    if (gradCache.size > 240) gradCache.clear();
    gradCache.set(key, g);
  }
  return g;
}

export function button(ctx, label, x, y, w, h, o = {}) {
  const hot = ui.over(x, y, w, h);
  const press = hot && ui.pointer.down ? 1 : 0;
  const dy = press * 2;
  if (!o.flat) {
    rr(ctx, x, y + 5 + dy, w, h, o.r ?? 16);
    ctx.fillStyle = o.shadow || "rgba(91,58,37,.28)";
    ctx.fill();
  }
  rr(ctx, x, y + dy, w, h, o.r ?? 16);
  const base = o.disabled ? "#C9BCAC" : (o.fill || C.gold);
  ctx.fillStyle = buttonGradient(ctx, y, h, base, !!o.disabled);
  ctx.fill();
  if (!o.flat) {
    rr(ctx, x + 2, y + 2 + dy, w - 4, h * 0.45, (o.r ?? 16) - 2);
    ctx.fillStyle = "rgba(255,255,255,.18)";
    ctx.fill();
  }
  if (o.stroke) { rr(ctx, x + .5, y + .5 + dy, w - 1, h - 1, o.r ?? 16); ctx.strokeStyle = o.stroke; ctx.lineWidth = 2; ctx.stroke(); }
  const fs = o.size || Math.min(24, h * 0.44);
  txt(ctx, label, x + w / 2, y + h / 2 + dy + fs * 0.34, fs, o.ink || C.white, {
    align: "center", weight: o.weight || 700, font: o.font || F.d,
  });
  if (!o.disabled) ui.zone(x, y, w, h, o.onClick, { silent: true });
  return { x, y, w, h };
}

function lighten(hex, k) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 255 * k);
  const g = Math.min(255, ((n >> 8) & 255) + 255 * k);
  const b = Math.min(255, (n & 255) + 255 * k);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function iconBtn(ctx, x, y, r, glyph, onClick, o = {}) {
  const hot = ui.over(x - r, y - r, r * 2, r * 2);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + (hot && ui.pointer.down ? 1 : 0), r, 0, Math.PI * 2);
  ctx.fillStyle = o.fill || "rgba(255,253,248,.9)"; ctx.fill();
  ctx.strokeStyle = o.stroke || "rgba(91,58,37,.18)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  txt(ctx, glyph, x, y + (hot && ui.pointer.down ? 1 : 0), r * 1.05, o.ink || C.woodD, { align: "center", baseline: "middle", font: F.d, weight: 700 });
  if (onClick) ui.zone(x - r, y - r, r * 2, r * 2, onClick);
}

export function star(ctx, x, y, r, on = true, o = {}) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr2 = i % 2 ? r * 0.46 : r;
    const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = on ? (o.fill || C.gold) : "rgba(122,94,75,.18)";
  ctx.fill();
  if (on) { ctx.strokeStyle = "rgba(194,126,28,.55)"; ctx.lineWidth = Math.max(1, r * 0.12); ctx.stroke(); }
  ctx.restore();
}

export function coin(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  g.addColorStop(0, "#F6C463"); g.addColorStop(1, "#D48C22");
  ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,248,220,.75)"; ctx.lineWidth = r * 0.14; ctx.stroke();
  ctx.restore();
}

export function lock(ctx, x, y, s, color = C.ink2) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.16; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x, y - s * 0.28, s * 0.34, Math.PI, 0); ctx.stroke();
  rr(ctx, x - s * 0.46, y - s * 0.2, s * 0.92, s * 0.72, s * 0.16);
  ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}

export function paw(ctx, x, y, s, color = C.woodD) {
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.22, s * 0.42, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  for (const [dx, dy] of [[-0.42, -0.28], [-0.15, -0.5], [0.15, -0.5], [0.42, -0.28]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, s * 0.16, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function chatIcon(ctx, x, y, s, color = C.woodD) {
  rr(ctx, x - s, y - s * 0.75, s * 2, s * 1.4, s * 0.4);
  ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - s * 0.45, y + s * 0.55); ctx.lineTo(x - s * 0.1, y + s * 0.95); ctx.lineTo(x - s * 0.05, y + s * 0.55); ctx.fillStyle = color; ctx.fill();
  ctx.fillStyle = "rgba(255,253,248,.85)";
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(x + i * s * 0.42, y, s * 0.1, 0, 7); ctx.fill(); }
}

export function gear(ctx, x, y, s, color = C.woodD) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
  for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); rr(ctx, -s * 0.14, -s, s * 0.28, s * 0.32, s * 0.06); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, 0, s * 0.58, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath(); ctx.arc(0, 0, s * 0.24, 0, 7); ctx.fill();
  ctx.restore();
}

export function dot(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
}

export function line(ctx, x1, y1, x2, y2, color, w = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.stroke();
}

export function fade(ctx, a, color = "rgba(46,42,51,1)") {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
}
