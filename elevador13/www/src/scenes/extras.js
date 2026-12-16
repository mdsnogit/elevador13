// Cena EXTRAS: perfil, conquistas, loja, codigos, amigos e diario.
import { W, H, F } from "../theme.js";
import { rr, txt, button, panel, ui, clamp, wrap } from "../ui.js";
import { core, sfx, go, setTyper, focusTyper, blurTyper } from "../core.js";
import { store, dateKey } from "../progress.js";
import { TAPES } from "../horrorData.js";
import { account } from "../account.js";
import {
  dailyState, claimDaily, achievements, claimAchievement, ownedTitles, setTitle,
  SHOP, buyShop, redeemCode, addFriend, removeFriend, giftFriend,
  localRanking, seasonKey, diaryRewards, claimDiary, BESTIARY, globalEventInfo,
} from "../extras.js";

const hbtn = (ctx, label, x, y, w, h, fill, fn, opts = {}) =>
  button(ctx, label, x, y, w, h, { fill, size: opts.size || 16, disabled: opts.disabled, r: 14, onClick: fn });

const TABS = [["PERFIL", "perfil"], ["CONQUISTAS", "conquistas"], ["LOJA", "loja"], ["CODIGOS", "codigos"], ["AMIGOS", "amigos"], ["DIARIO", "diario"]];

function bgCorridor(ctx, t) {
  ctx.fillStyle = "#0D0910"; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) {
    const k = ((i / 12) + (t * 0.02) % 1) % 1;
    const w = 40 + k * 280, h = 120 + k * 460;
    ctx.fillStyle = `rgba(90,60,40,${(0.05 + k * 0.16).toFixed(3)})`;
    rr(ctx, W / 2 - w / 2, H / 2 - h / 2 + 60, w, h, 12); ctx.fill();
  }
  ctx.fillStyle = "rgba(8,5,12,.55)"; ctx.fillRect(0, 0, W, H);
}
function title(ctx, n, sub) {
  txt(ctx, n, 40, 62, 40, "#F7EFE1", { font: F.d, weight: 700, shadow: "rgba(0,0,0,.8)", shadowY: 3 });
  txt(ctx, sub, 42, 86, 14, "#E8A33D", { weight: 700 });
}

export const extrasScene = {
  enter(p = {}) {
    blurTyper();
    this.tab = p.tab || "perfil";
    this.field = null; this.msg = ""; this.codeText = ""; this.friendText = "";
    const today = dateKey();
    if (store.gifts.day !== today) { store.gifts.day = today; store.gifts.left = 3; }
    this.t = 0;
  },
  leave() { blurTyper(); },
  update(dt) { this.t += dt; },
  focusField(key) {
    this.field = key;
    const rects = { code: { x: 440, y: 330, w: 400, h: 48 }, friend: { x: 440, y: 250, w: 400, h: 48 } };
    setTyper({
      value: key === "code" ? this.codeText : this.friendText,
      placeholder: key === "code" ? "E13XXXX" : "nick do amigo",
      rect: rects[key],
      onInput: (v) => {
        if (key === "code") this.codeText = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
        else this.friendText = String(v || "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 18);
      },
      onEnter: () => { this.field = null; blurTyper(); this.submit(); },
    });
    focusTyper();
  },
  submit() {
    if (this.tab === "codigos") {
      const r = redeemCode(this.codeText);
      this.msg = r.ok ? r.message : r.error;
      if (r.ok) { this.codeText = ""; sfx.coin(); } else sfx.error();
    } else if (this.tab === "amigos") {
      const r = addFriend(this.friendText);
      this.msg = r.ok ? r.message : r.error;
      if (r.ok) { this.friendText = ""; sfx.ok(); } else sfx.error();
    }
  },
  draw(ctx) {
    bgCorridor(ctx, core.t);
    title(ctx, "EXTRAS DO HOTEL", "perfil, conquistas, loja, codigos, amigos e diario");
    const info = globalEventInfo();
    panel(ctx, 40, 104, W - 80, 42, { r: 12, fill: "rgba(12,9,16,.82)", shadow: false, stroke: "rgba(232,163,61,.35)" });
    txt(ctx, (info.active.id === "normal" ? "HOTEL ABERTO" : info.active.n + " — " + info.active.desc) + (info.activeUntil ? "  •  acaba em " + info.activeUntil : "  •  proximo: " + info.next.n + " em " + info.nextIn),
      60, 130, 13, "#F2C063", { weight: 800 });
    TABS.forEach(([label, key], i) => {
      hbtn(ctx, label, 40 + i * 198, 158, 190, 38, this.tab === key ? "#6B4C8A" : "rgba(24,19,30,.9)", () => { this.tab = key; this.msg = ""; sfx.click(); }, { size: 13 });
    });
    if (this.tab === "perfil") this.drawProfile(ctx);
    else if (this.tab === "conquistas") this.drawAch(ctx);
    else if (this.tab === "loja") this.drawShop(ctx);
    else if (this.tab === "codigos") this.drawCodes(ctx);
    else if (this.tab === "amigos") this.drawFriends(ctx);
    else this.drawDiary(ctx);
    hbtn(ctx, "VOLTAR", 40, H - 66, 190, 46, "#4A423E", () => { blurTyper(); go("menu"); }, { size: 15 });
    if (this.msg) wrap(ctx, this.msg, 250, H - 58, W - 300, 13, 18, /inval|erro|insufic|cheia|ja /i.test(this.msg) ? "#E8836F" : "#A8C8A0", { weight: 700 });
  },
  drawProfile(ctx) {
    const d = dailyState();
    panel(ctx, 40, 210, 400, 214, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "LOGIN DIARIO", 60, 240, 18, "#E8A33D", { font: F.d, weight: 700 });
    txt(ctx, "Streak: " + d.days + " dia(s)  •  recorde " + d.best, 60, 268, 14, "#F7EFE1", { weight: 800 });
    txt(ctx, "Proximo premio: +" + d.nextCoupons + " cupons  +" + d.nextFrags + " fragmentos", 60, 292, 13, "rgba(247,239,225,.7)", { weight: 700 });
    hbtn(ctx, d.claimable ? "RESGATAR HOJE" : "JA RESGATADO HOJE", 60, 312, 360, 48, d.claimable ? "#5FA463" : "#3A3440", () => {
      const r = claimDaily();
      this.msg = r.ok ? "Dia " + r.days + ": +" + r.coupons + " cupons, +" + r.frags + " fragmentos!" : r.error;
      if (r.ok) sfx.coin(); else sfx.error();
    }, { size: 15, disabled: !d.claimable });
    txt(ctx, "Cupons: " + store.coupons + "   Fragmentos: " + store.frags + "   Fitas: " + store.tapes.length + "/6", 60, 392, 13, "#F2C063", { weight: 800 });
    panel(ctx, 40, 440, 400, 186, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(197,140,232,.35)" });
    txt(ctx, "PERFIL", 60, 470, 18, "#C58CE8", { font: F.d, weight: 700 });
    txt(ctx, account.nick || store.name || "Tecnico", 60, 498, 22, "#F7EFE1", { weight: 800 });
    txt(ctx, "Titulo: " + (store.title || "sem titulo") + "  •  temporada " + seasonKey(), 60, 522, 12, "rgba(247,239,225,.68)", { weight: 700 });
    txt(ctx, "Andar max " + store.best + "  |  Fugas " + store.wins + "  |  Stuns " + (store.stats.stuns || 0), 60, 546, 13, "#F2C063", { weight: 800 });
    const titles = ownedTitles();
    if (titles.length) hbtn(ctx, "TITULO: " + (store.title || "trocar"), 60, 566, 360, 44, "#4A3A5E", () => {
      const i = titles.indexOf(store.title);
      setTitle(titles[(i + 1) % titles.length]);
      sfx.click();
    }, { size: 12 });
    else txt(ctx, "Ganhe conquistas para desbloquear titulos.", 60, 578, 12, "rgba(247,239,225,.5)", { weight: 700 });
    // ranking local
    panel(ctx, 470, 210, 770, 416, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "RANKING DO APARELHO  •  " + seasonKey(), 492, 242, 18, "#E8A33D", { font: F.d, weight: 700 });
    txt(ctx, "Sem nuvem configurada, o ranking junta as contas deste aparelho.", 492, 264, 12, "rgba(247,239,225,.55)", { weight: 700 });
    const rows = localRanking();
    rows.forEach((r, i) => {
      const y = 290 + i * 27;
      txt(ctx, String(i + 1).padStart(2, "0"), 492, y, 13, i < 3 ? "#F2C063" : "rgba(247,239,225,.5)", { weight: 800 });
      txt(ctx, r.nick, 526, y, 14, "#F7EFE1", { weight: 800 });
      txt(ctx, "andar " + r.best + "  •  fugas " + r.wins + "  •  stuns " + r.stuns + "  •  fitas " + r.tapes, 760, y, 12, "rgba(247,239,225,.65)", { weight: 700 });
    });
  },
  drawAch(ctx) {
    const list = achievements();
    list.forEach((a, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 40 + col * 606, y = 214 + row * 92;
      panel(ctx, x, y, 590, 82, { r: 14, fill: "rgba(14,11,18,.94)", stroke: a.done && !a.claimed ? "rgba(232,163,61,.7)" : "rgba(255,255,255,.1)" });
      wrap(ctx, a.text, x + 16, y + 24, 380, 13, 17, a.claimed ? "rgba(247,239,225,.45)" : "#F7EFE1", { weight: 700 });
      txt(ctx, a.progress + "/" + a.target + "  •  titulo: " + a.title, x + 16, y + 62, 11, "#C58CE8", { weight: 700 });
      if (a.claimed) txt(ctx, "RESGATADO", x + 500, y + 42, 12, "#A8C8A0", { align: "center", weight: 800 });
      else hbtn(ctx, a.done ? "RESGATAR +" + a.reward : "BLOQUEADA", x + 410, y + 22, 164, 40, a.done ? "#5FA463" : "#3A3440", () => {
        const r = claimAchievement(a.id);
        this.msg = r.ok ? "Titulo: " + r.title + "  +" + r.reward + " cupons" : r.error;
        if (r.ok) sfx.coin(); else sfx.error();
      }, { size: 12, disabled: !a.done });
    });
  },
  drawShop(ctx) {
    SHOP.forEach((it, i) => {
      const x = 40 + (i % 3) * 402, y = 214 + Math.floor(i / 3) * 150;
      panel(ctx, x, y, 386, 136, { r: 14, fill: "rgba(14,11,18,.94)", stroke: "rgba(232,163,61,.3)" });
      txt(ctx, it.n, x + 18, y + 30, 19, "#F7EFE1", { font: F.d, weight: 700 });
      wrap(ctx, it.d, x + 18, y + 54, 350, 12, 16, "rgba(247,239,225,.65)", { weight: 700 });
      txt(ctx, "Tenho: " + (store.items[it.item] || 0), x + 18, y + 100, 12, "#C58CE8", { weight: 800 });
      hbtn(ctx, it.price + " CUPONS", x + 180, y + 82, 188, 42, store.coupons >= it.price ? "#5FA463" : "#3A3440", () => {
        const r = buyShop(it.id);
        this.msg = r.ok ? "Comprou " + r.qty + "x " + r.n + " (-" + r.cost + ")" : r.error;
        if (r.ok) sfx.coin(); else sfx.error();
      }, { size: 12, disabled: store.coupons < it.price });
    });
    txt(ctx, "Consumiveis sao usados automaticamente ao entrar numa partida (1 de cada).", 40, 524, 13, "rgba(247,239,225,.6)", { weight: 700 });
    txt(ctx, "Inventario: pilha " + store.items.battery + "  •  calmante " + store.items.pill + "  •  escudo " + store.items.shield + "  •  chave " + store.items.key + "  •  ima " + store.items.magnet, 40, 550, 13, "#F2C063", { weight: 800 });
  },
  drawCodes(ctx) {
    panel(ctx, 40, 214, 760, 300, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "RESGATAR CODIGO", 60, 252, 22, "#E8A33D", { font: F.d, weight: 700 });
    wrap(ctx, "O admin gera codigos no painel da partida (aba CONTAS): cupons, fragmentos, skins ou fitas. Cada conta usa uma vez.", 60, 280, 700, 13, 18, "rgba(247,239,225,.65)", { weight: 700 });
    txt(ctx, "CODIGO", 440, 321, 11, "#E8A33D", { weight: 800 });
    panel(ctx, 440, 330, 400, 48, { r: 12, fill: "rgba(255,253,248,.95)", stroke: this.field === "code" ? "#E8A33D" : "rgba(91,58,37,.22)", lw: this.field === "code" ? 3 : 2 });
    txt(ctx, this.codeText || "toque para digitar", 462, 362, 17, this.codeText ? "#4A3428" : "#A78B75", { weight: 700 });
    ui.zone(440, 330, 400, 48, () => this.focusField("code"), { silent: true });
    hbtn(ctx, "RESGATAR", 440, 400, 190, 48, "#5FA463", () => this.submit(), { size: 15 });
    txt(ctx, "Ja usados nesta conta: " + store.redeemed.length, 650, 430, 12, "rgba(247,239,225,.55)", { weight: 700 });
  },
  drawFriends(ctx) {
    panel(ctx, 40, 214, 760, 400, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "AMIGOS E PRESENTES", 60, 252, 22, "#E8A33D", { font: F.d, weight: 700 });
    txt(ctx, "Presentes hoje: " + store.gifts.left + "/3  •  cada presente custa 200 cupons", 60, 278, 13, "rgba(247,239,225,.65)", { weight: 700 });
    txt(ctx, "NICK", 440, 241, 11, "#E8A33D", { weight: 800 });
    panel(ctx, 440, 250, 400, 48, { r: 12, fill: "rgba(255,253,248,.95)", stroke: this.field === "friend" ? "#E8A33D" : "rgba(91,58,37,.22)", lw: this.field === "friend" ? 3 : 2 });
    txt(ctx, this.friendText || "toque para digitar", 462, 282, 17, this.friendText ? "#4A3428" : "#A78B75", { weight: 700 });
    ui.zone(440, 250, 400, 48, () => this.focusField("friend"), { silent: true });
    hbtn(ctx, "ADICIONAR", 440, 314, 400, 44, "#5FA463", () => this.submit(), { size: 14 });
    if (!store.friends.length) txt(ctx, "Nenhum amigo ainda. Adicione um nick acima.", 60, 330, 13, "rgba(247,239,225,.5)", { weight: 700 });
    store.friends.slice(0, 9).forEach((fr, i) => {
      const y = 326 + i * 30;
      txt(ctx, fr, 60, y, 14, "#F7EFE1", { weight: 800 });
      hbtn(ctx, "PRESENTEAR", 400, y - 19, 130, 26, store.gifts.left > 0 && store.coupons >= 200 ? "#4A3A5E" : "#3A3440", async () => {
        const r = await giftFriend(fr);
        this.msg = r.ok ? r.message : r.error;
        if (r.ok) sfx.coin(); else sfx.error();
      }, { size: 10, disabled: store.gifts.left <= 0 || store.coupons < 200 });
      hbtn(ctx, "X", 540, y - 19, 30, 26, "#6E2A26", () => { removeFriend(fr); sfx.click(); }, { size: 11 });
    });
  },
  drawDiary(ctx) {
    panel(ctx, 40, 214, 600, 420, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "FITAS VHS", 60, 250, 20, "#E8A33D", { font: F.d, weight: 700 });
    TAPES.forEach((t, i) => {
      const has = store.tapes.includes(t.id);
      const y = 278 + i * 44;
      txt(ctx, has ? t.title : "FITA " + String(i + 1).padStart(2, "0") + " — ???", 60, y, 13, has ? "#F7EFE1" : "rgba(247,239,225,.4)", { weight: 800 });
      if (has) wrap(ctx, t.text, 60, y + 15, 550, 10, 12, "rgba(247,239,225,.55)", { weight: 600 });
    });
    panel(ctx, 660, 214, 580, 200, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(197,140,232,.35)" });
    txt(ctx, "BESTIARIO", 680, 248, 20, "#C58CE8", { font: F.d, weight: 700 });
    BESTIARY.forEach((b, i) => {
      txt(ctx, b.n, 680, 274 + i * 28, 13, "#F7EFE1", { weight: 800 });
    });
    txt(ctx, "Abra o diario das fitas coletadas para lore completa.", 680, 392, 11, "rgba(247,239,225,.5)", { weight: 700 });
    panel(ctx, 660, 430, 580, 204, { r: 16, fill: "rgba(14,11,18,.94)", stroke: "rgba(232,163,61,.35)" });
    txt(ctx, "RECOMPENSAS DO DIARIO", 680, 462, 17, "#E8A33D", { font: F.d, weight: 700 });
    diaryRewards().forEach((r, i) => {
      const y = 486 + i * 44;
      txt(ctx, r.n + (r.claimed ? "  •  resgatado" : r.done ? "  •  pronto" : "  •  bloqueado"), 680, y + 20, 13, r.claimed ? "#A8C8A0" : r.done ? "#F2C063" : "rgba(247,239,225,.45)", { weight: 800 });
      if (r.done && !r.claimed) hbtn(ctx, "+" + r.reward, 1060, y, 140, 32, "#5FA463", () => {
        const c = claimDiary(r.id); this.msg = c.ok ? "+" + c.reward + " cupons" : c.error;
        if (c.ok) sfx.coin();
      }, { size: 12 });
    });
  },
};
export default extrasScene;
