import { rewardMul } from "./schedule.js";
// Save, missoes, cupons, skins e roleta (gacha). Sem DOM.

export const SAVE_KEY = "elevador13_horror_v3";

export const RARITY = [
  { key: "comum", n: "Comum", color: "#B9B2A6", weight: 60, frag: 10 },
  { key: "rara", n: "Rara", color: "#7FB2E0", weight: 27, frag: 20 },
  { key: "epica", n: "Épica", color: "#C58CE8", weight: 10, frag: 40 },
  { key: "lendaria", n: "Lendária", color: "#F2C063", weight: 3, frag: 100 },
];

export const CATS = ["personagem", "lanterna", "luvas"];
export const CAT_LABEL = { personagem: "PERSONAGEM", lanterna: "LANTERNA", luvas: "LUVAS" };

export const SKINS = {
  personagem: [
    { id: "p_tecnico", n: "Técnico", r: 0, c1: "#C9793F", c2: "#3E4E5E" },
    { id: "p_zelador", n: "Zelador", r: 0, c1: "#6F9A66", c2: "#4A4038" },
    { id: "p_jardineiro", n: "Jardineiro", r: 0, c1: "#4F7A56", c2: "#6B4A2E" },
    { id: "p_hospede", n: "Hóspede", r: 0, c1: "#B98AA8", c2: "#5B4A5E" },
    { id: "p_cozinheiro", n: "Cozinheiro", r: 1, c1: "#E8E4DC", c2: "#C45843" },
    { id: "p_seguranca", n: "Segurança", r: 1, c1: "#3E4A5E", c2: "#E8A33D" },
    { id: "p_noiva", n: "A Noiva", r: 1, c1: "#EFE7E7", c2: "#8E3B4C" },
    { id: "p_medico", n: "Médico", r: 2, c1: "#DDEDE4", c2: "#4C8A78" },
    { id: "p_bombeiro", n: "Bombeiro", r: 2, c1: "#B84A38", c2: "#F2C063" },
    { id: "p_hospede13", n: "Hóspede 13", r: 2, c1: "#2F2B3A", c2: "#E8A33D" },
    { id: "p_porteiro", n: "Uniforme do 13", r: 3, c1: "#23202B", c2: "#C45843" },
    { id: "p_dourado", n: "Dono do Hotel", r: 3, c1: "#E8A33D", c2: "#5B3A25" },
  ],
  lanterna: [
    { id: "l_velha", n: "Lanterna Velha", r: 0, body: "#8A7A66", beam: "#FFE0A0", beamRgb: "255,224,160" },
    { id: "l_aco", n: "Aço Frio", r: 0, body: "#8C99A6", beam: "#DCEBFF", beamRgb: "220,235,255" },
    { id: "l_latao", n: "Latão", r: 1, body: "#C79A4B", beam: "#FFD98A", beamRgb: "255,217,138" },
    { id: "l_verde", n: "Militar", r: 1, body: "#5F7355", beam: "#D8F0B8", beamRgb: "216,240,184" },
    { id: "l_neon", n: "Neon", r: 2, body: "#3C4450", beam: "#8FE3FF", beamRgb: "143,227,255" },
    { id: "l_coral", n: "Sirene", r: 2, body: "#8E3B2C", beam: "#FFB09A", beamRgb: "255,176,154" },
    { id: "l_facho", n: "Facho do 13", r: 3, body: "#E8A33D", beam: "#FFF0C0", beamRgb: "255,240,192", stun: 1 },
    { id: "l_abismo", n: "Olho do Abismo", r: 3, body: "#2A1E33", beam: "#E8A0FF", beamRgb: "232,160,255", stun: 1 },
  ],
  luvas: [
    { id: "g_tecnico", n: "Luvas de Trabalho", r: 0, c1: "#C9A06A", c2: "#8B5E3C" },
    { id: "g_cirurgiao", n: "Cirúrgicas", r: 0, c1: "#DCE8E2", c2: "#A8C8A0" },
    { id: "g_cozinha", n: "Cozinha", r: 1, c1: "#C45843", c2: "#F7EFE1" },
    { id: "g_zelador", n: "Borracha", r: 1, c1: "#6F9A66", c2: "#3F5A3A" },
    { id: "g_couro", n: "Couro Preto", r: 2, c1: "#2E2A33", c2: "#5B4A5E" },
    { id: "g_ouro", n: "Fio de Ouro", r: 2, c1: "#E8A33D", c2: "#7A4E1E" },
    { id: "g_sangue", n: "Manchadas", r: 3, c1: "#8E2F2A", c2: "#2E1A1A" },
    { id: "g_sobra", n: "Do Porteiro", r: 3, c1: "#3A443E", c2: "#E8836F" },
  ],
};

export const COST_1 = 100, COST_10 = 900, COST_FRAG = 100;

// Efeitos reais de cada skin. Vantagem + desvantagem, aplicadas no jogo.
export const SKIN_FX = {
  p_tecnico: { speed: 1.02, battery: 1.12, label: "+2% velocidade • -12% bateria" },
  p_zelador: { battery: 0.82, sanity: 1.08, label: "+18% bateria • -8% sanidade" },
  p_jardineiro: { sanity: 0.78, battery: 1.10, label: "+22% sanidade • -10% bateria" },
  p_hospede: { sanity: 0.82, speed: 0.96, label: "+18% sanidade • -4% velocidade" },
  p_cozinheiro: { revive: 0.82, sanity: 1.12, label: "+18% revive • -12% sanidade" },
  p_seguranca: { stamina: 0.72, speed: 0.97, label: "+28% folego • -3% velocidade" },
  p_noiva: { sanity: 0.72, speed: 1.05, battery: 1.16, label: "+28% sanidade • -5% velocidade e -16% bateria" },
  p_medico: { revive: 0.62, speed: 0.95, label: "+38% revive • -5% velocidade" },
  p_bombeiro: { blackout: true, battery: 0.92, speed: 0.94, label: "Luz no apagao • -6% velocidade" },
  p_hospede13: { stun: 0.5, pulseCost: 0.9, sanity: 1.2, label: "+0,5s PULSO • -20% sanidade" },
  p_porteiro: { catch: 0.78, battery: 1.22, sanity: 1.1, label: "-22% alcance dele • -22% bateria" },
  p_dourado: { speed: 1.06, battery: 1.24, sanity: 1.14, label: "+6% velocidade • -24% bateria e -14% sanidade" },
  l_velha: { label: "feixe equilibrado" },
  l_aco: { battery: 0.9, label: "+10% bateria • feixe frio" },
  l_latao: { battery: 0.84, sanity: 0.94, label: "+16% bateria • -6% sanidade" },
  l_verde: { battery: 1.16, sanity: 0.88, label: "+12% sanidade • -16% bateria" },
  l_neon: { pulseCost: 0.9, battery: 1.18, label: "-10% custo do PULSO • -18% bateria" },
  l_coral: { sanity: 0.9, catch: 0.94, battery: 1.1, label: "+10% sanidade • -10% bateria" },
  l_facho: { stun: 1, battery: 1.05, label: "+1s PULSO • -5% bateria" },
  l_abismo: { stun: 1, sanity: 0.88, label: "+1s PULSO • -12% sanidade" },
  g_tecnico: { label: "pegada firme" },
  g_cirurgiao: { revive: 0.8, battery: 1.05, label: "+20% revive • -5% bateria" },
  g_cozinha: { revive: 0.88, sanity: 0.94, label: "+12% revive • -6% sanidade" },
  g_zelador: { speed: 1.02, battery: 1.06, label: "+2% velocidade • -6% bateria" },
  g_couro: { pulseCost: 0.88, speed: 0.98, label: "-12% custo do PULSO • -2% velocidade" },
  g_ouro: { sanity: 0.9, battery: 1.12, label: "+10% sanidade • -12% bateria" },
  g_sangue: { stun: 0.5, revive: 0.9, label: "+0,5s PULSO • +10% revive" },
  g_sobra: { stun: 0.5, catch: 0.92, battery: 1.15, label: "+0,5s PULSO • -15% bateria" },
};

export function skinFx(cat, id) {
  const base = { speed: 1, battery: 1, sanity: 1, stamina: 1, revive: 1, pulseCost: 1, pulseTime: 1, catch: 1, stun: 0, blackout: false };
  const fx = SKIN_FX[id] || {};
  return Object.assign(base, fx);
}

export function fxSummary(cat, id) {
  const it = SKINS[cat].find((s) => s.id === id);
  return (it && SKIN_FX[id] && SKIN_FX[id].label) || "sem efeito";
}

// ---------------------------- missoes ----------------------------
export const DAILY_POOL = [
  { id: "d_parts", text: "Pegue 3 peças, fusíveis ou alavancas", stat: "partsTaken", target: 3, reward: 60 },
  { id: "d_stun", text: "Atordoe o porteiro 1 vez com o PULSO", stat: "stuns", target: 1, reward: 70 },
  { id: "d_survive", text: "Sobreviva 120s dentro dos andares", stat: "survive", target: 120, reward: 60 },
  { id: "d_tape", text: "Ache 1 fita VHS escondida", stat: "tapes", target: 1, reward: 80 },
  { id: "d_floor", text: "Saia de 1 andar pelo elevador", stat: "floorsCleared", target: 1, reward: 80 },
  { id: "d_group", text: "Fuja de um andar com o grupo inteiro vivo", stat: "groupEscapes", target: 1, reward: 100 },
];
export const WEEKLY_POOL = [
  { id: "w_floor", text: "Saia de 5 andares pelo elevador", stat: "floorsCleared", target: 5, reward: 250 },
  { id: "w_stun", text: "Atordoe o porteiro 4 vezes", stat: "stuns", target: 4, reward: 260 },
  { id: "w_dawn", text: "Chegue ao amanhecer 1 vez", stat: "dawns", target: 1, reward: 350 },
  { id: "w_tape", text: "Ache 2 fitas VHS", stat: "tapes", target: 2, reward: 220 },
  { id: "w_parts", text: "Instale 12 peças, fusíveis ou alavancas", stat: "partsInstalled", target: 12, reward: 240 },
];
export const PERM_MISSIONS = [
  { id: "p_dawn", text: "Chegue ao amanhecer pela primeira vez", stat: "dawns", target: 1, reward: 500 },
  { id: "p_f13", text: "Complete o ANDAR 13", stat: "floor13", target: 1, reward: 400 },
  { id: "p_stuns", text: "Atordoe o porteiro 20 vezes", stat: "stuns", target: 20, reward: 400 },
  { id: "p_tapes", text: "Ache as 6 fitas VHS", stat: "tapes", target: 6, reward: 500 },
  { id: "p_install", text: "Instale 40 peças, fusíveis ou alavancas", stat: "partsInstalled", target: 40, reward: 350 },
  { id: "p_time", text: "Jogue 30 minutos no total", stat: "survive", target: 1800, reward: 300 },
];

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function pickFor(pool, periodKey, n) {
  const rng = rngFrom(hashStr(periodKey));
  const arr = pool.slice();
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr.slice(0, n);
}
export function dateKey(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const wk = Math.ceil(((t - y0) / 86400000 + 1) / 7);
  return t.getUTCFullYear() + "-W" + String(wk).padStart(2, "0");
}

function freshStats() {
  return { partsTaken: 0, partsInstalled: 0, stuns: 0, survive: 0, floorsCleared: 0, groupEscapes: 0, tapes: 0, dawns: 0, floor13: 0 };
}
function freshMissions() {
  return { date: "", week: "", dailyCounts: {}, dailyClaimed: [], weeklyCounts: {}, weeklyClaimed: [], permClaimed: [] };
}
function freshItems() { return { battery: 2, pill: 1, magnet: 0, shield: 1, key: 0 }; }
function freshStreak() { return { last: "", days: 0, best: 0 }; }
function freshGifts() { return { day: "", left: 3 }; }
function cleanItems(d) {
  const out = freshItems();
  if (d && typeof d === "object") for (const k of Object.keys(out)) if (d[k] != null) out[k] = Math.max(0, Math.floor(Number(d[k]) || 0));
  return out;
}
function cleanStreak(d) {
  const out = freshStreak();
  if (d && typeof d === "object") { out.last = String(d.last || ""); out.days = Math.max(0, Number(d.days) || 0); out.best = Math.max(out.days, Number(d.best) || 0); }
  return out;
}
function cleanGifts(d) {
  const out = freshGifts();
  if (d && typeof d === "object") { out.day = String(d.day || ""); out.left = Math.max(0, Number(d.left ?? 3) || 0); }
  return out;
}

// ---------------------------- save ----------------------------
export const store = {
  name: "Técnico", fov: 78, sens: 1, wins: 0, best: 0, diff: 0, introSeen: false,
  coupons: 250, frags: 0,
  owned: { personagem: ["p_tecnico"], lanterna: ["l_velha"], luvas: ["g_tecnico"] },
  equipped: { personagem: "p_tecnico", lanterna: "l_velha", luvas: "g_tecnico" },
  pity: 0,
  stats: freshStats(),
  tapes: [],
  missions: freshMissions(),
  items: freshItems(),
  streak: freshStreak(),
  titles: [],
  title: "",
  redeemed: [],
  friends: [],
  gifts: freshGifts(),
  claimedDiary: [],
  extraMode: "normal",
  season: "",

  load() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"); } catch (e) {}
    if (d && typeof d === "object") {
      for (const k of ["name", "fov", "sens", "wins", "best", "diff", "introSeen", "coupons", "frags", "pity"]) {
        if (d[k] != null) this[k] = d[k];
      }
      if (d.owned) for (const c of CATS) if (Array.isArray(d.owned[c])) this.owned[c] = d.owned[c].filter((id) => SKINS[c].some((s) => s.id === id));
      for (const c of CATS) if (!this.owned[c].length) this.owned[c] = [SKINS[c][0].id];
      if (d.equipped) for (const c of CATS) if (d.equipped[c] && this.owned[c].includes(d.equipped[c])) this.equipped[c] = d.equipped[c];
      if (d.stats) Object.assign(this.stats, freshStats(), d.stats);
      if (Array.isArray(d.tapes)) this.tapes = d.tapes.slice();
      if (d.missions) {
        const fm = freshMissions();
        this.missions = Object.assign(fm, d.missions);
        this.missions.dailyCounts = Object.assign({}, d.missions.dailyCounts || {});
        this.missions.weeklyCounts = Object.assign({}, d.missions.weeklyCounts || {});
        this.missions.dailyClaimed = (d.missions.dailyClaimed || []).slice();
        this.missions.weeklyClaimed = (d.missions.weeklyClaimed || []).slice();
        this.missions.permClaimed = (d.missions.permClaimed || []).slice();
      }
      if (d.items) this.items = cleanItems(d.items);
      if (d.streak) this.streak = cleanStreak(d.streak);
      if (Array.isArray(d.titles)) this.titles = d.titles.filter((x) => typeof x === "string").slice(0, 40);
      if (typeof d.title === "string") this.title = d.title.slice(0, 40);
      if (Array.isArray(d.redeemed)) this.redeemed = d.redeemed.filter((x) => typeof x === "string").slice(0, 200);
      if (Array.isArray(d.friends)) this.friends = d.friends.filter((x) => typeof x === "string").slice(0, 60);
      if (d.gifts) this.gifts = cleanGifts(d.gifts);
      if (Array.isArray(d.claimedDiary)) this.claimedDiary = d.claimedDiary.filter((x) => typeof x === "string");
      if (typeof d.extraMode === "string") this.extraMode = d.extraMode;
      if (typeof d.season === "string") this.season = d.season;
    }
    this.ensurePeriods();
  },
  write() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.export()));
    } catch (e) {}
  },
  export() {
    return {
      name: this.name, fov: this.fov, sens: this.sens, wins: this.wins, best: this.best, diff: this.diff,
      introSeen: this.introSeen, coupons: this.coupons, frags: this.frags,
      owned: this.owned, equipped: this.equipped, pity: this.pity,
      stats: this.stats, tapes: this.tapes, missions: this.missions,
      items: this.items, streak: this.streak, titles: this.titles, title: this.title,
      redeemed: this.redeemed, friends: this.friends, gifts: this.gifts,
      claimedDiary: this.claimedDiary, extraMode: this.extraMode, season: this.season,
    };
  },
  applyCloud(d = {}) {
    if (!d || typeof d !== "object") return;
    for (const k of ["name", "fov", "sens", "wins", "best", "diff", "introSeen", "coupons", "frags", "pity"]) {
      if (d[k] != null) this[k] = d[k];
    }
    if (d.owned) for (const c of CATS) if (Array.isArray(d.owned[c])) this.owned[c] = d.owned[c].filter((id) => SKINS[c].some((s) => s.id === id));
    for (const c of CATS) if (!this.owned[c].length) this.owned[c] = [SKINS[c][0].id];
    if (d.equipped) for (const c of CATS) if (d.equipped[c] && this.owned[c].includes(d.equipped[c])) this.equipped[c] = d.equipped[c];
    if (d.stats) Object.assign(this.stats, freshStats(), d.stats);
    if (Array.isArray(d.tapes)) this.tapes = d.tapes.slice();
    if (d.missions) {
      const fm = freshMissions();
      this.missions = Object.assign(fm, d.missions);
      this.missions.dailyCounts = Object.assign({}, d.missions.dailyCounts || {});
      this.missions.weeklyCounts = Object.assign({}, d.missions.weeklyCounts || {});
      this.missions.dailyClaimed = (d.missions.dailyClaimed || []).slice();
      this.missions.weeklyClaimed = (d.missions.weeklyClaimed || []).slice();
      this.missions.permClaimed = (d.missions.permClaimed || []).slice();
    }
    if (d.items) this.items = cleanItems(d.items);
    if (d.streak) this.streak = cleanStreak(d.streak);
    if (Array.isArray(d.titles)) this.titles = d.titles.filter((x) => typeof x === "string").slice(0, 40);
    if (typeof d.title === "string") this.title = d.title.slice(0, 40);
    if (Array.isArray(d.redeemed)) this.redeemed = d.redeemed.filter((x) => typeof x === "string").slice(0, 200);
    if (Array.isArray(d.friends)) this.friends = d.friends.filter((x) => typeof x === "string").slice(0, 60);
    if (d.gifts) this.gifts = cleanGifts(d.gifts);
    if (Array.isArray(d.claimedDiary)) this.claimedDiary = d.claimedDiary.filter((x) => typeof x === "string");
    if (typeof d.extraMode === "string") this.extraMode = d.extraMode;
    if (typeof d.season === "string") this.season = d.season;
    this.ensurePeriods();
  },
  mergeCloud(d = {}) {
    if (!d || typeof d !== "object") return;
    const local = this.export();
    const uni = (a, b) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]));
    const maxObj = (a, b) => {
      const out = {};
      for (const src of [a || {}, b || {}]) for (const k of Object.keys(src)) out[k] = Math.max(Number(out[k]) || 0, Number(src[k]) || 0);
      return out;
    };
    const merged = Object.assign({}, d);
    merged.name = d.name || local.name;
    merged.coupons = Math.max(local.coupons || 0, d.coupons || 0);
    merged.frags = Math.max(local.frags || 0, d.frags || 0);
    merged.wins = Math.max(local.wins || 0, d.wins || 0);
    merged.best = Math.max(local.best || 0, d.best || 0);
    merged.pity = Math.max(local.pity || 0, d.pity || 0);
    merged.stats = maxObj(local.stats, d.stats);
    merged.owned = {};
    for (const c of CATS) merged.owned[c] = uni(local.owned[c], d.owned && d.owned[c]);
    merged.tapes = uni(local.tapes, d.tapes);
    merged.titles = uni(local.titles, d.titles);
    merged.redeemed = uni(local.redeemed, d.redeemed);
    merged.friends = uni(local.friends, d.friends);
    merged.claimedDiary = uni(local.claimedDiary, d.claimedDiary);
    merged.items = maxObj(local.items, d.items);
    const ls = local.streak || {}, ds = d.streak || {};
    merged.streak = (ds.days || 0) > (ls.days || 0) ? ds : ls;
    merged.equipped = d.equipped || local.equipped;
    if (d.missions) merged.missions = d.missions;
    if (d.gifts) merged.gifts = d.gifts;
    this.applyCloud(merged);
  },
  ensurePeriods() {
    const m = this.missions;
    const dk = dateKey(), wk = weekKey();
    if (m.date !== dk) { m.date = dk; m.dailyCounts = {}; m.dailyClaimed = []; }
    if (m.week !== wk) { m.week = wk; m.weeklyCounts = {}; m.weeklyClaimed = []; }
  },
};
store.load();

// ---------------------------- estatisticas / missoes ----------------------------
export function bumpStat(name, n = 1) {
  store.stats[name] = (store.stats[name] || 0) + n;
  store.ensurePeriods();
  const m = store.missions;
  m.dailyCounts[name] = (m.dailyCounts[name] || 0) + n;
  m.weeklyCounts[name] = (m.weeklyCounts[name] || 0) + n;
  store.write();
}

export function missionLists() {
  store.ensurePeriods();
  const m = store.missions;
  const mk = (scope, def, counts, claimed) => {
    const raw = scope === "perm" ? (store.stats[def.stat] || 0) : (counts[def.stat] || 0);
    const progress = Math.min(def.target, raw);
    return {
      scope, id: def.id, text: def.text, stat: def.stat, target: def.target, reward: def.reward,
      progress, ready: progress >= def.target, claimed: claimed.includes(def.id),
    };
  };
  const daily = pickFor(DAILY_POOL, m.date, 3).map((d) => mk("daily", d, m.dailyCounts, m.dailyClaimed));
  const weekly = pickFor(WEEKLY_POOL, m.week, 3).map((d) => mk("weekly", d, m.weeklyCounts, m.weeklyClaimed));
  const perm = PERM_MISSIONS.map((d) => mk("perm", d, null, m.permClaimed));
  return { daily, weekly, perm };
}

export function claimableCount() {
  const L = missionLists();
  return [...L.daily, ...L.weekly, ...L.perm].filter((x) => x.ready && !x.claimed).length;
}

export function claimMission(scope, id) {
  store.ensurePeriods();
  const m = store.missions;
  const lists = missionLists();
  const arr = scope === "daily" ? lists.daily : scope === "weekly" ? lists.weekly : lists.perm;
  const item = arr.find((x) => x.id === id);
  if (!item || !item.ready || item.claimed) return 0;
  const claimedArr = scope === "daily" ? m.dailyClaimed : scope === "weekly" ? m.weeklyClaimed : m.permClaimed;
  claimedArr.push(id);
  const gained = Math.round(item.reward * rewardMul());
  store.coupons += gained;
  store.write();
  return gained;
}

// ---------------------------- skins / gacha ----------------------------
export function skinById(cat, id) { return SKINS[cat].find((s) => s.id === id) || SKINS[cat][0]; }
export function equippedSkin(cat) { return skinById(cat, store.equipped[cat]); }

export function gachaSpin(cat, opts = {}) {
  const forceRare = !!opts.forceRare || store.pity >= 9;
  const pool = SKINS[cat].filter((it) => (forceRare ? it.r >= 1 : true));
  let total = 0;
  for (const it of pool) total += RARITY[it.r].weight;
  let roll = Math.random() * total;
  let item = pool[pool.length - 1];
  for (const it of pool) { roll -= RARITY[it.r].weight; if (roll <= 0) { item = it; break; } }
  let isNew = false, frags = 0;
  if (store.owned[cat].includes(item.id)) {
    frags = RARITY[item.r].frag * (opts.forceRare ? 2 : 1);
    store.frags += frags;
  } else {
    store.owned[cat].push(item.id);
    isNew = true;
  }
  store.pity = item.r >= 1 ? 0 : store.pity + 1;
  store.write();
  return { item, isNew, frags, rarity: RARITY[item.r] };
}

export function spendCoupons(n) {
  if (store.coupons < n) return false;
  store.coupons -= n;
  store.write();
  return true;
}
export function spendFrags(n) {
  if (store.frags < n) return false;
  store.frags -= n;
  store.write();
  return true;
}
export function equipSkin(cat, id) {
  if (!store.owned[cat].includes(id)) return false;
  store.equipped[cat] = id;
  store.write();
  return true;
}
