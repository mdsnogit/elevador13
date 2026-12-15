import { init, register, go, core } from "./core.js";
import { save, prepareLevels } from "./save.js";
import { net } from "./net.js";
import { PETS } from "./data.js";
import { splash, menu, mapScene, levelsScene, shop, credits, banScene } from "./scenes/menu.js";
import { levelScene } from "./scenes/level.js";
import { chatScene, adminScene } from "./scenes/chat.js";

async function applyGrant() {
  try {
    const remote = await net.loadRemotePlayer();
    if (!remote || !remote.grant) return;
    const g = remote.grant;
    if (save.data.lastGrant === g.at) return;
    if (g.coins) save.addCoins(g.coins);
    if (g.pet && PETS.some((p) => p.id === g.pet) && !save.data.pets.includes(g.pet)) save.data.pets.push(g.pet);
    if (g.stars) {
      // concede estrelas como moedas de prestígio, sem quebrar níveis
      save.addCoins(g.stars * 20);
    }
    save.data.lastGrant = g.at;
    save.write();
  } catch (e) {}
}

export async function boot() {
  save.load();
  prepareLevels();
  const canvas = document.getElementById("game");
  init(canvas);
  register("splash", splash);
  register("menu", menu);
  register("map", mapScene);
  register("levels", levelsScene);
  register("level", levelScene);
  register("shop", shop);
  register("credits", credits);
  register("ban", banScene);
  register("chat", chatScene);
  register("admin", adminScene);
  go("splash");

  net.init();
  net.onAuth(async (u) => {
    if (!u) return;
    try {
      const b = await net.checkBan();
      if (b.banned) { go("ban", b); return; }
      core.noticesChecked = false;
      await applyGrant();
      if (core.scene === menu) menu.loadNotices();
    } catch (e) {
      console.warn("Falha ao validar a conta:", e.message);
    }
  });
}
