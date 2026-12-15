import { C, F, HOTEL_PALETTES } from "./theme.js";
import { rr, txt, dot, line, clamp, lerp, offscreen } from "./ui.js";

export function skyGradient(ctx, x, y, w, h, c1 = "#F9D9A8", c2 = "#F3B98A") {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}

export function plant(ctx, x, y, s, tone = C.mintD, pot = C.coral) {
  ctx.save();
  ctx.fillStyle = pot;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.34, y);
  ctx.lineTo(x + s * 0.34, y);
  ctx.lineTo(x + s * 0.26, y + s * 0.5);
  ctx.lineTo(x - s * 0.26, y + s * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.16)";
  ctx.fillRect(x - s * 0.34, y + s * 0.02, s * 0.68, s * 0.08);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42;
    ctx.save();
    ctx.translate(x, y - s * 0.02);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 ? tone : shadeHex(tone, -18);
    ctx.beginPath();
    ctx.ellipse(s * 0.34, 0, s * 0.34, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function lamp(ctx, x, y, s, t = 0) {
  const sway = Math.sin(t * 0.8 + x * 0.01) * 0.02;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  line(ctx, 0, 0, 0, s * 0.55, C.woodDD, 3);
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.55);
  ctx.quadraticCurveTo(0, s * 0.95, s * 0.3, s * 0.55);
  ctx.closePath();
  ctx.fillStyle = C.gold; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, s * 0.56, s * 0.3, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,240,190,.9)"; ctx.fill();
  const g = ctx.createRadialGradient(0, s * 0.7, 0, 0, s * 0.7, s * 1.1);
  g.addColorStop(0, "rgba(255,224,150,.28)"); g.addColorStop(1, "rgba(255,224,150,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, s * 0.7, s * 1.1, 0, 7); ctx.fill();
  ctx.restore();
}

export function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// sala de hotel em corte
export function hotelRoom(ctx, x, y, w, h, palIdx, t = 0, o = {}) {
  const p = HOTEL_PALETTES[palIdx % HOTEL_PALETTES.length];
  const floorY = y + h * 0.72;
  ctx.save();
  ctx.beginPath(); rr(ctx, x, y, w, h, o.r ?? 22); ctx.clip();
  const wg = ctx.createLinearGradient(0, y, 0, floorY);
  wg.addColorStop(0, p.wall); wg.addColorStop(1, p.wall2);
  ctx.fillStyle = wg; ctx.fillRect(x, y, w, h);
  // wainscot
  ctx.fillStyle = shadeHex(p.wall2, -20);
  ctx.fillRect(x, floorY - h * 0.16, w, h * 0.16);
  ctx.fillStyle = "rgba(255,255,255,.12)";
  ctx.fillRect(x, floorY - h * 0.165, w, 3);
  // floor
  ctx.fillStyle = p.floor; ctx.fillRect(x, floorY, w, h * 0.28);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = "rgba(0,0,0,.07)";
    ctx.fillRect(x, floorY + (i * h * 0.28) / 10, w, 2);
  }
  // rug
  if (!o.noRug) {
    ctx.beginPath(); ctx.ellipse(x + w * 0.42, floorY + h * 0.15, w * 0.26, h * 0.07, 0, 0, 7);
    ctx.fillStyle = shadeHex(p.curtain, 10); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w * 0.42, floorY + h * 0.15, w * 0.2, h * 0.05, 0, 0, 7);
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fill();
  }
  // window
  if (!o.noWindow) {
    const wx = x + w * 0.08, wy = y + h * 0.12, ww = w * 0.26, wh = h * 0.34;
    rr(ctx, wx, wy, ww, wh, 10); ctx.fillStyle = "rgba(255,253,248,.85)"; ctx.fill();
    rr(ctx, wx + 4, wy + 4, ww - 8, wh - 8, 8); skyGradient(ctx, wx + 4, wy + 4, ww - 8, wh - 8, "#BFDCEA", "#E9F1EC"); ctx.fill();
    ctx.fillStyle = "rgba(122,94,75,.5)";
    ctx.fillRect(wx + ww / 2 - 2, wy + 4, 4, wh - 8);
    ctx.fillRect(wx + 4, wy + wh / 2 - 2, ww - 8, 4);
    // curtains
    ctx.fillStyle = p.curtain;
    ctx.beginPath(); ctx.roundRect ? 0 : 0;
    rr(ctx, wx - 10, wy - 6, 14, wh + 12, 7); ctx.fill();
    rr(ctx, wx + ww - 4, wy - 6, 14, wh + 12, 7); ctx.fill();
    // picture
    if (!o.noArt) {
      rr(ctx, x + w * 0.44, y + h * 0.16, w * 0.15, h * 0.2, 6);
      ctx.fillStyle = "#EFD9B4"; ctx.fill();
      rr(ctx, x + w * 0.452, y + h * 0.175, w * 0.126, h * 0.17, 4);
      ctx.fillStyle = p.accent; ctx.fill();
      ctx.fillStyle = p.soft;
      ctx.beginPath(); ctx.arc(x + w * 0.515, y + h * 0.24, w * 0.026, 0, 7); ctx.fill();
    }
  }
  // plant + lamp
  plant(ctx, x + w * 0.9, floorY + h * 0.04, h * 0.2, p.soft, p.accent);
  lamp(ctx, x + w * 0.36, y, h * 0.1, t);
  ctx.restore();
  // frame
  rr(ctx, x, y, w, h, o.r ?? 22);
  ctx.strokeStyle = "rgba(91,58,37,.16)"; ctx.lineWidth = 3; ctx.stroke();
}

export function elevatorDoors(ctx, x, y, w, h, palIdx, o = {}) {
  const p = HOTEL_PALETTES[palIdx % HOTEL_PALETTES.length];
  rr(ctx, x - 8, y - 8, w + 16, h + 16, 12);
  ctx.fillStyle = shadeHex(p.wall, -28); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, "#B9A98F"); g.addColorStop(0.45, "#E5D9C4"); g.addColorStop(1, "#B0A087");
  rr(ctx, x, y, w, h, 6); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "rgba(91,58,37,.35)"; ctx.lineWidth = 2; ctx.stroke();
  line(ctx, x + w / 2, y + 4, x + w / 2, y + h - 4, "rgba(91,58,37,.35)", 2);
  // indicator
  rr(ctx, x + w / 2 - 24, y - 30, 48, 22, 8);
  ctx.fillStyle = "#3A3340"; ctx.fill();
  txt(ctx, o.floor != null ? String(o.floor) : "13", x + w / 2, y - 13, 16, "#F2C063", { align: "center", font: F.d, weight: 600 });
  // call button
  dot(ctx, x + w + 26, y + h * 0.5, 7, o.broken ? C.red : C.gold);
  dot(ctx, x + w + 26, y + h * 0.5 + 22, 7, "rgba(74,52,40,.25)");
}

// sprites estáticos em cache (mascote, pets)
const artCache = new Map();
function baked(key, wCss, hCss, scale, draw) {
  const k = key + "@" + scale;
  if (artCache.has(k)) return artCache.get(k);
  const c = offscreen(wCss * scale, hCss * scale);
  let img = null;
  if (c) {
    const g = c.getContext("2d");
    g.setTransform(scale, 0, 0, scale, 0, 0);
    draw(g);
    img = c;
  }
  if (artCache.size > 40) artCache.delete(artCache.keys().next().value);
  artCache.set(k, img);
  return img;
}

// personagem principal: Zé do Motor
function drawMascot(ctx, x, y, s, mood = "idle", t = 0) {
  // x,y = pés. s = altura total aprox (px)
  const u = s / 200;
  ctx.save();
  ctx.translate(x, y);
  const bob = mood === "idle" ? Math.sin(t * 2) * 2 * u : 0;
  ctx.translate(0, bob);
  // sombra
  ctx.beginPath(); ctx.ellipse(0, 2, 44 * u, 10 * u, 0, 0, 7);
  ctx.fillStyle = "rgba(74,52,40,.18)"; ctx.fill();
  // pernas
  ctx.fillStyle = "#5A6B7A";
  rr(ctx, -22 * u, -62 * u, 18 * u, 62 * u, 7 * u); ctx.fill();
  rr(ctx, 4 * u, -62 * u, 18 * u, 62 * u, 7 * u); ctx.fill();
  ctx.fillStyle = "#3E4A55";
  rr(ctx, -26 * u, -10 * u, 26 * u, 12 * u, 5 * u); ctx.fill();
  rr(ctx, 2 * u, -10 * u, 26 * u, 12 * u, 5 * u); ctx.fill();
  // torso macacão
  ctx.fillStyle = "#C9793F";
  rr(ctx, -30 * u, -132 * u, 60 * u, 74 * u, 14 * u); ctx.fill();
  // camisa
  ctx.fillStyle = "#E8D7BE";
  ctx.beginPath();
  ctx.moveTo(-16 * u, -132 * u); ctx.lineTo(0, -112 * u); ctx.lineTo(16 * u, -132 * u);
  ctx.lineTo(30 * u, -132 * u); ctx.lineTo(30 * u, -104 * u); ctx.lineTo(-30 * u, -104 * u); ctx.lineTo(-30 * u, -132 * u);
  ctx.closePath(); ctx.fill();
  // alças
  ctx.fillStyle = "#B4652F";
  rr(ctx, -24 * u, -122 * u, 8 * u, 40 * u, 3 * u); ctx.fill();
  rr(ctx, 16 * u, -122 * u, 8 * u, 40 * u, 3 * u); ctx.fill();
  // bolso
  rr(ctx, 8 * u, -104 * u, 16 * u, 14 * u, 3 * u); ctx.fillStyle = "#A85826"; ctx.fill();
  // braços
  const wave = mood === "happy" ? Math.sin(t * 6) * 0.25 : 0;
  ctx.save(); ctx.translate(-30 * u, -122 * u); ctx.rotate(0.15 + wave);
  ctx.fillStyle = "#C9793F"; rr(ctx, -12 * u, 0, 14 * u, 54 * u, 7 * u); ctx.fill();
  dot(ctx, -5 * u, 56 * u, 8 * u, "#E8B98E"); ctx.restore();
  ctx.save(); ctx.translate(30 * u, -122 * u); ctx.rotate(-0.15 - wave);
  ctx.fillStyle = "#C9793F"; rr(ctx, -2 * u, 0, 14 * u, 54 * u, 7 * u); ctx.fill();
  dot(ctx, 5 * u, 56 * u, 8 * u, "#E8B98E"); ctx.restore();
  // cabeça
  ctx.fillStyle = "#E8B98E";
  ctx.beginPath(); ctx.arc(0, -158 * u, 34 * u, 0, 7); ctx.fill();
  // orelhas
  dot(ctx, -33 * u, -155 * u, 7 * u, "#E8B98E"); dot(ctx, 33 * u, -155 * u, 7 * u, "#E8B98E");
  // boné
  ctx.fillStyle = "#3E7C6A";
  ctx.beginPath(); ctx.arc(0, -176 * u, 34 * u, Math.PI, 0); ctx.fill();
  rr(ctx, -42 * u, -180 * u, 52 * u, 8 * u, 4 * u); ctx.fill();
  ctx.fillStyle = "#F2C063"; dot(ctx, 8 * u, -180 * u, 5 * u, "#F2C063");
  // olhos
  const blink = (Math.sin(t * 1.7) > 0.97) ? 0.15 : 1;
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.ellipse(-12 * u, -160 * u, 4.5 * u, 5 * u * blink, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12 * u, -160 * u, 4.5 * u, 5 * u * blink, 0, 0, 7); ctx.fill();
  // sobrancelhas
  ctx.strokeStyle = "#6B4A32"; ctx.lineWidth = 3 * u; ctx.lineCap = "round";
  if (mood === "worried" || mood === "facepalm") {
    line(ctx, -17 * u, -171 * u, -7 * u, -168 * u, "#6B4A32", 3 * u);
    line(ctx, 7 * u, -168 * u, 17 * u, -171 * u, "#6B4A32", 3 * u);
  } else {
    line(ctx, -17 * u, -169 * u, -7 * u, -170 * u, "#6B4A32", 3 * u);
    line(ctx, 7 * u, -170 * u, 17 * u, -169 * u, "#6B4A32", 3 * u);
  }
  // nariz
  dot(ctx, 0, -151 * u, 5 * u, "#D99A72");
  // bigode
  ctx.fillStyle = "#6B4A32";
  ctx.beginPath(); ctx.ellipse(-11 * u, -144 * u, 12 * u, 5 * u, 0.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(11 * u, -144 * u, 12 * u, 5 * u, -0.1, 0, 7); ctx.fill();
  // boca
  ctx.strokeStyle = "#7A4030"; ctx.lineWidth = 3 * u;
  if (mood === "worried" || mood === "facepalm") {
    ctx.beginPath(); ctx.arc(0, -132 * u, 8 * u, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, -136 * u, 8 * u, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  if (mood === "facepalm") {
    ctx.save(); ctx.translate(0, -150 * u); ctx.rotate(-0.3);
    ctx.fillStyle = "#E8B98E"; rr(ctx, -4 * u, -6 * u, 20 * u, 46 * u, 9 * u); ctx.fill();
    ctx.restore();
    txt(ctx, "…", 42 * u, -180 * u, 26 * u, C.ink2, { font: F.d });
  }
  ctx.restore();
}

function drawPet(ctx, id, x, y, s, t = 0) {
  const b = Math.sin(t * 3) * s * 0.03;
  ctx.save(); ctx.translate(x, y + b);
  if (id === "parafuso") {
    ctx.fillStyle = "#B98A5E";
    rr(ctx, -s * 0.42, -s * 0.2, s * 0.84, s * 0.55, s * 0.24); ctx.fill();
    // orelhas
    ctx.fillStyle = "#8B5E3C";
    rr(ctx, -s * 0.5, -s * 0.32, s * 0.2, s * 0.42, s * 0.09); ctx.fill();
    rr(ctx, s * 0.3, -s * 0.32, s * 0.2, s * 0.42, s * 0.09); ctx.fill();
    // rosto
    ctx.fillStyle = "#F3DFC4";
    rr(ctx, -s * 0.2, -s * 0.02, s * 0.4, s * 0.3, s * 0.14); ctx.fill();
    dot(ctx, -s * 0.13, -s * 0.08, s * 0.055, C.ink);
    dot(ctx, s * 0.13, -s * 0.08, s * 0.055, C.ink);
    dot(ctx, 0, s * 0.04, s * 0.06, C.ink);
    // língua
    ctx.fillStyle = C.coral;
    ctx.beginPath(); ctx.ellipse(0, s * 0.16, s * 0.06, s * 0.07, 0, 0, 7); ctx.fill();
    // porca
    ctx.fillStyle = "#8C99A6";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 7;
      const px = s * 0.3 + Math.cos(a) * s * 0.1, py = -s * 0.36 + Math.sin(a) * s * 0.1;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else if (id === "voltinha") {
    ctx.fillStyle = "#6E7C8A";
    rr(ctx, -s * 0.4, -s * 0.16, s * 0.8, s * 0.5, s * 0.22); ctx.fill();
    // orelhas
    ctx.beginPath(); ctx.moveTo(-s * 0.34, -s * 0.24); ctx.lineTo(-s * 0.22, -s * 0.6); ctx.lineTo(-s * 0.02, -s * 0.3); ctx.fillStyle = "#6E7C8A"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.34, -s * 0.24); ctx.lineTo(s * 0.22, -s * 0.6); ctx.lineTo(s * 0.02, -s * 0.3); ctx.fill();
    ctx.fillStyle = "#F0D9B5";
    ctx.beginPath(); ctx.ellipse(0, s * 0.04, s * 0.1, s * 0.07, 0, 0, 7); ctx.fill();
    dot(ctx, -s * 0.14, -s * 0.06, s * 0.05, C.ink);
    dot(ctx, s * 0.14, -s * 0.06, s * 0.05, C.ink);
    // rabo
    ctx.strokeStyle = "#6E7C8A"; ctx.lineWidth = s * 0.09; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(s * 0.38, s * 0.14); ctx.quadraticCurveTo(s * 0.66, s * 0.02, s * 0.54, -s * 0.22); ctx.stroke();
    // estrelinha
    txt(ctx, "✦", 0, -s * 0.5, s * 0.22, C.gold, { align: "center" });
  } else if (id === "graxa") {
    ctx.fillStyle = "#7D8794";
    ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.38, s * 0.28, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.24, -s * 0.12, s * 0.22, 0, 7); ctx.fill();
    dot(ctx, -s * 0.32, s * 0.02, s * 0.12, "#7D8794");
    ctx.beginPath(); ctx.ellipse(s * 0.13, -s * 0.24, s * 0.09, s * 0.11, 0, 0, 7); ctx.fillStyle = "#E8B7B0"; ctx.fill();
    dot(ctx, s * 0.3, -s * 0.16, s * 0.045, C.ink);
    ctx.strokeStyle = "#7D8794"; ctx.lineWidth = s * 0.05;
    ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.3); ctx.lineTo(-s * 0.44, s * 0.42); ctx.stroke();
  } else if (id === "bit") {
    ctx.fillStyle = "#3E4A55";
    rr(ctx, -s * 0.3, -s * 0.3, s * 0.6, s * 0.5, s * 0.14); ctx.fill();
    ctx.strokeStyle = "#3E4A55"; ctx.lineWidth = s * 0.05;
    for (const dx of [-0.34, 0.34]) {
      line(ctx, dx * s, -s * 0.05, dx * s * 1.4, -s * 0.15, "#3E4A55", s * 0.04);
      ctx.beginPath(); ctx.arc(dx * s * 1.42, -s * 0.16, s * 0.12, 0, 7);
      ctx.strokeStyle = "rgba(62,74,85,.6)"; ctx.stroke();
    }
    dot(ctx, 0, -s * 0.06, s * 0.1, C.mint);
    dot(ctx, 0, -s * 0.06, s * 0.04, "#FFF");
    txt(ctx, "●", 0, s * 0.34, s * 0.12, C.coral, { align: "center" });
  } else {
    // Tonninha
    ctx.fillStyle = "#E8A33D";
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.4, s * 0.3, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.06); ctx.lineTo(-s * 0.5, -s * 0.22); ctx.lineTo(-s * 0.34, s * 0.1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.06); ctx.lineTo(s * 0.5, -s * 0.22); ctx.lineTo(s * 0.34, s * 0.1); ctx.fill();
    dot(ctx, -s * 0.12, -s * 0.05, s * 0.05, C.ink);
    dot(ctx, s * 0.12, -s * 0.05, s * 0.05, C.ink);
    ctx.strokeStyle = C.ink; ctx.lineWidth = s * 0.03;
    ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.06, 0, Math.PI); ctx.stroke();
  }
  ctx.restore();
}

export function mascot(ctx, x, y, s, mood = "idle", t = 0) {
  const k = s / 220;
  const bob = mood === "idle" ? Math.sin(t * 2) * 2 * (s / 200) : 0;
  const img = baked("mascot_" + mood, 340, 260, 1.75, (g) => drawMascot(g, 170, 250, 220, mood, 0));
  if (img) {
    ctx.drawImage(img, x - 170 * k, y - 250 * k + bob, 340 * k, 260 * k);
    return;
  }
  drawMascot(ctx, x, y, s, mood, t);
}

export function petDraw(ctx, id, x, y, s, t = 0) {
  const k = s / 100;
  const bob = Math.sin(t * 3) * s * 0.03;
  const img = baked("pet_" + id, 180, 190, 1.5, (g) => drawPet(g, id, 90, 135, 100, 0));
  if (img) {
    ctx.drawImage(img, x - 90 * k, y - 135 * k + bob, 180 * k, 190 * k);
    return;
  }
  drawPet(ctx, id, x, y, s, t);
}

export function logo(ctx, x, y, scale = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  // placa
  rr(ctx, -230, -66, 460, 132, 26);
  const g = ctx.createLinearGradient(0, -66, 0, 66);
  g.addColorStop(0, "#5B3A25"); g.addColorStop(1, "#3B2417");
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "#E8A33D"; ctx.lineWidth = 4; ctx.stroke();
  rr(ctx, -216, -52, 432, 104, 18);
  ctx.strokeStyle = "rgba(232,163,61,.35)"; ctx.lineWidth = 2; ctx.stroke();
  txt(ctx, "ELEVADOR", 0, -14, 30, "#F7EFE1", { align: "center", font: F.d, weight: 600 });
  txt(ctx, "13", -108, 44, 62, C.gold, { align: "center", font: F.d, weight: 700 });
  txt(ctx, "OFICINA DE ENGENHARIA", 28, 36, 15, "#E8CFA8", { align: "center", weight: 700 });
  // brilho
  ctx.globalAlpha = 0.25;
  const sx = -160 + Math.sin(t * 0.7) * 320;
  ctx.fillStyle = "#FFF6DF";
  ctx.beginPath(); ctx.moveTo(sx, -52); ctx.lineTo(sx + 26, -52); ctx.lineTo(sx - 10, 52); ctx.lineTo(sx - 36, 52); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawHotelPoster(ctx, x, y, w, h, hotel, t = 0, noClouds = false) {
  const p = HOTEL_PALETTES[hotel.pal % HOTEL_PALETTES.length];
  ctx.save();
  ctx.beginPath(); rr(ctx, x, y, w, h, 18); ctx.clip();
  // céu
  skyGradient(ctx, x, y, w, h, shadeHex(p.wall, 18), shadeHex(p.curtain, 40));
  // prédio
  const bw = w * 0.52, bh = h * 0.78, bx = x + w * 0.24, by = y + h * 0.16;
  ctx.fillStyle = shadeHex(p.wall, -12);
  rr(ctx, bx, by, bw, bh, 8); ctx.fill();
  ctx.fillStyle = shadeHex(p.wall, -32);
  rr(ctx, bx - 8, by - 12, bw + 16, 18, 6); ctx.fill();
  // janelas
  const cols = 3, rows = 5;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const on = (r + c) % 3 !== 0;
      ctx.fillStyle = on ? "#FFE3A3" : "rgba(90,70,60,.25)";
      rr(ctx, bx + 14 + c * (bw - 28) / cols, by + 20 + r * (bh - 34) / rows, (bw - 40) / cols, (bh - 50) / rows, 4);
      ctx.fill();
    }
  }
  // porta e toldo
  const dx = bx + bw / 2 - w * 0.07;
  ctx.fillStyle = p.accent;
  rr(ctx, dx - 6, by + bh * 0.52, w * 0.14 + 12, 10, 4); ctx.fill();
  ctx.fillStyle = "#5B3A25";
  rr(ctx, dx, by + bh * 0.56, w * 0.14, bh * 0.44, [0, 0, 6, 6]); ctx.fill();
  // tapete
  ctx.fillStyle = p.curtain;
  rr(ctx, dx - 10, y + h - 16, w * 0.14 + 20, 10, 5); ctx.fill();
  // planta
  plant(ctx, x + w * 0.86, y + h - 10, h * 0.17, p.soft, p.accent);
  // placa
  rr(ctx, bx + bw / 2 - w * 0.16, by + bh * 0.06, w * 0.32, 22, 6);
  ctx.fillStyle = "rgba(59,36,23,.85)"; ctx.fill();
  txt(ctx, hotel.name.replace("Hotel ", "").toUpperCase(), bx + bw / 2, by + bh * 0.06 + 16, 13, "#F2C063", { align: "center", weight: 800 });
  if (!noClouds) {
    // nuvens
    ctx.globalAlpha = 0.5 + Math.sin(t * 0.5) * 0.1;
    for (let i = 0; i < 3; i++) {
      const cx = x + ((i * 137 + t * 8) % (w + 80)) - 40;
      ctx.beginPath();
      ctx.arc(cx, y + h * 0.16, 14, 0, 7); ctx.arc(cx + 16, y + h * 0.16 - 6, 18, 0, 7); ctx.arc(cx + 34, y + h * 0.16, 12, 0, 7);
      ctx.fillStyle = "rgba(255,253,248,.55)"; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 18);
  ctx.strokeStyle = "rgba(91,58,37,.18)"; ctx.lineWidth = 3; ctx.stroke();
}

// pôster do hotel: cenário é estático, só as nuvens se movem
export function hotelPoster(ctx, x, y, w, h, hotel, t = 0) {
  const img = baked("poster_" + hotel.name + "_" + w + "x" + h, w, h, 1.5, (g) => drawHotelPoster(g, 0, 0, w, h, hotel, 0, true));
  if (!img) { drawHotelPoster(ctx, x, y, w, h, hotel, t); return; }
  ctx.drawImage(img, x, y, w, h);
  ctx.save();
  rr(ctx, x, y, w, h, 18);
  ctx.clip();
  ctx.globalAlpha = 0.5 + Math.sin(t * 0.5) * 0.1;
  for (let i = 0; i < 3; i++) {
    const cx = x + ((i * 137 + t * 8) % (w + 80)) - 40;
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.16, 14, 0, 7); ctx.arc(cx + 16, y + h * 0.16 - 6, 18, 0, 7); ctx.arc(cx + 34, y + h * 0.16, 12, 0, 7);
    ctx.fillStyle = "rgba(255,253,248,.55)"; ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function iconForSlot(ctx, slot, x, y, s, color = C.woodD) {
  const img = baked("icon_" + slot + "_" + color, 64, 64, 1.5, (g) => drawIconForSlot(g, slot, 32, 32, 48, color));
  const k = s / 48;
  if (img) { ctx.drawImage(img, x - 32 * k, y - 32 * k, 64 * k, 64 * k); return; }
  drawIconForSlot(ctx, slot, x, y, s, color);
}

export function confetti(ctx, t, amount = 90, seed = 1) {
  const cols = [C.gold, C.coral, C.mint, C.blue, "#F2D9A0"];
  for (let i = 0; i < amount; i++) {
    const r = ((i * 9301 + seed * 49297) % 233280) / 233280;
    const sp = 120 + r * 260;
    const x = (r * 1400 + Math.sin(i * 3.1 + t) * 30) % 1400 - 60;
    const y = ((t * sp + i * 97) % 800) - 40;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (1 + r * 2) + i);
    ctx.fillStyle = cols[i % cols.length];
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-4, -2, 8, 5);
    ctx.restore();
  }
}

function drawIconForSlot(ctx, slot, x, y, s, color = C.woodD) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.09; ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (slot === "motor") {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 7; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32); ctx.lineTo(Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 0, s * 0.1, 0, 7); ctx.fill();
  } else if (slot === "cable") {
    ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.4); ctx.bezierCurveTo(-s * 0.1, -s * 0.1, -s * 0.1, s * 0.1, s * 0.1, s * 0.4); ctx.stroke();
    rr(ctx, -s * 0.46, -s * 0.5, s * 0.2, s * 0.16, s * 0.05); ctx.fill();
    rr(ctx, s * 0.26, s * 0.34, s * 0.2, s * 0.16, s * 0.05); ctx.fill();
  } else if (slot === "cabin") {
    rr(ctx, -s * 0.32, -s * 0.36, s * 0.64, s * 0.72, s * 0.08); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.32, -s * 0.02); ctx.lineTo(s * 0.32, -s * 0.02); ctx.stroke();
    dot(ctx, 0, -s * 0.18, s * 0.05, color);
  } else if (slot === "counter") {
    rr(ctx, -s * 0.22, -s * 0.42, s * 0.44, s * 0.84, s * 0.06); ctx.stroke();
    line(ctx, 0, -s * 0.42, 0, s * 0.42, color, s * 0.06);
    line(ctx, -s * 0.22, s * 0.2, s * 0.22, s * 0.2, color, s * 0.06);
  } else if (slot === "brake") {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.14, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.4); ctx.lineTo(-s * 0.16, -s * 0.16); ctx.stroke();
  } else {
    rr(ctx, -s * 0.34, -s * 0.4, s * 0.3, s * 0.8, s * 0.05); ctx.stroke();
    rr(ctx, s * 0.04, -s * 0.4, s * 0.3, s * 0.8, s * 0.05); ctx.stroke();
    dot(ctx, -s * 0.19, 0, s * 0.04, color);
    dot(ctx, s * 0.19, 0, s * 0.04, color);
  }
  ctx.restore();
}
