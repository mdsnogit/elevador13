// Cenas do horror: splash, intro cinematografica, menu, missoes, roleta, como jogar, creditos e lobby.
// A cena de jogo (raycast) vive em ../horrorGame.js e e reexportada aqui.
import { W, H, F } from "../theme.js";
import { rr, txt, button, panel, ui, clamp, lerp, wrap, easeBack, easeOut, easeInOut } from "../ui.js";
import { core, sfx, go, setTyper, focusTyper, blurTyper } from "../core.js";
import { THEMES, TAPES, BOT_NAMES, DIFFS } from "../horrorData.js";
import {
  store, SKINS, RARITY, CATS, CAT_LABEL, COST_1, COST_10, COST_FRAG, missionLists, claimableCount, claimMission,
  gachaSpin, spendCoupons, spendFrags, equipSkin, equippedSkin, fxSummary,
} from "../progress.js";
import { NET } from "../horrorNet.js";
import { account, CDXIZZ_EMAIL, CDXIZZ_NICK } from "../account.js";
import { initArt, themeBg, SPR, getHumanSheet, HF, ENT_FW, ENT_FH, shade } from "../horrorArt.js";
import { makeSlider, drawSlider, sliderHit, sliderValue, coinIcon, fragIcon, badge, drawUdacLogo, drawVignette } from "../horrorUi.js";
import { gameScene } from "../horrorGame.js";

export { gameScene };

// ============================= helpers visuais =============================
const hbtn = (ctx, label, x, y, w, h, fill, fn, opts = {}) => button(ctx, label, x, y, w, h, { fill, size: opts.size || 18, disabled: opts.disabled, r: opts.r ?? 16, onClick: fn });
const dropY = (targetY, delay, t, from = -320) => {
  const k = clamp((t - delay) / 0.55, 0, 1);
  return k <= 0 ? from : lerp(from, targetY, easeBack(k));
};
function corridorBg(ctx, t) {
  initArt();
  const i = Math.floor(t / 5) % 6;
  const bg = themeBg(i);
  if (bg) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle = "#141016"; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = "rgba(8,5,12,.56)"; ctx.fillRect(0, 0, W, H);
  drawVignette(ctx, 0.5);
}
function bigTitle(ctx, title, sub) {
  txt(ctx, title, W / 2, 112, 54, "#F7EFE1", { align: "center", font: F.d, weight: 700, shadow: "rgba(0,0,0,.7)", shadowY: 3 });
  if (sub) txt(ctx, sub, W / 2, 144, 15, "rgba(247,239,225,.72)", { align: "center", weight: 700 });
}

// ============================= splash =============================
export const splashScene = {
  enter() { this.t = 0; this.done = false; initArt(); blurTyper(); },
  update(dt) { this.t += dt; if (this.t > 0.9 && !this.done) { this.done = true; go("intro"); } },
  draw(ctx) {
    ctx.fillStyle = "#07040A"; ctx.fillRect(0, 0, W, H);
    const a = clamp(this.t / 0.5, 0, 1);
    ctx.globalAlpha = a;
    txt(ctx, "UDAC GAMES", W / 2, H / 2 - 8, 30, "#E8A33D", { align: "center", font: F.d, weight: 700 });
    txt(ctx, "apresenta", W / 2, H / 2 + 26, 14, "rgba(247,239,225,.55)", { align: "center", weight: 700 });
    ctx.globalAlpha = 1;
  },
};

// ============================= intro cinematografica =============================
const T_LOGO = 3.0, T_DRONE = 2.5, T_WIN = 3.2;
function drawDroneScene(ctx, t, dur) {
  // ceu noturno
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#05070F"); sky.addColorStop(0.55, "#141A2A"); sky.addColorStop(1, "#2A2028");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // estrelas
  for (let i = 0; i < 70; i++) {
    const sx = (i * 197.3) % W, sy = (i * 83.7) % (H * 0.55);
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.fillStyle = "#DCE6F5"; ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // lua
  const mg = ctx.createRadialGradient(1010, 120, 12, 1010, 120, 130);
  mg.addColorStop(0, "rgba(235,235,215,.45)"); mg.addColorStop(1, "rgba(235,235,215,0)");
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(1010, 120, 130, 0, 7); ctx.fill();
  ctx.fillStyle = "#E9E6CE"; ctx.beginPath(); ctx.arc(1010, 120, 42, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(160,160,150,.35)"; ctx.beginPath(); ctx.arc(995, 112, 10, 0, 7); ctx.arc(1022, 134, 7, 0, 7); ctx.fill();
  // cidade distante
  ctx.fillStyle = "#0C0F18";
  for (let i = 0; i < 16; i++) {
    const bw = 40 + (i * 37) % 60, bh = 40 + (i * 71) % 130;
    ctx.fillRect(i * 86 - 20, H - 130 - bh, bw, bh + 130);
  }
  // hotel abandonado
  const hx = 720, hw = 330, hy = 170, hh = H - 130 - hy;
  ctx.fillStyle = "#17121B"; ctx.fillRect(hx, hy, hw, hh);
  ctx.fillStyle = "#221A25"; ctx.fillRect(hx - 16, hy - 24, hw + 32, 28);
  ctx.fillStyle = "#0F0B13"; ctx.fillRect(hx + hw / 2 - 34, hy - 86, 68, 64);
  // letreiro quebrado
  ctx.save(); ctx.translate(hx + hw / 2, hy + 34);
  ctx.font = `700 30px ${F.d}`; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(232,163,61,.75)"; ctx.fillText("E L E V A D O R   1 3", 0, 0);
  if (Math.sin(t * 23) > 0.2) { ctx.fillStyle = "rgba(217,87,63,.6)"; ctx.fillText("1", 86, 0); }
  ctx.restore();
  // janelas do hotel (13 fileiras x 5 colunas)
  const wx0 = hx + 26, wy0 = hy + 62, ww = 38, wh = 26, gx = 56, gy = 31;
  for (let r = 0; r < 12; r++) for (let c = 0; c < 5; c++) {
    const wx = wx0 + c * gx + (c > 1 ? 16 : 0), wy = wy0 + r * gy;
    const lit = ((r * 7 + c * 13) % 19 === 3) || (r === 11 && c === 2);
    const flick = lit && Math.sin(t * 17 + r * 3 + c) > -0.4;
    ctx.fillStyle = flick ? "rgba(232,190,110,.78)" : "#0A0910";
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = "rgba(120,100,110,.35)"; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, ww, wh);
    if (flick) { ctx.fillStyle = "rgba(20,10,8,.55)"; ctx.fillRect(wx + 12, wy + 4, 8, wh - 4); }
  }
  // jantar / salao no terreo com porta
  ctx.fillStyle = "#0B0910"; ctx.fillRect(hx + hw / 2 - 30, H - 214, 60, 84);
  ctx.fillStyle = "rgba(232,163,61,.5)"; ctx.fillRect(hx + hw / 2 + 16, H - 178, 4, 16);
  // drone
  const k = easeInOut(clamp(t / dur, 0, 1));
  const dx = lerp(110, 870, k), dy = lerp(560, 250, k) + Math.sin(t * 5) * 8;
  const rot = lerp(-0.12, 0.06, k) + Math.sin(t * 6) * 0.03;
  // holofote do drone varrendo a fachada
  const lx = dx + Math.cos(rot - 0.9) * 300, ly = dy + 40 + Math.sin(rot - 0.9) * 300 + Math.sin(t * 3.2) * 70;
  const lg = ctx.createLinearGradient(dx, dy, lx, ly);
  lg.addColorStop(0, "rgba(220,235,255,.30)"); lg.addColorStop(1, "rgba(220,235,255,0)");
  ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(dx - 8, dy + 14); ctx.lineTo(lx - 90, ly); ctx.lineTo(lx + 90, ly); ctx.lineTo(dx + 8, dy + 14); ctx.closePath(); ctx.fill();
  // sombra do drone no chao? apenas desenha o drone
  ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot);
  // braços e rotores
  ctx.strokeStyle = "#2B2E38"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-34, -10); ctx.lineTo(34, -10); ctx.moveTo(-20, 4); ctx.lineTo(20, 4); ctx.stroke();
  for (const rx of [-44, 44]) {
    ctx.fillStyle = "#3A3F4C"; rr(ctx, rx - 8, -20, 16, 10, 3); ctx.fill();
    const spin = 0.5 + 0.5 * Math.abs(Math.sin(t * 42 + rx));
    ctx.fillStyle = "rgba(190,205,225,.55)"; ctx.beginPath(); ctx.ellipse(rx, -22, 24, 4 + spin * 3, 0, 0, 7); ctx.fill();
  }
  // corpo
  const bgd = ctx.createLinearGradient(0, -16, 0, 18);
  bgd.addColorStop(0, "#4B5060"); bgd.addColorStop(1, "#1E212B");
  ctx.fillStyle = bgd; rr(ctx, -28, -14, 56, 28, 10); ctx.fill();
  ctx.fillStyle = "#11131A"; rr(ctx, -12, 10, 24, 14, 5); ctx.fill();
  ctx.fillStyle = "#8FE3FF"; ctx.beginPath(); ctx.arc(0, 18, 5, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(143,227,255,.35)"; ctx.beginPath(); ctx.arc(0, 18, 11, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(t * 18) > 0 ? "#D9573F" : "#4A1A16"; ctx.beginPath(); ctx.arc(-24, 8, 3, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(t * 18) > 0 ? "#4A1A16" : "#5FA463"; ctx.beginPath(); ctx.arc(24, 8, 3, 0, 7); ctx.fill();
  ctx.restore();
  // tremor de camera suave
  // legenda
  const capA = clamp((t - 0.3) / 0.5, 0, 1) * clamp((dur - t + 0.2) / 0.5, 0, 1);
  ctx.globalAlpha = capA;
  txt(ctx, "HOTEL ELEVADOR 13 — fechado desde 1987", W / 2, H - 46, 18, "rgba(247,239,225,.82)", { align: "center", weight: 700, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
  ctx.globalAlpha = 1;
}
function drawWindowScene(ctx, t, dur) {
  // parede e janela do 13o andar
  ctx.fillStyle = "#120D13"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#1C141B"; for (let y = 0; y < H; y += 44) { ctx.fillRect(0, y, W, 3); for (let x = (y / 44 % 2) * 60; x < W; x += 120) ctx.fillRect(x + 30, y, 3, 44); }
  const wx = 330, wy = 96, ww = 620, wh = 500;
  // moldura
  ctx.fillStyle = "#3E2A1C"; rr(ctx, wx - 26, wy - 26, ww + 52, wh + 52, 10); ctx.fill();
  ctx.fillStyle = "#24160F"; rr(ctx, wx - 10, wy - 10, ww + 20, wh + 20, 6); ctx.fill();
  // interior do quarto
  ctx.save();
  ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
  ctx.fillStyle = "#0B090E"; ctx.fillRect(wx, wy, ww, wh);
  const rglow = ctx.createRadialGradient(wx + ww * 0.5, wy + wh * 0.55, 20, wx + ww * 0.5, wy + wh * 0.55, 330);
  rglow.addColorStop(0, "rgba(110,90,80,.30)"); rglow.addColorStop(1, "rgba(10,8,12,0)");
  ctx.fillStyle = rglow; ctx.fillRect(wx, wy, ww, wh);
  // cortina rasgada
  ctx.fillStyle = "rgba(90,30,40,.5)";
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 120 + Math.sin(t * 1.8) * 12, wy); ctx.quadraticCurveTo(wx + 70, wy + 240, wx + 105, wy + wh); ctx.lineTo(wx, wy + wh); ctx.closePath(); ctx.fill();
  // porteiro no interior acenando (quadro idle com leve balanco)
  const idleFr = Math.floor(t * 1.6) % 2;
  const sw = Math.sin(t * 4.2) * 0.035;
  const px = wx + ww * 0.5 - 175, py = wy + 30 + (idleFr === 1 ? 4 : 0);
  ctx.save();
  ctx.translate(px + 240, py + 400); ctx.rotate(sw + 0.04); ctx.translate(-(px + 240), -(py + 400));
  ctx.drawImage(SPR.porter, idleFr * ENT_FW, 0, ENT_FW, ENT_FH, px, py, 500, 500 * 320 / 192);
  // braco ligado ao ombro do porteiro, acenando junto ao vidro
  const sc = 500 / 192;
  const sx0 = px + 110 * sc, sy0 = py + 132 * sc;
  const wave = Math.sin(t * 7.5) * 0.5;
  const rot = wave * 0.5 - 0.12;
  const hx = sx0 + 86 + wave * 22, hy = sy0 - 112 + Math.abs(wave) * 12;
  const ex = sx0 + 38 + wave * 8, ey = sy0 - 26;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  // braco nu (ombro -> cotovelo) com alca azul da blusa
  ctx.strokeStyle = "#3A241D"; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.quadraticCurveTo(sx0 + 26, sy0 - 10, ex, ey); ctx.stroke();
  ctx.strokeStyle = "#7C5341"; ctx.lineWidth = 21; ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.quadraticCurveTo(sx0 + 28, sy0 - 8, ex, ey); ctx.stroke();
  ctx.strokeStyle = "rgba(46,76,158,.85)"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(sx0 + 4, sy0 - 11); ctx.quadraticCurveTo(sx0 + 24, sy0 - 18, ex - 6, ey + 1); ctx.stroke();
  // antebraco ate o punho
  const wrx = hx + Math.sin(rot) * 42, wry = hy + Math.cos(rot) * 42;
  ctx.strokeStyle = "#3E2821"; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(ex + 22, ey - 42, wrx, wry); ctx.stroke();
  ctx.strokeStyle = "#7C5341"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(ex + 2, ey - 3); ctx.quadraticCurveTo(ex + 22, ey - 42, wrx, wry); ctx.stroke();
  ctx.strokeStyle = "rgba(124,23,25,.5)"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(ex + 8, ey - 10); ctx.lineTo(ex + 16, ey - 30); ctx.stroke();
  // mao aberta (ancorada no punho)
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(rot);
  ctx.fillStyle = "#4B3127"; ctx.beginPath(); ctx.ellipse(0, 10, 21, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#7C5341"; ctx.beginPath(); ctx.ellipse(0, 0, 24, 23, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.translate(-16 + i * 11, -14); ctx.rotate((i - 1.5) * 0.12);
    ctx.fillStyle = i % 2 ? "#8F6551" : "#7C5341"; rr(ctx, -5, -54, 11, 60, 5); ctx.fill();
    ctx.fillStyle = "rgba(20,12,12,.85)"; rr(ctx, -3, -64, 5, 12, 2); ctx.fill();
    ctx.fillStyle = "rgba(124,23,25,.6)"; ctx.beginPath(); ctx.ellipse(0, -50, 4, 5, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(124,23,25,.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(6, 8); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.restore();
  ctx.restore();
  // vidro: tinta azulada + reflexos
  ctx.fillStyle = "rgba(14,18,32,.42)"; ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = "rgba(190,215,255,.08)";
  ctx.beginPath(); ctx.moveTo(wx + 60, wy); ctx.lineTo(wx + 170, wy); ctx.lineTo(wx + 20, wy + wh); ctx.lineTo(wx - 90, wy + wh); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(wx + 430, wy); ctx.lineTo(wx + 480, wy); ctx.lineTo(wx + 320, wy + wh); ctx.lineTo(wx + 270, wy + wh); ctx.closePath(); ctx.fill();
  // relampago ocasional
  const flash = Math.max(0, Math.sin(t * 9.5)) > 0.93 ? 0.3 : 0;
  if (flash > 0) { ctx.fillStyle = `rgba(210,225,255,${flash})`; ctx.fillRect(wx, wy, ww, wh); }
  ctx.restore();
  // grade da janela
  ctx.fillStyle = "#2A1A12";
  ctx.fillRect(wx + ww / 2 - 8, wy, 16, wh);
  ctx.fillRect(wx, wy + wh * 0.44 - 7, ww, 14);
  // peitoril
  ctx.fillStyle = "#3E2A1C"; rr(ctx, wx - 46, wy + wh + 14, ww + 92, 24, 6); ctx.fill();
  // texto
  const ta = clamp(t / 0.5, 0, 1);
  ctx.globalAlpha = ta;
  txt(ctx, "Ela ainda acena para quem chega.", W / 2, H - 42, 21, "rgba(247,239,225,.88)", { align: "center", weight: 700, shadow: "rgba(0,0,0,.85)", shadowY: 2 });
  ctx.globalAlpha = 1;
}
export const introScene = {
  enter(p = {}) {
    initArt(); blurTyper();
    this.full = p.full != null ? !!p.full : !store.introSeen;
    this.t = 0; this.done = false;
    this.total = this.full ? T_LOGO + T_DRONE + T_WIN : 1.7;
  },
  finish() {
    if (this.done) return;
    this.done = true;
    store.introSeen = true; store.write();
    go("menu");
  },
  update(dt) { this.t += dt; if (this.t >= this.total) this.finish(); },
  down() { if (this.t > 0.12) this.finish(); },
  draw(ctx) {
    const t = this.t;
    if (!this.full) {
      drawUdacLogo(ctx, t, 1.7);
      const a = clamp((t - 0.9) / 0.5, 0, 1);
      ctx.globalAlpha = a;
      txt(ctx, "ELEVADOR 13", W / 2, H - 58, 22, "#E8A33D", { align: "center", font: F.d, weight: 700 });
      ctx.globalAlpha = 1;
      if (t < 0.7) txt(ctx, "toque para pular", W - 28, H - 24, 13, "rgba(247,239,225,.5)", { align: "right", weight: 700 });
      return;
    }
    if (t < T_LOGO) drawUdacLogo(ctx, t, T_LOGO);
    else if (t < T_LOGO + T_DRONE) drawDroneScene(ctx, t - T_LOGO, T_DRONE);
    else {
      const lt = t - T_LOGO - T_DRONE;
      drawWindowScene(ctx, lt, T_WIN);
      // fade para preto nos ultimos 0.45s
      const fo = clamp((lt - (T_WIN - 0.45)) / 0.45, 0, 1);
      if (fo > 0) { ctx.fillStyle = `rgba(4,2,6,${fo})`; ctx.fillRect(0, 0, W, H); }
    }
    if (t > 0.4) txt(ctx, "toque para pular", W - 28, H - 24, 13, "rgba(247,239,225,.55)", { align: "right", weight: 700, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
  },
};

// ============================= menu =============================
export const MENU_SENS = makeSlider("sens", 730, 474, 340, "SENSIBILIDADE DA CAMERA", 0.4, 2.0, (v) => Number(v).toFixed(2) + "x");
MENU_SENS.step = 0.05;
export const MENU_FOV = makeSlider("fov", 730, 572, 340, "CAMPO DE VISAO (FOV)", 60, 110, (v) => Math.round(v) + "°");
MENU_FOV.step = 1;
function menuSetSlider(s, x) {
  const v = sliderValue(s, x);
  if (s.key === "sens") store.sens = clamp(v, 0.4, 2.0);
  else store.fov = clamp(Math.round(v), 60, 110);
  store.write();
}
export const menuScene = {
  enter() { initArt(); blurTyper(); this.t = 0; this.activeSlider = null; },
  update(dt) { this.t += dt; },
  down(x, y, id) {
    if (this.t < 0.92) return;
    for (const s of [MENU_SENS, MENU_FOV]) if (sliderHit(s, x, y)) { this.activeSlider = { id, s }; menuSetSlider(s, x); return; }
  },
  move(x, y, id) {
    if (this.activeSlider && this.activeSlider.id === id) menuSetSlider(this.activeSlider.s, x);
  },
  up(x, y, id) {
    if (this.activeSlider && this.activeSlider.id === id) { this.activeSlider = null; store.write(); }
  },
  draw(ctx) {
    const t = this.t;
    corridorBg(ctx, core.t);
    // corredor de fundo com porta 13 piscando
    const fl = Math.sin(core.t * 7) > -0.88 ? 1 : 0.25;
    ctx.fillStyle = `rgba(232,163,61,${0.30 * fl})`; rr(ctx, W / 2 - 46, H * 0.30, 92, 190, 8); ctx.fill();
    ctx.fillStyle = "rgba(8,5,12,.40)"; ctx.fillRect(0, 0, W, H);
    // titulo cai com quique
    const ty = dropY(100, 0, t, -140);
    txt(ctx, "ELEVADOR 13", W / 2, ty, 68, "#F7EFE1", { align: "center", font: F.d, weight: 700, shadow: "rgba(0,0,0,.8)", shadowY: 4 });
    const sy = dropY(142, 0.12, t, -100);
    txt(ctx, "O ULTIMO ANDAR — terror cooperativo ate 4 jogadores", W / 2, sy, 17, "#E8A33D", { align: "center", weight: 800, shadow: "rgba(0,0,0,.7)", shadowY: 2 });
    // conta no topo esquerdo
    if (t > 0.75) {
      const label = account.logged ? account.nick + (account.isAdmin() ? " • ADMIN" : account.adminPending ? " • ADMIN PENDENTE" : "") : "ENTRAR / CRIAR CONTA";
      panel(ctx, 24, 20, 310, 42, { r: 21, fill: "rgba(12,9,16,.82)", shadow: false, stroke: account.isAdmin() || account.adminPending ? "rgba(232,163,61,.8)" : "rgba(255,255,255,.18)" });
      txt(ctx, label, 42, 47, 14, account.logged ? "#F7EFE1" : "#E8A33D", { weight: 800 });
      ui.zone(24, 20, 310, 42, () => { sfx.click(); go("account", { from: "menu" }); }, { silent: true });
    }
    // extras no topo
    if (t > 0.75) {
      hbtn(ctx, "EXTRAS", 520, 20, 170, 42, "#4A3A5E", () => { sfx.click(); go("extras"); }, { size: 14, r: 21 });
    }
    // moedas no topo direito
    if (t > 0.75) {
      panel(ctx, 976, 20, 132, 42, { r: 21, fill: "rgba(12,9,16,.82)", shadow: false, stroke: "rgba(232,163,61,.35)" });
      coinIcon(ctx, 1002, 41, 14);
      txt(ctx, String(store.coupons), 1024, 48, 18, "#F7EFE1", { weight: 800 });
      panel(ctx, 1118, 20, 132, 42, { r: 21, fill: "rgba(12,9,16,.82)", shadow: false, stroke: "rgba(197,140,232,.35)" });
      fragIcon(ctx, 1144, 41, 13, "#C58CE8");
      txt(ctx, String(store.frags), 1166, 48, 18, "#F7EFE1", { weight: 800 });
    }
    // botoes primarios (coluna esquerda) caindo com quique
    const B = [
      ["JOGAR OFFLINE (BOTS)", 150, 204, 470, 76, "#C27E1C", () => { sfx.click(); go("lobby", { mode: "offline" }); }, 0.22, 20],
      ["ONLINE — SALA 4P", 150, 294, 470, 76, "#5A86B0", () => { sfx.click(); go("lobby", { mode: "online" }); }, 0.30, 18],
      ["ROLETA DO 13", 150, 384, 470, 66, "#6B4C8A", () => { sfx.click(); go("roulette"); }, 0.38, 19],
      ["MISSOES", 150, 464, 470, 66, "#4F7A56", () => { sfx.click(); go("missions"); }, 0.46, 19],
    ];
    for (const [label, x, y, w, h, fill, fn, delay, size] of B) {
      const yy = dropY(y, delay, t);
      if (yy > -80) hbtn(ctx, label, x, yy, w, h, fill, fn, { size });
    }
    // missoes badge (desenhado depois para ficar por cima)
    if (t > 0.9) badge(ctx, 606, 474, claimableCount());
    // botoes secundarios
    const S = [
      ["CINEMATICA", 170, 54, () => { sfx.click(); go("intro", { full: true }); }, "#5B4A5E"],
      ["COMO JOGAR", 234, 54, () => { sfx.click(); go("how"); }, "#4A423E"],
      ["CREDITOS", 298, 54, () => { sfx.click(); go("credits"); }, "#4A423E"],
    ];
    for (let i = 0; i < S.length; i++) {
      const [label, y, h, fn, fill] = S[i];
      const yy = dropY(y, 0.30 + i * 0.07, t);
      if (yy > -80) hbtn(ctx, label, 680, yy, 430, h, fill, fn, { size: 16 });
    }
    // painel de ajustes (sliders)
    const py = dropY(372, 0.52, t);
    if (py > -40) {
      panel(ctx, 680, py, 430, 308, { r: 18, fill: "rgba(16,12,20,.9)", stroke: "rgba(232,163,61,.35)" });
      txt(ctx, "AJUSTES DE CAMERA", 895, py + 28, 14, "#E8A33D", { align: "center", weight: 800 });
      const dy = py - 372;
      ctx.save(); ctx.translate(0, dy);
      drawSlider(ctx, MENU_SENS, store.sens);
      drawSlider(ctx, MENU_FOV, store.fov);
      ctx.restore();
      txt(ctx, "Sensibilidade tambem no pause. Dificuldade no lobby.", 895, py + 274, 12, "rgba(247,239,225,.55)", { align: "center", weight: 600 });
    }
    if (t > 0.9) {
      txt(ctx, `Andar max: ${store.best || 0}  |  Fugas: ${store.wins || 0}  |  Fitas: ${store.tapes.length}/6  |  ${store.name}`, W / 2, H - 14, 13, "rgba(247,239,225,.55)", { align: "center", weight: 700 });
    }
  },
};

// ============================= conta =============================
export const accountScene = {
  enter(p = {}) {
    initArt(); blurTyper();
    this.mode = p.mode === "signup" ? "signup" : p.mode === "recover" ? "recover" : "login";
    this.returnScene = p.from || "menu";
    this.field = null; this.nick = account.nick || store.name || ""; this.pass = ""; this.pass2 = ""; this.email = "";
    this.msg = ""; this.busy = false;
    this.focus("nick");
  },
  leave() { blurTyper(); },
  focus(key) {
    this.field = key;
    const rects = {
      nick: { x: 440, y: 236, w: 400, h: 48 },
      pass: { x: 440, y: 302, w: 400, h: 48 },
      pass2: { x: 440, y: 368, w: 400, h: 48 },
      email: { x: 440, y: 434, w: 400, h: 48 },
    };
    const values = { nick: this.nick, pass: this.pass, pass2: this.pass2, email: this.email };
    setTyper({
      value: values[key] || "",
      placeholder: key === "nick" ? "Nick (3 a 18)" : key === "email" ? "E-mail de recuperacao" : "Senha (min. 6)",
      rect: rects[key],
      onInput: (v) => {
        if (key === "nick") this.nick = v.replace(/[^A-Za-z0-9_]/g, "").slice(0, 18);
        else if (key === "email") this.email = v.slice(0, 80);
        else if (key === "pass2") this.pass2 = v.slice(0, 64);
        else this.pass = v.slice(0, 64);
      },
      onEnter: () => { this.field = null; blurTyper(); this.submit(); },
    });
    const el = document.getElementById("typer");
    if (el) el.type = key === "pass" || key === "pass2" ? "password" : "text";
    focusTyper();
  },
  async submit() {
    if (this.busy) return;
    this.busy = true; this.msg = "Conectando...";
    let r;
    if (this.mode === "recover") r = await account.recoverCdxizz(this.pass, this.pass2);
    else if (this.mode === "signup") r = await account.signup(this.nick, this.pass, this.pass2, this.email);
    else r = await account.login(this.nick, this.pass);
    this.busy = false;
    this.msg = r.ok ? (r.message || "Pronto. Conta " + account.nick + " conectada.") : (r.error || "Falha.");
    if (r.ok) {
      sfx.ok();
      if (this.mode !== "recover") setTimeout(() => go(this.returnScene, this.returnScene === "lobby" ? { mode: "offline" } : {}), 350);
    } else sfx.error();
  },
  draw(ctx) {
    corridorBg(ctx, core.t);
    ctx.fillStyle = "rgba(8,5,12,.68)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, "CONTA", "entre com nick e senha; o cdxizz e o admin do hotel");
    const tabs = [["ENTRAR", "login"], ["CRIAR CONTA", "signup"], ["RECUPERAR CDXIZZ", "recover"]];
    tabs.forEach(([label, mode], i) => {
      const x = 300 + i * 230;
      hbtn(ctx, label, x, 166, 220, 44, this.mode === mode ? "#E8A33D" : "rgba(24,19,30,.88)", () => {
        this.mode = mode; this.msg = ""; sfx.click(); this.focus(mode === "recover" ? "pass" : "nick");
      }, { size: 13, r: 12 });
    });
    panel(ctx, 390, 214, 500, 340, { r: 18, fill: "rgba(16,12,20,.94)", stroke: "rgba(232,163,61,.35)" });
    const field = (key, y, label, value, secret = false) => {
      txt(ctx, label, 440, y - 9, 11, "#E8A33D", { weight: 800 });
      panel(ctx, 440, y, 400, 48, { r: 12, fill: "rgba(255,253,248,.95)", stroke: this.field === key ? "#E8A33D" : "rgba(91,58,37,.22)", lw: this.field === key ? 3 : 2 });
      txt(ctx, secret ? "•".repeat(Math.min(20, (value || "").length)) : (value || "toque para digitar"), 462, y + 32, 17, value ? "#4A3428" : "#A78B75", { weight: 700 });
      ui.zone(440, y, 400, 48, () => this.focus(key), { silent: true });
    };
    if (this.mode === "recover") {
      txt(ctx, "Recuperacao do cdxizz", W / 2, 252, 22, "#F7EFE1", { align: "center", weight: 800 });
      wrap(ctx, "No modo Firebase o link vai para " + CDXIZZ_EMAIL + ". No modo local a senha deste aparelho e trocada.", W / 2 - 200, 282, 400, 12, 18, "rgba(247,239,225,.65)", { align: "center", weight: 600 });
      field("pass", 330, "NOVA SENHA", this.pass, true);
      field("pass2", 396, "CONFIRMAR SENHA", this.pass2, true);
    } else {
      field("nick", 236, "NICK", this.nick);
      field("pass", 302, "SENHA", this.pass, true);
      if (this.mode === "signup") {
        field("pass2", 368, "CONFIRMAR SENHA", this.pass2, true);
        field("email", 434, "E-MAIL (OBRIGATORIO SO PARA CDXIZZ)", this.email);
      }
    }
    const by = this.mode === "signup" ? 500 : 420;
    if (this.mode !== "recover") {
      hbtn(ctx, this.mode === "signup" ? "CRIAR E ENTRAR" : "ENTRAR", W / 2 - 150, by, 300, 52, this.busy ? "#4A423E" : "#6F9A66", () => this.submit(), { size: 17, disabled: this.busy });
    } else {
      hbtn(ctx, "RECUPERAR", W / 2 - 150, 470, 300, 52, this.busy ? "#4A423E" : "#6F9A66", () => this.submit(), { size: 17, disabled: this.busy });
    }
    if (this.msg) wrap(ctx, this.msg, 430, 574, 420, 13, 18, this.msg.startsWith("Pronto") || this.msg.includes("Enviamos") || this.msg.includes("alterada") ? "#A8C8A0" : "#E8836F", { align: "center", weight: 700 });
    if (account.logged) txt(ctx, "Conectado como " + account.nick + (account.isAdmin() ? "  •  ADMIN" : "") + (account.cloud ? "  •  nuvem" : account.cached ? "  •  sessao salva" : "  •  local"), W / 2, account.adminPending ? 594 : 612, 12, "#E8A33D", { align: "center", weight: 800 });
    if (account.logged && account.adminPending) txt(ctx, "Admin pendente: Firestore → admins → documento " + (account.uid || "UID"), W / 2, 612, 10, "#E8836F", { align: "center", weight: 800 });
    hbtn(ctx, "VOLTAR", 40, 636, 180, 50, "#4A423E", () => { sfx.click(); go(this.returnScene, this.returnScene === "lobby" ? { mode: "offline" } : {}); }, { size: 15 });
    if (account.logged) hbtn(ctx, "SAIR DA CONTA", W - 220, 636, 180, 50, "#8E3B2C", () => { account.logout(); sfx.click(); }, { size: 14 });
  },
};

// ============================= missoes =============================
export const missionsScene = {
  enter() { initArt(); blurTyper(); this.flashT = 0; },
  update(dt) { if (this.flashT > 0) this.flashT -= dt; },
  draw(ctx) {
    corridorBg(ctx, core.t);
    bigTitle(ctx, "MISSOES", "complete desafios e ganhe cupons para girar a roleta");
    // moedas
    panel(ctx, 990, 24, 128, 40, { r: 20, fill: "rgba(12,9,16,.82)", shadow: false, stroke: "rgba(232,163,61,.35)" });
    coinIcon(ctx, 1016, 44, 13); txt(ctx, String(store.coupons), 1038, 51, 17, "#F7EFE1", { weight: 800 });
    panel(ctx, 1128, 24, 124, 40, { r: 20, fill: "rgba(12,9,16,.82)", shadow: false, stroke: "rgba(197,140,232,.35)" });
    fragIcon(ctx, 1154, 44, 12, "#C58CE8"); txt(ctx, String(store.frags), 1174, 51, 17, "#F7EFE1", { weight: 800 });
    const L = missionLists();
    this.drawList(ctx, "daily", "DIARIAS", "renova todo dia", L.daily, 30, 158, 600, 274, 76);
    this.drawList(ctx, "weekly", "SEMANAIS", "renova toda semana", L.weekly, 650, 158, 600, 274, 76);
    this.drawPerm(ctx, L.perm, 30, 444, 1220, 220);
    hbtn(ctx, "VOLTAR", 30, 672, 200, 42, "#C27E1C", () => { sfx.click(); go("menu"); }, { size: 16 });
    txt(ctx, "Cupons: 1 giro = 100  |  10 giros = 900 (Rara+ garantida)  |  100 fragmentos = 1 giro", W - 30, 700, 12, "rgba(247,239,225,.55)", { align: "right", weight: 700 });
  },
  drawList(ctx, scope, title, sub, items, x, y, w, h, rowH) {
    panel(ctx, x, y, w, h, { r: 18, fill: "rgba(14,11,18,.9)", stroke: "rgba(232,163,61,.3)" });
    txt(ctx, title, x + 20, y + 28, 19, "#E8A33D", { font: F.d, weight: 700 });
    txt(ctx, sub, x + w - 20, y + 27, 12, "rgba(247,239,225,.5)", { align: "right", weight: 700 });
    items.forEach((m, i) => {
      const ry = y + 42 + i * rowH;
      panel(ctx, x + 10, ry, w - 20, rowH - 8, { r: 12, fill: "rgba(255,253,248,.055)", shadow: false, stroke: m.ready && !m.claimed ? "rgba(232,163,61,.65)" : "rgba(255,255,255,.08)" });
      wrap(ctx, m.text, x + 24, ry + 26, w - 250, 14, 17, m.claimed ? "rgba(247,239,225,.45)" : "#F7EFE1", { weight: 700 });
      const bw = w - 270;
      panel(ctx, x + 24, ry + 42, bw, 12, { r: 6, fill: "rgba(8,5,12,.7)", shadow: false, stroke: "rgba(255,255,255,.12)" });
      const k = clamp(m.progress / m.target, 0, 1);
      if (k > 0) { ctx.fillStyle = m.ready ? "#6FBF73" : "#E8A33D"; rr(ctx, x + 26, ry + 44, (bw - 4) * k, 8, 4); ctx.fill(); }
      txt(ctx, m.progress + "/" + m.target, x + 24 + bw + 8, ry + 53, 12, "rgba(247,239,225,.65)", { weight: 700 });
      const xR = x + w - 184;
      if (m.claimed) txt(ctx, "RESGATADO", xR + 82, ry + 41, 14, "#A8C8A0", { align: "center", weight: 800 });
      else if (m.ready) hbtn(ctx, "RESGATAR +" + m.reward, xR, ry + 16, 164, 38, "#5FA463", () => {
        const got = claimMission(scope, m.id);
        if (got > 0) { sfx.coin(); this.flashT = 0.4; }
      }, { size: 14, r: 12 });
      else {
        coinIcon(ctx, xR + 42, ry + 25, 10);
        txt(ctx, "+" + m.reward, xR + 57, ry + 30, 15, "#F2C063", { weight: 800 });
        txt(ctx, "EM ANDAMENTO", xR + 2, ry + 52, 11, "rgba(247,239,225,.42)", { weight: 700 });
      }
    });
  },
  drawPerm(ctx, items, x, y, w, h) {
    panel(ctx, x, y, w, h, { r: 18, fill: "rgba(14,11,18,.9)", stroke: "rgba(232,163,61,.3)" });
    txt(ctx, "PERMANENTES", x + 20, y + 28, 19, "#E8A33D", { font: F.d, weight: 700 });
    txt(ctx, "valem para sempre", x + w - 20, y + 27, 12, "rgba(247,239,225,.5)", { align: "right", weight: 700 });
    const cw = (w - 32) / 3;
    items.forEach((m, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const cx = x + 16 + col * cw, cy = y + 42 + row * 86;
      panel(ctx, cx, cy, cw - 12, 78, { r: 12, fill: "rgba(255,253,248,.055)", shadow: false, stroke: m.ready && !m.claimed ? "rgba(232,163,61,.65)" : "rgba(255,255,255,.08)" });
      wrap(ctx, m.text, cx + 14, cy + 22, cw - 164, 13, 16, m.claimed ? "rgba(247,239,225,.45)" : "#F7EFE1", { weight: 700 });
      coinIcon(ctx, cx + 22, cy + 60, 9);
      txt(ctx, "+" + m.reward, cx + 35, cy + 64, 13, "#F2C063", { weight: 800 });
      const bw = cw - 268;
      panel(ctx, cx + 86, cy + 54, Math.max(40, bw), 8, { r: 4, fill: "rgba(8,5,12,.7)", shadow: false, stroke: "rgba(255,255,255,.12)" });
      const k = clamp(m.progress / m.target, 0, 1);
      if (k > 0) { ctx.fillStyle = m.ready ? "#6FBF73" : "#E8A33D"; rr(ctx, cx + 88, cy + 56, Math.max(0, bw - 4) * k, 4, 2); ctx.fill(); }
      txt(ctx, m.progress + "/" + m.target, cx + 86 + Math.max(40, bw) + 8, cy + 62, 11, "rgba(247,239,225,.65)", { weight: 700 });
      if (m.claimed) txt(ctx, "RESGATADO", cx + cw - 74, cy + 38, 12, "#A8C8A0", { align: "center", weight: 800 });
      else if (m.ready) hbtn(ctx, "RESGATAR", cx + cw - 136, cy + 18, 118, 34, "#5FA463", () => {
        const got = claimMission("perm", m.id);
        if (got > 0) { sfx.coin(); this.flashT = 0.4; }
      }, { size: 13, r: 12 });
      else txt(ctx, "BLOQUEADA", cx + cw - 74, cy + 38, 11, "rgba(247,239,225,.35)", { align: "center", weight: 800 });
    });
  },
};

// ============================= roleta / gacha =============================
function drawFlashlight(ctx, body, beam, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.rotate(-0.35);
  ctx.fillStyle = beam; ctx.globalAlpha = 0.28;
  ctx.beginPath(); ctx.moveTo(28, -26); ctx.lineTo(148, -64); ctx.lineTo(148, 64); ctx.lineTo(28, 26); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = body; rr(ctx, -78, -24, 112, 48, 12); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.28)"; rr(ctx, -60, -10, 44, 20, 6); ctx.fill();
  ctx.fillStyle = shade(body, 0.18); rr(ctx, 26, -36, 40, 72, 8); ctx.fill();
  ctx.fillStyle = beam; rr(ctx, 60, -40, 14, 80, 6); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.4)"; rr(ctx, -70, -18, 90, 8, 4); ctx.fill();
  ctx.restore();
}
function drawGloves(ctx, c1, c2, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * 46, 0); ctx.scale(side, 1); ctx.rotate(-0.12);
    ctx.fillStyle = c1;
    rr(ctx, -22, -10, 44, 64, 14); ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i === 1 ? shade(c1, 0.08) : c1; rr(ctx, -22 + i * 12, -54 - (i === 1 ? 8 : 0), 11, 54, 5); ctx.fill(); }
    ctx.fillStyle = shade(c1, -0.08); rr(ctx, -34, 6, 16, 40, 7); ctx.fill();
    ctx.fillStyle = c2; rr(ctx, -24, 38, 48, 18, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.14)"; rr(ctx, -14, -4, 28, 10, 5); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function drawSkinPreview(ctx, cat, item, cx, cy, s = 1) {
  if (!item) return;
  if (cat === "personagem") {
    initArt();
    const sheet = getHumanSheet(item.c1, item.c2);
    const fw = 128 * s, fh = 192 * s;
    if (sheet) ctx.drawImage(sheet, HF.IDLE * 128, 0, 128, 192, cx - fw / 2, cy - fh / 2, fw, fh);
  } else if (cat === "lanterna") drawFlashlight(ctx, item.body, item.beam, cx, cy, s * 0.72);
  else drawGloves(ctx, item.c1, item.c2, cx, cy, s * 0.7);
}
export const rouletteScene = {
  enter(p = {}) {
    initArt(); blurTyper();
    this.cat = p.cat || "personagem";
    this.result = null; this.rollT = 0; this.msg = "";
    this.flashT = 0;
  },
  update(dt) {
    if (this.result) { this.rollT += dt; this.flashT = Math.max(0, this.flashT - dt); }
  },
  pull(n, fromFrag = false) {
    if (this.result) return;
    if (fromFrag) {
      if (!spendFrags(COST_FRAG)) { this.msg = "Fragmentos insuficientes (precisa 100)."; sfx.error(); return; }
    } else {
      const cost = n === 10 ? COST_10 : COST_1;
      if (!spendCoupons(cost)) { this.msg = "Cupons insuficientes (precisa " + cost + ")."; sfx.error(); return; }
    }
    const out = [];
    for (let i = 0; i < n; i++) out.push(gachaSpin(this.cat, {}));
    this.result = out; this.rollT = 0; this.flashT = 0.5;
    this.msg = "";
    const best = out.reduce((a, b) => (b.item.r > a.item.r ? b : a), out[0]);
    sfx.star(Math.min(3, best.item.r));
    if (best.item.r >= 2) sfx.ok();
  },
  down(x, y, id) {
    if (this.result) { if (this.rollT > 0.35) { this.result = null; sfx.click(); } return; }
  },
  drawResult(ctx) {
    const res = this.result; if (!res) return;
    const t = this.rollT;
    ctx.fillStyle = `rgba(5,3,8,${clamp(t * 4, 0, 0.86)})`; ctx.fillRect(0, 0, W, H);
    ui.zone(0, 0, W, H, () => { if (this.rollT > 0.35) { this.result = null; sfx.click(); } }, { silent: true });
    const one = res.length === 1;
    const best = res.reduce((a, b) => (b.item.r > a.item.r ? b : a), res[0]);
    txt(ctx, one ? "RESULTADO" : "10 GIROS", W / 2, 92, 44, "#F7EFE1", { align: "center", font: F.d, weight: 700, shadow: "rgba(0,0,0,.8)", shadowY: 3 });
    txt(ctx, one ? "" : best.rarity.n.toUpperCase() + " garantida a cada 10 giros", W / 2, 124, 15, "rgba(232,163,61,.85)", { align: "center", weight: 700 });
    const cw = one ? 360 : 216, ch = one ? 420 : 226, gap = 14;
    const cols = one ? 1 : 5;
    const rows = one ? 1 : 2;
    const totalW = cols * cw + (cols - 1) * gap;
    const x0 = (W - totalW) / 2, y0 = one ? 160 : 150;
    res.forEach((r, i) => {
      const c = i % cols, row = Math.floor(i / cols);
      const x = x0 + c * (cw + gap), y = y0 + row * (ch + gap);
      const delay = i * 0.07;
      const k = clamp((t - delay) / 0.28, 0, 1);
      if (k <= 0) return;
      const sc = 0.7 + 0.3 * easeBack(k);
      ctx.save();
      ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(sc, sc); ctx.translate(-(x + cw / 2), -(y + ch / 2));
      ctx.globalAlpha = k;
      const rc = r.rarity.color;
      const glow = r.item.r >= 2;
      if (glow) { ctx.shadowColor = rc; ctx.shadowBlur = 26; }
      panel(ctx, x, y, cw, ch, { r: 18, fill: "rgba(18,14,22,.97)", shadow: false, stroke: rc, lw: r.item.r >= 2 ? 3 : 2 });
      ctx.shadowBlur = 0;
      // faixa de raridade
      ctx.fillStyle = rc; rr(ctx, x + 14, y + 14, cw - 28, 28, 14); ctx.fill();
      txt(ctx, r.rarity.n.toUpperCase() + (r.item.r === 3 ? " ✦" : ""), x + cw / 2, y + 34, one ? 15 : 12, "#1A1210", { align: "center", weight: 800 });
      drawSkinPreview(ctx, this.cat, r.item, x + cw / 2, y + (one ? 190 : 108), one ? 1.7 : 0.78);
      txt(ctx, r.item.n, x + cw / 2, y + ch - (one ? 100 : 66), one ? 26 : 14, "#F7EFE1", { align: "center", weight: 800 });
      if (r.isNew) txt(ctx, "NOVO!", x + cw / 2, y + ch - (one ? 58 : 40), one ? 22 : 14, "#7FE08A", { align: "center", weight: 800 });
      else { fragIcon(ctx, x + cw / 2 - 32, y + ch - (one ? 66 : 38), 9, "#C58CE8"); txt(ctx, "+" + r.frags + " fragmentos", x + cw / 2 - 18, y + ch - (one ? 60 : 33), one ? 15 : 12, "#D7B4F2", { weight: 700 }); }
      ctx.restore();
    });
    if (t > 0.6) txt(ctx, "toque para continuar", W / 2, H - 34, 14, "rgba(247,239,225,.55)", { align: "center", weight: 700 });
  },
  draw(ctx) {
    corridorBg(ctx, core.t);
    bigTitle(ctx, "ROLETA DO 13", "gire por skins de personagem, lanternas e luvas");
    // contadores
    panel(ctx, 986, 22, 134, 40, { r: 20, fill: "rgba(12,9,16,.82)", shadow: false, stroke: "rgba(232,163,61,.35)" });
    coinIcon(ctx, 1012, 42, 13); txt(ctx, String(store.coupons), 1034, 49, 17, "#F7EFE1", { weight: 800 });
    panel(ctx, 1128, 22, 124, 40, { r: 20, fill: "rgba(12,9,16,.82)", shadow: false, stroke: "rgba(197,140,232,.35)" });
    fragIcon(ctx, 1154, 42, 12, "#C58CE8"); txt(ctx, String(store.frags), 1174, 49, 17, "#F7EFE1", { weight: 800 });
    // abas
    const cats = CATS;
    for (let i = 0; i < cats.length; i++) {
      const c = cats[i];
      const x = 250 + i * 264, y = 166;
      const on = this.cat === c;
      hbtn(ctx, CAT_LABEL[c], x, y, 252, 46, on ? "#E8A33D" : "rgba(24,19,30,.88)", () => {
        if (this.cat !== c) { this.cat = c; this.result = null; this.msg = ""; sfx.click(); }
      }, { size: 16, r: 14 });
      if (on) txt(ctx, "▲", x + 126, y - 4, 12, "#E8A33D", { align: "center", weight: 800 });
    }
    const cat = this.cat;
    const list = SKINS[cat];
    // painel esquerdo: destaque / colecao
    panel(ctx, 30, 228, 356, 432, { r: 18, fill: "rgba(14,11,18,.92)", stroke: "rgba(232,163,61,.3)" });
    txt(ctx, "COLEÇÃO", 52, 258, 16, "#E8A33D", { weight: 800 });
    const owned = store.owned[cat];
    txt(ctx, owned.length + "/" + list.length + " • " + CAT_LABEL[cat], 364, 258, 12, "rgba(247,239,225,.55)", { align: "right", weight: 700 });
    list.forEach((it, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 44 + col * 168, y = 272 + row * 60;
      const have = owned.includes(it.id);
      const eq = store.equipped[cat] === it.id;
      const rc = RARITY[it.r].color;
      panel(ctx, x, y, 158, 54, { r: 10, fill: have ? "rgba(255,253,248,.07)" : "rgba(255,253,248,.025)", shadow: false, stroke: eq ? "#E8A33D" : have ? rc + "88" : "rgba(255,255,255,.08)", lw: eq ? 3 : 1.5 });
      if (have) {
        drawSkinPreview(ctx, cat, it, x + 26, y + 27, cat === "personagem" ? 0.26 : 0.26);
        txt(ctx, it.n, x + 50, y + 23, 12, "#F7EFE1", { weight: 800 });
        txt(ctx, eq ? "EQUIPADO" : "toque p/ equipar", x + 50, y + 40, 10, eq ? "#E8A33D" : "rgba(247,239,225,.5)", { weight: 700 });
      } else {
        txt(ctx, "???", x + 26, y + 33, 18, "rgba(247,239,225,.3)", { align: "center", font: F.d, weight: 700 });
        txt(ctx, RARITY[it.r].n.toUpperCase(), x + 50, y + 23, 11, rc, { weight: 800 });
        txt(ctx, "não encontrado", x + 50, y + 40, 10, "rgba(247,239,225,.35)", { weight: 700 });
      }
      if (have) ui.zone(x, y, 158, 54, () => {
        if (store.equipped[cat] !== it.id) { equipSkin(cat, it.id); sfx.ding(); }
        this.msg = it.n + ": " + fxSummary(cat, it.id);
      }, { silent: true });
    });
    // painel central: giros
    panel(ctx, 406, 228, 362, 432, { r: 18, fill: "rgba(14,11,18,.92)", stroke: "rgba(232,163,61,.3)" });
    txt(ctx, "PITY", 428, 258, 14, "#E8A33D", { weight: 800 });
    txt(ctx, store.pity + "/10", 746, 258, 14, "#F7EFE1", { align: "right", weight: 800 });
    panel(ctx, 428, 270, 318, 12, { r: 6, fill: "rgba(8,5,12,.7)", shadow: false, stroke: "rgba(255,255,255,.12)" });
    const pk = clamp(store.pity / 10, 0, 1);
    if (pk > 0) { ctx.fillStyle = "#C58CE8"; rr(ctx, 430, 272, 314 * pk, 8, 4); ctx.fill(); }
    txt(ctx, "No 10º giro sem Rara+, o próximo é garantido Rara ou melhor.", 428, 302, 11, "rgba(247,239,225,.55)", { weight: 600 });
    // taxas
    const rates = RARITY.map((r) => r.n + " " + r.weight + "%").join("  •  ");
    txt(ctx, rates, 428, 324, 11, "rgba(232,163,61,.75)", { weight: 700 });
    // previa da categoria
    const feat = equippedSkin(cat);
    panel(ctx, 428, 338, 318, 130, { r: 14, fill: "rgba(255,253,248,.05)", shadow: false, stroke: "rgba(255,255,255,.1)" });
    drawSkinPreview(ctx, cat, feat, 480, 403, cat === "personagem" ? 0.5 : 0.42);
    txt(ctx, "EQUIPADO", 548, 374, 11, "rgba(232,163,61,.8)", { weight: 800 });
    txt(ctx, feat.n, 548, 396, 18, "#F7EFE1", { weight: 800 });
    txt(ctx, RARITY[feat.r].n, 548, 416, 13, RARITY[feat.r].color, { weight: 800 });
    wrap(ctx, fxSummary(cat, feat.id), 548, 436, 186, 10, 13, "#A8C8A0", { weight: 700 });
    // botoes
    const can1 = store.coupons >= COST_1;
    const can10 = store.coupons >= COST_10;
    const canF = store.frags >= COST_FRAG;
    hbtn(ctx, "GIRO x1 — 100", 428, 484, 318, 54, can1 ? "#C27E1C" : "#3A3340", () => this.pull(1), { size: 19, disabled: false });
    hbtn(ctx, "GIRO x10 — 900 (Rara+ garantida)", 428, 546, 318, 50, can10 ? "#6B4C8A" : "#3A3340", () => this.pull(10), { size: 14 });
    hbtn(ctx, "100 FRAGMENTOS = 1 GIRO", 428, 604, 318, 42, canF ? "#4F6B7A" : "#3A3340", () => this.pull(1, true), { size: 13 });
    if (this.msg) txt(ctx, this.msg, 587, 660, 12, "#E8836F", { align: "center", weight: 800 });
    // notas direita
    panel(ctx, 786, 228, 464, 432, { r: 18, fill: "rgba(14,11,18,.86)", stroke: "rgba(232,163,61,.22)" });
    txt(ctx, "COMO FUNCIONA", 808, 260, 16, "#E8A33D", { weight: 800 });
    const notes = [
      "Cupons vêm das MISSÕES (diárias, semanais e permanentes).",
      "Gire por Personagem, Lanterna ou Luvas. Cada categoria tem 8 a 11 itens.",
      "Skin repetida vira FRAGMENTOS: 10/20/40/100 conforme a raridade.",
      "Junte 100 fragmentos e troque por 1 giro extra.",
      "Skins equipadas mudam o visual: mãos, feixe da lanterna e o uniforme dos bots.",
      "Lanterna Lendária (Facho do 13 / Olho do Abismo): +1s de PULSO.",
    ];
    notes.forEach((n, i) => {
      const y = 296 + i * 56;
      ctx.fillStyle = "#E8A33D"; ctx.beginPath(); ctx.arc(816, y - 5, 4, 0, 7); ctx.fill();
      wrap(ctx, n, 830, y, 396, 15, 21, "rgba(247,239,225,.82)", { weight: 600 });
    });
    hbtn(ctx, "VOLTAR", 30, 672, 200, 42, "#C27E1C", () => { sfx.click(); go("menu"); }, { size: 16 });
    txt(ctx, "Cupons: 1 giro = 100  |  10 giros = 900  |  Pity a cada 10", W - 30, 700, 12, "rgba(247,239,225,.55)", { align: "right", weight: 700 });
    if (this.result) this.drawResult(ctx);
  },
};

// ============================= como jogar / creditos =============================
export const howScene = {
  enter() { initArt(); blurTyper(); },
  draw(ctx) {
    corridorBg(ctx, core.t);
    ctx.fillStyle = "rgba(8,5,12,.62)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, "COMO JOGAR", "repare o elevador, esconda-se da Porteira e suba os 6 andares");
    panel(ctx, 130, 170, 1020, 452, { r: 20, fill: "rgba(18,14,22,.93)", stroke: "rgba(232,163,61,.3)" });
    const lines = [
      ["Stick esquerdo", "analogico: anda para qualquer lado (Shift corre no teclado)"],
      ["Arraste o direito", "gira a camera com inercia; cima/baixo inclina ate 15°"],
      ["PULSO", "segure 1s: gasta 30% da bateria; congela ela por 4s (+1s lendaria)"],
      ["PULSO em combo", "dois pulsos em ate 2s = 6s congelado; depois fica IMUNE por 10s"],
      ["Correr / Agachar", "correr acelera e faz barulho; agachar poupa sanidade e bateria"],
      ["Lanterna", "gasta bateria; pilhas recarregam 100%; no apagao ela falha"],
      ["Interagir", "pega pecas, instala no elevador, revive caidos e usa o armario"],
      ["Armario", "esconda-se para a Porteira perder seu rastro; saia com INTERAGIR"],
      ["Gritar", "chama a atencao dela para voce"],
      ["Sanidade", "cai no escuro e perto dela. Zero = REWIND: recomeca o andar"],
      ["6 andares", "Terreo, Lavanderia, Hospedes, Cozinha, Salao e ANDAR 13"],
      ["Fitas VHS", "6 fitas escondidas contam a historia do hotel; ficam salvas"],
      ["Online", "crie a sala, passe o codigo e o host inicia a partida"],
    ];
    lines.forEach(([a, b], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 160 + col * 500, y = 222 + row * 50;
      txt(ctx, a, x, y, 15, "#E8A33D", { weight: 800 });
      wrap(ctx, b, x, y + 17, 456, 12, 15, "rgba(247,239,225,.82)", { weight: 600 });
    });
    hbtn(ctx, "VOLTAR", W / 2 - 120, 640, 240, 48, "#C27E1C", () => { sfx.click(); go("menu"); }, { size: 17 });
  },
};
export const creditsScene = {
  enter() { initArt(); blurTyper(); },
  draw(ctx) {
    corridorBg(ctx, core.t * 0.4);
    ctx.fillStyle = "rgba(8,5,12,.6)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, "CREDITOS", "quem consertou o elevador desta vez");
    panel(ctx, 290, 182, 700, 404, { r: 20, fill: "rgba(18,14,22,.93)", stroke: "rgba(232,163,61,.3)" });
    const rows = [
      ["UDAC GAMES", "direcao, arte procedural e game design"],
      ["Canvas 2D raycast", "perspectiva 2.5D pseudo-3D com 320 colunas"],
      ["Sprites procedurais", "Porteira, hospedes, maos em 1a pessoa e texturas geradas em canvas"],
      ["PeerJS / WebRTC", "sala online 4P sem servidor proprio"],
      ["Web Audio", "ambiente, batimento cardiaco e sustos sintetizados"],
      ["Zé do Motor", "ainda preso no andar 13"],
    ];
    rows.forEach(([a, b], i) => {
      const y = 234 + i * 56;
      txt(ctx, a, 340, y, 19, "#E8A33D", { weight: 800 });
      txt(ctx, b, 340, y + 23, 14, "rgba(247,239,225,.72)", { weight: 600 });
    });
    hbtn(ctx, "VOLTAR", W / 2 - 120, 618, 240, 50, "#C27E1C", () => { sfx.click(); go("menu"); }, { size: 17 });
  },
};

// ============================= lobby =============================
export const lobbyScene = {
  enter(p = {}) {
    initArt(); blurTyper();
    this.mode = p.mode === "online" ? "online" : "offline";
    this.field = null;
    this.status = this.mode === "offline" ? "Offline: bots completam o grupo ate 4." : "Online: crie ou entre numa sala. Precisa de internet.";
    this.busy = false;
    NET.onLobby = () => { this.refresh(); };
    NET.onStart = (d) => {
      if (this.mode !== "online") return;
      go("game", { mode: "online", host: false, seed: d.seed, floor: d.floor || 1, diff: d.diff, roster: d.roster, extra: d.extra });
    };
    this.refresh();
    this.focusField("name");
  },
  leave() { blurTyper(); NET.onLobby = null; NET.onStart = null; },
  refresh() { this.statusTick = Date.now(); },
  focusField(key) {
    this.field = key;
    const rects = {
      name: { x: 390, y: 196, w: 500, h: 52 },
      code: { x: 390, y: 286, w: 500, h: 52 },
    };
    setTyper({
      value: key === "name" ? store.name : (this.codeText || ""),
      placeholder: key === "name" ? "Seu nome" : "Codigo da sala",
      rect: rects[key],
      onInput: (v) => {
        if (key === "name") { store.name = v.slice(0, 14) || "Tecnico"; store.write(); }
        else this.codeText = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      },
      onEnter: () => { this.field = null; blurTyper(); },
    });
    focusTyper();
  },
  async createRoom() {
    this.busy = true; this.status = "Criando sala...";
    try {
      const code = await NET.createRoom(store.name || "Tecnico");
      this.status = "Sala " + code + " criada. Passe o codigo aos brothers.";
    } catch (e) { this.status = "Erro: " + (NET.err || e.message); }
    this.busy = false;
  },
  async joinRoom() {
    const code = (this.codeText || "").trim().toUpperCase();
    if (code.length < 5) { this.status = "Digite o codigo completo da sala (6 letras/numeros)."; return; }
    this.busy = true; this.status = "Entrando na sala " + code + "...";
    try { await NET.joinRoom(code, store.name || "Tecnico"); }
    catch (e) { this.status = "Erro: " + e.message; this.busy = false; }
  },
  startGame() {
    if (this.mode === "offline") {
      sfx.ding();
      go("game", { mode: "offline", diff: store.diff, extra: store.extraMode });
      return;
    }
    if (!NET.isHost) { this.status = "Espera o host iniciar."; return; }
    if (!NET.ready) { this.status = "Sala ainda conectando..."; return; }
    const seed = (Math.random() * 1e9) | 0;
    NET.sendAll({ t: "start", seed, floor: 1, roster: NET.roster, diff: store.diff, extra: store.extraMode });
    sfx.ding();
    go("game", { mode: "online", host: true, seed, floor: 1, diff: store.diff, roster: NET.roster.slice(), extra: store.extraMode });
  },
  draw(ctx) {
    corridorBg(ctx, core.t);
    ctx.fillStyle = "rgba(8,5,12,.55)"; ctx.fillRect(0, 0, W, H);
    bigTitle(ctx, this.mode === "offline" ? "JOGAR OFFLINE" : "SALA ONLINE 4P", this.status);
    panel(ctx, 390, 196, 500, 52, { r: 14, fill: "rgba(255,253,248,.95)", stroke: this.field === "name" ? "#E8A33D" : "rgba(91,58,37,.2)", lw: this.field === "name" ? 3 : 2 });
    txt(ctx, store.name || "Tecnico", 410, 230, 18, "#4A3428", { weight: 700 });
    ui.zone(390, 196, 500, 52, () => this.focusField("name"), { silent: true });

    if (this.mode === "online") {
      panel(ctx, 390, 286, 500, 52, { r: 14, fill: "rgba(255,253,248,.95)", stroke: this.field === "code" ? "#E8A33D" : "rgba(91,58,37,.2)", lw: this.field === "code" ? 3 : 2 });
      txt(ctx, this.codeText || NET.code || "codigo da sala", 410, 320, 18, this.codeText || NET.code ? "#4A3428" : "#A78B75", { weight: 700 });
      ui.zone(390, 286, 500, 52, () => this.focusField("code"), { silent: true });
      hbtn(ctx, NET.ready && NET.isHost ? "SALA: " + NET.code : "CRIAR SALA", 270, 356, 250, 52, "#C27E1C", () => this.createRoom(), { size: 16, disabled: this.busy });
      hbtn(ctx, "ENTRAR NA SALA", 760, 356, 250, 52, "#7FA2BE", () => this.joinRoom(), { size: 16, disabled: this.busy });
    }
    const humans = this.mode === "online" ? (NET.roster.length ? NET.roster : [{ id: "local", name: store.name || "Voce", isHost: false }]) : null;
    for (let i = 0; i < 4; i++) {
      const x = 240 + i * 210, y = this.mode === "online" ? 432 : 286;
      let label = "BOT", sub = "offline", fill = "rgba(18,14,22,.88)";
      if (this.mode === "offline") {
        if (i === 0) { label = store.name || "Voce"; sub = "voce"; }
        else { label = BOT_NAMES[i - 1][0]; sub = "bot IA"; }
      } else if (humans && humans[i]) {
        label = humans[i].name; sub = humans[i].isHost ? "host" : "jogador";
      } else { label = "VAZIO"; sub = "aguardando..."; }
      panel(ctx, x, y, 190, 92, { r: 16, fill, stroke: "rgba(232,163,61,.35)" });
      txt(ctx, label, x + 95, y + 40, 17, "#F7EFE1", { align: "center", weight: 800 });
      txt(ctx, sub, x + 95, y + 66, 12, "rgba(232,163,61,.8)", { align: "center", weight: 700 });
    }
    const diffY = this.mode === "online" ? 546 : 406;
    const MODES = [["normal", "CLASSICO"], ["sem_saida", "SEM SAIDA"], ["andar13", "ANDAR 13 INFINITO"], ["abuso", "ABUSO / CAOS"]];
    const modeIdx = Math.max(0, MODES.findIndex(([id]) => id === store.extraMode));
    hbtn(ctx, "DIFICULDADE: " + DIFFS[store.diff].n.toUpperCase(), 220, diffY, 360, 46, "#5B4A5E", () => { store.diff = (store.diff + 1) % DIFFS.length; store.write(); sfx.click(); }, { size: 14 });
    hbtn(ctx, "MODO: " + MODES[modeIdx][1], 600, diffY, 360, 46, "#4A3A5E", () => { store.extraMode = MODES[(modeIdx + 1) % MODES.length][0]; store.write(); sfx.click(); }, { size: 14 });
    hbtn(ctx, this.mode === "online" && !NET.isHost ? "AGUARDANDO HOST..." : "PRONTO — ENTRAR NO ELEVADOR", 340, diffY + 58, 600, 62, "#6F9A66", () => this.startGame(), { size: 17 });
    hbtn(ctx, "VOLTAR", 60, 636, 170, 50, "#4A423E", () => { NET.destroy(); blurTyper(); go("menu"); }, { size: 15 });
    txt(ctx, "FOV " + store.fov + "°  |  Sensibilidade " + Number(store.sens).toFixed(2) + "x  |  ajuste no menu e no pause", W / 2, H - 16, 12, "rgba(247,239,225,.4)", { align: "center", weight: 600 });
  },
};

