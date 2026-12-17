// Arte do horror: texturas tematicas, fundos, folhas de animacao e maos em 1a pessoa.
import { W, H } from "./theme.js";
import { rr, clamp, offscreen } from "./ui.js";
import { THEMES } from "./horrorData.js";

export const HUMAN_FW = 128, HUMAN_FH = 192;
export const ENT_FW = 192, ENT_FH = 320;
export const HF = { WALK: 0, IDLE: 4, FEAR: 6, DOWN: 8, RISE: 9 };
export const EF = { IDLE: 0, WALK: 2, ATTACK: 6, STUN: 7 };

function makeCanvas(w, h, fn) {
  const c = offscreen(w, h);
  if (!c) return null;
  const g = c.getContext("2d");
  if (fn) fn(g, w, h);
  return c;
}
function ell(g, x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, 7); g.fillStyle = fill; g.fill(); }
function path(g, pts, fill, stroke, lw = 1) {
  g.beginPath();
  pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function line(g, x1, y1, x2, y2, col, lw = 1) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); }
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hex(c) {
  c = String(c).trim();
  if (c.startsWith("rgb")) { const m = c.match(/[\d.]+/g) || [0, 0, 0]; return [+m[0] || 0, +m[1] || 0, +m[2] || 0]; }
  c = c.replace("#", ""); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}
export function mix(a, b, t) { const x = hex(a), y = hex(b); return `rgb(${Math.round(x[0] + (y[0] - x[0]) * t)},${Math.round(x[1] + (y[1] - x[1]) * t)},${Math.round(x[2] + (y[2] - x[2]) * t)})`; }
export function shade(c, k) { const x = hex(c); return `rgb(${clamp(Math.round(x[0] + 255 * k), 0, 255)},${clamp(Math.round(x[1] + 255 * k), 0, 255)},${clamp(Math.round(x[2] + 255 * k), 0, 255)})`; }
function rgba(c, a) { const x = hex(c); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; }

// ============================= texturas =============================
function wallPaper(g, w, h, T, rng, side) {
  const A = side ? shade(T.wallA, -0.045) : T.wallA, B = side ? shade(T.wallB, -0.045) : T.wallB;
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, shade(A, -0.08)); gr.addColorStop(0.25, A); gr.addColorStop(1, B);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const st = T.style;
  if (st === "paper") {
    for (let x = 0; x < 128; x += 16) { g.fillStyle = "rgba(0,0,0,.13)"; g.fillRect(x, 0, 3, 128); g.fillStyle = "rgba(255,240,220,.07)"; g.fillRect(x + 3, 0, 2, 128); }
    // rasgos de papel
    for (let i = 0; i < 4; i++) {
      const px = 12 + rng() * 100, py = 8 + rng() * 60, pw = 10 + rng() * 22, ph = 8 + rng() * 26;
      g.fillStyle = shade(T.wallB, 0.1); g.beginPath(); g.moveTo(px, py); g.lineTo(px + pw, py + 2); g.lineTo(px + pw * 0.8, py + ph); g.lineTo(px - 2, py + ph * 0.7); g.closePath(); g.fill();
      g.strokeStyle = "rgba(20,10,6,.45)"; g.lineWidth = 1.2; g.stroke();
    }
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(30,16,10,${0.06 + rng() * 0.14})`; ell(g, rng() * 128, 12 + rng() * 86, 4 + rng() * 16, 3 + rng() * 10, g.fillStyle, rng() * 3); }
  } else if (st === "tile") {
    g.fillStyle = shade(B, -0.12); g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const c1 = (x + y) % 2 ? A : mix(A, B, 0.45);
      g.fillStyle = c1; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(x * 32 + 3, y * 32 + 3, 26, 3);
      g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(x * 32 + 3, y * 32 + 26, 26, 4);
    }
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(18,28,24,${0.08 + rng() * 0.18})`; g.fillRect(rng() * 128, 60 + rng() * 50, 2 + rng() * 5, 20 + rng() * 40); }
    g.fillStyle = "rgba(120,30,24,.34)"; ell(g, 88, 74, 14, 5, g.fillStyle, 0.25);
  } else if (st === "damask") {
    g.fillStyle = "rgba(0,0,0,.14)"; for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
      const cx = x * 64 + (y % 2 ? 32 : 0), cy = y * 32 + 18;
      g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4);
      g.fillStyle = rgba(T.trim, 0.22); g.fillRect(-10, -10, 20, 20);
      g.strokeStyle = rgba(T.trim, 0.32); g.lineWidth = 1.4; g.strokeRect(-10, -10, 20, 20);
      g.restore();
    }
    for (let x = 0; x < 128; x += 64) { g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(x - 3, 0, 6, 128); g.fillStyle = rgba(T.trim, 0.25); g.fillRect(x - 1, 0, 2, 128); }
    // sangue escorrendo
    g.fillStyle = "rgba(110,20,24,.5)"; g.beginPath(); g.moveTo(58, 0); g.lineTo(72, 0); g.lineTo(69, 34); g.lineTo(65, 52); g.lineTo(62, 30); g.lineTo(59, 44); g.closePath(); g.fill();
  } else if (st === "checker") {
    g.fillStyle = mix(A, B, 0.35); g.fillRect(0, 0, 128, 56);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? shade(A, 0.06) : shade(mix(A, B, 0.6), -0.04); g.fillRect(x * 16, y * 16 + 8, 15, 15); }
    g.fillStyle = shade(B, -0.12); g.fillRect(0, 56, 128, 72);
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(20,18,12,${0.1 + rng() * 0.2})`; ell(g, rng() * 128, 62 + rng() * 54, 3 + rng() * 9, 2 + rng() * 5, g.fillStyle, rng() * 3); }
    // marcas de faca
    for (let i = 0; i < 5; i++) line(g, 20 + i * 17, 24, 26 + i * 17, 44, "rgba(230,230,215,.35)", 1.3);
    g.fillStyle = rgba(T.trim, 0.75); g.fillRect(0, 54, 128, 4);
  } else if (st === "ornate") {
    for (let x = 0; x < 128; x += 64) for (let y = 16; y < 128; y += 56) {
      g.strokeStyle = rgba(T.trim, 0.55); g.lineWidth = 2.2; g.strokeRect(x + 8, y, 48, 42);
      g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1.2; g.strokeRect(x + 12, y + 4, 40, 34);
      g.fillStyle = rgba(T.accent, 0.12); g.fillRect(x + 12, y + 4, 40, 34);
    }
    g.fillStyle = rgba(T.trim, 0.55); g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6);
    g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 6, 128, 4);
  } else { // charred
    g.fillStyle = "#171016"; g.fillRect(0, 0, 128, 128);
    const gr2 = g.createRadialGradient(64, 70, 6, 64, 70, 90);
    gr2.addColorStop(0, "rgba(180,50,38,.22)"); gr2.addColorStop(0.6, "rgba(70,20,25,.15)"); gr2.addColorStop(1, "rgba(0,0,0,.3)");
    g.fillStyle = gr2; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 7; i++) {
      let x = rng() * 128, y = rng() * 128;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += (rng() - 0.5) * 34; y += 8 + rng() * 18; g.lineTo(x, y); }
      g.strokeStyle = "rgba(0,0,0,.75)"; g.lineWidth = 2.4; g.stroke();
      g.strokeStyle = rng() < 0.5 ? "rgba(255,120,50,.5)" : "rgba(200,60,60,.28)"; g.lineWidth = 1; g.stroke();
    }
    for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(0,0,0,.32)"; ell(g, rng() * 128, rng() * 128, 6 + rng() * 14, 5 + rng() * 12, g.fillStyle, rng() * 3); }
  }
  // rodapé, topo e sujeira
  g.fillStyle = rgba(T.trim, 0.9); g.fillRect(0, 114, 128, 14);
  g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, 110, 128, 4);
  g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(0, 0, 128, 5);
  g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, 5, 128, 3);
  if (T.style !== "charred") {
    for (let i = 0; i < 3; i++) {
      let x = rng() * 128, y = rng() * 30;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += (rng() - 0.5) * 18; y += 8 + rng() * 14; g.lineTo(x, y); }
      g.strokeStyle = "rgba(15,8,6,.4)"; g.lineWidth = 1; g.stroke();
    }
  }
}
function doorTexture(T, rng) {
  const g0 = (g) => {
    g.fillStyle = T.door; g.fillRect(0, 0, 128, 128);
    for (let x = 8; x < 128; x += 23) { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x, 0, 2, 128); g.fillStyle = rgba(T.trim, 0.1); g.fillRect(x + 2, 0, 1, 128); }
    g.fillStyle = rgba(T.trim, 0.85); g.fillRect(0, 110, 128, 18); g.fillStyle = rgba(T.trim, 0.55); g.fillRect(0, 0, 128, 6);
    for (const yy of [16, 68]) { g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; g.strokeRect(20, yy, 88, 38 + (yy ? 0 : 0)); g.strokeStyle = rgba(T.trim, 0.35); g.lineWidth = 1; g.strokeRect(23, yy + 3, 82, 32); }
    // numero do quarto
    g.fillStyle = shade(T.trim, 0.25); g.fillRect(48, 12, 32, 18);
    g.fillStyle = "#1A1218"; g.font = "700 14px Fredoka, sans-serif"; g.textAlign = "center"; g.fillText(String(10 + ((rng() * 4) | 0)), 64, 26);
    ell(g, 108, 68, 4.5, 4.5, T.accent);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(105, 72, 6, 3);
    // arranhões e marca de mão
    for (let i = 0; i < 4; i++) line(g, 34 + i * 6, 74 + rng() * 8, 44 + i * 6, 96 + rng() * 6, "rgba(235,220,200,.25)", 1.2);
    g.fillStyle = "rgba(120,20,20,.55)"; ell(g, 88, 88, 7, 9, g.fillStyle, 0.3);
    g.fillStyle = "rgba(120,20,20,.45)"; for (let i = 0; i < 4; i++) g.fillRect(79 + i * 4, 68, 2, 10);
    if (rng() < 0.5) { g.fillStyle = "rgba(110,20,24,.55)"; g.beginPath(); g.moveTo(40, 34); g.lineTo(52, 34); g.lineTo(49, 62); g.lineTo(45, 48); g.lineTo(42, 70); g.closePath(); g.fill(); }
  };
  return makeCanvas(128, 128, g0);
}
function elevatorDoorTex(T) {
  return makeCanvas(128, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, shade(T.metal, -0.3)); gr.addColorStop(0.25, T.metal); gr.addColorStop(0.45, shade(T.metal, 0.22)); gr.addColorStop(0.5, shade(T.metal, -0.45)); gr.addColorStop(0.55, shade(T.metal, 0.2)); gr.addColorStop(0.78, T.metal); gr.addColorStop(1, shade(T.metal, -0.32));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(62, 0, 4, 128);
    g.fillStyle = shade(T.trim, -0.2); g.fillRect(0, 0, 8, 128); g.fillRect(120, 0, 8, 128); g.fillRect(0, 0, 128, 8);
    g.fillStyle = "#1B1520"; g.fillRect(44, 14, 40, 20);
    g.fillStyle = T.accent; g.font = "700 15px Fredoka, sans-serif"; g.textAlign = "center"; g.fillText("13", 64, 29);
    // sangue e arranhoes
    g.fillStyle = "rgba(110,18,20,.5)"; ell(g, 86, 86, 12, 8, g.fillStyle, -0.4);
    for (let i = 0; i < 4; i++) g.fillRect(80 + i * 4, 88, 2, 12 + i * 3);
    for (let i = 0; i < 5; i++) line(g, 18, 50 + i * 9, 42, 58 + i * 9, "rgba(240,240,230,.22)", 1.2);
  });
}
function pillarTexture(T) {
  return makeCanvas(128, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, shade(T.wallB, -0.28)); gr.addColorStop(0.35, T.wallA); gr.addColorStop(0.7, shade(T.wallB, 0.05)); gr.addColorStop(1, shade(T.wallB, -0.34));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = rgba(T.trim, 0.9); g.fillRect(0, 0, 128, 10); g.fillRect(0, 114, 128, 14);
    g.fillStyle = rgba(T.trim, 0.5); g.fillRect(12, 14, 4, 96); g.fillRect(112, 14, 4, 96);
    g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(0, 106, 128, 8);
    g.fillStyle = "rgba(120,20,20,.35)"; ell(g, 58, 72, 8, 12, g.fillStyle, 0.2);
  });
}
function wardrobeTexture(T) {
  return makeCanvas(128, 128, (g) => {
    g.fillStyle = shade(T.door, -0.12); g.fillRect(0, 0, 128, 128);
    g.fillStyle = shade(T.door, 0.08); g.fillRect(8, 8, 54, 108); g.fillRect(66, 8, 54, 108);
    g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 3; g.strokeRect(8, 8, 54, 108); g.strokeRect(66, 8, 54, 108);
    // frestas / lambri
    for (let side = 0; side < 2; side++) {
      const bx = side ? 74 : 16;
      for (let y = 22; y < 92; y += 12) {
        g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(bx, y, 38, 3);
        g.fillStyle = rgba(T.accent, 0.22); g.fillRect(bx, y + 3, 38, 2);
      }
      ell(g, side ? 64 : 62, 62, 3.5, 9, T.accent);
    }
    g.fillStyle = rgba(T.trim, 0.9); g.fillRect(0, 0, 128, 8); g.fillRect(0, 118, 128, 10);
    g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 8, 128, 4);
    for (let i = 0; i < 3; i++) line(g, 14 + i * 9, 92, 20 + i * 9, 112, "rgba(210,195,170,.2)", 1.1);
  });
}

export function elevatorSprite(ti) {
  const T = THEMES[ti] || THEMES[0];
  return makeCanvas(160, 220, (g) => {
    g.fillStyle = shade(T.metal, -0.45); rr(g, 14, 8, 132, 206, 6); g.fill();
    const gr = g.createLinearGradient(22, 0, 138, 0);
    gr.addColorStop(0, shade(T.metal, -0.25)); gr.addColorStop(0.35, shade(T.metal, 0.18)); gr.addColorStop(0.5, shade(T.metal, -0.4)); gr.addColorStop(0.65, shade(T.metal, 0.16)); gr.addColorStop(1, shade(T.metal, -0.3));
    g.fillStyle = gr; g.fillRect(22, 16, 116, 190);
    g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(79, 16, 3, 190);
    for (let i = 0; i < 3; i++) { g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(24, 40 + i * 44); g.lineTo(136, 40 + i * 44); g.stroke(); }
    g.fillStyle = "#130E18"; rr(g, 52, 2, 56, 24, 4); g.fill();
    g.fillStyle = T.accent; g.font = "700 19px Fredoka, sans-serif"; g.textAlign = "center"; g.fillText("13", 80, 20);
    // botao / sangue
    g.fillStyle = shade(T.trim, 0.15); g.fillRect(140, 104, 8, 24);
    ell(g, 138, 110, 6, 6, "#B8402E");
    g.fillStyle = "rgba(115,18,22,.58)"; ell(g, 46, 150, 12, 18, g.fillStyle, 0.3); ell(g, 104, 170, 10, 14, g.fillStyle, -0.2);
    g.fillStyle = "rgba(115,18,22,.5)"; for (let i = 0; i < 4; i++) g.fillRect(36 + i * 6, 158, 3, 16 + i * 4);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(14, 208, 132, 8);
  });
}

function bgCanvas(ti) {
  const T = THEMES[ti] || THEMES[0];
  return makeCanvas(W, H, (g) => {
    const hz = H * 0.52;
    const sky = g.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, T.sky[0]); sky.addColorStop(0.75, T.sky[1]); sky.addColorStop(1, shade(T.sky[1], 0.08));
    g.fillStyle = sky; g.fillRect(0, 0, W, hz + 2);
    // paineis do teto em perspectiva
    g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const y = hz - 40 - i * 110;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
    for (let i = -5; i <= 5; i++) {
      g.beginPath(); g.moveTo(W / 2 + i * 70, 0); g.lineTo(W / 2 + i * 300, hz); g.stroke();
    }
    // lustre velho
    ell(g, W / 2, hz - 120, 90, 16, "rgba(0,0,0,.35)");
    g.fillStyle = "rgba(232,163,61,.38)"; ell(g, W / 2, hz - 108, 46, 10, g.fillStyle);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(W / 2 - 2, 0, 4, hz - 120);
    const fl = g.createLinearGradient(0, hz, 0, H);
    fl.addColorStop(0, shade(T.floor[0], 0.1)); fl.addColorStop(0.45, T.floor[0]); fl.addColorStop(1, T.floor[1]);
    g.fillStyle = fl; g.fillRect(0, hz, W, H - hz);
    // piso em perspectiva
    g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 1.5;
    for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(W / 2 + i * 26, hz); g.lineTo(W / 2 + i * 190, H); g.stroke(); }
    for (let k = 0; k < 6; k++) {
      const y = hz + Math.pow((k + 1) / 6, 1.7) * (H - hz);
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
    // tapete vermelho gasto
    const rug = g.createLinearGradient(W * 0.15, 0, W * 0.85, 0);
    rug.addColorStop(0, "rgba(90,20,24,0)"); rug.addColorStop(0.2, "rgba(100,22,26,.38)"); rug.addColorStop(0.8, "rgba(100,22,26,.38)"); rug.addColorStop(1, "rgba(90,20,24,0)");
    g.fillStyle = rug; g.beginPath(); g.moveTo(W / 2 - 80, hz); g.lineTo(W / 2 + 80, hz); g.lineTo(W * 0.86, H); g.lineTo(W * 0.14, H); g.closePath(); g.fill();
    // poeira/riscos
    const rng = rngFrom(77 + ti);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.06 + rng() * 0.14})`; ell(g, rng() * W, rng() * H, 2 + rng() * 10, 1 + rng() * 3, g.fillStyle, rng() * 3); }
    if (T.style === "tile") { g.fillStyle = "rgba(180,220,210,.06)"; g.fillRect(0, hz, W, 4); }
    if (T.style === "charred") { for (let i = 0; i < 8; i++) line(g, rng() * W, hz + rng() * (H - hz), rng() * W, hz + rng() * (H - hz), "rgba(232,90,60,.18)", 1.5); }
  });
}

// ============================= escuridao / facho =============================
export function darknessCanvas(r) {
  return makeCanvas(640, 360, (g) => {
    const gr = g.createRadialGradient(320, 195, r * 0.32, 320, 195, r * 3.15);
    gr.addColorStop(0, "rgba(4,3,8,.04)");
    gr.addColorStop(0.32, "rgba(4,3,8,.42)");
    gr.addColorStop(0.62, "rgba(3,2,7,.9)");
    gr.addColorStop(0.85, "rgba(2,2,6,.985)");
    gr.addColorStop(1, "rgba(1,1,4,1)");
    g.fillStyle = gr; g.fillRect(0, 0, 640, 360);
  });
}
export function coneCanvas() {
  return makeCanvas(640, 360, (g) => {
    const gr = g.createRadialGradient(330, 240, 10, 330, 225, 310);
    gr.addColorStop(0, "rgba(255,236,180,.34)"); gr.addColorStop(0.45, "rgba(255,224,160,.14)"); gr.addColorStop(0.78, "rgba(255,214,130,.04)"); gr.addColorStop(1, "rgba(255,214,130,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 640, 360);
  });
}
const beamCache = new Map();
export function beamCanvas(rgb) {
  let c = beamCache.get(rgb);
  if (c) return c;
  c = makeCanvas(640, 360, (g) => {
    const gr = g.createRadialGradient(430, 310, 6, 330, 225, 430);
    gr.addColorStop(0, `rgba(${rgb},.38)`); gr.addColorStop(0.28, `rgba(${rgb},.2)`); gr.addColorStop(0.62, `rgba(${rgb},.06)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 640, 360);
    // feixe em cunha saindo da lanterna
    const cg = g.createLinearGradient(470, 330, 230, 120);
    cg.addColorStop(0, `rgba(${rgb},.22)`); cg.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = cg; g.beginPath(); g.moveTo(500, 360); g.lineTo(250, 70); g.lineTo(560, 130); g.lineTo(640, 360); g.closePath(); g.fill();
  });
  beamCache.set(rgb, c);
  return c;
}

// ============================= sobreviventes (folha 10 quadros 128x192) =============================
const humanCache = new Map();
function drawHumanFrame(g, fr, c1, c2) {
  const skin = "#D8A47E", skinD = "#AE7A58", hair = "#2B1D18", boots = "#221A1E";
  const pants = c2, pantsD = shade(c2, -0.22), jacketD = shade(c1, -0.22), jacketL = shade(c1, 0.12);
  const walking = fr <= 3, idle = fr === 4 || fr === 5, fear = fr === 6 || fr === 7, down = fr === 8, rise = fr === 9;
  // sombra
  g.fillStyle = "rgba(0,0,0,.42)"; g.beginPath(); g.ellipse(64, 181, down ? 48 : 29, 7, 0, 0, 7); g.fill();
  if (down) {
    // corpo caido no chao, sangue
    g.fillStyle = "rgba(120,16,20,.62)"; g.beginPath(); g.ellipse(70, 174, 48, 12, 0.05, 0, 7); g.fill();
    g.fillStyle = "rgba(150,24,26,.5)"; g.beginPath(); g.ellipse(42, 180, 18, 5, 0.1, 0, 7); g.fill();
    g.fillStyle = pantsD; g.beginPath(); g.ellipse(94, 164, 28, 12, 0.2, 0, 7); g.fill();
    g.fillStyle = boots; g.beginPath(); g.ellipse(114, 168, 12, 7, 0.2, 0, 7); g.fill();
    g.fillStyle = c1; g.beginPath(); g.ellipse(64, 152, 30, 17, -0.12, 0, 7); g.fill();
    g.fillStyle = jacketD; g.beginPath(); g.ellipse(54, 164, 22, 8, 0.2, 0, 7); g.fill();
    // braço estendido
    g.fillStyle = c1; g.beginPath(); g.moveTo(40, 150); g.lineTo(18, 158); g.lineTo(14, 168); g.lineTo(38, 166); g.closePath(); g.fill();
    ell(g, 13, 164, 6, 5, skin);
    // cabeca
    ell(g, 34, 146, 15, 14, skin); g.fillStyle = hair; g.beginPath(); g.arc(32, 141, 15, Math.PI * 0.9, Math.PI * 2.05); g.fill();
    ell(g, 24, 150, 3, 5, skinD); g.fillStyle = "#3A1D1A"; ell(g, 30, 150, 4, 2, g.fillStyle, 0.3);
    ell(g, 40, 147, 1.8, 1.8, "#F7EFE1"); ell(g, 28, 148, 1.5, 1.5, "#2A1E1A");
    return;
  }
  let bob = 0, swing = 0, lean = 0, armSwing = 0;
  if (walking) { swing = [0, 1, 0, -1][fr]; bob = Math.abs(swing) * 2; armSwing = -swing; }
  if (idle) bob = fr === 5 ? 1.5 : 0;
  if (fear) { bob = 3; lean = 4; }
  if (rise) { bob = 20; lean = 2; }
  g.save();
  g.translate(0, bob + (rise ? 16 : 0));
  const legL = swing * 7, legR = -swing * 7;
  // pernas
  for (const [lx, off, bend] of [[56, legL, swing * 4], [72, legR, -swing * 4]]) {
    g.fillStyle = pants; g.beginPath(); g.roundRect ? g.roundRect(lx - 8 + off * 0.4, rise ? 140 : 126, 15, rise ? 24 : 40, 5) : g.rect(lx - 8, 126, 15, 40); g.fill();
    g.fillStyle = pantsD; g.fillRect(lx - 8 + off * 0.6, rise ? 150 : 150, 13, 8);
    if (!rise) { g.fillStyle = boots; g.beginPath(); g.roundRect ? g.roundRect(lx - 10 + off, 162, 19, 14, 5) : g.rect(lx - 10 + off, 162, 19, 14); g.fill(); g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(lx - 6 + off, 164, 8, 2); }
  }
  if (rise) { g.fillStyle = pantsD; ell(g, 46, 166, 22, 10, pantsD, 0.3); ell(g, 82, 164, 20, 9, pantsD, -0.2); }
  g.translate(lean * 0.5, 0);
  // tronco / jaqueta
  const torsoY = 70;
  g.fillStyle = jacketD; g.beginPath(); g.moveTo(42, torsoY + 50); g.lineTo(40, torsoY + 8); g.quadraticCurveTo(64, torsoY - 6, 88, torsoY + 8); g.lineTo(86, torsoY + 50); g.closePath(); g.fill();
  g.fillStyle = c1; g.beginPath(); g.moveTo(44, torsoY + 8); g.quadraticCurveTo(64, torsoY - 5, 84, torsoY + 8); g.lineTo(82, torsoY + 44); g.lineTo(48, torsoY + 44); g.closePath(); g.fill();
  // zipper, gola, cinto, bolsos, faixa refletiva
  g.fillStyle = jacketL; g.fillRect(62, torsoY + 6, 4, 40);
  g.fillStyle = "rgba(20,14,12,.5)"; g.fillRect(62, torsoY + 12, 1.5, 32);
  path(g, [[50, torsoY + 4], [64, torsoY + 12], [78, torsoY + 4], [74, torsoY + 16], [64, torsoY + 11], [54, torsoY + 16]], jacketD);
  g.fillStyle = "#F2C063"; g.fillRect(56, torsoY + 14, 4, 3); // cracha
  g.fillStyle = "rgba(232,220,190,.28)"; g.fillRect(46, torsoY + 28, 36, 4);
  g.fillStyle = boots; g.fillRect(46, torsoY + 40, 36, 6); g.fillStyle = "#C8A050"; g.fillRect(61, torsoY + 40, 6, 6);
  g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(48, torsoY + 20, 10, 2); g.fillRect(48, torsoY + 26, 10, 2);
  // mochila alca
  g.strokeStyle = "#3A2E28"; g.lineWidth = 4; g.beginPath(); g.moveTo(52, torsoY + 3); g.quadraticCurveTo(46, torsoY + 22, 50, torsoY + 40); g.stroke();
  // braco esquerdo (tela) / direito lanterna
  const armY = torsoY + 10;
  g.fillStyle = c1; g.beginPath(); g.moveTo(44, armY); g.lineTo(30, armY + 20 + armSwing * 5); g.lineTo(30, armY + 44 + armSwing * 7); g.lineTo(42, armY + 44 + armSwing * 7); g.lineTo(44, armY + 22); g.closePath(); g.fill();
  g.fillStyle = jacketD; g.fillRect(30, armY + 38 + armSwing * 7, 12, 8);
  ell(g, 36, armY + 50 + armSwing * 7, 7, 6, skin);
  // cabeca
  const headY = 52 + (fear ? 2 : 0);
  g.fillStyle = skinD; g.fillRect(57, 60, 14, 12);
  ell(g, 64, headY, 18, 20, skin);
  ell(g, 46, headY + 2, 3.5, 6, skinD);
  // cabelo
  g.fillStyle = hair; g.beginPath(); g.arc(64, headY - 4, 19, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(82, headY - 3); g.quadraticCurveTo(72, headY - 13, 64, headY - 15); g.quadraticCurveTo(53, headY - 12, 46, headY + 1); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.ellipse(57, headY - 12, 9, 4, -0.3, 0, 7); g.fill();
  // rosto
  if (fear) {
    ell(g, 57, headY - 2, 5.5, 5.5, "#F7EFE1"); ell(g, 72, headY - 2, 5.5, 5.5, "#F7EFE1");
    ell(g, 57, headY - 1, 2, 2, "#1C1214"); ell(g, 72, headY - 1, 2, 2, "#1C1214");
    ell(g, 64, headY + 10, 4, 5.5, "#2A0F12");
  } else {
    ell(g, 57, headY - 1, 4.2, idle && fr === 5 ? 1.4 : 2.8, "#F2E8D8"); ell(g, 72, headY - 1, 4.2, idle && fr === 5 ? 1.4 : 2.8, "#F2E8D8");
    if (!(idle && fr === 5)) { ell(g, 57, headY - 1, 1.8, 1.8, "#221518"); ell(g, 72, headY - 1, 1.8, 1.8, "#221518"); }
    g.strokeStyle = hair; g.lineWidth = 2; g.beginPath(); g.moveTo(52, headY - 7); g.lineTo(60, headY - 8); g.moveTo(68, headY - 8); g.lineTo(77, headY - 7); g.stroke();
    g.fillStyle = skinD; g.beginPath(); g.moveTo(64, headY + 2); g.lineTo(67, headY + 6); g.lineTo(62, headY + 6); g.closePath(); g.fill();
    g.strokeStyle = "#5A2B24"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(59, headY + 10); g.quadraticCurveTo(64, headY + 12, 70, headY + 9); g.stroke();
    g.fillStyle = "rgba(180,90,70,.35)"; ell(g, 51, headY + 7, 3, 2, g.fillStyle);
  }
  // braco direito + lanterna
  const handX = fear ? 88 : 95, handY = armY + 26 + (fear ? -8 : 0) + bob * -0.3;
  g.fillStyle = c1; g.beginPath(); g.moveTo(82, armY); g.quadraticCurveTo(94, armY + 8, handX, handY); g.lineTo(handX - 5, handY + 13); g.quadraticCurveTo(84, armY + 28, 72, armY + 22); g.closePath(); g.fill();
  g.fillStyle = jacketD; g.beginPath(); g.moveTo(88, armY + 10); g.lineTo(handX, handY); g.lineTo(handX - 5, handY + 13); g.lineTo(83, armY + 23); g.closePath(); g.fill();
  ell(g, handX - 2, handY + 3, 7, 6, skin);
  // lanterna
  g.save(); g.translate(handX + 2, handY + 4); g.rotate(fear ? -0.35 : 0.15);
  g.fillStyle = "#3A3C42"; g.fillRect(-4, -6, 22, 11); g.fillStyle = "#6B6E76"; g.fillRect(14, -8, 6, 15); g.fillStyle = "#FFE9A8"; g.fillRect(19, -7, 3, 13);
  g.restore();
  // brilho da lanterna
  const gl = g.createRadialGradient(handX + 22, handY + 2, 1, handX + 22, handY + 2, 28);
  gl.addColorStop(0, "rgba(255,236,170,.55)"); gl.addColorStop(1, "rgba(255,224,140,0)");
  g.fillStyle = gl; g.beginPath(); g.arc(handX + 20, handY + 2, 28, 0, 7); g.fill();
  g.restore();
  if (rise) { g.fillStyle = "rgba(120,16,20,.45)"; g.beginPath(); g.ellipse(64, 178, 32, 6, 0, 0, 7); g.fill(); }
}
export function getHumanSheet(c1, c2) {
  const key = c1 + "|" + c2;
  let c = humanCache.get(key);
  if (c) return c;
  c = makeCanvas(HUMAN_FW * 10, HUMAN_FH, (g) => {
    for (let f = 0; f < 10; f++) { g.save(); g.translate(f * HUMAN_FW, 0); drawHumanFrame(g, f, c1, c2); g.restore(); }
  });
  humanCache.set(key, c);
  return c;
}

// ============================= porteiro (folha 8 quadros 192x320) =============================
function drawClawHand(g, x, y, ang, size, skin, skinD, claws = true) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(size, size);
  // palma
  g.fillStyle = skinD; g.beginPath(); g.ellipse(0, 0, 10, 8, 0, 0, 7); g.fill();
  g.fillStyle = skin; g.beginPath(); g.ellipse(1, -1, 8.5, 6.8, 0, 0, 7); g.fill();
  // dedos longos
  const fingers = [[-6, -5, -0.42, 26], [-1, -6, -0.12, 30], [4, -5, 0.18, 28], [8, -2, 0.48, 23]];
  for (const [fx, fy, fa, len] of fingers) {
    g.save(); g.translate(fx, fy); g.rotate(fa);
    g.strokeStyle = skinD; g.lineWidth = 4.3; g.lineCap = "round"; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-1, -len * 0.55, 2, -len); g.stroke();
    g.strokeStyle = skin; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.5, -len * 0.55, 2, -len * 0.94); g.stroke();
    g.fillStyle = "#7D1818"; g.beginPath(); g.ellipse(2, -len * 0.96, 2.2, 2.4, 0, 0, 7); g.fill();
    if (claws) { g.strokeStyle = "#2A1416"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(2, -len * 0.96); g.lineTo(3, -len * 1.17); g.stroke(); }
    g.restore();
  }
  // polegar
  g.strokeStyle = skinD; g.lineWidth = 4.2; g.lineCap = "round"; g.beginPath(); g.moveTo(-7, 1); g.quadraticCurveTo(-16, 3, -18, 12); g.stroke();
  g.strokeStyle = skin; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-7, 1); g.quadraticCurveTo(-15, 3, -17, 11); g.stroke();
  g.fillStyle = "rgba(125,24,24,.75)"; g.beginPath(); g.ellipse(1, 2, 5, 3, 0, 0, 7); g.fill();
  g.restore();
}
function drawArm(g, sx, sy, ex, ey, wx, wy, handAng, handSize, sleeve, skin, skinD, sleeveD) {
  g.lineCap = "round"; g.lineJoin = "round";
  // manga (ombro -> cotovelo)
  g.strokeStyle = sleeveD; g.lineWidth = 19; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo((sx + ex) / 2 + 3, (sy + ey) / 2, ex, ey); g.stroke();
  g.strokeStyle = sleeve; g.lineWidth = 14; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo((sx + ex) / 2 + 2, (sy + ey) / 2, ex, ey); g.stroke();
  // rasgos da manga
  g.fillStyle = sleeveD; g.beginPath(); g.moveTo(ex - 9, ey - 4); g.lineTo(ex - 15, ey + 12); g.lineTo(ex - 5, ey + 7); g.lineTo(ex - 1, ey + 16); g.lineTo(ex + 6, ey + 3); g.closePath(); g.fill();
  // antebraco descarnado
  g.strokeStyle = "rgba(40,20,24,.8)"; g.lineWidth = 12; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo((ex + wx) / 2 + 2, (ey + wy) / 2, wx, wy); g.stroke();
  g.strokeStyle = skinD; g.lineWidth = 9; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo((ex + wx) / 2 + 2, (ey + wy) / 2, wx, wy); g.stroke();
  g.strokeStyle = skin; g.lineWidth = 6; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo((ex + wx) / 2, (ey + wy) / 2, wx, wy); g.stroke();
  // veias / tendoes
  g.strokeStyle = "rgba(70,84,86,.45)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ex + 2, ey + 4); g.quadraticCurveTo((ex + wx) / 2 + 4, (ey + wy) / 2, wx + 2, wy - 2); g.stroke();
  // sangue seco no antebraco
  g.fillStyle = "rgba(110,20,22,.55)"; g.beginPath(); g.ellipse((ex + wx * 2) / 3 + 2, (ey + wy * 2) / 3, 5, 12, -0.2, 0, 7); g.fill();
  drawClawHand(g, wx, wy, handAng, handSize, skin, skinD, true);
}
// A Porteira: hospede de olhos claros, trancas longas, oculos escuros e blusa azul.
function drawBraid(g, x, y, len, w, curl, hair, hairD, hairL, bead) {
  const n = Math.max(9, Math.round(len / 5.5));
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const bx = x + Math.sin(t * 2.1 + curl) * w * 0.7 + curl * 5 * t;
    const by = y + len * t;
    const ww = w * (1 - t * 0.34);
    ell(g, bx, by, ww * 0.72, ww * 0.86, hairD);
    ell(g, bx - ww * 0.12, by - ww * 0.1, ww * 0.5, ww * 0.62, hair);
    ell(g, bx - ww * 0.26, by - ww * 0.24, ww * 0.22, ww * 0.28, hairL);
  }
  if (bead) {
    const bx = x + Math.sin(2.1 + curl) * w * 0.7 + curl * 5, by = y + len;
    ell(g, bx, by, 2.9, 3.8, bead);
    ell(g, bx - 0.8, by - 1, 1.2, 1.5, "rgba(255,240,190,.75)");
  }
}
function drawPorterHead(g, x, y, tilt, sc, mouthOpen, eyeRoll) {
  const skin = "#7C5341", skinD = "#4B3127", skinL = "#9C6D56";
  const blood = "#7C1719", bloodL = "#AC2723";
  const hair = "#171116", hairD = "#0C090D", hairL = "#3B2C34";
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(sc * 0.9, sc);
  // pescoco longo e fino
  g.fillStyle = skinD; g.beginPath(); g.moveTo(-15, 24); g.quadraticCurveTo(-7, 36, -9, 58); g.lineTo(7, 60); g.quadraticCurveTo(9, 40, 11, 24); g.closePath(); g.fill();
  g.fillStyle = skin; g.beginPath(); g.moveTo(-11, 24); g.quadraticCurveTo(-4, 36, -5, 56); g.lineTo(3, 56); g.quadraticCurveTo(5, 38, 8, 24); g.closePath(); g.fill();
  g.strokeStyle = "rgba(42,24,22,.55)"; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(-4, 30); g.quadraticCurveTo(0, 42, -1, 56); g.stroke();
  g.beginPath(); g.moveTo(5, 30); g.quadraticCurveTo(6, 44, 5, 55); g.stroke();
  // cranio em perfil 3/4 virado para a direita
  const skull = g.createLinearGradient(-22, -28, 30, 30);
  skull.addColorStop(0, skinD); skull.addColorStop(0.42, skin); skull.addColorStop(1, skinL);
  g.fillStyle = skull;
  g.beginPath();
  g.moveTo(-19, -4); g.quadraticCurveTo(-23, -25, -5, -32); g.quadraticCurveTo(13, -38, 22, -21);
  g.quadraticCurveTo(27, -13, 25, -5); g.lineTo(27, 2); g.quadraticCurveTo(33, 8, 34, 13); g.lineTo(25, 14);
  g.quadraticCurveTo(27, 18, 25, 20); g.quadraticCurveTo(28, 25, 22, 28); g.quadraticCurveTo(20, 36, 11, 36);
  g.quadraticCurveTo(2, 37, -8, 28); g.quadraticCurveTo(-18, 17, -19, -4);
  g.closePath(); g.fill();
  // sombra da face e maca do rosto
  g.fillStyle = "rgba(52,30,26,.42)"; g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(-7, 12, -3, 24); g.quadraticCurveTo(-13, 18, -17, 6); g.closePath(); g.fill();
  g.strokeStyle = "rgba(58,34,30,.45)"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(6, 5); g.quadraticCurveTo(11, 13, 7, 20); g.stroke();
  // orelha e brinco dourado
  ell(g, -11, 3, 4.2, 7.4, skinD, -0.2);
  g.strokeStyle = "rgba(38,20,20,.65)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(-11, 3, 2, 4.2, -0.2, 0, 7); g.stroke();
  g.strokeStyle = "#D9A441"; g.lineWidth = 1.6; g.beginPath(); g.arc(-11, 11, 3, 0, 7); g.stroke();
  // cabelo puxado e raizes das trancas
  g.fillStyle = hair; g.beginPath(); g.moveTo(-22, -2); g.quadraticCurveTo(-28, -30, -4, -38); g.quadraticCurveTo(15, -43, 25, -24); g.quadraticCurveTo(28, -18, 24, -14); g.quadraticCurveTo(18, -24, 6, -25); g.quadraticCurveTo(-9, -22, -14, -2); g.closePath(); g.fill();
  g.fillStyle = hairL; g.beginPath(); g.moveTo(-16, -30); g.quadraticCurveTo(-2, -37, 14, -32); g.quadraticCurveTo(2, -31, -9, -25); g.closePath(); g.fill();
  g.strokeStyle = hairL; g.lineWidth = 1;
  for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.28; g.beginPath(); g.moveTo(-8 + Math.cos(a) * 6, -26 + Math.sin(a) * 8); g.lineTo(-10 + Math.cos(a) * 15, -14 + Math.sin(a) * 15); g.stroke(); }
  for (let i = 0; i < 5; i++) ell(g, -16 + i * 8, -24 + (i % 2) * 3, 3.4, 3, hairD);
  // oculos retangulares finos com dobradica dourada
  g.fillStyle = "rgba(190,215,225,.18)";
  rr(g, 11, -12.5, 15, 9.5, 3); g.fill();
  rr(g, -4, -11.5, 10, 8.5, 2.6); g.fill();
  g.strokeStyle = "#0E0B12"; g.lineWidth = 2.2;
  rr(g, 11, -12.5, 15, 9.5, 3); g.stroke();
  rr(g, -4, -11.5, 10, 8.5, 2.6); g.stroke();
  line(g, 6.4, -8.6, 11, -8.6, "#0E0B12", 1.8);
  line(g, -4, -10, -11, -7, "#0E0B12", 1.5);
  line(g, -9.4, -8, -7.2, -8, "#C9A227", 2.2);
  // reflexos e rachadura na lente
  g.strokeStyle = "rgba(230,245,255,.55)"; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(12, -11); g.lineTo(16, -3); g.moveTo(17, -12); g.lineTo(20, -6); g.stroke();
  g.strokeStyle = "rgba(235,245,250,.7)"; g.lineWidth = 0.9;
  g.beginPath(); g.moveTo(19, -13); g.lineTo(21, -8); g.lineTo(18, -5); g.stroke();
  // olhos atras das lentes
  if (eyeRoll) {
    ell(g, 18, -8, 3, 3, "#E8E1D2");
    ell(g, 18, -8, 1.2, 1.3, "#1A1014");
  } else {
    ell(g, 18, -8, 2.8, 2.9, "#CFC5B2");
    ell(g, 19, -7.8, 1.4, 1.6, "#140E12");
  }
  ell(g, 0.5, -8, 2.2, 2.3, "#CFC5B2"); ell(g, 0.9, -7.9, 1.1, 1.2, "#140E12");
  g.strokeStyle = "rgba(30,18,18,.8)"; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(15, -10.4); g.quadraticCurveTo(18, -11.4, 21, -10.2); g.stroke();
  g.beginPath(); g.moveTo(-1.5, -9.6); g.quadraticCurveTo(0.5, -10.6, 2.5, -9.4); g.stroke();
  g.strokeStyle = "#1A1216"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(7, -16.6); g.quadraticCurveTo(17, -19.4, 26, -15); g.stroke();
  // nariz e narina
  g.fillStyle = "rgba(36,20,20,.8)"; g.beginPath(); g.ellipse(28, 12.5, 2.6, 1.8, 0.3, 0, 7); g.fill();
  g.strokeStyle = "rgba(70,44,40,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(24, 0); g.lineTo(26, 8); g.stroke();
  g.strokeStyle = "rgba(60,36,32,.35)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(22, -2); g.lineTo(24, 1); g.stroke();
  // boca larga demais
  const open = mouthOpen || 0;
  g.fillStyle = "#180A0D";
  g.beginPath(); g.moveTo(1, 18); g.quadraticCurveTo(14, 15 + open * 2, 28, 17); g.quadraticCurveTo(24, 25 + open * 1.2, 13, 26 + open * 1.5); g.quadraticCurveTo(4, 25 + open, 1, 18); g.closePath(); g.fill();
  g.fillStyle = "#D9D0B8";
  const teeth = [[4, 19, 3, 4], [8, 19, 3, 4.6], [12, 18.5, 3, 4.2], [16, 18, 3, 4.6], [20, 17.6, 2.6, 4], [24, 17.4, 2.2, 3.6], [6, 23 + open * 0.6, 2.8, 2.8], [10, 24 + open * 0.8, 2.4, 3.2], [15, 24 + open * 0.9, 2.4, 3], [19, 23.4 + open * 0.9, 2.2, 2.8]];
  for (const [tx, ty, tw, th] of teeth) g.fillRect(tx, ty, tw, th);
  g.fillStyle = "rgba(120,20,24,.85)"; g.fillRect(3, 17.5, 25, 1.6);
  g.fillStyle = blood; g.beginPath(); g.moveTo(6, 22); g.lineTo(13, 23 + open * 0.6); g.lineTo(21, 22); g.lineTo(20, 31 + open * 0.4); g.lineTo(16, 26); g.lineTo(14, 40 + open); g.lineTo(12, 28); g.lineTo(9, 34); g.closePath(); g.fill();
  g.fillStyle = bloodL; g.fillRect(13.4, 24, 2, 13 + open);
  ell(g, 26, 22, 3, 5, "rgba(124,23,25,.7)", 0.4);
  // arranhoes no rosto
  g.strokeStyle = "rgba(120,26,28,.7)"; g.lineWidth = 1.3;
  g.beginPath(); g.moveTo(20, 5); g.lineTo(24, 9); g.moveTo(22, 4); g.lineTo(25, 8); g.moveTo(24, 4); g.lineTo(27, 7); g.stroke();
  g.restore();
}
function drawPorterFrame(g, fr) {
  const skin = "#7C5341", skinD = "#4B3127", skinL = "#9C6D56";
  const tank = "#2E4C9E", tankD = "#1B2F63", tankL = "#4A6FC8";
  const jeans = "#26262E", jeansD = "#17171D";
  const blood = "#7C1719", bloodL = "#AC2723";
  const hair = "#171116", hairD = "#0C090D", hairL = "#3B2C34";
  const idle = fr <= 1, walking = fr >= 2 && fr <= 5, attack = fr === 6, stunned = fr === 7;
  const st = walking ? [-1, 0, 1, 0][fr - 2] : 0;
  const bob = idle ? (fr === 1 ? 3 : 0) : walking ? Math.abs(st) * 4 - 2 : attack ? 12 : -6;
  const sway = idle ? (fr === 1 ? 0.05 : 0) : walking ? st * 0.07 : attack ? 0.2 : -0.16;
  const headTilt = idle ? (fr === 1 ? 0.22 : 0.08) : walking ? 0.16 + st * 0.06 : attack ? 0.28 : -0.5;
  const reach = walking ? 0.4 + (fr - 2) * 0.12 : 0;
  g.save();
  // sombra no chao
  g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.ellipse(96, 303, attack ? 58 : 42, 10, 0, 0, 7); g.fill();
  if (stunned) {
    const gl = g.createRadialGradient(96, 160, 20, 96, 160, 150);
    gl.addColorStop(0, "rgba(160,230,255,.22)"); gl.addColorStop(0.6, "rgba(120,200,255,.08)"); gl.addColorStop(1, "rgba(120,200,255,0)");
    g.fillStyle = gl; g.fillRect(0, 0, 192, 320);
  }
  if (attack) { g.translate(0, 4); g.scale(1.06, 1.06); g.translate(-6, -18); }
  g.translate(96, 200 + bob); g.rotate(sway); g.translate(-96, -200);
  // ===== pernas (calca escura) =====
  for (const side of [-1, 1]) {
    const hipX = 96 + side * 10, baseKneeX = 96 + side * (13 + (attack ? 12 : 0)), footX = 96 + side * (16 + (attack ? 22 : stunned ? 12 : 0)) + (walking ? -st * side * 18 : 0);
    const hipY = 188, kneeY = 244 - (attack ? 10 : 0), footY = 300;
    g.lineCap = "round";
    g.strokeStyle = jeansD; g.lineWidth = 15; g.beginPath(); g.moveTo(hipX, hipY); g.quadraticCurveTo(baseKneeX + side * 4, kneeY - 16, baseKneeX, kneeY); g.lineTo(footX, footY - 8); g.stroke();
    g.strokeStyle = jeans; g.lineWidth = 10; g.beginPath(); g.moveTo(hipX, hipY); g.quadraticCurveTo(baseKneeX + side * 3, kneeY - 16, baseKneeX, kneeY); g.lineTo(footX, footY - 10); g.stroke();
    // rasgo no joelho e pele
    g.strokeStyle = skinD; g.lineWidth = 3; g.beginPath(); g.moveTo((baseKneeX + footX) / 2, (kneeY + footY) / 2); g.lineTo(footX + side * 2, footY - 4); g.stroke();
    // pe alongado
    g.fillStyle = skinD; g.beginPath(); g.moveTo(footX - 8, footY - 6); g.quadraticCurveTo(footX + side * 6 + 14, footY - 2, footX + side * 8 + 20, footY + 5); g.quadraticCurveTo(footX + 2, footY + 9, footX - 10, footY + 4); g.closePath(); g.fill();
    g.fillStyle = blood; g.fillRect(footX + side * 4, footY + 2, 8, 3);
  }
  // ===== trancas de tras =====
  for (let i = 0; i < 5; i++) drawBraid(g, 78 + i * 9.5, 48, 122 + (i % 3) * 20, 7.2, i % 2 ? 0.4 : -0.35, hair, hairD, hairL, i % 2 ? "#C9A227" : null);
  // ===== braco de tras =====
  if (attack) {
    drawArm(g, 68, 108, 36, 138, 18, 172, -2.2, 1.15, skin, skin, skinD, skinD);
  } else if (stunned) {
    drawArm(g, 68, 108, 40, 88, 34, 48, -0.4, 1, skin, skin, skinD, skinD);
  } else {
    const sw = walking ? st * 10 : 0;
    drawArm(g, 68, 110, 48 + sw, 158, 44 + sw + reach * 8, 214 - reach * 26, -0.25 - reach * 1.1, 0.95, skin, skin, skinD, skinD);
  }
  // ===== tronco / blusa azul =====
  // pele do colo antes da blusa
  g.fillStyle = skin; g.beginPath(); g.moveTo(80, 102); g.quadraticCurveTo(96, 124, 112, 102); g.lineTo(116, 112); g.quadraticCurveTo(96, 132, 76, 112); g.closePath(); g.fill();
  // corpo da blusa
  g.fillStyle = tank; g.beginPath(); g.moveTo(76, 104); g.quadraticCurveTo(96, 94 + (attack ? 12 : 0), 116, 106); g.quadraticCurveTo(128, 140, 120, 188); g.lineTo(72, 188); g.quadraticCurveTo(64, 140, 76, 104); g.closePath(); g.fill();
  // alcas finas
  g.strokeStyle = tank; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.moveTo(82, 106); g.lineTo(87, 94); g.stroke();
  g.beginPath(); g.moveTo(110, 106); g.lineTo(105, 94); g.stroke();
  // sombreado e brilho do tecido
  g.fillStyle = tankD; g.beginPath(); g.moveTo(76, 104); g.quadraticCurveTo(68, 142, 74, 188); g.lineTo(84, 188); g.quadraticCurveTo(76, 142, 82, 106); g.closePath(); g.fill();
  g.fillStyle = tankL; g.beginPath(); g.moveTo(110, 108); g.quadraticCurveTo(122, 140, 116, 186); g.lineTo(108, 186); g.quadraticCurveTo(114, 142, 100, 108); g.closePath(); g.fill();
  // dobra da blusa na cintura
  g.strokeStyle = tankD; g.lineWidth = 2; g.beginPath(); g.moveTo(76, 172); g.quadraticCurveTo(96, 180, 118, 170); g.stroke();
  // barra rasgada
  g.fillStyle = tankD; g.beginPath(); g.moveTo(72, 184); g.lineTo(82, 202); g.lineTo(90, 186); g.lineTo(98, 204); g.lineTo(106, 186); g.lineTo(114, 200); g.lineTo(120, 184); g.closePath(); g.fill();
  // ferida lateral com costelas
  const cav = g.createRadialGradient(82, 146, 3, 82, 148, 26);
  cav.addColorStop(0, "#2B0D12"); cav.addColorStop(0.7, "#4A141B"); cav.addColorStop(1, "rgba(60,22,26,.1)");
  g.fillStyle = cav; g.beginPath(); g.moveTo(76, 128); g.quadraticCurveTo(86, 122, 90, 132); g.quadraticCurveTo(92, 152, 84, 168); g.quadraticCurveTo(76, 160, 74, 144); g.closePath(); g.fill();
  g.fillStyle = tankD; for (const [px, py] of [[76, 128], [90, 132], [84, 168]]) { g.beginPath(); g.arc(px, py, 3.5, 0, 7); g.fill(); }
  for (let i = 0; i < 4; i++) {
    const ry = 132 + i * 9;
    g.strokeStyle = "rgba(20,8,10,.7)"; g.lineWidth = 5; g.beginPath(); g.moveTo(76, ry + 3); g.quadraticCurveTo(82, ry - 4, 89, ry + 3); g.stroke();
    g.strokeStyle = i % 2 ? "#D7CDB6" : "#BCB29C"; g.lineWidth = 2.8; g.beginPath(); g.moveTo(76, ry + 2); g.quadraticCurveTo(82, ry - 4, 89, ry + 2); g.stroke();
  }
  g.fillStyle = blood; g.beginPath(); g.moveTo(80, 150); g.lineTo(86, 150); g.lineTo(84, 178); g.lineTo(82, 166); g.lineTo(80, 182); g.closePath(); g.fill();
  // sangue na blusa
  g.fillStyle = "rgba(110,20,22,.55)"; ell(g, 116, 156, 8, 13, g.fillStyle, -0.2); ell(g, 76, 120, 4, 7, g.fillStyle, 0.3);
  // alfinete 13 no peito
  g.save(); g.translate(108, 124); g.rotate(-0.1);
  g.fillStyle = "#9B7B3A"; rr(g, -7, -7, 14, 15, 2); g.fill();
  g.fillStyle = "#2A1810"; g.font = "700 9px Fredoka, sans-serif"; g.textAlign = "center"; g.fillText("13", 0, 3);
  g.restore();
  // ===== pescoco + cabeca =====
  g.save(); g.translate(0, (attack ? -6 : 0)); drawPorterHead(g, 103, 64, headTilt, attack ? 1.12 : 1, attack ? 7 : 0, stunned); g.restore();
  // ===== trancas da frente =====
  drawBraid(g, 82, 50, 108, 6.2, -0.5, hair, hairD, hairL, "#C9A227");
  drawBraid(g, 132, 48, 96, 5.8, 0.55, hair, hairD, hairL, null);
  // ===== braco da frente =====
  if (attack) {
    drawArm(g, 124, 106, 164, 128, 176, 162, 2.5, 1.28, skin, skin, skinD, skinD);
    drawClawHand(g, 98, 158, -0.2, 1.55, skin, skinD, true);
    g.strokeStyle = skinD; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.moveTo(78, 118); g.quadraticCurveTo(72, 140, 98, 158); g.stroke();
    g.strokeStyle = skin; g.lineWidth = 9; g.beginPath(); g.moveTo(72, 136); g.quadraticCurveTo(80, 150, 98, 158); g.stroke();
  } else if (stunned) {
    drawArm(g, 124, 108, 150, 82, 160, 46, 0.7, 1.1, skin, skin, skinD, skinD);
  } else {
    const sw = walking ? -st * 12 : 0;
    const ext = reach * 54;
    drawArm(g, 124, 108, 150 + sw * 0.4, 152 - ext * 0.2, 142 + sw + ext, 206 - ext * 0.9, -0.1 - reach * 1.15, 1, skin, skin, skinD, skinD);
  }
  // ===== sangue pingando / glitch =====
  g.fillStyle = "rgba(140,22,24,.75)";
  for (let i = 0; i < 4; i++) { const dx = 86 + i * 7, dy = 218 + ((i * 37) % 56); g.beginPath(); g.ellipse(dx, dy, 1.8, 4 + (i % 2) * 3, 0, 0, 7); g.fill(); }
  if (stunned) {
    for (let a = 0; a < 3; a++) {
      g.strokeStyle = a === 0 ? "rgba(220,248,255,.9)" : "rgba(130,215,255,.65)"; g.lineWidth = a === 0 ? 2.2 : 1.4;
      g.beginPath();
      let px = 38 + a * 52, py = 44 + a * 16;
      g.moveTo(px, py);
      for (let j = 0; j < 8; j++) { px += (j % 2 ? 15 : -9) + a * 2; py += 26 + (j % 3) * 3; g.lineTo(px, py); }
      g.stroke();
    }
    g.fillStyle = "rgba(170,230,255,.7)";
    for (let i = 0; i < 8; i++) { const ex = 30 + (i * 53) % 140, ey = 30 + (i * 71) % 230; g.beginPath(); g.arc(ex, ey, 2 + i % 2, 0, 7); g.fill(); }
  }
  g.restore();
}

export function getPorterSheet() {
  return makeCanvas(ENT_FW * 8, ENT_FH, (g) => {
    for (let f = 0; f < 8; f++) {
      g.save();
      g.beginPath(); g.rect(f * ENT_FW, 0, ENT_FW, ENT_FH); g.clip();
      g.translate(f * ENT_FW, 0);
      drawPorterFrame(g, f);
      g.restore();
    }
  });
}

// ============================= itens =============================
export function itemSprite(kind) {
  return makeCanvas(96, 96, (g) => {
    g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.ellipse(48, 86, 28, 6.5, 0, 0, 7); g.fill();
    if (kind === "part") {
      const gl = g.createRadialGradient(48, 46, 6, 48, 46, 44);
      gl.addColorStop(0, "rgba(255,214,130,.4)"); gl.addColorStop(1, "rgba(255,190,90,0)");
      g.fillStyle = gl; g.beginPath(); g.arc(48, 46, 44, 0, 7); g.fill();
      g.save(); g.translate(48, 44); g.rotate(0.2);
      g.fillStyle = "#6B4A2B"; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); rr(g, -6, -31, 12, 14, 3); g.fill(); g.restore(); }
      const cg = g.createLinearGradient(-24, -24, 24, 24); cg.addColorStop(0, "#D9A05C"); cg.addColorStop(0.5, "#A8703C"); cg.addColorStop(1, "#6B4424");
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,230,180,.4)"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke();
      g.fillStyle = "#2A1C12"; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
      g.fillStyle = "#F2C063"; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill();
      g.restore();
    } else if (kind === "fuse") {
      const gl = g.createRadialGradient(48, 46, 4, 48, 46, 40);
      gl.addColorStop(0, "rgba(140,220,255,.45)"); gl.addColorStop(1, "rgba(90,180,255,0)");
      g.fillStyle = gl; g.beginPath(); g.arc(48, 46, 40, 0, 7); g.fill();
      g.save(); g.translate(48, 47); g.rotate(-0.62);
      const bg = g.createLinearGradient(0, -13, 0, 13); bg.addColorStop(0, "rgba(220,245,255,.9)"); bg.addColorStop(0.45, "rgba(130,190,220,.55)"); bg.addColorStop(1, "rgba(50,90,120,.75)");
      g.fillStyle = bg; rr(g, -25, -13, 50, 26, 10); g.fill();
      g.strokeStyle = "rgba(230,250,255,.5)"; g.lineWidth = 2; g.stroke();
      g.fillStyle = "#B98A45"; rr(g, -36, -15, 14, 30, 4); g.fill(); rr(g, 22, -15, 14, 30, 4); g.fill();
      g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(-32, -11, 6, 8); g.fillRect(26, -11, 6, 8);
      g.strokeStyle = "#FFE38A"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-18, 0); g.lineTo(-8, -6); g.lineTo(0, 6); g.lineTo(8, -6); g.lineTo(18, 0); g.stroke();
      g.fillStyle = "#FFF2B0"; g.beginPath(); g.arc(-8, -6, 2.2, 0, 7); g.arc(8, -6, 2.2, 0, 7); g.fill();
      g.restore();
    } else if (kind === "lever") {
      g.fillStyle = "rgba(255,190,90,.22)"; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill();
      g.fillStyle = "#3B2C25"; rr(g, 20, 34, 56, 46, 7); g.fill();
      g.strokeStyle = "#C79A4B"; g.lineWidth = 2.5; rr(g, 24, 38, 48, 38, 5); g.stroke();
      g.fillStyle = "#1B1416"; rr(g, 38, 54, 20, 12, 3); g.fill();
      g.fillStyle = "#F2C063"; g.fillRect(41, 58, 14, 4);
      // alavanca
      g.strokeStyle = "#6B6258"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(48, 58); g.lineTo(66, 18); g.stroke();
      g.strokeStyle = "#B9A98F"; g.lineWidth = 3; g.beginPath(); g.moveTo(48, 58); g.lineTo(65, 20); g.stroke();
      g.fillStyle = "#A8322A"; g.beginPath(); g.arc(67, 16, 9, 0, 7); g.fill();
      g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(64, 13, 3, 0, 7); g.fill();
      // faisca
      g.strokeStyle = "#FFE38A"; g.lineWidth = 2; g.beginPath(); g.moveTo(76, 22); g.lineTo(82, 16); g.moveTo(80, 28); g.lineTo(88, 26); g.stroke();
    } else if (kind === "battery") {
      g.fillStyle = "#1F3A25"; rr(g, 32, 18, 32, 62, 5); g.fill();
      const bg = g.createLinearGradient(32, 0, 64, 0); bg.addColorStop(0, "#32603C"); bg.addColorStop(0.45, "#5E9A5C"); bg.addColorStop(1, "#24462D");
      g.fillStyle = bg; rr(g, 34, 20, 28, 58, 4); g.fill();
      g.fillStyle = "#C9A06A"; g.fillRect(41, 12, 14, 9);
      g.fillStyle = "#E8A33D"; rr(g, 34, 44, 28, 16, 2); g.fill();
      g.fillStyle = "#2A1810"; g.font = "700 13px Fredoka, sans-serif"; g.textAlign = "center"; g.fillText("13", 48, 57);
      g.fillStyle = "#FFF2B0"; g.beginPath(); g.moveTo(51, 26); g.lineTo(41, 40); g.lineTo(48, 40); g.lineTo(45, 50); g.lineTo(56, 35); g.lineTo(49, 35); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(37, 23, 3, 50);
    } else if (kind === "pill") {
      g.fillStyle = "#7A4A23"; rr(g, 32, 34, 34, 46, 6); g.fill();
      const bg = g.createLinearGradient(32, 0, 66, 0); bg.addColorStop(0, "#B96D37"); bg.addColorStop(0.4, "#E9A15C"); bg.addColorStop(1, "#8E5227");
      g.fillStyle = bg; rr(g, 34, 36, 30, 42, 5); g.fill();
      g.fillStyle = "#F2E8D8"; rr(g, 34, 26, 30, 14, 4); g.fill();
      g.fillStyle = "#F7EFE1"; rr(g, 37, 52, 24, 16, 3); g.fill();
      g.fillStyle = "#C45843"; g.fillRect(40, 56, 18, 3); g.fillRect(40, 61, 12, 2);
      g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(37, 40, 3, 34);
    } else if (kind === "tape") {
      const gl = g.createRadialGradient(48, 48, 6, 48, 48, 46);
      gl.addColorStop(0, "rgba(200,140,255,.34)"); gl.addColorStop(1, "rgba(160,100,255,0)");
      g.fillStyle = gl; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill();
      g.fillStyle = "#161218"; rr(g, 10, 28, 76, 44, 5); g.fill();
      g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 1.5; rr(g, 12, 30, 72, 40, 4); g.stroke();
      g.fillStyle = "#E9DFC8"; rr(g, 18, 35, 60, 18, 2); g.fill();
      g.fillStyle = "#B23A2E"; g.fillRect(18, 47, 60, 5);
      g.fillStyle = "#3A2E2A"; g.font = "700 9px Fredoka, sans-serif"; g.textAlign = "left"; g.fillText("VHS 13", 21, 44);
      g.fillStyle = "#231B22"; g.beginPath(); g.arc(31, 62, 6, 0, 7); g.fill(); g.beginPath(); g.arc(65, 62, 6, 0, 7); g.fill();
      g.fillStyle = "#E9DFC8"; g.beginPath(); g.arc(31, 62, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(65, 62, 2.5, 0, 7); g.fill();
      g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(14, 31, 68, 2);
    }
  });
}

// ============================= maos em 1a pessoa =============================
const fpsCache = new Map();
export function getFpsSprites(lantern, gloves) {
  const lid = lantern.id || "l", gid = gloves.id || "g";
  const key = lid + "|" + gid;
  if (fpsCache.has(key)) return fpsCache.get(key);
  const g1 = gloves.c1 || "#C9A06A", g2 = gloves.c2 || "#8B5E3C";
  const body = lantern.body || "#8A7A66", beam = lantern.beam || "#FFE0A0";
  const right = makeCanvas(560, 440, (g) => {
    // manga vindo do canto inferior direito ate o punho
    const sl = g.createLinearGradient(560, 440, 350, 330);
    sl.addColorStop(0, "#1C1518"); sl.addColorStop(0.55, "#33272A"); sl.addColorStop(1, "#3E3031");
    g.fillStyle = sl; g.beginPath(); g.moveTo(590, 470); g.lineTo(590, 300); g.quadraticCurveTo(520, 320, 452, 352); g.lineTo(418, 425); g.lineTo(460, 465); g.closePath(); g.fill();
    g.strokeStyle = "rgba(232,163,61,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(560, 330); g.lineTo(470, 364); g.stroke();
    g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.moveTo(448, 370); g.lineTo(520, 342); g.lineTo(560, 380); g.lineTo(470, 430); g.closePath(); g.fill();
    // o punho da luva
    g.save(); g.translate(388, 390); g.rotate(-0.72);
    g.fillStyle = g2; rr(g, -58, -42, 84, 94, 26); g.fill();
    g.fillStyle = g1; rr(g, -54, -38, 78, 84, 24); g.fill();
    g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-30, -36); g.quadraticCurveTo(-22, 0, -30, 40); g.stroke();
    g.setLineDash([5, 4]); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 2; g.beginPath(); g.moveTo(6, -34); g.quadraticCurveTo(16, 0, 6, 38); g.stroke(); g.setLineDash([]);
    g.restore();
    // palma e dedos em volta da lanterna (coordenadas locais da lanterna)
    g.save(); g.translate(384, 286); g.rotate(-2.26);
    // palma por baixo
    g.fillStyle = g2; g.beginPath(); g.ellipse(-4, -52, 62, 46, -0.05, 0, 7); g.fill();
    g.fillStyle = g1; g.beginPath(); g.ellipse(0, -56, 55, 39, -0.05, 0, 7); g.fill();
    g.fillStyle = "rgba(0,0,0,.16)"; g.beginPath(); g.ellipse(8, -42, 30, 16, 0, 0, 7); g.fill();
    // corpo da lanterna
    const metal = g.createLinearGradient(0, 26, 0, -26);
    metal.addColorStop(0, shade(body, -0.34)); metal.addColorStop(0.42, body); metal.addColorStop(0.72, shade(body, 0.18)); metal.addColorStop(1, shade(body, 0.4));
    g.fillStyle = metal; rr(g, -92, 26, 236, 52, 10); g.fill();
    g.fillStyle = "rgba(0,0,0,.24)"; for (let i = 0; i < 9; i++) g.fillRect(-58 + i * 17, -24, 3, 48);
    g.fillStyle = shade(body, -0.32); rr(g, -108, 30, 28, 60, 8); g.fill();
    g.fillStyle = shade(body, 0.14); rr(g, -102, 34, 7, 50, 3); g.fill();
    g.fillStyle = shade(body, -0.42); rr(g, 128, 34, 36, 68, 9); g.fill();
    g.fillStyle = shade(body, 0.08); rr(g, 134, 30, 10, 56, 4); g.fill();
    // botao vermelho
    g.fillStyle = "#D9573F"; rr(g, 72, 62, 20, 9, 4); g.fill();
    g.fillStyle = "rgba(255,255,255,.26)"; rr(g, -86, 30, 210, 8, 4); g.fill();
    // bocal e lente
    g.fillStyle = "#17131A"; rr(g, 158, 29, 18, 66, 6); g.fill();
    const lens = g.createLinearGradient(164, 60, 164, 74);
    lens.addColorStop(0, "#FFFBE8"); lens.addColorStop(0.55, beam); lens.addColorStop(1, shade(beam, -0.28));
    g.fillStyle = lens; rr(g, 166, 34, 10, 56, 5); g.fill();
    const glow = g.createRadialGradient(185, 62, 2, 185, 62, 150);
    glow.addColorStop(0, rgba(beam, 0.62)); glow.addColorStop(0.35, rgba(beam, 0.22)); glow.addColorStop(1, rgba(beam, 0));
    g.fillStyle = glow; g.beginPath(); g.arc(185, 62, 150, 0, 7); g.fill();
    // dedos por cima do corpo (4 garras da luva)
    const fx = [-62, -24, 16, 54];
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(fx[i], 6); g.rotate(0.03 - i * 0.03);
      g.fillStyle = g2; rr(g, -18, -58, 38, 86, 18); g.fill();
      g.fillStyle = g1; rr(g, -15, -55, 32, 80, 16); g.fill();
      g.fillStyle = "rgba(255,255,255,.16)"; rr(g, -9, -46, 20, 22, 10); g.fill();
      g.strokeStyle = "rgba(0,0,0,.26)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-12, -18); g.lineTo(13, -16); g.moveTo(-11, 2); g.lineTo(12, 3); g.stroke();
      g.fillStyle = "rgba(120,20,22,.32)"; g.beginPath(); g.ellipse(2, 16, 9, 6, 0.2, 0, 7); g.fill();
      g.restore();
    }
    // polegar oposto
    g.save(); g.translate(-86, -8); g.rotate(-0.5);
    g.fillStyle = g2; rr(g, -18, -34, 40, 72, 17); g.fill(); g.fillStyle = g1; rr(g, -15, -31, 34, 66, 15); g.fill();
    g.fillStyle = "rgba(255,255,255,.14)"; rr(g, -8, -22, 20, 22, 9); g.fill();
    g.restore();
    // etiqueta 13
    g.save(); g.translate(-24, 62); g.rotate(0.02); g.fillStyle = "#2A1C12"; rr(g, -15, -8, 30, 18, 3); g.fill(); g.fillStyle = "#E8A33D"; g.font = "700 13px Fredoka, sans-serif"; g.textAlign = "center"; g.fillText("13", 0, 6); g.restore();
    g.restore();
  });
  const left = makeCanvas(340, 360, (g) => {
    // manga do canto inferior esquerdo
    const sl = g.createLinearGradient(0, 360, 190, 220);
    sl.addColorStop(0, "#1C1518"); sl.addColorStop(0.6, "#33272A"); sl.addColorStop(1, "#3E3031");
    g.fillStyle = sl; g.beginPath(); g.moveTo(-30, 380); g.lineTo(120, 380); g.lineTo(178, 252); g.lineTo(128, 214); g.quadraticCurveTo(50, 260, -20, 290); g.closePath(); g.fill();
    g.strokeStyle = "rgba(232,163,61,.3)"; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 320); g.lineTo(140, 258); g.stroke();
    // punho da luva
    g.save(); g.translate(142, 262); g.rotate(-0.55);
    g.fillStyle = g2; rr(g, -46, -44, 76, 92, 24); g.fill(); g.fillStyle = g1; rr(g, -42, -40, 70, 84, 22); g.fill();
    g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, -36); g.quadraticCurveTo(-10, 0, -20, 38); g.stroke();
    g.restore();
    // mao aberta, dedos tensos
    g.save(); g.translate(176, 214); g.rotate(-0.72);
    g.fillStyle = g2; g.beginPath(); g.ellipse(0, 0, 44, 48, 0, 0, 7); g.fill();
    g.fillStyle = g1; g.beginPath(); g.ellipse(0, 0, 39, 43, 0, 0, 7); g.fill();
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(-30 + i * 20, -26); g.rotate(-0.14 + i * 0.09);
      g.fillStyle = g2; rr(g, -10, -58, 23, 84, 11); g.fill();
      g.fillStyle = g1; rr(g, -8, -55, 19, 78, 10); g.fill();
      g.fillStyle = "rgba(255,255,255,.15)"; rr(g, -4, -48, 11, 24, 6); g.fill();
      g.strokeStyle = "rgba(0,0,0,.24)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -22); g.lineTo(7, -20); g.moveTo(-6, -4); g.lineTo(7, -2); g.stroke();
      g.restore();
    }
    g.save(); g.translate(40, 2); g.rotate(0.9);
    g.fillStyle = g2; rr(g, -10, -2, 25, 46, 12); g.fill(); g.fillStyle = g1; rr(g, -8, 0, 21, 40, 11); g.fill(); g.fillStyle = "rgba(255,255,255,.14)"; rr(g, -4, 6, 12, 14, 6); g.fill();
    g.restore();
    g.fillStyle = "rgba(120,20,22,.3)"; g.beginPath(); g.ellipse(-8, 8, 18, 10, 0.3, 0, 7); g.fill();
    g.restore();
  });

  const out = { right, left };
  fpsCache.set(key, out);
  return out;
}

// ============================= init =============================
export const SPR = {};
const TEXC = [], BGC = [];
export function themeTex(i) { if (!TEXC[i]) TEXC[i] = themeTexRaw(i); return TEXC[i]; }
function themeTexRaw(i) {
  // themeTex e exportada abaixo com cache; esta funcao apenas evita recursao
  return themeTexBuild(i);
}
function themeTexBuild(ti) {
  const T = THEMES[ti] || THEMES[0];
  const rng = rngFrom(1337 + ti * 97);
  return {
    1: makeCanvas(128, 128, (g) => wallPaper(g, 128, 128, T, rng, false)),
    2: doorTexture(T, rng),
    3: elevatorDoorTex(T),
    4: pillarTexture(T),
    5: wardrobeTexture(T),
    6: makeCanvas(128, 128, (g) => wallPaper(g, 128, 128, T, rng, true)),
  };
}
export function themeBg(i) { if (!BGC[i]) BGC[i] = bgCanvas(i); return BGC[i]; }

let initDone = false;
export function initArt() {
  if (initDone) return;
  initDone = true;
  SPR.darkOn = darknessCanvas(112);
  SPR.darkOff = darknessCanvas(64);
  SPR.cone = coneCanvas();
  SPR.porter = getPorterSheet();
  SPR.elevators = THEMES.map((_, i) => elevatorSprite(i));
  SPR.items = {};
  for (const k of ["part", "fuse", "lever", "battery", "pill", "tape"]) SPR.items[k] = itemSprite(k);
  SPR.glowWarm = makeCanvas(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, "rgba(255,234,180,.82)"); gr.addColorStop(0.4, "rgba(255,218,150,.28)"); gr.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  SPR.glowViolet = makeCanvas(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, "rgba(210,170,255,.75)"); gr.addColorStop(0.45, "rgba(160,110,240,.22)"); gr.addColorStop(1, "rgba(140,90,230,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  SPR.humans = [
    getHumanSheet("#C9793F", "#3E4E5E"),
    getHumanSheet("#7FA2BE", "#37475A"),
    getHumanSheet("#E8836F", "#4A2C2A"),
    getHumanSheet("#A8C8A0", "#3F5A3A"),
  ];
}

