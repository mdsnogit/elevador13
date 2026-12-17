import { W, H, C, F } from "../theme.js";
import { txt, wrap, ui } from "../ui.js";
import { core, go, sfx } from "../core.js";
import { store } from "../store.js";
import { bgDoodles, catMascot, hbtn, icon, card, sectionTitle, bottomNav, avatar } from "../ui2.js";

export const homeScene = {
  enter() { this.t = 0; },
  update(dt) { this.t += dt; },
  draw(ctx) {
    bgDoodles(ctx, core.t);
    // topo
    avatar(ctx, 42, 38, 19, store.nick, C.green);
    txt(ctx, store.nick || "Jogador", 70, 44, 18, C.ink, { weight: 800 });
    txt(ctx, "Mittens Chess", W - 24, 44, 18, C.green, { align: "right", font: F.d, weight: 700 });
    // hero
    ctx.save();
    ctx.beginPath(); ctx.roundRect(20, 88, W - 40, 238, 18); ctx.clip();
    const g = ctx.createLinearGradient(20, 88, W - 20, 326);
    g.addColorStop(0, "#81B64C"); g.addColorStop(1, "#4F7A2A");
    ctx.fillStyle = g; ctx.fillRect(20, 88, W - 40, 238);
    ctx.fillStyle = "rgba(255,255,255,.08)";
    for (let i = 0; i < 6; i++) ctx.fillRect(30 + i * 58, 88, 29, 238);
    ctx.restore();
    const bob = Math.sin(this.t * 2) * 4;
    catMascot(ctx, W - 150, 210 + bob, .9, "happy");
    txt(ctx, "Seu trono espera.", 46, 150, 30, "#fff", { font: F.d, weight: 700 });
    wrap(ctx, "Jogue contra o bot, chame um amigo no mesmo celular ou entre numa sala online.", 46, 182, 380, 14, 20, "rgba(255,255,255,.85)", { weight: 700 });
    hbtn(ctx, "JOGAR AGORA", 46, 246, 230, 54, "#fff", () => { sfx.click(); go("play"); }, { size: 17, ink: C.greenDark, r: 27 });
    // puzzle diario
    card(ctx, 20, 344, W - 40, 126);
    ctx.fillStyle = C.purple; ctx.beginPath(); ctx.roundRect(36, 362, 78, 78, 14); ctx.fill();
    icon(ctx, "puzzles", 57, 381, 36, "#fff", 2);
    txt(ctx, "Puzzle diario", 132, 388, 19, C.ink, { weight: 800 });
    txt(ctx, "Mate em 1 • mantenha a sequencia", 132, 414, 13, C.ink2, { weight: 700 });
    hbtn(ctx, "RESOLVER", W - 156, 380, 116, 42, C.card2, () => { sfx.click(); go("puzzles"); }, { size: 13, ink: C.greenD, r: 21 });
    // atalhos
    sectionTitle(ctx, "Atalhos", 518);
    const quick = [
      ["Online", "users", C.blue, () => go("online")],
      ["Puzzles", "puzzles", C.purple, () => go("puzzles")],
      ["Aprender", "learn", C.green, () => go("trainer")],
    ];
    quick.forEach(([n, ic, col, fn], i) => {
      const x = 20 + i * 228;
      card(ctx, x, 536, 212, 132);
      ctx.fillStyle = col + "33"; ctx.beginPath(); ctx.roundRect(x + 16, 552, 52, 52, 13); ctx.fill();
      icon(ctx, ic, x + 28, 563, 28, col, 2.2);
      txt(ctx, n, x + 16, 636, 17, C.ink, { weight: 800 });
      ui.zone(x, 536, 212, 132, () => { sfx.click(); fn(); }, { silent: true });
    });
    // progresso
    sectionTitle(ctx, "Seu progresso", 702);
    card(ctx, 20, 720, W - 40, 112);
    const st = [["Vitorias", store.stats.wins, C.green], ["Sequencia", store.stats.streak, C.orange], ["Puzzles", store.stats.puzzles, C.purple]];
    st.forEach(([n, v, col], i) => {
      const x = 44 + i * 222;
      txt(ctx, String(v), x, 766, 30, col, { font: F.d, weight: 700 });
      txt(ctx, n, x, 796, 12, C.ink2, { weight: 700 });
    });
    // recomendacao
    sectionTitle(ctx, "Mittens recomenda", 866);
    card(ctx, 20, 884, W - 40, 132);
    catMascot(ctx, 80, 962, .38, "happy");
    txt(ctx, "Garfo de cavalo", 140, 922, 19, C.ink, { weight: 800 });
    wrap(ctx, "O cavalo ataca duas pecas de uma vez. Treine no puzzle de hoje.", 140, 948, 390, 12, 17, C.ink2, { weight: 700 });
    hbtn(ctx, "TREINAR", W - 150, 935, 110, 40, C.green, () => { sfx.click(); go("puzzles"); }, { size: 13, r: 20 });
    // partida rapida
    card(ctx, 20, 1040, W - 40, 112);
    ctx.fillStyle = C.orange + "33"; ctx.beginPath(); ctx.roundRect(36, 1058, 52, 52, 13); ctx.fill();
    icon(ctx, "sword", 48, 1070, 26, C.orange, 2.2);
    txt(ctx, "Partida rapida", 104, 1080, 18, C.ink, { weight: 800 });
    txt(ctx, "5+0 contra o bot nivel " + store.botLevel, 104, 1104, 12, C.ink2, { weight: 700 });
    hbtn(ctx, "JOGAR", W - 146, 1068, 106, 42, C.green, () => { sfx.click(); go("game", { mode: "bot", level: store.botLevel, color: "w", tc: "5+0" }); }, { size: 13, r: 21 });
    bottomNav(ctx, "home", (id) => { sfx.click(); go(id === "learn" ? "trainer" : id === "profile" ? "profile" : id); });
  },
};
