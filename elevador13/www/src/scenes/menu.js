import { C, F, W, H, HOTEL_PALETTES } from "../theme.js";
import { rr, txt, button, panel, coin, star, iconBtn, wrap, ui, clamp, lock, dot, paw, chatIcon, gear, fade, measure } from "../ui.js";
import { hotelRoom, mascot, petDraw, logo, hotelPoster, elevatorDoors, plant, iconForSlot, confetti } from "../art.js";
import { save } from "../save.js";
import { net } from "../net.js";
import { go, sfx, core, blurTyper } from "../core.js";
import { HOTELS, LEVELS, PETS, UPGRADES, SLOTS } from "../data.js";
import { pageBg, topBar, currency, loginChip, modal, pageTitle } from "./common.js";

function fmtTime(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  if (h) return `${h}h ${m}min`;
  if (m) return `${m}min ${ss}s`;
  return `${ss}s`;
}

export const splash = {
  enter() { this.t = 0; this.done = false; blurTyper(); },
  update(dt) {
    this.t += dt;
    if (this.t > 2.4 && !this.done) { this.done = true; go("menu"); }
  },
  draw(ctx) {
    const t = this.t;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#3B2C2B"); g.addColorStop(1, "#241E27");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // luz
    const gl = ctx.createRadialGradient(W / 2, 250, 20, W / 2, 250, 520);
    gl.addColorStop(0, "rgba(232,163,61,.22)"); gl.addColorStop(1, "rgba(232,163,61,0)");
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    logo(ctx, W / 2, 286, 1.15, t);
    // cabine subindo
    const cy = 556 - clamp(t / 2.2, 0, 1) * 92;
    ctx.save();
    rr(ctx, W / 2 - 46, cy, 92, 104, 12);
    ctx.fillStyle = "#C08A5E"; ctx.fill();
    ctx.strokeStyle = "#E8A33D"; ctx.lineWidth = 3; ctx.stroke();
    rr(ctx, W / 2 - 32, cy + 16, 64, 46, 6);
    ctx.fillStyle = "#FFE0A8"; ctx.fill();
    txt(ctx, "13", W / 2, cy + 50, 24, C.woodD, { align: "center", font: F.d, weight: 700 });
    ctx.restore();
    txt(ctx, "Feito com Capacitor", W / 2, H - 36, 14, "rgba(247,239,225,.5)", { align: "center", weight: 700 });
    txt(ctx, "v1.0 • 2D • offline", W / 2, H - 14, 11, "rgba(247,239,225,.32)", { align: "center", weight: 700 });
    ui.zone(0, 0, W, H, () => go("menu"));
  },
};

const TIPS = [
  "Cabo fino estoura. Sempre.",
  "Contrapeso é o melhor amigo do motor.",
  "Freio bom evita visita ao porão.",
  "Porta lenta faz hóspede desistir.",
  "Se falhar, o tempo volta. Aproveite.",
];

export const menu = {
  enter() {
    blurTyper();
    save.syncPets();
    this.t = 0;
    this.tip = TIPS[Math.floor(Math.random() * TIPS.length)];
    this.queue = [];
    this.checking = false;
    this.loadNotices();
    if (!save.data.seen.intro) {
      this.queue.push({
        key: "intro", title: "Bem-vindo à oficina",
        text: "Você conserta elevadores de hotel. Monte a peça certa, teste, e se explodir… o tempo volta. É só não repetir o erro. O chat global fica no menu.",
        accent: C.gold,
      });
      save.data.seen.intro = true; save.write();
    }
  },
  async loadNotices() {
    if (core.noticesChecked || this.noticeBusy) return;
    core.noticesChecked = true;
    this.noticeBusy = true;
    const uidAtStart = net.user?.uid || null;
    try {
      const arr = await net.getNotices();
      for (const n of arr) {
        const target = n.target && n.target !== "all" && n.target !== net.user?.uid ? null : n;
        if (!target) continue;
        if (this.queue.some((q) => q.key === n.id)) continue;
        this.queue.push({
          key: n.id, title: "ACESSO SUSPENSO",
          text: n.text || "Sua conta foi suspensa pela administração.",
          accent: C.coral, fake: true, until: n.expiresAt,
        });
      }
    } catch (e) {}
    this.noticeBusy = false;
    if ((net.user?.uid || null) !== uidAtStart) {
      core.noticesChecked = false;
      this.loadNotices();
    }
  },
  draw(ctx) {
    const t = core.t;
    this.t += 0.016;
    pageBg(ctx, 0, t);
    // porta do elevador decorativa
    elevatorDoors(ctx, 1064, 214, 132, 250, 0, { floor: 13, broken: false });
    // quadro e plantas
    plant(ctx, 1200, 690, 150, C.mintD, C.coral);

    // topo
    topBar(ctx, "ELEVADOR 13");
    currency(ctx, save.coins, save.stars, W - 40, 44);
    loginChip(ctx, W - 272, 88);

    // logo
    logo(ctx, 330, 180, 0.82, t);

    // botões
    const bx = 108, bw = 356, bh = 60;
    let by = 268;
    const items = [
      ["JOGAR", C.gold, () => go("map")],
      ["OFICINA", C.coral, () => go("shop", { tab: 0 })],
      ["PETS", C.mintD, () => go("shop", { tab: 1 })],
      ["CHAT GLOBAL", C.blueD, () => this.openChat()],
      ["CRÉDITOS", "#9C8AA6", () => go("credits")],
    ];
    for (const [label, col, fn] of items) {
      button(ctx, label, bx, by, bw, bh, { fill: col, size: 23, onClick: fn });
      by += bh + 12;
    }

    // mascote + fala
    mascot(ctx, 992, 664, 236, "happy", t);
    const pet = save.activePetDef();
    if (pet) petDraw(ctx, pet.id, 878, 640, 66, t);
    const bubbleW = 330;
    panel(ctx, 700, 452, bubbleW, 96, { r: 20, fill: "rgba(255,253,248,.93)" });
    ctx.beginPath();
    ctx.moveTo(830, 548); ctx.lineTo(866, 582); ctx.lineTo(880, 548); ctx.closePath();
    ctx.fillStyle = "rgba(255,253,248,.93)"; ctx.fill();
    const mgr = HOTELS[Math.min(5, Math.floor(save.stars / 8))].manager;
    txt(ctx, mgr, 720, 480, 13, C.coralD, { weight: 800 });
    wrap(ctx, this.tip, 720, 506, bubbleW - 44, 17, 23, C.ink2, { weight: 600 });

    // fila de modais
    if (this.queue.length) {
      const q = this.queue[0];
      modal(ctx, {
        title: q.title, text: q.text, accent: q.accent, mascot: true,
        mood: q.fake ? "worried" : "happy",
        titleColor: q.fake ? C.coralD : undefined,
        footer: q.fake ? `aviso temporário • expira em ${fmtTime((q.until || Date.now() + 60000) - Date.now())}` : undefined,
        button: q.fake ? "SAIR" : "Bora",
        onClose: () => { this.queue.shift(); sfx.click(); },
      });
    }
  },
  async openChat() {
    if (!net.online && net.mode !== "firebase") { go("chat"); return; }
    if (!net.online) {
      const r = await net.signIn();
      if (!r.ok) {
        if (r.reason && r.reason !== "Login cancelado.") {
          this.queue.push({ key: "login", title: "Não deu para entrar", text: r.reason, accent: C.coral, fake: false });
        }
        return;
      }
    }
    go("chat");
  },
};

export const mapScene = {
  enter() { blurTyper(); },
  draw(ctx) {
    const t = core.t;
    pageBg(ctx, 1, t);
    topBar(ctx, "HOTÉIS", { back: "menu" });
    currency(ctx, save.coins, save.stars, W - 40, 44);
    pageTitle(ctx, "Contratos de manutenção", "Escolha o hotel. Cada um paga diferente e reclama igual.");
    const cw = 372, ch = 236;
    HOTELS.forEach((h, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 70 + col * (cw + 24), y = 196 + row * (ch + 22);
      const unlocked = save.hotelUnlocked(i);
      const done = h.levels.filter((_, li) => save.data.cleared[`${i}-${li}`]).length;
      const starSum = h.levels.reduce((a, _, li) => a + save.levelStars(`${i}-${li}`), 0);
      const hot = ui.over(x, y, cw, ch);
      ctx.save();
      if (hot) { ctx.translate(0, -3); }
      panel(ctx, x, y, cw, ch, { r: 22, fill: "rgba(255,253,248,.94)" });
      ctx.save();
      rr(ctx, x + 10, y + 10, cw - 20, 128, 16); ctx.clip();
      hotelPoster(ctx, x + 10, y + 10, cw - 20, 128, h, t + i);
      ctx.restore();
      txt(ctx, h.name, x + 18, y + 172, 23, C.ink, { font: F.d, weight: 600 });
      txt(ctx, h.tag, x + 18, y + 196, 13, C.ink2, { weight: 600, maxWidth: cw - 36 });
      // progresso
      for (let k = 0; k < 5; k++) {
        const cx = x + cw - 26 - (4 - k) * 22;
        star(ctx, cx, y + 168, 9, k < done);
      }
      const lockY = y + ch - 22;
      if (!unlocked) {
        ctx.fillStyle = "rgba(30,24,32,.42)"; rr(ctx, x, y, cw, ch, 22); ctx.fill();
        panel(ctx, x + 16, y + 16, cw - 32, 44, { r: 12, fill: "rgba(30,24,32,.88)", shadow: false, stroke: false });
        lock(ctx, x + 40, y + 36, 20, "#F2C063");
        txt(ctx, `${i * 5} estrelas para liberar`, x + 62, y + 44, 15, "#FFF", { weight: 800 });
        txt(ctx, `faltam ${Math.max(0, i * 5 - save.stars)}`, x + cw - 30, y + 44, 12, "rgba(255,255,255,.72)", { align: "right", weight: 700 });
      } else {
        txt(ctx, done === 5 ? "CONCLUÍDO" : `${done}/5 fases`, x + 18, y + ch - 16, 13, done === 5 ? C.green : C.ink2, { weight: 800 });
      }
      ctx.restore();
      if (unlocked) ui.zone(x, y, cw, ch, () => { sfx.click(); go("levels", { hotel: i }); });
    });
  },
};

export const levelsScene = {
  enter(p) { this.hotel = p.hotel ?? 0; blurTyper(); },
  draw(ctx) {
    const t = core.t;
    const hi = this.hotel;
    const h = HOTELS[hi];
    const p = HOTEL_PALETTES[h.pal];
    pageBg(ctx, h.pal, t);
    topBar(ctx, h.name.toUpperCase(), { back: "map" });
    currency(ctx, save.coins, save.stars, W - 40, 44);
    // painel do gerente
    panel(ctx, 46, 100, W - 92, 128, { r: 20, fill: "rgba(255,253,248,.92)" });
    ctx.save();
    rr(ctx, 56, 110, 160, 108, 14); ctx.clip();
    hotelPoster(ctx, 56, 110, 160, 108, h, t);
    ctx.restore();
    txt(ctx, h.tag, 236, 138, 15, C.ink2, { weight: 600, maxWidth: 620 });
    txt(ctx, `${h.manager}: “${h.line}”`, 236, 172, 17, C.woodD, { weight: 800, maxWidth: 700 });
    txt(ctx, `Patrocínio: ${h.sponsor.brand}`, 236, 202, 13, C.coralD, { weight: 800 });
    txt(ctx, h.sponsor.note, 430, 202, 13, C.ink2, { weight: 600 });

    LEVELS.filter((l) => l.hotel === hi).forEach((l, i) => {
      const x = 44 + i * 246, y = 258, w = 228, hh = 392;
      const unlocked = save.levelUnlocked(hi, i);
      const stars = save.levelStars(l.key);
      const cost = save.data.best[l.key];
      panel(ctx, x, y, w, hh, { r: 20, fill: "rgba(255,253,248,.95)" });
      // mini cenário
      ctx.save();
      rr(ctx, x + 8, y + 8, w - 16, 118, 14); ctx.clip();
      const gg = ctx.createLinearGradient(0, y, 0, y + 126);
      gg.addColorStop(0, p.wall); gg.addColorStop(1, p.wall2);
      ctx.fillStyle = gg; ctx.fillRect(x + 8, y + 8, w - 16, 118);
      // prédio
      const bh = 80 + i * 8;
      ctx.fillStyle = "rgba(91,58,37,.85)";
      rr(ctx, x + 34, y + 126 - bh, 66, bh, 4); ctx.fill();
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c + i) % 3 ? "#FFE0A8" : "rgba(255,255,255,.15)";
        ctx.fillRect(x + 42 + c * 18, y + 34 + r * 15, 11, 9);
      }
      // cabine
      rr(ctx, x + 126, y + 92 - i * 6, 44, 30, 4);
      ctx.fillStyle = C.gold; ctx.fill();
      txt(ctx, String(hi * 5 + i + 1).padStart(2, "0"), x + w - 24, y + 38, 22, "rgba(91,58,37,.35)", { align: "right", font: F.d, weight: 700 });
      ctx.restore();
      txt(ctx, l.name, x + 16, y + 160, 21, C.ink, { font: F.d, weight: 600, maxWidth: w - 32 });
      txt(ctx, `${l.people} passageiros • ${l.floors} andares`, x + 16, y + 186, 12, C.ink2, { weight: 700 });
      txt(ctx, `Verba: ${save.levelBudget(l)}`, x + 16, y + 206, 12, C.ink2, { weight: 700 });
      for (let k = 0; k < 3; k++) star(ctx, x + 28 + k * 28, y + 238, 11, k < stars);
      if (cost != null) txt(ctx, `melhor: ${cost}`, x + 16, y + 268, 12, C.ink3, { weight: 700 });
      if (!unlocked) {
        ctx.fillStyle = "rgba(46,42,51,.45)"; rr(ctx, x, y, w, hh, 20); ctx.fill();
        txt(ctx, "🔒", x + w / 2, y + 200, 40, "#fff", { align: "center" });
        txt(ctx, "Complete a anterior", x + w / 2, y + 246, 14, "#fff", { align: "center", weight: 800 });
      } else {
        button(ctx, "ENTRAR", x + 16, y + hh - 74, w - 32, 54, {
          fill: stars ? C.mintD : C.gold, size: 20,
          onClick: () => { sfx.click(); go("level", { levelKey: l.key }); },
        });
      }
    });
  },
};

export const shop = {
  enter(p = {}) { this.tab = p.tab || 0; blurTyper(); },
  draw(ctx) {
    const t = core.t;
    pageBg(ctx, 4, t);
    topBar(ctx, "OFICINA", { back: "menu" });
    currency(ctx, save.coins, save.stars, W - 40, 44);
    pageTitle(ctx, "Oficina", "Melhorias, pets e cabines. Sem anúncio, sem pressa.");
    // abas
    const tabs = ["MELHORIAS", "PETS", "CABINES"];
    tabs.forEach((label, i) => {
      const active = this.tab === i;
      const x = 60 + i * 190, y = 182, w = 176, h = 44;
      panel(ctx, x, y, w, h, { r: 22, fill: active ? C.gold : "rgba(255,253,248,.85)", shadow: false });
      txt(ctx, label, x + w / 2, y + 28, 15, active ? "#fff" : C.ink2, { align: "center", weight: 800 });
      ui.zone(x, y, w, h, () => { sfx.click(); this.tab = i; }, { silent: true });
    });

    if (this.tab === 0) this.drawUpgrades(ctx);
    else if (this.tab === 1) this.drawPets(ctx);
    else this.drawSkins(ctx);
  },
  drawUpgrades(ctx) {
    UPGRADES.filter((u) => !u.id.startsWith("skin")).forEach((u, i) => {
      const x = 60 + (i % 3) * 396, y = 250 + Math.floor(i / 3) * 224, w = 372, h = 382;
      const lvl = u.id === "food" ? save.data.petXp.food || 0 : save.data.upgrades[u.id] || 0;
      const owned = u.id.startsWith("skin") ? save.data.skins.includes(u.id.replace("skin_", "")) : lvl >= u.max;
      panel(ctx, x, y, w, h, { r: 20, fill: "rgba(255,253,248,.95)" });
      coin(ctx, x + 40, y + 48, 20);
      txt(ctx, u.name, x + 74, y + 46, 21, C.ink, { font: F.d, weight: 600 });
      wrap(ctx, u.desc, x + 74, y + 72, w - 96, 14, 19, C.ink2, { weight: 600 });
      // ilustração
      rr(ctx, x + 20, y + 108, w - 40, 146, 16);
      ctx.fillStyle = "rgba(239,225,200,.55)"; ctx.fill();
      const cx = x + w / 2, cy = y + 182;
      if (u.icon === "coin") { coin(ctx, cx - 24, cy, 34); coin(ctx, cx + 26, cy + 6, 26); }
      else if (u.icon === "gear") gear(ctx, cx, cy, 44, C.woodD);
      else paw(ctx, cx, cy, 52, C.woodD);
      txt(ctx, u.id === "food" ? "petisco" : "melhoria da oficina", x + w / 2, y + 240, 11, C.ink3, { align: "center", weight: 700 });
      if (u.id !== "food") {
        txt(ctx, `Nível ${lvl}/${u.max}`, x + w / 2, y + 280, 13, C.ink2, { align: "center", weight: 800 });
        for (let k = 0; k < u.max; k++) {
          dot(ctx, cx - (u.max - 1) * 11 + k * 22, y + 298, 7, k < lvl ? C.gold : "rgba(91,58,37,.16)");
        }
      } else {
        txt(ctx, `XP do pet: ${save.data.petXp[save.data.activePet || "parafuso"] || 0}`, x + w / 2, y + 280, 13, C.ink2, { align: "center", weight: 800 });
      }
      const cost = u.cost[Math.min(lvl, u.cost.length - 1)];
      if (owned) {
        txt(ctx, "COMPRADO", x + w / 2, y + h - 32, 16, C.green, { align: "center", weight: 800 });
      } else {
        button(ctx, `${cost}`, x + w / 2 - 84, y + h - 74, 168, 50, {
          fill: save.coins >= cost ? C.gold : "#C9BCAC", size: 18,
          onClick: () => {
            if (u.id === "food") {
              if (save.spend(cost)) { save.feedPet(save.data.activePet || "parafuso"); sfx.coin(); }
              return;
            }
            if (u.id.startsWith("skin")) {
              if (save.spend(cost)) { save.data.skins.push(u.id.replace("skin_", "")); save.write(); sfx.coin(); }
              return;
            }
            if (save.grantUpgrade(u.id, u.max, cost)) sfx.coin();
          },
        });
      }
    });
  },
  drawPets(ctx) {
    txt(ctx, "Pets ajudam de graça. Um ativo por vez.", 60, 240, 16, "rgba(255,245,225,.85)", { weight: 700 });
    PETS.forEach((p, i) => {
      const x = 60 + (i % 3) * 396, y = 258 + Math.floor(i / 3) * 214, w = 372, h = 196;
      const unlocked = save.hasPet(p.id);
      const active = save.data.activePet === p.id;
      panel(ctx, x, y, w, h, { r: 20, fill: "rgba(255,253,248,.95)", stroke: active ? C.gold : undefined, lw: active ? 4 : 2 });
      petDraw(ctx, p.id, x + 62, y + 86, 62, core.t + i);
      txt(ctx, p.name, x + 118, y + 44, 22, C.ink, { font: F.d, weight: 600 });
      wrap(ctx, p.desc, x + 118, y + 68, w - 140, 13, 18, C.ink2, { weight: 600 });
      if (!unlocked) {
        txt(ctx, `Libera com ${p.unlock} estrelas`, x + 22, y + h - 24, 13, C.coralD, { weight: 800 });
        txt(ctx, `${save.stars}/${p.unlock}`, x + w - 24, y + h - 24, 13, C.ink3, { align: "right", weight: 800 });
      } else {
        button(ctx, active ? "EM USO" : "USAR", x + w - 150, y + h - 62, 128, 42, {
          fill: active ? C.green : C.mintD, size: 15,
          onClick: () => { save.setPet(p.id); sfx.snap(); },
        });
      }
    });
  },
  drawSkins(ctx) {
    const skins = [
      ["default", "Madeira clássica", C.wood, 0],
      ["mint", "Menta", C.mintD, 120],
      ["coral", "Coral", C.coralD, 150],
    ];
    skins.forEach(([id, name, col, price], i) => {
      const x = 60 + i * 300, y = 236, w = 276, h = 386;
      const owned = id === "default" || save.data.skins.includes(id);
      const active = (save.data.cabinSkin || "default") === id;
      panel(ctx, x, y, w, h, { r: 20, fill: "rgba(255,253,248,.95)" });
      rr(ctx, x + 40, y + 34, 196, 150, 14);
      const g = ctx.createLinearGradient(0, y + 34, 0, y + 184);
      g.addColorStop(0, col); g.addColorStop(1, shade(col));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(91,58,37,.3)"; ctx.lineWidth = 3; ctx.stroke();
      rr(ctx, x + 90, y + 66, 96, 60, 6); ctx.fillStyle = "rgba(255,240,200,.7)"; ctx.fill();
      txt(ctx, name, x + w / 2, y + 224, 20, C.ink, { align: "center", font: F.d, weight: 600 });
      if (!owned) {
        button(ctx, `${price} moedas`, x + 24, y + h - 72, w - 48, 50, {
          fill: save.coins >= price ? C.gold : "#C9BCAC", size: 16,
          onClick: () => {
            if (price === 0) { save.data.cabinSkin = id; save.write(); return; }
            if (save.spend(price)) { save.data.skins.push(id); save.data.cabinSkin = id; save.write(); sfx.coin(); }
          },
        });
      } else button(ctx, active ? "EM USO" : "ESCOLHER", x + 24, y + h - 72, w - 48, 50, {
        fill: active ? C.green : C.mintD, size: 16,
        onClick: () => { save.data.cabinSkin = id; save.write(); sfx.snap(); },
      });
    });
  },
};

export const credits = {
  enter() { blurTyper(); },
  draw(ctx) {
    pageBg(ctx, 2, core.t);
    topBar(ctx, "CRÉDITOS", { back: "menu" });
    panel(ctx, 250, 130, 780, 500, { r: 26, fill: "rgba(255,253,248,.96)" });
    logo(ctx, W / 2, 208, 0.62, core.t);
    txt(ctx, "Elevador 13 — Oficina de Engenharia", W / 2, 288, 22, C.ink, { align: "center", font: F.d, weight: 600 });
    txt(ctx, "Um jogo de puzzle sobre elevadores e hóspedes apressados.", W / 2, 318, 15, C.ink2, { align: "center", weight: 600 });
    const techs = [
      ["Capacitor", "empacotamento nativo Android"],
      ["Canvas 2D", "renderização e animação"],
      ["Firebase", "chat global e moderação"],
      ["Web Audio", "efeitos sonoros sintetizados"],
    ];
    techs.forEach(([a, b], i) => {
      const y = 372 + i * 46;
      txt(ctx, a, 330, y, 18, C.woodD, { weight: 800 });
      txt(ctx, b, 520, y, 15, C.ink2, { weight: 600 });
      if (i < techs.length - 1) {
        ctx.fillStyle = "rgba(91,58,37,.09)";
        ctx.fillRect(330, y + 16, 560, 1);
      }
    });
    txt(ctx, "Feito com Capacitor • v1.0", W / 2, 594, 13, C.ink3, { align: "center", weight: 700 });
  },
};

export const banScene = {
  enter(p) { this.data = p || {}; blurTyper(); },
  draw(ctx) {
    ctx.fillStyle = "#201A24"; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, 240, 50, W / 2, 240, 500);
    g.addColorStop(0, "rgba(217,87,63,.18)"); g.addColorStop(1, "rgba(217,87,63,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    mascot(ctx, W / 2, 590, 210, "worried", core.t);
    txt(ctx, "ACESSO SUSPENSO", W / 2, 150, 44, C.coral, { align: "center", font: F.d, weight: 700 });
    panel(ctx, W / 2 - 340, 190, 680, 250, { r: 22, fill: "rgba(255,253,248,.94)" });
    wrap(ctx, this.data.reason || "Sua conta foi bloqueada pela administração.", W / 2 - 300, 240, 600, 20, 28, C.ink, { weight: 700 });
    if (this.data.permanent) {
      txt(ctx, "Banimento permanente", W / 2, 360, 19, C.coralD, { align: "center", weight: 800 });
    } else if (this.data.until) {
      txt(ctx, `Volta em ${fmtTime(this.data.until - Date.now())}`, W / 2, 360, 19, C.coralD, { align: "center", weight: 800 });
    }
    txt(ctx, "Se acha que foi engano, fale com a administração.", W / 2, 398, 14, C.ink2, { align: "center", weight: 600 });
    button(ctx, "SAIR DA CONTA", W / 2 - 140, 470, 280, 54, {
      fill: C.coralD, onClick: async () => { await net.signOut(); go("menu"); },
    });
  },
};

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, ((n >> 16) & 255) - 30);
  const g = Math.max(0, ((n >> 8) & 255) - 30);
  const b = Math.max(0, (n & 255) - 30);
  return `rgb(${r},${g},${b})`;
}
