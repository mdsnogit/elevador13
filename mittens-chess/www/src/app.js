import { init, register, go, core } from "./core.js";
import { store } from "./store.js";
import { homeScene } from "./scenes/home.js";
import { playScene } from "./scenes/play.js";
import { gameScene } from "./scenes/game.js";
import { onlineScene } from "./scenes/online.js";
import { trainerScene } from "./scenes/trainer.js";
import { puzzlesScene } from "./scenes/puzzles.js";
import { settingsScene } from "./scenes/settings.js";
import { profileScene } from "./scenes/profile.js";

export async function boot() {
  const canvas = document.getElementById("game");
  init(canvas);
  core.muted = !store.settings.sound;
  register("home", homeScene);
  register("play", playScene);
  register("game", gameScene);
  register("online", onlineScene);
  register("trainer", trainerScene);
  register("puzzles", puzzlesScene);
  register("settings", settingsScene);
  register("profile", profileScene);
  go("home");
}
