// Extras do hotel: login diario, conquistas, loja, codigos, amigos e diario.
// Logica pura (sem DOM). A UI fica em scenes/extras.js.
import { store, dateKey, SKINS } from "./progress.js";
import { TAPES } from "./horrorData.js";
import { account } from "./account.js";
import { activeGlobalEvent, nextGlobalEvent, countdown } from "./schedule.js";

const CODES_KEY = "elevador13_codes_v1";

// ---------------- login diario / streak ----------------
export function dailyState() {
  const today = dateKey(), st = store.streak || { last: "", days: 0, best: 0 };
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yesterday = dateKey(y);
  const claimable = st.last !== today;
  const nextDays = st.last === yesterday ? (st.days || 0) + 1 : 1;
  return {
    claimable, days: st.days || 0, best: st.best || 0, last: st.last || "",
    nextDays, nextCoupons: 100 + Math.min(400, (nextDays - 1) * 40), nextFrags: 10 + Math.min(90, (nextDays - 1) * 10),
  };
}
export function claimDaily() {
  const s = dailyState();
  if (!s.claimable) return { ok: false, error: "Voce ja resgatou hoje. Volte amanha." };
  const st = store.streak;
  st.days = s.nextDays; st.last = dateKey(); st.best = Math.max(st.best || 0, st.days);
  store.coupons += s.nextCoupons; store.frags += s.nextFrags;
  store.write();
  return { ok: true, days: st.days, coupons: s.nextCoupons, frags: s.nextFrags };
}

// ---------------- conquistas / titulos ----------------
const ACHS = [
  { id: "first_escape", text: "Fuja do hotel pela primeira vez", stat: "dawns", target: 1, reward: 200, title: "Hospede Sobrevivente" },
  { id: "floor13", text: "Chegue ao ANDAR 13", stat: "floor13", target: 1, reward: 250, title: "Visitante do 13" },
  { id: "stunner", text: "Atordoe a Porteira 25 vezes", stat: "stuns", target: 25, reward: 300, title: "Cacador da Porteira" },
  { id: "mechanic", text: "Instale 40 pecas no elevador", stat: "partsInstalled", target: 40, reward: 350, title: "Mecanico do Elevador" },
  { id: "collector", text: "Colete 3 fitas VHS", stat: "tapes", target: 3, reward: 300, title: "Arquivista do Hotel" },
  { id: "veteran", text: "Sobreviva 30 minutos no total", stat: "survive", target: 1800, reward: 300, title: "Turno da Madrugada" },
  { id: "dawns5", text: "Fuja 5 vezes", stat: "dawns", target: 5, reward: 500, title: "Lenda do Elevador 13" },
];
export function achievements() {
  return ACHS.map((a) => {
    const progress = Math.min(a.target, store.stats[a.stat] || 0);
    return { ...a, progress, done: progress >= a.target, claimed: store.titles.includes("ach:" + a.id) };
  });
}
export function claimAchievement(id) {
  const a = achievements().find((x) => x.id === id);
  if (!a || !a.done || a.claimed) return { ok: false, error: "Conquista indisponivel." };
  store.titles.push("ach:" + id);
  if (!store.titles.includes(a.title)) store.titles.push(a.title);
  if (!store.title) store.title = a.title;
  store.coupons += a.reward;
  store.write();
  return { ok: true, title: a.title, reward: a.reward };
}
export function ownedTitles() { return store.titles.filter((t) => !t.startsWith("ach:")); }
export function setTitle(t) { if (!t || store.titles.includes(t) || t === "") { store.title = store.titles.includes(t) ? t : ""; store.write(); } }

// ---------------- loja de consumiveis ----------------
export const SHOP = [
  { id: "battery", n: "Pilha", d: "Comeca o proximo andar com lanterna cheia.", price: 80, item: "battery" },
  { id: "pill", n: "Calmante", d: "Comeca o proximo andar com sanidade cheia.", price: 100, item: "pill" },
  { id: "shield", n: "Escudo de 1 acerto", d: "10s de invencibilidade ao entrar.", price: 180, item: "shield" },
  { id: "key", n: "Chave do Elevador", d: "Instala 1 peca de graca.", price: 240, item: "key" },
  { id: "magnet", n: "Ima de pecas", d: "Marca melhor as pecas no HUD (extra).", price: 150, item: "magnet" },
];
export function buyShop(id, qty = 1) {
  const it = SHOP.find((x) => x.id === id); if (!it) return { ok: false, error: "Item invalido." };
  const cost = it.price * qty;
  if (store.coupons < cost) return { ok: false, error: "Cupons insuficientes (" + cost + ")." };
  store.coupons -= cost; store.items[it.item] = (store.items[it.item] || 0) + qty; store.write();
  return { ok: true, n: it.n, qty, cost };
}

// ---------------- codigos de resgate ----------------
function loadCodes() { try { const d = JSON.parse(localStorage.getItem(CODES_KEY) || "{}"); return d && typeof d === "object" ? d : {}; } catch (e) { return {}; } }
function saveCodes(d) { try { localStorage.setItem(CODES_KEY, JSON.stringify(d)); } catch (e) {} }
export function createRedeemCode(payload = {}) {
  const code = "E13" + Math.random().toString(36).slice(2, 6).toUpperCase();
  const all = loadCodes();
  all[code] = {
    coupons: Math.max(0, Number(payload.coupons) || 0), frags: Math.max(0, Number(payload.frags) || 0),
    skinCat: payload.skinCat || "", skinId: payload.skinId || "", tapeId: payload.tapeId || "",
    by: payload.by || (account.nick || "admin"), createdAt: new Date().toISOString(),
  };
  saveCodes(all);
  return code;
}
export function redeemCode(raw) {
  const code = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) return { ok: false, error: "Digite o codigo." };
  if (store.redeemed.includes(code)) return { ok: false, error: "Este codigo ja foi usado nesta conta." };
  const all = loadCodes(), c = all[code];
  if (!c) return { ok: false, error: "Codigo invalido ou expirado." };
  if (c.coupons) store.coupons += c.coupons;
  if (c.frags) store.frags += c.frags;
  if (c.skinId && SKINS[c.skinCat] && SKINS[c.skinCat].some((s) => s.id === c.skinId) && !store.owned[c.skinCat].includes(c.skinId)) store.owned[c.skinCat].push(c.skinId);
  if (c.tapeId && TAPES.some((t) => t.id === c.tapeId) && !store.tapes.includes(c.tapeId)) store.tapes.push(c.tapeId);
  store.redeemed.push(code); store.write();
  return { ok: true, message: "Resgatado: " + (c.coupons ? "+" + c.coupons + " cupons " : "") + (c.frags ? "+" + c.frags + " fragmentos " : "") + (c.skinId ? "+1 skin " : "") + (c.tapeId ? "+1 fita" : "") };
}

// ---------------- amigos / presentes ----------------
export function addFriend(nick) {
  const n = String(nick || "").trim();
  if (!/^[A-Za-z0-9_]{3,18}$/.test(n)) return { ok: false, error: "Nick invalido (3-18 letras/numeros/_)." };
  if (store.friends.some((f) => f.toLowerCase() === n.toLowerCase())) return { ok: false, error: "Ja esta na lista." };
  if (store.friends.length >= 60) return { ok: false, error: "Lista cheia." };
  store.friends.push(n); store.write();
  return { ok: true, message: n + " adicionado." };
}
export function removeFriend(nick) {
  store.friends = store.friends.filter((f) => f.toLowerCase() !== String(nick).toLowerCase());
  store.write();
}
export async function giftFriend(nick) {
  const today = dateKey();
  if (store.gifts.day !== today) { store.gifts.day = today; store.gifts.left = 3; }
  if (store.gifts.left <= 0) return { ok: false, error: "Limite de 3 presentes por dia." };
  if (store.coupons < 200) return { ok: false, error: "Precisa 200 cupons para presentear." };
  store.coupons -= 200; store.gifts.left -= 1; store.write();
  const r = await account.grant(nick, { coupons: 200 });
  if (!r.ok) { store.coupons += 200; store.gifts.left += 1; store.write(); return r; }
  return { ok: true, message: "Presente enviado para " + nick + "." };
}

// ---------------- ranking / temporada / perfil ----------------
export function seasonKey(d = new Date()) {
  const q = Math.floor(d.getMonth() / 3) + 1;
  return d.getFullYear() + " T" + q;
}
export function localRanking() {
  const rows = [];
  try {
    const all = JSON.parse(localStorage.getItem("elevador13_accounts_v1") || "{}");
    for (const k of Object.keys(all)) {
      const p = all[k].progress || {};
      rows.push({ nick: all[k].nick || k, best: p.best || 0, wins: p.wins || 0, coupons: p.coupons || 0, tapes: (p.tapes || []).length, stuns: (p.stats && p.stats.stuns) || 0 });
    }
  } catch (e) {}
  if (!rows.some((r) => r.nick.toLowerCase() === (account.nick || "").toLowerCase()) && account.nick) {
    rows.push({ nick: account.nick, best: store.best, wins: store.wins, coupons: store.coupons, tapes: store.tapes.length, stuns: store.stats.stuns || 0 });
  }
  return rows.sort((a, b) => (b.best - a.best) || (b.wins - a.wins) || (b.stuns - a.stuns)).slice(0, 12);
}

// ---------------- diario / bestiario ----------------
export const BESTIARY = [
  { id: "porteiro", n: "A Porteira", text: "Sorri torto, acena na janela e nunca dorme. O PULSO a congela; a luz a irrita." },
  { id: "andar13", n: "ANDAR 13", text: "Nao obedece regras. Quem sobe nao desce igual. A saida e o elevador 13." },
  { id: "hospedes", n: "Hospedes", text: "Batidas em todos os quartos, sempre tres. Ninguem atende. Ninguem ousa." },
  { id: "valssa", n: "A Valsa", text: "Toca sozinha. Enquanto ela sobe, ele gira mais rapido." },
];
export function diaryRewards() {
  const has = (n) => store.tapes.length >= n;
  return [
    { id: "tapes3", n: "3 fitas", done: has(3), claimed: store.claimedDiary.includes("tapes3"), reward: 300 },
    { id: "tapes6", n: "6 fitas", done: has(6), claimed: store.claimedDiary.includes("tapes6"), reward: 800 },
    { id: "floor13", n: "Chegue ao 13", done: (store.stats.floor13 || 0) > 0, claimed: store.claimedDiary.includes("floor13"), reward: 500 },
  ];
}
export function claimDiary(id) {
  const r = diaryRewards().find((x) => x.id === id);
  if (!r || !r.done || r.claimed) return { ok: false, error: "Recompensa indisponivel." };
  store.claimedDiary.push(id); store.coupons += r.reward; store.write();
  return { ok: true, reward: r.reward };
}

// ---------------- eventos globais ----------------
export function globalEventInfo(now = new Date()) {
  const cur = activeGlobalEvent(now), next = nextGlobalEvent(now);
  return {
    active: cur, next,
    activeUntil: cur.id !== "normal" ? countdown(cur.until, now) : "",
    nextIn: countdown(next.at, now),
  };
}
