import { init, register, go } from "./core.js";
import { account } from "./account.js";
import { splashScene, introScene, menuScene, howScene, creditsScene, lobbyScene, missionsScene, rouletteScene, accountScene, gameScene } from "./scenes/horror.js";
import { extrasScene } from "./scenes/extras.js";

export async function boot() {
  const canvas = document.getElementById("game");
  init(canvas);
  await account.init();
  register("splash", splashScene);
  register("intro", introScene);
  register("menu", menuScene);
  register("how", howScene);
  register("credits", creditsScene);
  register("lobby", lobbyScene);
  register("missions", missionsScene);
  register("roulette", rouletteScene);
  register("account", accountScene);
  register("extras", extrasScene);
  register("game", gameScene);
  go("splash");
}
