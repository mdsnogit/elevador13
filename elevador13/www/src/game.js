import { init, register, go } from "./core.js";
import { splashScene, introScene, menuScene, howScene, creditsScene, lobbyScene, missionsScene, rouletteScene, gameScene } from "./scenes/horror.js";

export async function boot() {
  const canvas = document.getElementById("game");
  init(canvas);
  register("splash", splashScene);
  register("intro", introScene);
  register("menu", menuScene);
  register("how", howScene);
  register("credits", creditsScene);
  register("lobby", lobbyScene);
  register("missions", missionsScene);
  register("roulette", rouletteScene);
  register("game", gameScene);
  go("splash");
}
