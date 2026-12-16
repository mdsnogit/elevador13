import { init, register, go } from "./core.js";
import { splashScene, menuScene, howScene, creditsScene, lobbyScene, gameScene } from "./scenes/horror.js";

export async function boot() {
  const canvas = document.getElementById("game");
  init(canvas);
  register("splash", splashScene);
  register("menu", menuScene);
  register("how", howScene);
  register("credits", creditsScene);
  register("lobby", lobbyScene);
  register("game", gameScene);
  go("splash");
}
