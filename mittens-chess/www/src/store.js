// Save local do Mittens Chess.
const KEY = "mittens_chess_v1";
const DEFAULT = {
  nick: "Jogador",
  botLevel: 5,
  timeControl: "10+0",
  settings: { board: "verde", coords: true, legal: true, sound: true, autoQueen: false, flip: false },
  stats: { wins: 0, losses: 0, draws: 0, botWins: 0, puzzles: 0, bestStreak: 0, streak: 0, lastDay: "", games: 0 },
  titles: [],
  solvedPuzzles: [],
};

function clone(o) { return JSON.parse(JSON.stringify(o)); }
export const store = {
  ...clone(DEFAULT),
  load() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
    for (const k of Object.keys(DEFAULT)) {
      if (k === "settings" || k === "stats") this[k] = { ...clone(DEFAULT[k]), ...(d[k] || {}) };
      else if (Array.isArray(DEFAULT[k])) this[k] = Array.isArray(d[k]) ? d[k].slice() : clone(DEFAULT[k]);
      else if (d[k] != null) this[k] = d[k];
    }
    this.checkDaily();
    return this;
  },
  write() { try { localStorage.setItem(KEY, JSON.stringify({ nick: this.nick, botLevel: this.botLevel, timeControl: this.timeControl, settings: this.settings, stats: this.stats, titles: this.titles, solvedPuzzles: this.solvedPuzzles })); } catch (e) {} },
  today() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); },
  checkDaily() {
    const t = this.today();
    if (this.stats.lastDay === t) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yk = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
    this.stats.streak = this.stats.lastDay === yk ? (this.stats.streak || 0) + 1 : 1;
    this.stats.lastDay = t;
    this.stats.bestStreak = Math.max(this.stats.bestStreak || 0, this.stats.streak);
    this.write();
  },
  result(kind) {
    this.stats.games++;
    if (kind === "win") this.stats.wins++;
    else if (kind === "loss") this.stats.losses++;
    else this.stats.draws++;
    if (kind === "win") this.stats.botWins++;
    this.write();
  },
};
store.load();
export default store;
