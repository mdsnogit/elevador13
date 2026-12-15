import { C, F, W, H } from "../theme.js";
import { rr, txt, button, panel, coin, star, iconBtn, wrap, ui, clamp, offscreen } from "../ui.js";
import { hotelRoom, mascot, petDraw, logo } from "../art.js";
import { save } from "../save.js";
import { net } from "../net.js";
import { go, sfx, core } from "../core.js";

// o quarto de fundo é estático: desenha uma vez e reusa a imagem.
const bgCache = new Map();
export function pageBg(ctx, pal = 0) {
  const dpr = core.dpr || 1;
  const key = `${pal}@${dpr}`;
  let img = bgCache.get(key);
  if (!img) {
    const c = offscreen(W * dpr, H * dpr);
    if (c) {
      const g = c.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = C.night;
      g.fillRect(0, 0, W, H);
      hotelRoom(g, -30, -20, W + 60, H + 40, pal, 0, { r: 0, noWindow: false, noRug: false });
      img = c;
      if (bgCache.size > 12) bgCache.delete(bgCache.keys().next().value);
      bgCache.set(key, c);
    }
  }
  if (img) { ctx.drawImage(img, 0, 0, W, H); return; }
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, W, H);
  hotelRoom(ctx, -30, -20, W + 60, H + 40, pal, 0, { r: 0, noWindow: false, noRug: false });
}

export function topBar(ctx, title, opts = {}) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, 80);
  g.addColorStop(0, "rgba(255,250,240,.95)");
  g.addColorStop(1, "rgba(247,239,225,.88)");
  ctx.fillStyle = g;
  rr(ctx, 16, 12, W - 32, 64, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(91,58,37,.13)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  if (opts.back) {
    iconBtn(ctx, 54, 44, 22, "‹", () => { sfx.click(); go(opts.back, opts.backParams || {}); }, { ink: C.woodD });
  }
  txt(ctx, title, opts.back ? 92 : 40, 54, 27, C.ink, { font: F.d, weight: 600 });
  currency(ctx, 40, 0);
}

export function currency(ctx, coins, stars, x = W - 40, y = 44, opts = {}) {
  // pílulas alinhadas à direita
  let cx = x;
  const sw = 96, cw = 108;
  if (stars != null) {
    panel(ctx, cx - sw, y - 19, sw, 38, { r: 19, fill: "rgba(255,253,248,.9)", shadow: false, lw: 1.5 });
    star(ctx, cx - sw + 22, y, 11, true);
    txt(ctx, String(stars), cx - sw + 40, y + 7, 19, C.ink, { weight: 800 });
    cx -= sw + 10;
  }
  if (coins != null) {
    panel(ctx, cx - cw, y - 19, cw, 38, { r: 19, fill: "rgba(255,253,248,.9)", shadow: false, lw: 1.5 });
    coin(ctx, cx - cw + 23, y, 12);
    txt(ctx, String(coins), cx - cw + 42, y + 7, 19, C.ink, { weight: 800 });
    cx -= cw + 10;
  }
  return cx;
}

export function loginChip(ctx, x, y) {
  if (net.online) {
    panel(ctx, x, y, 230, 40, { r: 20, fill: "rgba(168,200,160,.92)", shadow: false });
    txt(ctx, net.user.name.slice(0, 18), x + 16, y + 26, 14, "#2F4A2C", { weight: 800, maxWidth: 150 });
    txt(ctx, "online", x + 170, y + 26, 12, "#3C6136", { weight: 700 });
    ui.zone(x, y, 230, 40, async () => { await net.signOut(); });
  } else {
    panel(ctx, x, y, 230, 40, { r: 20, fill: "rgba(255,253,248,.92)", shadow: false });
    txt(ctx, "Entrar com Google", x + 16, y + 25, 14, C.ink, { weight: 800 });
    txt(ctx, "para o chat", x + 160, y + 25, 11, C.ink3, { weight: 700 });
    ui.zone(x, y, 230, 40, async () => {
      const r = await net.signIn();
      if (!r.ok && r.reason) alert(r.reason);
    });
  }
}

export function modal(ctx, o) {
  ctx.save();
  ctx.fillStyle = "rgba(30,24,32,.55)";
  ctx.fillRect(0, 0, W, H);
  const w = o.w || 760, h = o.h || 380;
  const x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h, { r: 26, fill: C.cream2, stroke: "rgba(91,58,37,.2)" });
  // fita
  ctx.fillStyle = o.accent || C.gold;
  rr(ctx, x + 26, y - 12, w - 52, 22, 11); ctx.fill();
  if (o.mascot) mascot(ctx, x + 118, y + h - 38, 160, o.mood || "idle", ctx.__t || 0);
  const tx = o.mascot ? x + 220 : x + 40;
  txt(ctx, o.title || "", tx, y + 62, 30, o.titleColor || C.ink, { font: F.d, weight: 600 });
  const lastY = wrap(ctx, o.text || "", tx, y + 104, w - (tx - x) - 44, 19, 27, C.ink2, { weight: 600 });
  if (o.footer) {
    txt(ctx, o.footer, tx, Math.min(lastY + 34, y + h - 96), 13, o.footerColor || C.ink3, { weight: 700 });
  }
  ctx.restore();
  if (o.button !== false) {
    button(ctx, o.button || "Entendi", x + w - 240, y + h - 76, 200, 52, {
      fill: o.accent || C.gold, onClick: () => { sfx.click(); o.onClose && o.onClose(); },
    });
  }
}

export function pageTitle(ctx, title, sub) {
  txt(ctx, title, 60, 132, 40, C.woodDD, { font: F.d, weight: 700, shadow: "rgba(255,253,248,.85)", shadowBlur: 10, shadowY: 2 });
  if (sub) txt(ctx, sub, 62, 160, 15, C.woodD, { weight: 700, shadow: "rgba(255,253,248,.8)", shadowBlur: 8 });
}
