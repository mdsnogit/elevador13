import { C, F, W, H, HOTEL_PALETTES } from "../theme.js";
import { rr, txt, button, panel, coin, star, iconBtn, wrap, ui, clamp, lerp, easeOut, easeInOut, easeBack, line, dot, fade, offscreen } from "../ui.js";
import { mascot, plant, iconForSlot, confetti, lamp } from "../art.js";
import { save } from "../save.js";
import { go, sfx, core } from "../core.js";
import { HOTELS, SLOTS, PARTS, LEVELS, evalConfig, configCost } from "../data.js";
import { pageBg, topBar, currency } from "./common.js";

const DEFAULT = { motor: 0, cable: 0, cabin: 0, counter: 0, brake: 0, door: 0 };
const cabinCache = new Map();

export const levelScene = {
  enter(p) {
    this.level = LEVELS.find((l) => l.key === p.levelKey) || LEVELS[0];
    this.hotel = HOTELS[this.level.hotel];
    this.pal = HOTEL_PALETTES[this.hotel.pal];
    this.mods = save.mods();
    this.budget = save.levelBudget(this.level);
    this.cfg = { ...DEFAULT };
    this.phase = "build";
    this.t = 0;
    this.anim = 0;
    this.fails = 0;
    this.sheet = -1;
    this.result = null;
    this.rewinds = this.mods.rewind;
    this.cabinY = 0;
    this.shake = 0;
    this.hintSlot = -1;
    this.ev = this.evaluate();
    this.cost = this.ev.cost;
  },
  evaluate() {
    return evalConfig({ ...this.level, budget: this.budget }, this.cfg, this.hotel, this.mods);
  },
  refresh() {
    this.ev = this.evaluate();
    this.cost = this.ev.cost;
  },
  draw(ctx, dt) {
    this.t += dt;
    const t = this.t;
    const L = this.level;
    pageBg(ctx, this.hotel.pal, t);
    topBar(ctx, `${this.hotel.name.toUpperCase()}  •  ${String(L.idx + 1).padStart(2, "0")}`, { back: "levels", backParams: { hotel: L.hotel } });
    currency(ctx, save.coins, save.stars, W - 40, 44);

    this.drawBuilding(ctx, 56, 96, 738, 596);

    // ------- painel direito -------
    const px = 824, py = 96, pw = 412, ph = 596;
    panel(ctx, px, py, pw, ph, { r: 22, fill: "rgba(255,253,248,.96)" });
    txt(ctx, "CONTRATO", px + 22, py + 34, 13, C.coralD, { weight: 800 });
    txt(ctx, L.name, px + 22, py + 62, 24, C.ink, { font: F.d, weight: 600 });
    txt(ctx, `${L.people} passageiros • ${L.floors} andares`, px + 22, py + 86, 13, C.ink2, { weight: 700 });
    // verba
    const over = this.cost > this.budget;
    panel(ctx, px + 226, py + 16, 166, 56, { r: 14, fill: over ? "rgba(217,87,63,.12)" : "rgba(168,200,160,.22)", shadow: false });
    txt(ctx, "VERBA", px + 240, py + 36, 11, C.ink3, { weight: 800 });
    txt(ctx, `${this.cost} / ${this.budget}`, px + 240, py + 60, 19, over ? C.coralD : "#3C6136", { weight: 800 });

    // slots
    const sy = py + 106;
    SLOTS.forEach((s, i) => {
      const y = sy + i * 62;
      const v = PARTS[s.id][this.cfg[s.id]];
      const hot = ui.over(px + 12, y, pw - 24, 56);
      panel(ctx, px + 12, y, pw - 24, 56, { r: 14, fill: hot ? "rgba(232,163,61,.14)" : "rgba(239,225,200,.5)", shadow: false, lw: 1.4 });
      // ícone
      dot(ctx, px + 42, y + 28, 19, "rgba(192,138,94,.22)");
      iconForSlot(ctx, s.id, px + 42, y + 28, 24, C.woodD);
      txt(ctx, s.name, px + 70, y + 24, 14, C.ink, { weight: 800 });
      txt(ctx, v.name, px + 70, y + 43, 12, C.ink2, { weight: 600 });
      // stat + preço
      const stat = s.id === "motor" ? v.torque : s.id === "cable" ? v.strength : s.id === "cabin" ? v.cap : s.id === "counter" ? v.relief : s.id === "brake" ? v.safety : v.speed;
      const maxV = PARTS[s.id][2];
      const maxStat = s.id === "motor" ? maxV.torque : s.id === "cable" ? maxV.strength : s.id === "cabin" ? maxV.cap : s.id === "counter" ? maxV.relief : s.id === "brake" ? maxV.safety : maxV.speed;
      txt(ctx, `${s.stat} ${stat}`, px + pw - 96, y + 24, 12, C.ink2, { align: "right", weight: 700 });
      const rawPrice = PARTS[s.id][this.cfg[s.id]].price;
      const isFree = rawPrice === 0 || (this.hotel.sponsor.slot === s.id && this.hotel.sponsor.variant === this.cfg[s.id]);
      txt(ctx, isFree ? "grátis" : `${rawPrice}`, px + pw - 26, y + 43, 13, isFree ? C.green : C.goldD, { align: "right", weight: 800 });
      // barra
      const bw = 60;
      ctx.fillStyle = "rgba(91,58,37,.12)";
      rr(ctx, px + pw - 96, y + 32, bw, 5, 2.5); ctx.fill();
      ctx.fillStyle = C.mintD;
      rr(ctx, px + pw - 96, y + 32, bw * clamp(stat / maxStat, 0, 1), 5, 2.5); ctx.fill();
      if (this.hintSlot === i) {
        ctx.strokeStyle = C.coral; ctx.lineWidth = 3;
        rr(ctx, px + 12, y, pw - 24, 56, 14); ctx.stroke();
      }
      ui.zone(px + 12, y, pw - 24, 56, () => { this.sheet = i; sfx.click(); });
    });

    // dica do pet
    if (this.mods.weight) {
      txt(ctx, `Peso efetivo: ${Math.max(0, this.ev.load)} kg`, px + 22, py + 500, 12, C.ink3, { weight: 700 });
    }

    // botão testar
    button(ctx, "TESTAR ELEVADOR", px + 20, py + ph - 86, pw - 40, 62, {
      fill: over ? "#C9BCAC" : C.gold, disabled: over || this.phase !== "build", size: 21,
      onClick: () => this.startTest(),
    });
    if (over) txt(ctx, "Acima da verba. Troque uma peça.", px + pw / 2, py + ph - 96, 12, C.coralD, { align: "center", weight: 800 });

    // animações por cima
    if (this.phase === "rewind") this.drawRewind(ctx);
    if (this.phase === "result") this.drawResult(ctx);
    if (this.sheet >= 0) this.drawSheet(ctx);
  },

  drawBuilding(ctx, x, y, w, h) {
    // a estrutura do prédio não muda por frame: renderiza uma vez e reusa
    const key = `${this.level.key}@${this.hotel.pal}@${core.dpr}`;
    if (!this.bLayer || this.bKey !== key) {
      const c = offscreen(Math.ceil(w * core.dpr), Math.ceil(h * core.dpr));
      if (c) {
        const g = c.getContext("2d");
        g.setTransform(core.dpr, 0, 0, core.dpr, 0, 0);
        this.drawBuildingStatic(g, 0, 0, w, h);
        this.bLayer = c;
      } else this.bLayer = null;
      this.bKey = key;
    }
    if (this.bLayer) ctx.drawImage(this.bLayer, x, y, w, h);
    else this.drawBuildingStatic(ctx, x, y, w, h);
    this.drawBuildingLive(ctx, x, y, w, h);
  },

  drawBuildingStatic(ctx, x, y, w, h) {
    const L = this.level;
    const n = L.floors;
    const p = this.pal;
    panel(ctx, x, y, w, h, { r: 22, fill: p.wall2, stroke: "rgba(91,58,37,.3)", lw: 3 });
    ctx.save();
    rr(ctx, x + 3, y + 3, w - 6, h - 6, 20); ctx.clip();
    const topY = y + 96, botY = y + h - 92;
    const fh = (botY - topY) / n;
    const shaftX = x + w * 0.60, shaftW = 152;

    // fundo de cada andar
    for (let i = 0; i < n; i++) {
      const fy = topY + i * fh;
      ctx.fillStyle = i % 2 ? p.wall : p.wall2;
      ctx.fillRect(x, fy, w, fh + 1);
      // janela
      const wx = x + 34, wy = fy + fh * 0.24, ww = 106, wh = fh * 0.5;
      rr(ctx, wx, wy, ww, wh, 8); ctx.fillStyle = "rgba(255,253,248,.75)"; ctx.fill();
      const sg = ctx.createLinearGradient(0, wy, 0, wy + wh);
      sg.addColorStop(0, "#BFDCEA"); sg.addColorStop(1, "#EAF2E6");
      rr(ctx, wx + 3, wy + 3, ww - 6, wh - 6, 6); ctx.fillStyle = sg; ctx.fill();
      ctx.fillStyle = "rgba(91,58,37,.35)";
      ctx.fillRect(wx + ww / 2 - 1.5, wy + 3, 3, wh - 6);
      ctx.fillRect(wx + 3, wy + wh / 2 - 1.5, ww - 6, 3);
      // móvel
      if (i % 3 === 0) {
        ctx.fillStyle = "rgba(91,58,37,.75)";
        rr(ctx, x + 172, fy + fh * 0.52, 92, fh * 0.34, 5); ctx.fill();
        ctx.fillStyle = "rgba(255,253,248,.7)";
        rr(ctx, x + 180, fy + fh * 0.55, 34, fh * 0.16, 4); ctx.fill();
      } else if (i % 3 === 1) {
        plant(ctx, x + 210, fy + fh * 0.86, Math.min(46, fh * 0.62), p.soft, p.accent);
      }
      // porta do andar
      const dx = shaftX - 20;
      ctx.fillStyle = "rgba(91,58,37,.55)";
      rr(ctx, dx, fy + fh * 0.3, 18, fh * 0.55, 3); ctx.fill();
      // número
      txt(ctx, String(n - i), x + w - 34, fy + 26, 15, "rgba(91,58,37,.55)", { align: "right", font: F.d, weight: 700 });
      // linha do piso
      ctx.fillStyle = "rgba(91,58,37,.22)";
      ctx.fillRect(x, fy + fh - 2, w, 2);
    }
    // lobby
    const lobY = botY;
    ctx.fillStyle = p.floor; ctx.fillRect(x, lobY, w, y + h - lobY);
    ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(x, lobY, w, 4);
    txt(ctx, "TÉRREO", x + w - 34, lobY + 26, 13, "rgba(255,255,255,.65)", { align: "right", weight: 800 });

    // poço
    ctx.fillStyle = "rgba(46,42,51,.78)";
    ctx.fillRect(shaftX, topY - 82, shaftW, botY - topY + 82);
    ctx.fillStyle = "rgba(255,255,255,.05)";
    for (let i = 0; i < 4; i++) ctx.fillRect(shaftX + 6 + i * 30, topY - 78, 2, botY - topY + 74);
    ctx.strokeStyle = "rgba(232,163,61,.35)"; ctx.lineWidth = 2;
    ctx.strokeRect(shaftX + 1, topY - 80, shaftW - 2, botY - topY + 80);

    // motor no topo
    const mY = topY - 58, mX = shaftX + 58;
    rr(ctx, x + 10, y + 10, w - 20, 74, 14);
    ctx.fillStyle = "rgba(74,52,40,.88)"; ctx.fill();
    txt(ctx, "CASA DE MÁQUINAS", x + 26, y + 34, 12, "rgba(255,240,210,.65)", { weight: 800 });
    // tambor
    ctx.beginPath(); ctx.arc(mX, mY, 26, 0, 7);
    ctx.fillStyle = "#8C99A6"; ctx.fill();
    ctx.beginPath(); ctx.arc(mX, mY, 12, 0, 7); ctx.fillStyle = "#5A6672"; ctx.fill();
    // motor
    rr(ctx, mX - 92, mY - 18, 46, 38, 8);
    ctx.fillStyle = "#6B7A88"; ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)";
    for (let i = 0; i < 3; i++) ctx.fillRect(mX - 86 + i * 10, mY - 12, 4, 26);
    // freio
    rr(ctx, mX + 46, mY - 14, 26, 30, 6);
    ctx.fillStyle = "#B08A5E"; ctx.fill();
    txt(ctx, "MOTOR", x + 26, y + 58, 11, "rgba(255,240,210,.45)", { weight: 700 });

    // passageiros no térreo
    const shown = Math.min(L.people, 12);
    for (let i = 0; i < shown; i++) {
      const pxc = x + 34 + (i % 6) * 26, pyc = lobY + 46 + Math.floor(i / 6) * 26;
      const cols = [C.coral, C.blueD, C.mintD, C.goldD, "#9C8AA6"];
      dot(ctx, pxc, pyc - 12, 7, "#F3D3B3");
      rr(ctx, pxc - 7, pyc - 5, 14, 16, 5); ctx.fillStyle = cols[i % cols.length]; ctx.fill();
    }
    if (L.people > 12) txt(ctx, `+${L.people - 12}`, x + 210, lobY + 62, 12, "rgba(255,255,255,.7)", { weight: 800 });

    // aviso do pet
    if (this.mods.torque > 0 && this.phase === "build") {
      txt(ctx, "Parafuso fareja: confira o motor.", x + 24, y + h - 16, 12, "rgba(255,245,225,.7)", { weight: 700 });
    }
    ctx.restore();

    // legenda do patrocínio
    panel(ctx, x + w - 250, y + h - 48, 232, 34, { r: 17, fill: "rgba(255,253,248,.92)", shadow: false });
    txt(ctx, `★ ${this.hotel.sponsor.brand}`, x + w - 234, y + h - 25, 12, C.coralD, { weight: 800 });
  },

  drawBuildingLive(ctx, x, y, w, h) {
    const topY = y + 96, botY = y + h - 92;
    const shaftX = x + w * 0.60, shaftW = 152;
    const CAB_H = 64;
    const mY = topY - 58, mX = shaftX + 58;

    // luz de alerta
    dot(ctx, x + w - 34, y + 34, 6, this.ev.fail && this.phase !== "build" ? C.coral : C.mint);
    // destaque da peça que falhou
    if (this.ev.fail && this.phase === "result") {
      if (this.ev.fail.slot === "motor") { rr(ctx, mX - 92, mY - 18, 46, 38, 8); ctx.fillStyle = C.red; ctx.fill(); }
      if (this.ev.fail.slot === "brake") { rr(ctx, mX + 46, mY - 14, 26, 30, 6); ctx.fillStyle = C.red; ctx.fill(); }
    }

    // contrapeso (lado direito do poço, sobe quando a cabine desce)
    const cwX = shaftX + shaftW - 30;
    const cwY = lerp(topY + 8, botY - 56, 1 - this.cabinY);
    ctx.fillStyle = "#8A97A4";
    rr(ctx, cwX, cwY, 20, 44, 4); ctx.fill();
    ctx.strokeStyle = "#E8A33D"; ctx.lineWidth = 2;
    ctx.strokeRect(cwX + 1, cwY + 1, 18, 42);
    txt(ctx, "C", cwX + 10, cwY + 28, 12, "#2E2A33", { align: "center", weight: 800 });

    // cabos
    const cabinTop = this.cabinTopY(topY, botY);
    const sag = this.ev.fail?.slot === "cable" && this.phase !== "build" ? 14 + Math.sin(this.t * 30) * 6 : 0;
    ctx.strokeStyle = this.ev.fail?.slot === "cable" && this.phase === "result" ? C.coral : "#E9DCC4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mX, mY + 4);
    ctx.quadraticCurveTo(mX - 10 + sag, (mY + cabinTop) / 2, mX, cabinTop);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cwX + 10, mY + 2);
    ctx.lineTo(cwX + 10, cwY);
    ctx.stroke();

    // cabine
    this.drawCabin(ctx, shaftX + 8, cabinTop, 100, CAB_H);
  },

  cabinTopY(topY, botY) {
    const y0 = botY - 62;
    const y1 = topY + 6;
    return lerp(y0, y1, clamp(this.cabinY, 0, 1));
  },

  drawCabin(ctx, x, y, w = 100, h = 64) {
    const skin = save.data.cabinSkin || "default";
    const n = Math.min(4, this.level.people);
    const key = skin + "_" + n;
    let img = cabinCache.get(key);
    if (img === undefined) {
      const c = offscreen(112 * 2, 84 * 2);
      img = null;
      if (c) {
        const g = c.getContext("2d");
        g.setTransform(2, 0, 0, 2, 0, 0);
        this.paintCabin(g, 4, 4, w, h, skin, n);
        img = c;
      }
      cabinCache.set(key, img);
    }
    if (img) { ctx.drawImage(img, x - 4, y - 4, 112, 84); return; }
    this.paintCabin(ctx, x, y, w, h, skin, n);
  },

  paintCabin(ctx, x, y, w, h, skin, n) {
    const col = skin === "mint" ? "#7FA876" : skin === "coral" ? "#C45843" : "#C08A5E";
    ctx.save();
    // sombra
    ctx.fillStyle = "rgba(0,0,0,.3)";
    rr(ctx, x + 4, y + 6, w, h, 12); ctx.fill();
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, lighten(col, 18)); g.addColorStop(1, col);
    rr(ctx, x, y, w, h, 12); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#E8A33D"; ctx.lineWidth = 3; ctx.stroke();
    // janela
    rr(ctx, x + 12, y + 10, w - 24, 30, 6);
    ctx.fillStyle = "rgba(255,240,200,.85)"; ctx.fill();
    // ocupantes
    for (let i = 0; i < n; i++) {
      dot(ctx, x + 28 + i * 15, y + 29, 5, "#F3D3B3");
      rr(ctx, x + 22 + i * 15, y + 34, 12, 11, 4); ctx.fillStyle = [C.coral, C.blueD, C.mintD, C.goldD][i % 4]; ctx.fill();
    }
    // porta
    ctx.fillStyle = "rgba(91,58,37,.5)";
    ctx.fillRect(x + w / 2 - 1, y + 44, 2, h - 50);
    // número
    txt(ctx, "13", x + w - 14, y + h - 8, 11, "rgba(255,253,248,.9)", { align: "right", font: F.d, weight: 700 });
    ctx.restore();
  },

  startTest() {
    if (this.phase !== "build") return;
    this.ev = this.evaluate();
    if (this.ev.cost > this.budget) return;
    this.phase = "test";
    this.anim = 0;
    sfx.motor();
    this.cabinY = 0;
    this.result = null;
  },

  update(dt) {
    const t = dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    if (this.phase === "test") {
      this.anim += dt;
      const dur = 2.0;
      const k = clamp(this.anim / dur, 0, 1);
      this.cabinY = easeInOut(k) * 0.98;
      if (this.anim > 0.5 && Math.floor(this.anim * 3) !== Math.floor((this.anim - dt) * 3)) sfx.door();
      if (this.anim > dur) {
        if (this.ev.fail) {
          this.fails++;
          this.phase = "rewind";
          this.anim = 0;
          this.shake = 1;
          sfx.error();
          sfx.rewind();
        } else {
          this.phase = "result";
          this.anim = 0;
          this.success = true;
          this.finishLevel();
        }
      }
    } else if (this.phase === "rewind") {
      this.anim += dt;
      const k = clamp(this.anim / 1.25, 0, 1);
      this.cabinY = (1 - easeInOut(k)) * 0.98;
      if (this.anim > 1.55) {
        this.phase = "result";
        this.anim = 0;
        this.success = false;
        this.hintSlot = SLOTS.findIndex((s) => s.id === this.ev.fail.slot);
      }
    } else if (this.phase === "result") {
      this.anim += dt;
    }
  },

  finishLevel() {
    const stars = this.computeStars();
    const first = !save.data.cleared[this.level.key];
    const reward = 40 + stars * 25 + (first ? 30 : 0);
    this.reward = reward;
    this.starsEarned = stars;
    save.complete(this.level.key, stars, this.ev.cost);
    save.addCoins(reward);
    save.syncPets();
    sfx.ok();
    [0, 1, 2].forEach((i) => setTimeout(() => i < stars && sfx.star(i), 400 + i * 220));
  },

  computeStars() {
    let base = 1;
    if (this.ev.cost <= this.level.par) base = 3;
    else if (this.ev.cost <= this.budget * 0.95) base = 2;
    let s = base;
    if (this.fails > 0) s = Math.max(1, s - 1 - (this.rewinds > 0 ? 1 : 0) * 0);
    return s;
  },

  drawRewind(ctx) {
    const k = clamp(this.anim / 1.3, 0, 1);
    ctx.save();
    ctx.globalAlpha = 0.35 * Math.sin(k * Math.PI);
    ctx.fillStyle = "#1B1620"; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    // scanlines
    ctx.globalAlpha = 0.1;
    for (let i = 0; i < 14; i++) {
      const yy = ((this.t * 900 + i * 70) % H);
      ctx.fillStyle = "#E8A33D"; ctx.fillRect(0, yy, W, 2);
    }
    ctx.globalAlpha = 1;
    const sc = 1 + Math.sin(k * Math.PI) * 0.06;
    ctx.translate(W / 2, H / 2); ctx.scale(sc, sc);
    txt(ctx, "◀◀ REWIND", 0, -10, 74, "rgba(255,253,248,.96)", { align: "center", font: F.d, weight: 700, shadow: "rgba(0,0,0,.4)", shadowBlur: 14 });
    txt(ctx, "o tempo volta. o erro fica.", 0, 38, 18, "rgba(232,163,61,.9)", { align: "center", weight: 800 });
    ctx.restore();
  },

  drawResult(ctx) {
    const k = clamp(this.anim / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = 0.5 * k;
    ctx.fillStyle = "#201A24"; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const w = 720, h = 392, x = (W - w) / 2, y = (H - h) / 2 - 10;
    const pop = easeBack(k);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(0.9 + pop * 0.1, 0.9 + pop * 0.1);
    ctx.translate(-W / 2, -H / 2);
    panel(ctx, x, y, w, h, { r: 26, fill: C.cream2, lw: 3, stroke: this.success ? C.mintD : C.coral });
    if (this.success) {
      if (this.anim > 0.2) confetti(ctx, this.anim, 50, 3);
      txt(ctx, "ELEVADOR APROVADO", x + w / 2, y + 58, 32, C.ink, { align: "center", font: F.d, weight: 700 });
      txt(ctx, `${this.level.name} • ${this.hotel.name}`, x + w / 2, y + 84, 14, C.ink2, { align: "center", weight: 700 });
      for (let i = 0; i < 3; i++) {
        const on = i < this.starsEarned;
        const pop2 = clamp((this.anim - 0.25 - i * 0.18) / 0.3, 0, 1);
        const r = (on ? 28 : 22) * (0.6 + easeBack(pop2) * 0.4);
        star(ctx, x + w / 2 + (i - 1) * 82, y + 150, r, on);
      }
      txt(ctx, `Custo: ${this.ev.cost} de ${this.budget}`, x + w / 2, y + 206, 15, C.ink2, { align: "center", weight: 700 });
      txt(ctx, `+ ${this.reward} moedas`, x + w / 2, y + 234, 20, C.goldD, { align: "center", weight: 800 });
      button(ctx, "PRÓXIMA FASE", x + w - 300, y + h - 84, 260, 56, {
        fill: C.mintD, size: 20,
        onClick: () => {
          const next = LEVELS.find((l) => l.hotel === this.level.hotel && l.idx === this.level.idx + 1);
          if (next) go("level", { levelKey: next.key });
          else go("levels", { hotel: this.level.hotel });
        },
      });
      button(ctx, "REPETIR", x + 40, y + h - 84, 180, 56, {
        fill: C.wood, size: 18, onClick: () => this.enter({ levelKey: this.level.key }),
      });
    } else {
      const f = this.ev.fail;
      txt(ctx, "FALHOU. DE NOVO.", x + w / 2, y + 54, 28, C.coralD, { align: "center", font: F.d, weight: 700 });
      txt(ctx, `Peça problemática: ${SLOTS.find((s) => s.id === f.slot).name}`, x + w / 2, y + 82, 14, C.ink2, { align: "center", weight: 700 });
      // mascote
      ctx.save();
      ctx.beginPath(); rr(ctx, x + 30, y + 108, 190, 210, 18); ctx.clip();
      ctx.fillStyle = "rgba(239,225,200,.6)"; ctx.fillRect(x + 30, y + 108, 190, 210);
      mascot(ctx, x + 124, y + 300, 172, "facepalm", this.t);
      ctx.restore();
      rr(ctx, x + 30, y + 108, 190, 210, 18);
      ctx.strokeStyle = "rgba(91,58,37,.15)"; ctx.lineWidth = 2; ctx.stroke();
      txt(ctx, "ZÉ DO MOTOR", x + 125, y + 130, 12, C.coralD, { align: "center", weight: 800 });
      wrap(ctx, f.text, x + 242, y + 122, w - 290, 19, 27, C.ink, { weight: 600 });
      // comparação
      txt(ctx, `precisa ${f.need}  •  tem ${f.have}`, x + 242, y + 256, 15, C.coralD, { weight: 800 });
      txt(ctx, `${this.fails} falha${this.fails > 1 ? "s" : ""} nesta fase`, x + 242, y + 280, 13, C.ink3, { weight: 700 });
      button(ctx, "AJUSTAR PEÇA", x + w - 300, y + h - 84, 260, 56, {
        fill: C.gold, size: 19,
        onClick: () => { this.phase = "build"; this.anim = 0; this.cabinY = 0; this.sheet = this.hintSlot; },
      });
    }
    ctx.restore();
  },

  drawSheet(ctx) {
    const i = this.sheet;
    const s = SLOTS[i];
    ctx.fillStyle = "rgba(30,24,32,.55)"; ctx.fillRect(0, 0, W, H);
    const w = 1120, h = 404, x = (W - w) / 2, y = H - h - 26;
    panel(ctx, x, y, w, h, { r: 26, fill: C.cream2 });
    txt(ctx, s.name.toUpperCase(), x + 34, y + 44, 26, C.ink, { font: F.d, weight: 600 });
    txt(ctx, `Orçamento: ${this.cost} / ${this.budget}`, x + 34, y + 68, 14, C.ink2, { weight: 700 });
    iconBtn(ctx, x + w - 42, y + 40, 20, "✕", () => { this.sheet = -1; });
    PARTS[s.id].forEach((v, vi) => {
      const cw = 336, chh = 290, cx = x + 34 + vi * (cw + 16), cy = y + 92;
      const sel = this.cfg[s.id] === vi;
      const sponsored = this.hotel.sponsor.slot === s.id && this.hotel.sponsor.variant === vi;
      panel(ctx, cx, cy, cw, chh, { r: 18, fill: sel ? "rgba(232,163,61,.16)" : "rgba(239,225,200,.45)", stroke: sel ? C.gold : "rgba(91,58,37,.12)", lw: sel ? 3 : 2 });
      txt(ctx, v.name, cx + 20, cy + 34, 21, C.ink, { font: F.d, weight: 600 });
      txt(ctx, sponsored ? "PATROCINADO" : `Nível ${vi + 1}`, cx + 20, cy + 56, 11, sponsored ? C.green : C.ink3, { weight: 800 });
      wrap(ctx, v.note, cx + 20, cy + 84, cw - 40, 14, 19, C.ink2, { weight: 600 });
      // stat
      const stat = s.id === "motor" ? v.torque : s.id === "cable" ? v.strength : s.id === "cabin" ? v.cap : s.id === "counter" ? v.relief : s.id === "brake" ? v.safety : v.speed;
      txt(ctx, `${s.stat}: ${stat}`, cx + 20, cy + 150, 17, C.woodD, { weight: 800 });
      const need = this.needFor(s.id);
      txt(ctx, need != null ? `contrato pede ~${Math.ceil(need)}` : "", cx + 20, cy + 172, 12, C.ink3, { weight: 700 });
      if (need != null) {
        const ratio = clamp(stat / need, 0, 1.25);
        ctx.fillStyle = "rgba(91,58,37,.12)"; rr(ctx, cx + 20, cy + 184, cw - 40, 8, 4); ctx.fill();
        ctx.fillStyle = ratio >= 1 ? C.mintD : C.coral;
        rr(ctx, cx + 20, cy + 184, (cw - 40) * Math.min(1, ratio), 8, 4); ctx.fill();
      }
      // preço + selecionar
      const free = sponsored;
      txt(ctx, free ? "grátis" : `${v.price}`, cx + 20, cy + chh - 66, 24, free ? C.green : C.goldD, { font: F.d, weight: 600 });
      button(ctx, sel ? "EM USO" : "USAR", cx + cw - 150, cy + chh - 74, 130, 44, {
        fill: sel ? C.green : C.wood, size: 15,
        onClick: () => {
          this.cfg[s.id] = vi; this.sheet = -1; this.refresh(); sfx.snap();
        },
      });
    });
    ui.zone(x, 0, w, y, () => { this.sheet = -1; });
  },

  needFor(slot) {
    const L = this.level;
    const p = (id) => PARTS[id][this.cfg[id]];
    const load = Math.max(0, L.people * 45 + p("cabin").weight - p("counter").relief);
    if (slot === "motor") return Math.ceil(load / 30);
    if (slot === "cable") return Math.ceil(load / 26);
    if (slot === "cabin") return L.people;
    if (slot === "brake") return L.brake;
    if (slot === "door") return L.door;
    return null;
  },
};

function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}
