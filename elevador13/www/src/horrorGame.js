// Cena de jogo: raycast 2.5D, camera com inercia/pitch, PULSO, eventos, esconderijos e missoes.
import { W, H, F } from "./theme.js";
import { rr, txt, button, panel, ui, clamp, lerp, wrap } from "./ui.js";
import { core, sfx, go, setTyper, focusTyper, blurTyper } from "./core.js";
import { THEMES, TAPES, MAPS, BOT_NAMES, BOT_LINES, DIFFS } from "./horrorData.js";
import { store, bumpStat, equippedSkin, skinFx, fxSummary, SKINS } from "./progress.js";
import { initArt, themeTex, themeBg, SPR, getHumanSheet, getFpsSprites, beamCanvas, HF, EF, HUMAN_FW, HUMAN_FH, ENT_FW, ENT_FH, mix, shade } from "./horrorArt.js";
import { NET } from "./horrorNet.js";
import { account } from "./account.js";
import { drawSlider, makeSlider, sliderHit, sliderValue } from "./horrorUi.js";

const COLS = 160, SLICE = W / COLS;
const PITCH_MAX = 15 * Math.PI / 180;
export const BTN = {
  pause: { x: 18, y: 16, w: 56, h: 48 },
  admin: { x: 82, y: 16, w: 92, h: 48 },
  ping: { x: 688, y: 452, w: 150, h: 84 },
  pulse: { x: 688, y: 548, w: 150, h: 78 },
  run: { x: 852, y: 548, w: 150, h: 78 },
  crouch: { x: 852, y: 638, w: 150, h: 66 },
  shout: { x: 1014, y: 638, w: 150, h: 66 },
  flash: { x: 1014, y: 452, w: 230, h: 84 },
  interact: { x: 1014, y: 548, w: 230, h: 78 },
};
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const inAnyBtn = (x, y) => Object.values(BTN).some((r) => inRect(x, y, r));
export const PAUSE_SENS = makeSlider("sens", 440, 302, 400, "SENSIBILIDADE DA CAMERA", 0.40, 2.00, (v) => Number(v).toFixed(2) + "x");
PAUSE_SENS.step = 0.05;
export const PAUSE_FOV = makeSlider("fov", 440, 366, 400, "CAMPO DE VISAO (FOV)", 60, 110, (v) => Math.round(v) + "°");
PAUSE_FOV.step = 1;
const PAUSE_SLIDERS = [PAUSE_SENS, PAUSE_FOV];

const normA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const mulberry = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const tileAt = (g, x, y) => (y < 0 || x < 0 || y >= g.length || x >= g[0].length) ? 1 : g[y][x];
const passable = (g, x, y) => { const t = tileAt(g, x, y); return t === 0 || t === 3; };
function bfs(g, sx, sy) {
  const h = g.length, w = g[0].length;
  const dist = Array.from({ length: h }, () => Array(w).fill(-1));
  const prev = new Map();
  if (!passable(g, sx, sy)) return { dist, prev };
  const q = [[sx, sy]];
  dist[sy][sx] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (dist[ny][nx] !== -1 || !passable(g, nx, ny)) continue;
      dist[ny][nx] = dist[y][x] + 1;
      prev.set(nx + "," + ny, [x, y]);
      q.push([nx, ny]);
    }
  }
  return { dist, prev };
}
function pathTo(b, tx, ty) {
  const key = tx + "," + ty;
  if (!b.prev.has(key) && !(tx === b.sx && ty === b.sy)) return [];
  const out = [];
  let cur = [tx, ty], guard = 0;
  while (cur && guard++ < 500) {
    out.unshift({ x: cur[0] + 0.5, y: cur[1] + 0.5 });
    if (cur[0] === b.sx && cur[1] === b.sy) break;
    cur = b.prev.get(cur[0] + "," + cur[1]);
  }
  return out;
}
function genGrid(seed, floor) {
  const T = THEMES[clamp(floor - 1, 0, 5)];
  const rng = mulberry(seed ^ (floor * 7919));
  const idx = T.maps[Math.floor(rng() * T.maps.length)] ?? 0;
  const rows = MAPS[idx].map((r) => [...r]);
  if (rng() < 0.5) rows.forEach((r) => r.reverse());
  if (rng() < 0.5) rows.reverse();
  return rows.map((r) => r.map((ch) => ch === "#" ? 1 : ch === "E" ? 3 : ch === "D" ? 2 : ch === "H" ? 5 : 0));
}

// ---------------------------- audio sintetizado / posicional ----------------------------
function toneAt(pan, freq, dur, type = "sine", vol = 0.06, when = 0, slide = null) {
  const ac = core.audioCtx;
  if (!ac || core.muted) return;
  try {
    const t0 = ac.currentTime + when;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let out = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); g.connect(p); out = p; }
    o.connect(g); out.connect(ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
function noiseAt(pan, dur = 0.16, vol = 0.06, freq = 420) {
  const ac = core.audioCtx;
  if (!ac || core.muted) return;
  try {
    const n = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 2;
    const g = ac.createGain(); g.gain.value = vol;
    let out = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); g.connect(p); out = p; }
    src.connect(f).connect(g); out.connect(ac.destination); src.start();
  } catch (e) {}
}
function playKnocks(pan) { toneAt(pan, 95, 0.13, "square", 0.08, 0, 60); toneAt(pan, 70, 0.16, "sine", 0.09, 0, 45); noiseAt(pan, 0.1, 0.07, 320); for (let i = 1; i < 3; i++) { toneAt(pan, 92, 0.12, "square", 0.075, i * 0.23, 58); noiseAt(pan, 0.09, 0.06, 300); } }
function playWhisper(pan) { toneAt(pan, 420, 0.7, "sine", 0.025, 0, 210); toneAt(-pan * 0.7, 520, 0.6, "triangle", 0.02, 0.25, 260); noiseAt(pan, 0.8, 0.018, 1200); }
function playCreak(pan) { toneAt(pan, 170, 0.42, "sawtooth", 0.03, 0, 75); noiseAt(pan, 0.25, 0.03, 500); }
function playWaltz() { const notes = [392, 494, 587, 494, 392, 330, 392, 294]; notes.forEach((f, i) => { toneAt(-0.25, f, 0.28, "triangle", 0.035, i * 0.26); toneAt(0.25, f * 0.5, 0.3, "sine", 0.025, i * 0.26); }); }
function playPulse() { toneAt(0, 1100, 0.28, "sawtooth", 0.055, 0, 130); toneAt(0, 620, 0.35, "square", 0.04, 0.02, 180); noiseAt(0, 0.3, 0.06, 2000); }

const isObjNameIn = (theme, name) => theme.obj.names.includes(name);
const isObjItem = (it) => it && (it.type === "part" || it.type === "fuse" || it.type === "lever");
const hbtn = (ctx, label, x, y, w, h, fill, fn, opts = {}) => button(ctx, label, x, y, w, h, { fill, size: opts.size || 18, disabled: opts.disabled, r: 16, onClick: fn });

export const gameScene = {
  enter(p = {}) {
    initArt();
    this.mode = p.mode === "online" ? "online" : "offline";
    this.online = this.mode === "online";
    this.authority = !this.online || !!p.host;
    this.diff = DIFFS[p.diff ?? store.diff] || DIFFS[0];
    this.roster = p.roster || null;
    this.paused = false; this.phase = "play";
    this.runToggle = false; this.crouch = false; this.flash = true;
    this.queueInteract = false; this.reviveTarget = null; this.reviveProg = 0;
    this.stick = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
    this.crouchK = 0;
    this.look = { id: null, lx: 0, ly: 0 };
    this.keys = new Set();
    this.toasts = [];
    this.time = 0; this.bobT = 0; this.bobPhase = 0; this.scareT = 0; this.invulnT = 0;
    this.sendT = 0; this.survT = 0; this.statT = 0;
    this.fovEff = store.fov * Math.PI / 180;
    this.fx = this.computeFx();
    this.crouchK = 0;
    this.adminOpen = false; this.adminTab = "eventos"; this.adminTarget = account.nick || ""; this.adminMsg = ""; this.adminBusy = false;
    this.adminPowers = new Set(); this.adminLog = []; this.adminScale = 1; this.adminPassive = false; this.adminEntityFast = false;
    this.adminBloodT = 0; this.adminFogT = 0; this.adminStormT = 0; this.adminRainT = 0; this.adminDoubleT = 0; this.adminRainTick = 0;
    this.entityClones = [];
    this.extraMode = p.extra || store.extraMode || "normal";
    this.endless = false; this.noExit = false; this.surviveLeft = 0; this.chaosMode = false;
    this.pingOpen = false; this.magnet = false;
    this.pitch = 0; this.pitchTarget = 0; this.camYaw = 0; this.yawVel = 0; this.pitchVel = 0;
    this.pulseHold = false; this.pulseHoldId = null; this.pulseCharge = 0; this.pulseCd = 0; this.pulseFired = false; this.pulseFlash = 0;
    this.lookAccum = 0; this.silhouette = null; this.heartT = 0;
    this.hiding = false; this.hiddenTile = null; this.tapeView = null;
    this.activeSlider = null;
    this.zbuf = new Float32Array(COLS);
    this.eventT = 10; this.ruleT = 8; this.blackoutT = 0; this.musicOn = false; this.musicT = 0; this.silhouetteT = 0; this.revealT = 0; this.revealDir = 0; this.creakT = 0;
    this.startAmbient();
    this.bindKeys();
    this.bindNet();
    this.setupFloor(p.seed ?? ((Math.random() * 1e9) | 0), p.floor || 1, false);
    if (this.extraMode === "andar13") {
      this.endless = true;
      this.setupFloor(p.seed ?? ((Math.random() * 1e9) | 0), 6, false);
      this.toast("ANDAR 13 INFINITO: sem amanhecer. O elevador sobe para o mesmo lugar.");
    } else if (this.extraMode === "sem_saida") {
      this.noExit = true; this.surviveLeft = 180;
      this.toast("SEM SAIDA: sobreviva 3 minutos. O elevador nao abre.");
    } else if (this.extraMode === "abuso") {
      this.chaosMode = true; this.eventT = 2;
      this.toast("ABUSO / CAOS: eventos acelerados e a porteira nao perdoa.");
    }
    this.applyConsumables();
    if (this.online && NET.isHost) this.toast("Voce e o host. Boa cacada... para ele.");
    else if (this.online) this.toast("Online. Siga o grupo e nao fique sozinho.");
    else this.toast("Offline. Os bots vao com voce.");
  },
  applyConsumables() {
    const me = this.me; if (!me) return;
    const used = [];
    if (store.items.shield > 0) { store.items.shield--; this.invulnT = Math.max(this.invulnT || 0, 10); used.push("escudo 10s"); }
    if (store.items.battery > 0 && me.battery < 100) { store.items.battery--; me.battery = 100; used.push("pilha"); }
    if (store.items.pill > 0 && me.sanity < 100) { store.items.pill--; me.sanity = 100; used.push("calmante"); }
    if (store.items.key > 0) { store.items.key--; this.installed = Math.min(this.need, this.installed + 1); used.push("chave (+1 peca)"); }
    if (store.items.magnet > 0) { store.items.magnet--; this.magnet = true; used.push("ima"); }
    if (used.length) { store.write(); this.toast("Itens usados: " + used.join(", ")); }
  },
  computeFx() {
    const p = skinFx("personagem", store.equipped.personagem);
    const l = skinFx("lanterna", store.equipped.lanterna);
    const g = skinFx("luvas", store.equipped.luvas);
    const pick = (k) => (p[k] ?? 1) * (l[k] ?? 1) * (g[k] ?? 1);
    return {
      speed: pick("speed"), battery: pick("battery"), sanity: pick("sanity"), stamina: pick("stamina"),
      revive: pick("revive"), pulseCost: Math.max(10, Math.round(30 * pick("pulseCost"))),
      pulseTime: Math.max(0.55, 1 * (p.pulseTime ?? 1) * (l.pulseTime ?? 1) * (g.pulseTime ?? 1)),
      catch: pick("catch"), stun: (p.stun || 0) + (l.stun || 0) + (g.stun || 0),
      blackout: !!(p.blackout || l.blackout || g.blackout),
    };
  },
  leave() {
    this.stopAmbient(); this.unbindKeys();
    if (NET.onState === this._netHandler) NET.onState = null;
    if (NET.onStart === this._netStart) NET.onStart = null;
    this.audioRamp && clearInterval(this.audioRamp);
  },
  startAmbient() {
    const ac = core.audioCtx;
    if (!ac || this.amb) return;
    try {
      const g = ac.createGain(); g.gain.value = 0.015; g.connect(ac.destination);
      const o1 = ac.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 46; o1.connect(g); o1.start();
      const o2 = ac.createOscillator(); o2.type = "sine"; o2.frequency.value = 92;
      const g2 = ac.createGain(); g2.gain.value = 0.35; o2.connect(g2).connect(g); o2.start();
      const o3 = ac.createOscillator(); o3.type = "sine"; o3.frequency.value = 0.13;
      const g3 = ac.createGain(); g3.gain.value = 30; o3.connect(g3).connect(o1.frequency); o3.start();
      this.amb = { o1, o2, o3, g };
    } catch (e) {}
  },
  stopAmbient() { if (!this.amb) return; try { this.amb.o1.stop(); this.amb.o2.stop(); this.amb.o3.stop(); this.amb.g.disconnect(); } catch (e) {} this.amb = null; },
  bindKeys() {
    if (typeof document === "undefined" || !document.addEventListener) return;
    this._kd = (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === "KeyF") this.toggleFlash();
      if (e.code === "KeyE") this.queueInteract = true;
      if (e.code === "KeyQ" && this.phase === "play" && !this.paused) this.beginPulseHold("key");
      if (e.code === "Escape") { if (this.adminOpen) this.closeAdmin(); else if (this.tapeView) this.tapeView = null; else if (this.phase === "play") this.paused = !this.paused; }
    };
    this._ku = (e) => {
      this.keys.delete(e.code);
      if (e.code === "KeyQ" && this.pulseHoldId === "key") { this.pulseHold = false; this.pulseHoldId = null; if (!this.pulseFired) this.pulseCharge = 0; }
    };
    document.addEventListener("keydown", this._kd);
    document.addEventListener("keyup", this._ku);
  },
  unbindKeys() {
    if (this._kd && typeof document !== "undefined" && document.removeEventListener) { document.removeEventListener("keydown", this._kd); document.removeEventListener("keyup", this._ku); }
  },
  toggleFlash() { const me = this.me; if (!me) return; if (me.battery <= 0) { this.toast("Lanterna sem bateria."); return; } this.flash = !this.flash; sfx.click(); },
  toast(s) { this.toasts.push({ text: s, t: 4.6 }); if (this.toasts.length > 5) this.toasts.shift(); },
  sfxElevatorOn() { sfx.ding(); this.toast("O elevador acordou. Entrem e saiam."); },
  solid(x, y) { const t = tileAt(this.grid, Math.floor(x), Math.floor(y)); return t !== 0 && t !== 3; },
  moveActor(a, vx, vy, dt) {
    const r = 0.22;
    const nx = a.x + vx * dt;
    if (!(this.solid(nx + (vx > 0 ? r : -r), a.y - r) || this.solid(nx + (vx > 0 ? r : -r), a.y + r))) a.x = nx;
    const ny = a.y + vy * dt;
    if (!(this.solid(a.x - r, ny + (vy > 0 ? r : -r)) || this.solid(a.x + r, ny + (vy > 0 ? r : -r)))) a.y = ny;
  },
  makePlayer(id, name, colorIdx, opts = {}) {
    return {
      id, name, colorIdx, x: 0, y: 0, a: -Math.PI / 2, tx: 0, ty: 0, ta: -Math.PI / 2,
      down: false, hidden: false, carrying: [], isBot: !!opts.bot, isLocal: !!opts.local, flash: true, sprinting: false,
      sanity: 100, battery: 100, stamina: 100, path: [], repathT: Math.random() * 0.4,
      speedFac: 0.92 + Math.random() * 0.14, animT: Math.random() * 2, moving: false, riseT: 0, fearT: 0, targetItemId: null,
      reviveTargetId: null, reviveProg: 0, reviveCd: 0,
    };
  },
  setupFloor(seed, floorNum, keep) {
    this.seed = seed;
    this.floor = clamp(floorNum, 1, 6);
    if (this.floor >= 6 && !(store.stats.floor13 > 0)) bumpStat("floor13", 1);
    this.ti = this.floor - 1;
    this.theme = THEMES[this.ti];
    const rng = mulberry(seed ^ (this.floor * 7919));
    this.grid = genGrid(seed, this.floor);
    const elev = [];
    for (let y = 0; y < this.grid.length; y++) for (let x = 0; x < this.grid[0].length; x++) if (this.grid[y][x] === 3) elev.push({ x, y });
    const sumX = elev.reduce((s, e) => s + e.x + 0.5, 0), sumY = elev.reduce((s, e) => s + e.y + 0.5, 0);
    this.elevator = { x: sumX / Math.max(1, elev.length), y: sumY / Math.max(1, elev.length), tiles: elev };
    // spawn: piso livre mais perto do centro, adjacente ao elevador
    const cx = this.grid[0].length / 2, cy = this.grid.length / 2;
    let spawn = null, bd = 1e9;
    for (let y = 0; y < this.grid.length; y++) for (let x = 0; x < this.grid[0].length; x++) {
      if (this.grid[y][x] !== 0) continue;
      if (!elev.some((e) => Math.abs(e.x - x) + Math.abs(e.y - y) <= 2)) continue;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d < bd) { bd = d; spawn = { x: x + 0.5, y: y + 0.5 }; }
    }
    if (!spawn) {
      for (const e of elev) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (passable(this.grid, e.x + dx, e.y + dy)) { spawn = { x: e.x + dx + 0.5, y: e.y + dy + 0.5 }; break; }
    }
    if (!spawn) spawn = { x: this.elevator.x, y: this.elevator.y };
    this.spawn = spawn;
    const { dist } = bfs(this.grid, Math.floor(spawn.x), Math.floor(spawn.y));
    const spots = [];
    const elevSet = new Set(elev.map((e) => e.x + "," + e.y));
    for (let y = 0; y < this.grid.length; y++) for (let x = 0; x < this.grid[0].length; x++) {
      if (!passable(this.grid, x, y) || elevSet.has(x + "," + y)) continue;
      if (dist[y][x] > 1) spots.push({ x: x + 0.5, y: y + 0.5, d: dist[y][x] });
    }
    spots.sort((a, b) => b.d - a.d);
    if (!spots.length) spots.push({ x: spawn.x, y: spawn.y, d: 0 });
    this.spots = spots;
    const maxD = spots[0].d;
    const avoid = [{ x: this.elevator.x, y: this.elevator.y }];
    const placeSpread = (n, minD, spacing) => {
      const picks = [];
      for (let i = 0; i < n; i++) {
        let best = null, bs = -1e9;
        for (const s of spots) {
          if (s.d < minD) continue;
          if (avoid.some((u) => Math.hypot(u.x - s.x, u.y - s.y) < spacing)) continue;
          const md = picks.length ? Math.min(...picks.map((u) => Math.hypot(u.x - s.x, u.y - s.y))) : s.d;
          const score = s.d * 0.5 + Math.min(md, 9) * 1.3 + rng() * 2.4;
          if (score > bs) { bs = score; best = s; }
        }
        if (best) { picks.push(best); avoid.push(best); }
      }
      return picks;
    };
    const T = this.theme;
    this.need = T.obj.count;
    this.objNames = T.obj.names;
    this.installed = 0;
    this.items = [];
    const objType = T.obj.type === "levers" ? "lever" : (T.obj.kind === "fuse" ? "fuse" : "part");
    const objSpots = placeSpread(this.need, Math.max(4, maxD * 0.42), 2.3);
    objSpots.forEach((s, i) => this.items.push({ id: "obj" + i, slot: i, type: objType, kind: T.obj.kind, objective: true, name: T.obj.names[i], x: s.x, y: s.y, taken: false }));
    for (const s of placeSpread(4, 2, 1.1)) this.items.push({ id: "bat" + this.items.length, type: "battery", kind: "battery", name: "Pilha", x: s.x, y: s.y, taken: false });
    for (const s of placeSpread(2, 3, 1.2)) this.items.push({ id: "pill" + this.items.length, type: "pill", kind: "pill", name: "Calmante", x: s.x, y: s.y, taken: false });
    const tape = TAPES[this.ti];
    if (tape && !store.tapes.includes(tape.id)) {
      const ts = placeSpread(1, Math.max(4, maxD * 0.35), 1.8)[0];
      if (ts) this.items.push({ id: "tape", type: "tape", kind: "tape", name: "Fita VHS", tapeId: tape.id, x: ts.x, y: ts.y, taken: false });
    }
    const far = spots[0];
    this.farSpawn = { x: far.x, y: far.y };
    this.farSpots = spots.slice(0, 10).map((s) => ({ x: s.x, y: s.y }));
    this.entity = {
      x: far.x, y: far.y, tx: far.x, ty: far.y, path: [], repathT: 0, targetId: null, catchCd: 0,
      stunT: 0, immuneT: 0, comboWindow: 0, hiddenT: 0, attackT: 0, animT: 0, moving: false, pendingTeleport: false, a: 0,
    };
    this.takenIds = new Set();
    this.entityClones = [];

    // jogadores
    const prevLocal = this.players && this.players.find((p) => p.isLocal);
    const roster = this.online ? (this.roster || NET.roster || []) : null;
    this.players = [];
    const local = this.makePlayer(this.online ? NET.myId : "local", store.name || "Tecnico", 0, { local: true });
    if (prevLocal && keep) { local.sanity = Math.min(100, (prevLocal.sanity ?? 100) + 12); local.battery = Math.min(100, (prevLocal.battery ?? 100) + 25); }
    this.players.push(local); this.me = local;
    if (this.online) {
      for (const r of (roster || [])) {
        if (r.id === NET.myId) continue;
        this.players.push(this.makePlayer(r.id, r.name || "Jogador", this.players.length % 4, {}));
      }
      if (this.authority) {
        while (this.players.length < 4) {
          const i = this.players.length - 1;
          const bm = BOT_NAMES[i] || BOT_NAMES[0];
          this.players.push(this.makePlayer("bot" + (i + 1), bm[0], i + 1, { bot: true }));
        }
      }
    } else {
      BOT_NAMES.forEach(([n], i) => this.players.push(this.makePlayer("bot" + (i + 1), n, i + 1, { bot: true })));
    }
    const faceA = Math.atan2(this.grid.length / 2 - spawn.y, this.grid[0].length / 2 - spawn.x);
    const offs = [[0, 0], [-0.32, 0.2], [0.32, 0.2], [0, -0.34]];
    this.players.forEach((p, i) => {
      const o = offs[i % offs.length];
      let px = spawn.x + o[0], py = spawn.y + o[1];
      if (this.solid(px, py)) { px = spawn.x; py = spawn.y; }
      p.x = p.tx = px; p.y = p.ty = py; p.a = p.ta = faceA;
      p.carrying = []; p.down = false; p.hidden = false; p.riseT = 0; p.fearT = 0; p.reviveTargetId = null; p.reviveProg = 0; p.reviveCd = 0; p.flash = true; p.path = []; p.targetItemId = null; p.moving = false;
    });
    this.phase = "play"; this.paused = false; this.crouch = false; this.reviveTarget = null; this.reviveProg = 0;
    this.hiding = false; this.hiddenTile = null; this.tapeView = null;
    this.camYaw = this.me.a; this.pitch = this.pitchTarget = 0; this.yawVel = 0; this.pitchVel = 0;
    this.lookAccum = 0; this.stick = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 }; this.look = { id: null, lx: 0, ly: 0 }; this.activeSlider = null; this.queueInteract = false;
    this.pulseHold = false; this.pulseHoldId = null; this.pulseCharge = 0; this.pulseFired = false; this.pulseCd = 0; this.pulseFlash = 0; this.heartT = 0;
    this.eventT = 10 + rng() * 7; this.ruleT = 8 + rng() * 5; this.blackoutT = 0; this.musicOn = false; this.musicT = 0; this.silhouetteT = 0; this.revealT = 0; this.creakT = 0;
    store.best = Math.max(store.best || 0, this.floor); store.write();
    this.toast("Andar " + this.floor + "/6 — " + T.name);
    this.toast(T.sub + ". " + T.ruleDesc);
    sfx.door();
  },
  floorClearedStats() {
    bumpStat("floorsCleared", 1);
    if (this.players.every((p) => !p.down)) bumpStat("groupEscapes", 1);
  },
  nextFloor() {
    if (this.online && !this.authority) { NET.sendTo("host", { t: "act", kind: "exit" }); return; }
    if (this.endless) {
      this.floorClearedStats();
      const nseed = (Math.random() * 1e9) | 0;
      if (this.online && this.authority) NET.sendAll({ t: "floor", seed: nseed, floor: 6 });
      this.setupFloor(nseed, 6, true);
      this.toast("O 13 se repete. Ninguem sai do andar 13.");
      return;
    }
    if (this.noExit) { this.toast("Sem saida: sobreviva."); return; }
    if (this.floor >= 6) { this.floorClearedStats(); this.winGame(); return; }
    this.floorClearedStats();
    const nf = this.floor + 1;
    const seed = (Math.random() * 1e9) | 0;
    if (this.online && this.authority) { NET.sendAll({ t: "floor", seed, floor: nf }); this.setupFloor(seed, nf, true); }
    else this.setupFloor(seed, nf, true);
  },
  winGame() {
    if (this.phase === "won") return;
    this.phase = "won"; this.paused = false;
    store.wins = (store.wins || 0) + 1; store.best = Math.max(store.best || 0, 6);
    if (this.adminDoubleT > 0) { store.coupons += 300; this.toast("Admin: cupons em dobro (+300)."); }
    store.write();
    bumpStat("dawns", 1); bumpStat("floor13", 1);
    sfx.ok();
    if (this.online && this.authority) NET.sendAll({ t: "event", kind: "won" });
  },
  dieRewind() {
    if (this.phase === "dead") return;
    this.phase = "dead"; sfx.error(); sfx.rewind();
  },
  rewind() {
    const nf = this.floor;
    this.phase = "play";
    if (this.online && !this.authority) { NET.sendTo("host", { t: "act", kind: "rewind" }); this.me.sanity = 60; this.me.battery = Math.max(35, this.me.battery); return; }
    const seed = (Math.random() * 1e9) | 0;
    if (this.online && this.authority) NET.sendAll({ t: "floor", seed, floor: nf });
    this.setupFloor(seed, nf, false);
    if (this.me) { this.me.sanity = 72; this.me.battery = Math.max(35, this.me.battery); }
    sfx.rewind();
  },
  bindNet() {
    if (!this.online) return;
    this._netHandler = (d) => {
      if (!d) return;
      if (d.t === "admin") { if (this.authority && account.isAdmin()) this.adminApply(d.cmd, d.arg, "remoto"); return; }
      if (d.t === "event") { this.onGameEvent(d); return; }
      if (d.t === "floor") {
        const prev = this.floor;
        this.setupFloor(d.seed, d.floor, true);
        if (d.floor > prev && prev < 6) this.floorClearedStats();
        this.toast("O andar mudou. Ninguem lembra de ter subido.");
        return;
      }
      if (d.t === "state") {
        this.installed = d.installed ?? this.installed;
        if (d.taken) { const set = new Set(d.taken); for (const it of this.items) it.taken = set.has(it.id); }
        if (d.entity && this.entity) {
          this.entity.tx = d.entity.x; this.entity.ty = d.entity.y;
          if (!this.entity._synced) { this.entity.x = d.entity.x; this.entity.y = d.entity.y; this.entity._synced = true; }
          this.entity.stunT = d.entity.stunT || 0; this.entity.immuneT = d.entity.immuneT || 0;
          this.entity.comboWindow = d.entity.comboWindow || 0; this.entity.hiddenT = d.entity.hiddenT || 0;
          this.entity.attackT = d.entity.attackT || 0; this.entity.targetId = d.entity.targetId || null;
          this.entity.deadT = d.entity.deadT || 0;
        }
        if (d.blackout != null) this.blackoutT = d.blackout;
        for (const sp of (d.players || [])) {
          let p = this.players.find((q) => q.id === sp.id);
          if (!p && sp.id !== NET.myId) {
            p = this.makePlayer(sp.id, sp.name || "Jogador", sp.colorIdx || 1, { bot: !!sp.bot });
            p.x = p.tx = sp.x; p.y = p.ty = sp.y; p.a = p.ta = sp.a || 0; this.players.push(p);
          }
          if (p && !p.isLocal) {
            p.tx = sp.x; p.ty = sp.y; p.ta = sp.a; p.down = !!sp.down; p.hidden = !!sp.hidden;
            p.carrying = sp.carrying || []; p.name = sp.name || p.name; p.colorIdx = sp.colorIdx || p.colorIdx;
            if (sp.flash != null) p.flash = !!sp.flash;
            p.reviveTargetId = sp.reviveTargetId || null; p.reviveProg = sp.reviveProg || 0;
            if (p.down) p._wasDown = true;
            else if (p._wasDown) { p._wasDown = false; p.riseT = sp.riseT || 1.1; }
          }
        }
        return;
      }
      if (!this.authority) return;
      const from = d.from, gp = this.players.find((p) => p.id === from);
      if (d.t === "pos" && gp && from !== NET.myId) {
        gp.tx = d.x; gp.ty = d.y; gp.ta = d.a; gp.carrying = d.carrying || gp.carrying; gp.hidden = !!d.hidden; gp.sprinting = !!d.sprinting; gp.flash = d.flash !== false;
        if (this.theme.rule === "creak" && d.sprinting && !gp.hidden && this.entity && this.entity.stunT <= 0 && !this.entity.hiddenT) this.entity.targetId = gp.id;
      }
      if (d.t === "act") this.hostAct(from, d);
    };
    NET.onState = this._netHandler;
    this._netStart = () => {};
  },
  hostAct(fromId, d) {
    const p = this.players.find((q) => q.id === fromId);
    if (!p) return;
    if (d.kind === "take") {
      const it = this.items.find((i) => i.id === d.itemId);
      if (!it || it.taken || Math.hypot(it.x - p.x, it.y - p.y) > 2.6) return;
      it.taken = true; this.takenIds.add(it.id);
      if (it.objective) {
        if (it.type === "lever") { this.installed = Math.min(this.need, this.installed + 1); if (this.installed >= this.need) this.sfxElevatorOn(); }
        else p.carrying.push(it.name);
      }
    } else if (d.kind === "install") {
      if (Math.hypot(this.elevator.x - p.x, this.elevator.y - p.y) > 2.5) return;
      const n = p.carrying.filter((c) => this.objNames.includes(c)).length;
      if (n > 0) {
        p.carrying = p.carrying.filter((c) => !this.objNames.includes(c));
        this.installed = Math.min(this.need, this.installed + n);
        if (this.installed >= this.need) this.sfxElevatorOn();
      }
    } else if (d.kind === "exit") {
      if (this.installed >= this.need && Math.hypot(this.elevator.x - p.x, this.elevator.y - p.y) < 2.5) this.nextFloor();
    } else if (d.kind === "ping") {
      NET.sendAll({ t: "event", kind: "ping", name: p.name, label: String(d.label || "?").slice(0, 16) });
      this.toast(p.name + " marcou: " + d.label);
    } else if (d.kind === "revive") {
      const t = this.players.find((q) => q.id === d.targetId);
      if (t && t.down && Math.hypot(t.x - p.x, t.y - p.y) < 2.5) { t.down = false; t.riseT = 1.1; }
    } else if (d.kind === "shout") {
      if (this.entity) { this.entity.targetId = fromId; this.entity.repathT = 0; }
    } else if (d.kind === "pulse") {
      this.applyPulseEntity(fromId, d.bonus || 0);
    } else if (d.kind === "rewind") {
      const seed = (Math.random() * 1e9) | 0;
      NET.sendAll({ t: "floor", seed, floor: this.floor });
      this.setupFloor(seed, this.floor, false);
    }
  },
  sendPos() {
    this.me.sprinting = !!this.me.sprinting;
    const obj = { t: "pos", x: this.me.x, y: this.me.y, a: this.me.a, carrying: this.me.carrying.slice(), hidden: !!this.me.hidden, sprinting: !!this.me.sprinting, flash: this.flash !== false, riseT: this.me.riseT || 0 };
    if (this.authority) NET.sendAll(obj); else NET.sendTo("host", obj);
  },
  broadcastState() {
    if (!this.online || !this.authority) return;
    NET.sendAll({
      t: "state",
      players: this.players.filter((p) => p.id !== NET.myId).map((p) => ({ id: p.id, name: p.name, colorIdx: p.colorIdx, bot: p.isBot, x: p.x, y: p.y, a: p.a, down: p.down, hidden: p.hidden, carrying: p.carrying, flash: p.flash !== false, riseT: p.riseT || 0, reviveTargetId: p.reviveTargetId || null, reviveProg: p.reviveProg || 0 })),
      entity: { x: this.entity.x, y: this.entity.y, stunT: this.entity.stunT, immuneT: this.entity.immuneT, comboWindow: this.entity.comboWindow, hiddenT: this.entity.hiddenT, attackT: this.entity.attackT, targetId: this.entity.targetId, deadT: this.entity.deadT || 0 },
      taken: this.items.filter((i) => i.taken).map((i) => i.id),
      installed: this.installed,
      blackout: this.blackoutT,
    });
  },
  // -------- PULSO (segurar 1s, custa 30% de bateria) --------
  pulseBlockReason() {
    const e = this.entity;
    if (!e) return "";
    if (e.stunT > 0 && e.comboWindow > 0) return "";
    if (e.stunT > 0) return "Ele ja esta congelado. O combo fechou.";
    if (e.immuneT > 0) return "Ele esta imune ao PULSO agora.";
    return "";
  },
  canPulseNow() {
    const me = this.me, e = this.entity;
    return !!me && !me.down && !this.hiding && me.battery >= (this.fx ? this.fx.pulseCost : 30) && !this.pulseBlockReason();
  },
  beginPulseHold(id) {
    if (this.phase !== "play" || this.paused || this.tapeView || this.hiding) return;
    const me = this.me; if (!me || me.down) return;
    if (this.pulseHold || this.pulseHoldId !== null) return;
    const why = this.pulseBlockReason();
    if (why) { this.toast(why); return; }
    const cost = this.fx ? this.fx.pulseCost : 30;
    if (me.battery < cost) { this.toast("Bateria insuficiente para o PULSO (precisa " + cost + "%)."); return; }
    this.pulseHold = true; this.pulseHoldId = id; this.pulseCharge = 0; this.pulseFired = false;
  },
  firePulse() {
    this.pulseHold = false; this.pulseFired = true; this.pulseHoldId = null; this.pulseCharge = 0;
    const me = this.me, e = this.entity;
    if (!me || !e) return;
    const why = this.pulseBlockReason();
    if (why) { this.toast(why); return; }
    const cost = this.fx ? this.fx.pulseCost : 30;
    if (me.battery < cost) { this.toast("Bateria insuficiente."); return; }
    me.battery = Math.max(0, me.battery - cost);
    this.pulseFlash = 1; playPulse();
    const bonus = this.fx ? this.fx.stun : (equippedSkin("lanterna").stun || 0);
    if (this.online && !this.authority) {
      const combo = e.comboWindow > 0;
      const dur = (combo ? 6 : 4) + bonus;
      e.stunT = dur; e.immuneT = dur + 10; e.comboWindow = combo ? 0 : 2; e.path = []; e.attackT = 0;
      NET.sendTo("host", { t: "act", kind: "pulse", bonus });
      this.pulseResultToast(dur, combo);
    } else {
      const combo = e.comboWindow > 0;
      const dur = this.applyPulseEntity(me.id, bonus);
      this.pulseResultToast(dur, combo);
    }
    bumpStat("stuns", 1);
  },
  pulseResultToast(dur, combo) {
    if (dur) { this.toast("PULSO! " + (combo ? "Dois pulsos: " : "") + "ela congela por " + dur + "s."); sfx.ding(); }
    else this.toast("Ele resistiu ao pulso.");
  },
  applyPulseEntity(fromId, bonus = 0) {
    const e = this.entity; if (!e) return 0;
    if (e.stunT > 0) { if (e.comboWindow <= 0) return 0; }
    else if (e.immuneT > 0) return 0;
    const combo = e.comboWindow > 0;
    const dur = (combo ? 6 : 4) + (bonus || 0);
    e.stunT = dur; e.immuneT = dur + 10; e.comboWindow = combo ? 0 : 2;
    e.path = []; e.attackT = 0; e.targetId = null; e.repathT = 0;
    return dur;
  },
  setSlider(s, x) {
    const v = sliderValue(s, x);
    if (s.key === "sens") store.sens = clamp(v, 0.4, 2.0);
    else store.fov = clamp(Math.round(v), 60, 110);
    store.write();
  },
  panOf(x, y) {
    const me = this.me; if (!me) return 0;
    const rel = normA(Math.atan2(y - me.y, x - me.x) - me.a);
    return clamp(rel / (this.fovEff / 2), -1, 1);
  },
  nearestPlayerTo(x, y, excludeDown = true) {
    let best = null, bd = 1e9;
    for (const p of this.players) {
      if (excludeDown && p.down) continue;
      if (p.hidden) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  },
  findNearestWardrobe() {
    const me = this.me;
    const tx = Math.floor(me.x), ty = Math.floor(me.y);
    let best = null, bd = 1.75;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = tx + dx, y = ty + dy;
      if (tileAt(this.grid, x, y) !== 5) continue;
      const d = Math.hypot(x + 0.5 - me.x, y + 0.5 - me.y);
      if (d < bd) { bd = d; best = { x: x + 0.5, y: y + 0.5 }; }
    }
    return best;
  },
  findInteract() {
    const me = this.me; if (!me || me.down) return null;
    if (me.hidden) return { kind: "unhide", label: "SAIR DO ARMARIO" };
    // elevador tem prioridade quando da para sair/instalar
    const de = Math.hypot(this.elevator.x - me.x, this.elevator.y - me.y);
    if (de < 2.2) {
      if (this.installed >= this.need) return { kind: "exit", label: this.noExit ? "SOBREVIVER (SEM SAIDA)" : this.endless ? "SUBIR DE NOVO" : this.floor >= 6 ? "SAIR PARA O AMANHECER" : "ENTRAR NO ELEVADOR" };
      if (me.carrying.some((c) => this.objNames.includes(c))) return { kind: "install", label: "INSTALAR " + this.theme.obj.label };
    }
    let best = null, bd = 1.6;
    for (const it of this.items) {
      if (it.taken) continue;
      const d = Math.hypot(it.x - me.x, it.y - me.y);
      if (d < bd) {
        bd = d;
        const pick = this.theme.obj.pickup || "PEGAR";
        const label = it.type === "part" || it.type === "fuse" || it.type === "lever" ? pick + " " + it.name.toUpperCase() : it.type === "battery" ? "PEGAR PILHA" : it.type === "pill" ? "PEGAR CALMANTE" : "PEGAR FITA VHS";
        best = { kind: "item", obj: it, label, d };
      }
    }
    for (const p of this.players) {
      if (p === me || !p.down) continue;
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      if (d < bd) { bd = d; best = { kind: "revive", obj: p, label: "REVIVER " + p.name.toUpperCase(), d }; }
    }
    const w = this.findNearestWardrobe();
    if (w) {
      const wd = Math.hypot(w.x - me.x, w.y - me.y);
      if (!best || wd < best.d) best = { kind: "hide", label: "ESCONDER NO ARMARIO", d: wd };
    }
    return best;
  },
  applyItem(it) {
    if (it.type === "tape") {
      if (!store.tapes.includes(it.tapeId)) { store.tapes.push(it.tapeId); store.write(); bumpStat("tapes", 1); }
      this.tapeView = TAPES.find((t) => t.id === it.tapeId) || null;
      sfx.ding();
      return;
    }
    if (it.objective) {
      this.me.carrying.push(it.name);
      bumpStat("partsTaken", 1);
      this.toast("Pegou: " + it.name + ". Leve ao elevador.");
      sfx.snap();
    } else if (it.type === "battery") { this.me.battery = 100; this.toast("Pilhas novas. Lanterna 100%."); sfx.coin(); }
    else { this.me.sanity = Math.min(100, this.me.sanity + 35); this.toast("Calmante. A cabeca clareia."); sfx.ding(); }
  },
  doInteract() {
    const me = this.me; if (!me || me.down) return;
    const f = this.findInteract();
    if (!f) return;
    if (f.kind === "item") {
      const it = f.obj;
      if (this.online && !this.authority) { NET.sendTo("host", { t: "act", kind: "take", itemId: it.id }); it.taken = true; this.applyItem(it); }
      else { it.taken = true; this.takenIds.add(it.id); this.applyItem(it); }
    } else if (f.kind === "install") {
      const n = me.carrying.filter((c) => this.objNames.includes(c)).length;
      if (n <= 0) return;
      if (this.online && !this.authority) {
        NET.sendTo("host", { t: "act", kind: "install" });
        me.carrying = me.carrying.filter((c) => !this.objNames.includes(c));
        this.installed = Math.min(this.need, this.installed + n);
      } else {
        me.carrying = me.carrying.filter((c) => !this.objNames.includes(c));
        this.installed = Math.min(this.need, this.installed + n);
        if (this.installed >= this.need) { sfx.ding(); this.toast("O elevador acordou. Entrem e saiam."); }
      }
      bumpStat("partsInstalled", n);
      this.toast(this.theme.obj.label + " instaladas: " + this.installed + "/" + this.need);
      sfx.snap();
    } else if (f.kind === "exit") {
      if (this.noExit) { this.toast("O elevador nao abre. Aguente ate o fim."); sfx.error(); return; }
      if (this.online && !this.authority) NET.sendTo("host", { t: "act", kind: "exit" });
      else this.nextFloor();
    } else if (f.kind === "revive") {
      this.reviveTarget = f.obj; this.reviveProg = 0;
    } else if (f.kind === "hide") {
      me.hidden = true; this.hiding = true; this.crouch = true; this.reviveTarget = null;
      this.toast("Voce se escondeu no armario. Respire baixo."); sfx.door();
    } else if (f.kind === "unhide") {
      me.hidden = false; this.hiding = false; this.crouch = false;
      this.toast("Voce saiu do armario."); sfx.door();
    }
  },
  shout() {
    const me = this.me; if (!me || me.hidden) return;
    this.toast("Voce gritou! O eco espalha seu cheiro pelo andar.");
    sfx.error();
    if (this.online && !this.authority) NET.sendTo("host", { t: "act", kind: "shout" });
    else if (this.entity) { this.entity.targetId = me.id; this.entity.repathT = 0; }
    me.sanity = Math.max(0, me.sanity - 3);
  },
  catchPlayer(p) {
    const e = this.entity;
    e.catchCd = 5; e.attackT = 0.8;
    e.x = this.farSpawn.x; e.y = this.farSpawn.y; e.tx = e.x; e.ty = e.y; e.path = []; e.targetId = null; e.repathT = 0;
    if (p.isLocal) {
      this.scareT = 1.3; this.invulnT = 4;
      p.sanity = Math.max(0, p.sanity - 32);
      this.toast("ELE TE PEGOU. A mente racha.");
      sfx.error();
      if (p.sanity <= 0) this.dieRewind();
    } else {
      p.down = true; p.moving = false; p.carrying = p.carrying || [];
      this.toast(p.name + " caiu! Va reviver.");
      sfx.error();
    }
  },
  onGameEvent(d) {
    if (d.kind === "ping") { this.toast((d.name || "Alguem") + " marcou: " + (d.label || "?")); sfx.ding(); return; }
    if (d.kind === "won" && this.phase !== "won") {
      this.phase = "won"; this.paused = false;
      store.wins = (store.wins || 0) + 1; store.best = Math.max(store.best || 0, 6); store.write();
      bumpStat("dawns", 1); bumpStat("floor13", 1); sfx.ok();
    }
  },
  restartRun() {
    if (this.online && !this.authority) { this.toast("Espera o host reiniciar a partida."); return; }
    this.phase = "play"; this.paused = false; this.tapeView = null;
    const seed = (Math.random() * 1e9) | 0;
    if (this.online && this.authority) NET.sendAll({ t: "floor", seed, floor: 1 });
    this.setupFloor(seed, 1, false);
  },
  // -------- eventos aleatorios + regras do andar --------
  triggerEvent() {
    const me = this.me, rng = Math.random();
    const list = ["knocks", "whisper", "silhouette", "creak", "blackout"];
    if ((this.online ? this.authority : true) && this.entity && this.entity.stunT <= 0 && this.entity.hiddenT <= 0 && this.installed < this.need) list.push("vanish");
    const pick = list[(rng * list.length) | 0];
    if (pick === "knocks") {
      const pan = this.entity ? this.panOf(this.entity.x, this.entity.y) : (Math.random() * 2 - 1);
      playKnocks(pan); this.toast("Tres batidas. " + (pan < -0.25 ? "A esquerda." : pan > 0.25 ? "A direita." : "Bem na sua frente."));
    } else if (pick === "whisper") {
      const pan = Math.random() * 2 - 1; playWhisper(pan); this.toast("Sussurros: \"...quarto 13...\"");
      if (me) me.sanity = Math.max(1, me.sanity - 2);
    } else if (pick === "silhouette" && me) {
      const a = me.a + (Math.random() * 0.7 - 0.35);
      const sx = me.x + Math.cos(a) * 3.4, sy = me.y + Math.sin(a) * 3.4;
      if (passable(this.grid, Math.floor(sx), Math.floor(sy))) {
        this.silhouette = { x: sx, y: sy }; this.silhouetteT = 1.25;
        playCreak(Math.random() * 2 - 1); this.toast("Uma silhueta na sua frente... e sumiu.");
      }
    } else if (pick === "creak") {
      playCreak(Math.random() * 2 - 1);
    } else if (pick === "blackout") {
      this.blackoutT = 3.6; noiseAt(0, 0.35, 0.045, 120); this.toast("As luzes piscam e morrem.");
    } else if (pick === "vanish") {
      const e = this.entity; if (e && this.authority || !this.online) { e.hiddenT = 2.2; e.path = []; e.targetId = null; }
      playWhisper(Math.random() * 2 - 1); this.toast("Ele desapareceu no escuro...");
    }
  },
  updateEvents(dt) {
    if (this.chaosMode) this.eventT = Math.min(this.eventT, 3.2);
    this.eventT -= dt; this.ruleT -= dt;
    if (this.blackoutT > 0) this.blackoutT = Math.max(0, this.blackoutT - dt);
    if (this.musicOn) { this.musicT -= dt; if (this.musicT <= 0) { this.musicOn = false; this.toast("A valsa para. O silencio e pior."); } }
    if (this.silhouetteT > 0) this.silhouetteT -= dt;
    if (this.eventT <= 0) { this.eventT = 13 + Math.random() * 12; this.triggerEvent(); }
    if (this.ruleT <= 0) {
      this.ruleT = 9 + Math.random() * 7;
      const r = this.theme.rule;
      if (r === "blackout") { this.blackoutT = 5.5; noiseAt(0, 0.4, 0.05, 120); this.toast("As luzes sumiram..."); }
      else if (r === "fog") { const pan = Math.random() * 2 - 1; playWhisper(pan); this.toast("Alguem sussurra nomes de hospedes."); }
      else if (r === "doors") {
        const pan = this.entity ? this.panOf(this.entity.x, this.entity.y) : Math.random() * 2 - 1;
        playKnocks(pan); this.toast("Portas batem sozinhas: " + (pan < -0.25 ? "a esquerda." : pan > 0.25 ? "a direita." : "bem na sua frente."));
      } else if (r === "creak") {
        if (Math.random() < 0.7) playCreak(Math.random() * 2 - 1);
      } else if (r === "music") {
        this.musicOn = true; this.musicT = 7; playWaltz(); this.toast("A valsa toca. Ele gira mais rapido.");
      } else if (r === "nightmare") {
        if (Math.random() < 0.5) { playWhisper(Math.random() * 2 - 1); } else { this.blackoutT = 3.2; playKnocks(Math.random() * 2 - 1); }
      }
    }
  },
  // -------- bots --------
  updateBots(dt) {
    const e = this.entity;
    for (const b of this.players) {
      if (!b.isBot || b.down) {
        if (b.isBot) { b.moving = false; if (b.reviveTargetId) { b.reviveTargetId = null; b.reviveProg = 0; } }
        continue;
      }
      if (b.reviveCd > 0) b.reviveCd = Math.max(0, b.reviveCd - dt);
      b.repathT -= dt;
      const nearE = Math.hypot(e.x - b.x, e.y - b.y);
      const eThreat = e.stunT <= 0 && e.hiddenT <= 0 && !(e.deadT > 0);
      b.fearT = eThreat && nearE < 4.2 ? 0.3 : 0;
      const eDist = Math.hypot(e.x - b.x, e.y - b.y);
      const safe = !eThreat || eDist > 3.4;
      // canalizando revive: ~2,2s, interrompe se o porteiro chegar ou o alvo sumir
      if (b.reviveTargetId) {
        const mate = this.players.find((q) => q.id === b.reviveTargetId);
        const dM = mate ? Math.hypot(mate.x - b.x, mate.y - b.y) : 99;
        if (!mate || !mate.down || dM > 1.9 || !safe) {
          b.reviveTargetId = null; b.reviveProg = 0; b.reviveCd = 1.2; b.path = [];
        } else {
          b.moving = false; b.a = Math.atan2(mate.y - b.y, mate.x - b.x); b.ta = b.a;
          b.tx = b.x; b.ty = b.y;
          b.reviveProg += dt / 2.2;
          if (b.reviveProg >= 1) {
            mate.down = false; mate.riseT = 1.1;
            b.reviveTargetId = null; b.reviveProg = 0; b.reviveCd = 3;
            this.toast(b.name + " levantou " + mate.name + " (canalizou 2,2s)");
            sfx.ok();
          }
          continue;
        }
      }
      let vx = 0, vy = 0;
      const sp = 2.05 * b.speedFac;
      if (nearE < 3.8 && eThreat) {
        // foge escolhendo a direcao aberta que mais se afasta do porteiro
        let ba = Math.atan2(b.y - e.y, b.x - e.x), bs = -1e9;
        for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8, cx = Math.cos(a), cy = Math.sin(a);
          let reach = 0;
          for (let s = 0.55; s <= 3.3; s += 0.55) {
            if (this.solid(b.x + cx * s, b.y + cy * s)) break;
            reach = s;
          }
          if (reach < 0.4) continue;
          const fx = b.x + cx * reach, fy = b.y + cy * reach;
          const sc = Math.hypot(fx - e.x, fy - e.y) + reach * 0.45 + Math.random() * 0.3;
          if (sc > bs) { bs = sc; ba = a; }
        }
        vx = Math.cos(ba) * 3.15; vy = Math.sin(ba) * 3.15; b.path = []; b.repathT = Math.max(b.repathT, 0.22);
      } else {
        // se ja esta perto de um caido seguro, comeca a canalizar
        if (!b.reviveTargetId && b.reviveCd <= 0 && safe) {
          let mate = null, md = 1.75;
          for (const m of this.players) {
            if (m === b || !m.down) continue;
            const dM = Math.hypot(m.x - b.x, m.y - b.y);
            if (dM < md && !this.players.some((q) => q !== b && !q.down && q.reviveTargetId === m.id)) { md = dM; mate = m; }
          }
          if (mate) {
            b.reviveTargetId = mate.id; b.reviveProg = 0; b.moving = false; b.path = [];
            b.a = Math.atan2(mate.y - b.y, mate.x - b.x); b.ta = b.a; b.tx = b.x; b.ty = b.y;
            b.animT = (b.animT || 0) + dt;
            continue;
          }
        }
        if (b.repathT <= 0) {
          b.repathT = 0.45;
          let target = null;
          const carrying = b.carrying.filter((c) => this.objNames.includes(c)).length;
          if (carrying > 0 || this.installed >= this.need) target = { x: Math.floor(this.elevator.x), y: Math.floor(this.elevator.y) };
          else {
            // tenta reviver um caido se o porteiro nao estiver por perto
            let mate = null, md = 1e9;
            for (const m of this.players) {
              if (m === b || !m.down) continue;
              if (this.players.some((q) => q !== b && !q.down && q.reviveTargetId === m.id)) continue;
              const dM = Math.hypot(m.x - b.x, m.y - b.y);
              const eD = Math.hypot(m.x - e.x, m.y - e.y);
              if (eD > 3.4 && dM < md) { md = dM; mate = m; }
            }
            if (mate && md < 12) target = { x: Math.floor(mate.x), y: Math.floor(mate.y) };
            else {
              let bd = 1e9;
              const myIdx = this.players.indexOf(b) - 1;
              for (const it of this.items) {
                if (!it.objective || it.taken) continue;
                const d = Math.hypot(it.x - b.x, it.y - b.y) + ((it.slot + 3) % 3 !== myIdx ? 2.2 : 0);
                if (d < bd) { bd = d; target = { x: Math.floor(it.x), y: Math.floor(it.y) }; }
              }
            }
          }
          if (target) {
            const B = bfs(this.grid, Math.floor(b.x), Math.floor(b.y));
            B.sx = Math.floor(b.x); B.sy = Math.floor(b.y);
            b.path = pathTo(B, target.x, target.y);
          }
        }
        const pt = b.path && b.path[0];
        if (pt) {
          const dx = pt.x - b.x, dy = pt.y - b.y, d = Math.hypot(dx, dy);
          if (d < 0.25) b.path.shift();
          else {
            // desvia de um colega parado a frente para nao travar em fila
            let ox = 0, oy = 0;
            for (const q of this.players) {
              if (q === b || q.down || q.isLocal) continue;
              const qd = Math.hypot(q.x - b.x, q.y - b.y);
              if (qd > 0.05 && qd < 0.55) { ox += (b.x - q.x) / qd * 0.6; oy += (b.y - q.y) / qd * 0.6; }
            }
            let mx = dx / d + ox, my = dy / d + oy;
            const ml = Math.hypot(mx, my) || 1;
            vx = mx / ml * sp; vy = my / ml * sp; b.a = normA(Math.atan2(vy, vx));
          }
        }
      }
      this.moveActor(b, vx, vy, dt);
      b.tx = b.x; b.ty = b.y; b.ta = b.a; b.moving = Math.hypot(vx, vy) > 0.1;
      for (const it of this.items) {
        if (!it.objective || it.taken) continue;
        if (Math.hypot(it.x - b.x, it.y - b.y) < 0.8) {
          it.taken = true; this.takenIds.add(it.id); b.carrying.push(it.name);
          this.toast(b.name + " pegou " + it.name);
          sfx.snap();
        }
      }
      if (Math.hypot(this.elevator.x - b.x, this.elevator.y - b.y) < 1.7) {
        const n = b.carrying.filter((c) => this.objNames.includes(c)).length;
        if (n > 0) {
          b.carrying = b.carrying.filter((c) => !this.objNames.includes(c));
          this.installed = Math.min(this.need, this.installed + n);
          this.toast(b.name + " instalou " + this.theme.obj.label + " (" + this.installed + "/" + this.need + ")");
          if (this.installed >= this.need) { sfx.ding(); this.toast("O elevador acordou. Entrem e saiam."); }
        }
      }
    }
  },
  // -------- porteiro --------
  updateEntity(dt) {
    const e = this.entity; if (!e) return;
    if (e.deadT > 0) { e.deadT = Math.max(0, e.deadT - dt); e.moving = false; return; }
    if (this.adminPassive) { e.moving = false; e.attackT = Math.max(0, e.attackT - dt); return; }
    e.catchCd = Math.max(0, e.catchCd - dt);
    e.repathT -= dt;
    e.attackT = Math.max(0, e.attackT - dt);
    e.immuneT = Math.max(0, e.immuneT - dt);
    e.comboWindow = Math.max(0, e.comboWindow - dt);
    if (e.stunT > 0) {
      e.stunT = Math.max(0, e.stunT - dt); e.moving = false;
      if (e.stunT <= 0) this.toast("Ele acordou. Ainda imune por 10s.");
      return;
    }
    if (e.hiddenT > 0) {
      e.hiddenT -= dt; e.moving = false;
      if (e.hiddenT <= 0) {
        const alive = this.players.filter((p) => !p.down && !p.hidden);
        const t = alive[(Math.random() * alive.length) | 0] || this.me;
        let best = null, bs = 1e9;
        for (const s of this.spots) {
          const d = Math.hypot(s.x - t.x, s.y - t.y);
          if (d < 2.5 || d > 6.5) continue;
          const sc = Math.abs(d - 4) + Math.random() * 0.6;
          if (sc < bs) { bs = sc; best = s; }
        }
        if (best) { e.x = best.x; e.y = best.y; e.tx = e.x; e.ty = e.y; }
        e.path = []; e.repathT = 0; e.attackT = 0.5;
        playCreak(this.panOf(e.x, e.y));
        this.toast("Ele reapareceu do seu lado.");
      }
      return;
    }
    const invisMe = this.adminPowers && this.adminPowers.has("invis");
    const huntable = (p) => p && !p.down && !p.hidden && !(invisMe && p.isLocal);
    let target = this.players.find((p) => p.id === e.targetId && huntable(p));
    if (!target) target = this.nearestPlayerTo(e.x, e.y);
    if (!huntable(target)) target = this.players.find((p) => huntable(p)) || null;
    if (!target) { e.moving = false; return; }
    e.targetId = target.id;
    const d = Math.hypot(target.x - e.x, target.y - e.y);
    if (e.repathT <= 0) {
      e.repathT = 0.5;
      const B = bfs(this.grid, Math.floor(e.x), Math.floor(e.y));
      B.sx = Math.floor(e.x); B.sy = Math.floor(e.y);
      e.path = pathTo(B, Math.floor(target.x), Math.floor(target.y));
    }
    const pt = e.path && e.path[0];
    let vx = 0, vy = 0;
    let speed = (1.5 + this.floor * 0.14) * this.diff.speed * (d < 6 ? 1.22 : 1);
    if (this.adminEntityFast) speed *= 1.6;
    if (this.adminBloodT > 0) speed *= 1.18;
    if (this.chaosMode) speed *= 1.15;
    if (this.musicOn) speed *= 1.32;
    if (this.theme.rule === "nightmare") speed *= 1.15;
    if (pt) {
      const dx = pt.x - e.x, dy = pt.y - e.y, dd = Math.hypot(dx, dy);
      if (dd < 0.28) e.path.shift();
      else { vx = dx / dd * speed; vy = dy / dd * speed; }
    }
    e.moving = Math.hypot(vx, vy) > 0.1;
    this.moveActor(e, vx, vy, dt);
    e.tx = e.x; e.ty = e.y;
    if (d < 1.6) { e.attackT = Math.max(e.attackT, 0.35); if (d < 1.6 && Math.random() < dt * 0.9) sfx.snap(); }
    if (e.catchCd <= 0) {
      let victim = null, vd = 0.84;
      for (const p of this.players) {
        if (p.down || p.hidden) continue;
        if (p.isLocal && (this.invulnT > 0 || invisMe)) continue;
        const thr = 0.84 * (p.isLocal && this.fx ? this.fx.catch : 1);
        const dd = Math.hypot(p.x - e.x, p.y - e.y);
        if (dd < thr && dd < vd) { vd = dd; victim = p; }
      }
      if (victim) this.catchPlayer(victim);
    }
  },
  // -------- atualizacao --------
  update(dt) {
    this.time += dt;
    for (const t of this.toasts) t.t -= dt;
    this.toasts = this.toasts.filter((t) => t.t > 0);
    if (this.paused) return;
    this.scareT = Math.max(0, this.scareT - dt);
    if (this.phase !== "play") return;
    this.invulnT = Math.max(0, this.invulnT - dt);
    this.pulseFlash = Math.max(0, this.pulseFlash - dt * 2.2);
    this.silhouetteT = Math.max(0, this.silhouetteT - dt);
    const me = this.me; if (!me) return;
    if (this.tapeView) return;
    for (const p of this.players) {
      if (p.riseT > 0) p.riseT = Math.max(0, p.riseT - dt);
      if (p.fearT > 0) p.fearT = Math.max(0, p.fearT - dt);
      p.animT = (p.animT || 0) + dt;
    }
    // camera: yaw com inercia + pitch suave limitado a +-15 graus
    const sens = store.sens || 1;
    if (this.lookAccum) {
      const applied = this.lookAccum * clamp(dt * 24, 0, 1);
      me.a = normA(me.a + applied * 0.0042 * sens);
      this.lookAccum -= applied;
      if (Math.abs(this.lookAccum) < 0.02) this.lookAccum = 0;
    }
    this.pitch += (this.pitchTarget - this.pitch) * clamp(dt * 12, 0, 1);
    this.crouchK += ((this.crouch && !this.hiding ? 1 : 0) - this.crouchK) * clamp(dt * 8, 0, 1);
    // PULSO segurando
    if (this.pulseHold && !this.pulseFired) {
      if (me.battery < (this.fx ? this.fx.pulseCost : 30)) { this.pulseHold = false; this.pulseHoldId = null; this.pulseCharge = 0; }
      else { this.pulseCharge += dt; if (this.pulseCharge >= (this.fx ? this.fx.pulseTime : 1)) this.firePulse(); }
    }
    // entrada: teclado + stick
    let mx = 0, my = 0;
    if (!this.hiding) {
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) my -= 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) my += 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;
      if (this.stick.id !== null) { mx += this.stick.dx; my += this.stick.dy; }
    }
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    me.moving = mag > 0.1 && !me.down && !this.hiding;
    const sprintKey = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const sprinting = !this.hiding && (this.runToggle || sprintKey) && mag > 0.1 && me.stamina > 1 && !this.crouch;
    const fx = this.fx || { speed: 1, stamina: 1, battery: 1, sanity: 1, revive: 1, catch: 1, pulseCost: 30, pulseTime: 1, stun: 0 };
    let speed = (this.crouch ? 1.15 : sprinting ? 3.55 : 2.2) * fx.speed;
    const AP = this.adminPowers || new Set();
    if (AP.has("speed")) speed *= 5;
    if (sprinting) me.stamina = Math.max(0, me.stamina - dt * 26 * fx.stamina);
    else me.stamina = Math.min(100, me.stamina + dt * 15);
    me.sprinting = sprinting;
    const ca = Math.cos(me.a), sa = Math.sin(me.a);
    const wx = (-my * ca - mx * sa) * (mag > 0.05 ? speed : 0);
    const wy = (-my * sa + mx * ca) * (mag > 0.05 ? speed : 0);
    // interagir / reviver
    if (this.queueInteract) { this.queueInteract = false; if (!me.down) this.doInteract(); }
    if (this.reviveTarget) {
      const t = this.reviveTarget;
      const d = t ? Math.hypot(t.x - me.x, t.y - me.y) : 99;
      if (!t || !t.down || d > 1.9 || mag > 0.35 || this.hiding) { this.reviveTarget = null; this.reviveProg = 0; }
      else {
        this.reviveProg += dt / (1.6 * fx.revive);
        if (this.reviveProg >= 1) {
          if (this.online && !this.authority) { NET.sendTo("host", { t: "act", kind: "revive", targetId: t.id }); t.down = false; t.riseT = 1.1; }
          else { t.down = false; t.riseT = 1.1; }
          this.toast(t.name + " voltou!");
          this.reviveTarget = null; this.reviveProg = 0; sfx.ok();
        }
      }
    }
    if (!me.down && !this.hiding) {
      if (AP.has("noclip")) { me.x = clamp(me.x + wx * dt, 0.3, this.grid[0].length - 0.3); me.y = clamp(me.y + wy * dt, 0.3, this.grid.length - 0.3); }
      else this.moveActor(me, wx, wy, dt);
      this.bobT += dt * (mag > 0.1 ? (sprinting ? 11 : 7) : 0);
      if (mag > 0.1) this.bobPhase += dt * (sprinting ? 10 : 6.5);
    } else if (this.hiding) { this.bobPhase = 0; }
    me.tx = me.x; me.ty = me.y; me.ta = me.a;
    const targetFov = (store.fov + (sprinting ? 9 : 0)) * Math.PI / 180;
    this.fovEff += (targetFov - this.fovEff) * clamp(dt * 6, 0, 1);
    // bateria / sanidade
    if (AP.has("infbat")) me.battery = 100;
    else if (this.flash && me.battery > 0) me.battery = Math.max(0, me.battery - dt * 1.15 * fx.battery);
    if (me.battery <= 0) this.flash = false;
    let drain = 0.55 * this.diff.drain * fx.sanity * (1 - this.crouchK * 0.45);
    if (this.flash) drain *= 0.45;
    const ed = this.entity ? Math.hypot(this.entity.x - me.x, this.entity.y - me.y) : 99;
    if (ed < 5 && this.entity.stunT <= 0) drain += (5 - ed) * 0.75;
    if (AP.has("invincible")) { this.invulnT = Math.max(this.invulnT, 1); me.sanity = Math.max(55, me.sanity); }
    if (!this.hiding) me.sanity = Math.max(0, me.sanity - drain * dt);
    if (me.sanity <= 0 && !me.down && this.phase === "play") { this.dieRewind(); return; }
    // batimento posicional
    this.heartT = (this.heartT || 0) - dt;
    if (ed < 8 && this.heartT <= 0) {
      this.heartT = clamp(ed * 0.16, 0.32, 1.2);
      toneAt(this.panOf(this.entity.x, this.entity.y) * 0.6, ed < 3 ? 120 : 85, 0.09, "sine", 0.05);
    }
    // sobrevivencia (missoes)
    this.statT -= dt;
    if (this.statT <= 0) { const add = 5; this.statT = add; bumpStat("survive", add); }
    // poderes do admin
    this.updateAdmin(dt);
    // eventos e regras
    this.updateEvents(dt);
    if (this.noExit && this.phase === "play") {
      this.surviveLeft -= dt;
      if (this.surviveLeft <= 0) { this.floorClearedStats(); this.winGame(); return; }
    }
    // bots e porteiro
    if (!this.online || this.authority) {
      this.updateBots(dt); this.updateEntity(dt);
    } else {
      for (const p of this.players) {
        if (p.isLocal) continue;
        const k = clamp(dt * 8, 0, 1);
        p.moving = Math.hypot(p.tx - p.x, p.ty - p.y) > 0.02;
        p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.a += normA(p.ta - p.a) * k;
      }
      const e = this.entity;
      if (e) {
        const k = clamp(dt * 8, 0, 1);
        e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k;
        e.stunT = Math.max(0, e.stunT - dt); e.immuneT = Math.max(0, e.immuneT - dt);
        e.comboWindow = Math.max(0, e.comboWindow - dt); e.hiddenT = Math.max(0, e.hiddenT - dt);
        e.attackT = Math.max(0, e.attackT - dt);
        e.moving = Math.hypot(e.tx - e.x, e.ty - e.y) > 0.02;
      }
    }
    // rede
    if (this.online) {
      this.sendT -= dt;
      if (this.sendT <= 0) {
        this.sendT = 0.12;
        this.sendPos();
        if (this.authority) this.broadcastState();
      }
    }
  },
  // -------- pings radiais --------
  PING_OPTS: ["ITEM", "PORTEIRO", "REVIVE", "VEM", "CORRE", "CUIDADO"],
  pingPick(x, y) {
    const cx = W / 2, cy = H / 2 - 30, d = Math.hypot(x - cx, y - cy);
    if (d < 40) return;
    const a = Math.atan2(y - cy, x - cx);
    const idx = ((Math.round((a + Math.PI / 2) / (Math.PI / 3)) % 6) + 6) % 6;
    const label = this.PING_OPTS[idx];
    this.toast("PING: " + label);
    if (this.online && this.authority) NET.sendAll({ t: "event", kind: "ping", name: this.me.name, label });
    else if (this.online) NET.sendTo("host", { t: "act", kind: "ping", label });
    sfx.ding();
  },
  drawPing(ctx) {
    ctx.fillStyle = "rgba(5,3,8,.55)"; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2 - 30;
    ctx.strokeStyle = "rgba(232,163,61,.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 150, 0, 7); ctx.stroke();
    this.PING_OPTS.forEach((label, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 3;
      const px = cx + Math.cos(a) * 150, py = cy + Math.sin(a) * 150;
      panel(ctx, px - 58, py - 24, 116, 48, { r: 24, fill: "rgba(24,19,30,.95)", shadow: false, stroke: "rgba(232,163,61,.55)" });
      txt(ctx, label, px, py + 6, 14, "#F7EFE1", { align: "center", weight: 800 });
    });
    txt(ctx, "toque numa direcao para marcar", cx, cy + 8, 14, "rgba(247,239,225,.7)", { align: "center", weight: 700 });
  },
  // -------- controles multi-toque --------
  down(x, y, id) {
    if (this.adminOpen) { const h = ui.pick(x, y); if (h && h.fn) h.fn({}); return; }
    if (this.pingOpen) {
      if (inRect(x, y, BTN.ping)) return;
      this.pingPick(x, y); this.pingOpen = false; return;
    }
    if (this.paused) {
      for (const s of PAUSE_SLIDERS) if (sliderHit(s, x, y)) { this.activeSlider = { id, s }; this.setSlider(s, x); return; }
      return;
    }
    if (this.phase !== "play" || this.tapeView) return;
    if (ui.pick(x, y)) return;
    if (inRect(x, y, BTN.pulse)) { this.beginPulseHold(id); return; }
    if (this.hiding) return;
    if (x < 430 && y > 330 && this.stick.id === null) {
      this.stick.id = id; this.stick.sx = x; this.stick.sy = y; this.stick.dx = 0; this.stick.dy = 0;
      return;
    }
    if (x > 500 && this.look.id === null) { this.look.id = id; this.look.lx = x; this.look.ly = y; }
  },
  move(x, y, id) {
    if (this.adminOpen) return;
    if (this.activeSlider && this.activeSlider.id === id) { this.setSlider(this.activeSlider.s, x); return; }
    if (this.stick.id === id) {
      let dx = (x - this.stick.sx) / 68, dy = (y - this.stick.sy) / 68;
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      this.stick.dx = dx; this.stick.dy = dy;
      return;
    }
    if (this.look.id === id && this.me) {
      const dx = x - this.look.lx, dy = y - this.look.ly;
      this.look.lx = x; this.look.ly = y;
      const sens = store.sens || 1;
      this.lookAccum = clamp(this.lookAccum + dx, -260, 260);
      this.pitchTarget = clamp(this.pitchTarget - dy * 0.0021 * sens, -PITCH_MAX, PITCH_MAX);
    }
  },
  up(x, y, id) {
    if (this.adminOpen) return;
    if (this.activeSlider && this.activeSlider.id === id) { this.activeSlider = null; store.write(); return; }
    if (this.pulseHoldId === id) { this.pulseHold = false; this.pulseHoldId = null; if (!this.pulseFired) this.pulseCharge = 0; }
    if (this.stick.id === id) { this.stick.id = null; this.stick.dx = 0; this.stick.dy = 0; }
    if (this.look.id === id) this.look.id = null;
  },
  // -------- desenho do mundo --------
  projectWorld(wx, wy, yWorld = 0) {
    const me = this.me; if (!me) return null;
    const dx = wx - me.x, dy = wy - me.y, dist = Math.hypot(dx, dy);
    if (dist < 0.05) return null;
    const diff = normA(Math.atan2(dy, dx) - me.a);
    const fov = this._fov;
    if (Math.abs(diff) > fov / 2 + 0.2) return null;
    const perpD = Math.max(0.16, dist * Math.cos(diff));
    const sx = W / 2 + (diff / fov) * W;
    const col = clamp(Math.floor(sx / SLICE), 0, COLS - 1);
    const sy = this._horizon + this._proj * ((this._camH ?? 0.5) - yWorld) / perpD;
    return { sx, sy, perpD, col, dist, diff };
  },
  drawBotFlash(ctx, p) {
    if (!p.flash || p.down || p.hidden) return;
    const hand = this.projectWorld(p.x, p.y, 0.62);
    if (!hand) return;
    if (hand.perpD > this.zbuf[hand.col] + 1.1) return;
    const size = clamp(this._proj * 0.95 / hand.perpD, 18, 230);
    const flicker = 0.86 + Math.sin(core.t * 17 + (p.animT || 0) * 3) * 0.08;
    const tx = p.x + Math.cos(p.a || 0) * 2.4, ty = p.y + Math.sin(p.a || 0) * 2.4;
    const tip = this.projectWorld(tx, ty, 0.02);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = SPR.glowWarm;
    if (glow) {
      ctx.globalAlpha = 0.46 * flicker;
      ctx.drawImage(glow, hand.sx - size * 0.72, hand.sy - size * 0.72, size * 1.44, size * 1.44);
    }
    if (tip && tip.perpD > 0.25) {
      ctx.globalAlpha = 0.22 * flicker;
      const grad = ctx.createLinearGradient(hand.sx, hand.sy, tip.sx, tip.sy);
      grad.addColorStop(0, "rgba(255,228,155,.9)"); grad.addColorStop(1, "rgba(255,214,130,0)");
      ctx.fillStyle = grad;
      const bx = tip.sx - hand.sx, by = tip.sy - hand.sy;
      const len = Math.hypot(bx, by) || 1;
      const nx = -by / len * size * 0.55, ny = bx / len * size * 0.55;
      const fx = hand.sx + bx * 1.35, fy = hand.sy + by * 1.35;
      ctx.beginPath();
      ctx.moveTo(hand.sx, hand.sy);
      ctx.lineTo(fx + nx, fy + ny);
      ctx.lineTo(fx + bx * 0.25, fy + by * 0.25);
      ctx.lineTo(fx - nx, fy - ny);
      ctx.closePath(); ctx.fill();
    }
    // pontinho quente na mao
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "rgba(255,240,190,.9)";
    ctx.beginPath(); ctx.arc(hand.sx, hand.sy, clamp(size * 0.035, 1.5, 5), 0, 7); ctx.fill();
    ctx.restore();
  },
  drawSprite(ctx, wx, wy, img, frame, total, srcW, srcH, worldH, worldW, yLift = 0, alpha = 1, glitchX = 0) {
    if (!img) return 99;
    const me = this.me;
    const dx = wx - me.x, dy = wy - me.y;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const diff = normA(ang - me.a);
    const fov = this._fov;
    if (Math.abs(diff) > fov / 2 + 0.42 || dist < 0.12) return dist;
    const proj = this._proj;
    const perpD = Math.max(0.16, dist * Math.cos(diff));
    const hPx = proj * worldH / perpD;
    const wPx = proj * worldW / perpD;
    const sx = W / 2 + (diff / fov) * W + glitchX;
    const col = clamp(Math.floor(sx / SLICE), 0, COLS - 1);
    if (perpD > this.zbuf[col] + 0.35) return dist;
    const y0 = this._horizon + proj * (this._camH ?? 0.5) / perpD - hPx - (proj * yLift / perpD);
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    if (total > 1) ctx.drawImage(img, frame * srcW, 0, srcW, srcH, sx - wPx / 2, y0, wPx, hPx);
    else ctx.drawImage(img, sx - wPx / 2, y0, wPx, hPx);
    ctx.restore();
    return dist;
  },
  labelSprite(ctx, wx, wy, text, color, yWorld = 1.25) {
    const me = this.me;
    const dx = wx - me.x, dy = wy - me.y;
    const dist = Math.hypot(dx, dy);
    const diff = normA(Math.atan2(dy, dx) - me.a);
    const fov = this._fov;
    if (Math.abs(diff) > fov / 2 || dist < 0.3 || dist > 11) return;
    const proj = this._proj;
    const perpD = Math.max(0.16, dist * Math.cos(diff));
    const sx = W / 2 + (diff / fov) * W;
    const col = clamp(Math.floor(sx / SLICE), 0, COLS - 1);
    if (perpD > this.zbuf[col] + 0.9) return;
    const sy = this._horizon + proj * (this._camH ?? 0.5) / perpD - proj * yWorld / perpD;
    txt(ctx, text, sx, sy, clamp(16 * 3 / Math.max(0.8, dist), 9, 16), color, { align: "center", weight: 800, shadow: "rgba(0,0,0,.85)", shadowY: 2 });
  },
  humanFrame(p) {
    if (p.down) return HF.DOWN;
    if (p.riseT > 0) return HF.RISE;
    if (p.fearT > 0) return HF.FEAR + (Math.floor((p.animT || 0) * 14) % 2);
    if (p.moving) return HF.WALK + (Math.floor((p.animT || 0) * 10) % 4);
    return HF.IDLE + (Math.floor((p.animT || 0) * 1.9) % 2);
  },
  draw(ctx) {
    if (!this.grid || !this.me) return;
    const me = this.me, T = this.theme;
    initArt();
    const bg = themeBg(this.ti);
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    else { ctx.fillStyle = "#141016"; ctx.fillRect(0, 0, W, H); }
    const cK = this.hiding ? 1 : clamp(this.crouchK || 0, 0, 1);
    const camH = 0.5 - 0.28 * cK;
    const bobAmp = 3.2 * (1 - 0.72 * cK);
    const horizon = H * 0.52 + Math.sin(this.bobPhase || 0) * bobAmp + (this.pitch / PITCH_MAX) * 78 + cK * 3;
    const fov = this.fovEff;
    const proj = (W / 2) / Math.tan(fov / 2);
    this._fov = fov; this._proj = proj; this._horizon = horizon; this._camH = camH;
    const texMap = themeTex(this.ti);
    const fogRgb = T.fogRgb, fogStart = T.fog[0], fogRange = T.fog[1], fogMax = Math.min(0.97, T.fog[2] + (this.blackoutT > 0 ? 0.12 : 0) + (this.adminFogT > 0 ? 0.22 : 0));
    const cols = COLS;
    let fogPal = this._fogPal;
    if (!fogPal || fogPal.rgb !== fogRgb) {
      const arr = [];
      for (let k = 0; k <= 40; k++) arr.push(`rgba(${fogRgb},${(k / 40).toFixed(3)})`);
      fogPal = this._fogPal = { rgb: fogRgb, arr };
    }
    const colStep = core.quality >= 1 ? 2 : 1;
    for (let i = 0; i < cols; i += colStep) {
      const camX = 2 * (i / (cols - 1)) - 1;
      const rayA = me.a + camX * fov / 2;
      const rdx = Math.cos(rayA), rdy = Math.sin(rayA);
      let mapX = Math.floor(me.x), mapY = Math.floor(me.y);
      const ddx = Math.abs(1 / (rdx || 1e-9)), ddy = Math.abs(1 / (rdy || 1e-9));
      let stepX, stepY, sdx, sdy;
      if (rdx < 0) { stepX = -1; sdx = (me.x - mapX) * ddx; } else { stepX = 1; sdx = (mapX + 1 - me.x) * ddx; }
      if (rdy < 0) { stepY = -1; sdy = (me.y - mapY) * ddy; } else { stepY = 1; sdy = (mapY + 1 - me.y) * ddy; }
      let side = 0, hit = 0, guard = 0;
      while (!hit && guard++ < 72) {
        if (sdx < sdy) { sdx += ddx; mapX += stepX; side = 0; } else { sdy += ddy; mapY += stepY; side = 1; }
        const t = tileAt(this.grid, mapX, mapY);
        if (t !== 0 && t !== 3) hit = t;
      }
      let euclid;
      if (side === 0) euclid = sdx - ddx; else euclid = sdy - ddy;
      euclid = Math.max(0.06, euclid);
      const perp = Math.max(0.06, euclid * Math.cos(camX * fov / 2));
      for (let j = i; j < Math.min(i + colStep, cols); j++) this.zbuf[j] = perp;
      const sliceW = SLICE * colStep;
      const wallH = proj / perp;
      const floorY = horizon + proj * camH / perp;
      const y0 = floorY - wallH;
      const texType = hit === 1 && side === 1 ? 6 : hit;
      const tex = texMap[texType] || texMap[1];
      if (tex) {
        let wallX;
        if (side === 0) wallX = me.y + euclid * rdy; else wallX = me.x + euclid * rdx;
        wallX -= Math.floor(wallX);
        const texX = clamp(Math.floor(wallX * 126), 0, 126);
        ctx.drawImage(tex, texX, 0, 2, 128, i * SLICE, y0, sliceW + 0.6, wallH);
      } else { ctx.fillStyle = T.wallA; ctx.fillRect(i * SLICE, y0, sliceW + 0.6, wallH); }
      // sombreamento lateral + nevoa tematica
      let fog = clamp((euclid - fogStart) / fogRange, 0, fogMax);
      if (side === 1) fog = Math.min(0.97, fog + 0.11);
      if (fog > 0.02) { ctx.fillStyle = fogPal.arr[Math.min(40, Math.round(fog * 40))]; ctx.fillRect(i * SLICE, y0, sliceW + 0.65, wallH); }
    }
    // sprites do elevador / itens
    for (const it of this.items) {
      if (it.taken) continue;
      const img = SPR.items[it.kind] || SPR.items[it.type];
      const lift = 0.14 + Math.sin(core.t * 2.8 + it.x * 1.7) * 0.04;
      if (it.type === "tape" || it.type === "part" || it.type === "fuse" || it.type === "lever") {
        const pr = this.projectWorld(it.x, it.y, lift + 0.2);
        if (pr && pr.perpD < this.zbuf[pr.col] + 0.5) {
          const g = it.type === "tape" ? SPR.glowViolet : SPR.glowWarm;
          const gs = clamp(proj * (it.type === "tape" ? 0.85 : 0.5) / pr.perpD, 12, 130);
          if (g) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = it.type === "tape" ? 0.55 : 0.28; ctx.drawImage(g, pr.sx - gs / 2, pr.sy - gs / 2, gs, gs); ctx.restore(); }
        }
      }
      this.drawSprite(ctx, it.x, it.y, img, 0, 1, 96, 96, 0.46, 0.46, lift);
    }
    // elevador: brilho quando todas as pecas foram instaladas
    if (this.installed >= this.need) {
      const ep = this.projectWorld(this.elevator.x, this.elevator.y, 0.8);
      if (ep && ep.perpD < this.zbuf[ep.col] + 0.6 && SPR.glowWarm) {
        const es = clamp(proj * 1.9 / ep.perpD, 30, 460);
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.34 + Math.sin(core.t * 4) * 0.08;
        ctx.drawImage(SPR.glowWarm, ep.sx - es / 2, ep.sy - es / 2, es, es); ctx.restore();
      }
    }
    const elevBob = (this.installed >= this.need ? Math.sin(core.t * 3.4) * 0.012 : 0);
    this.drawSprite(ctx, this.elevator.x, this.elevator.y, SPR.elevators[this.ti], 0, 1, 160, 220, 1.68, 1.24, elevBob);
    // jogadores remotos / bots
    for (const p of this.players) {
      if (p.isLocal || p.hidden) continue;
      const sheet = SPR.humans[(p.colorIdx || 0) % SPR.humans.length];
      const fr = this.humanFrame(p);
      const riseK = p.down ? 0 : (p.riseT > 0 ? clamp(p.riseT / 1.1, 0, 1) : 0);
      const hMul = 1 - 0.32 * riseK, wMul = 1 - 0.12 * riseK;
      const stepBob = p.moving && !p.down ? Math.abs(Math.sin((p.animT || 0) * 8.5)) * 0.028 : 0;
      const d = this.drawSprite(ctx, p.x, p.y, sheet, fr, 10, HUMAN_FW, HUMAN_FH, 1.05 * hMul + stepBob, 0.7 * wMul, -0.16 * riseK, 1);
      if (!p.down && d < 9) this.labelSprite(ctx, p.x, p.y, p.name, p.fearT > 0 ? "#FFD98A" : "#FFFDF8", 1.22);
      else if (p.down && d < 9) this.labelSprite(ctx, p.x, p.y, p.name + " (CAIDO)", "#E8836F", 0.9);
    }
    // barras de revive dos bots sobre os caidos
    for (const p of this.players) {
      if (!p.down) continue;
      const rev = this.players.find((q) => !q.down && q.reviveTargetId === p.id);
      if (!rev) continue;
      const pr = this.projectWorld(p.x, p.y, 0.78);
      if (!pr || pr.perpD > this.zbuf[pr.col] + 1) continue;
      const bw = 96;
      panel(ctx, pr.sx - bw / 2, pr.sy - 8, bw, 12, { r: 6, fill: "rgba(8,5,12,.82)", shadow: false, stroke: "rgba(255,255,255,.25)" });
      ctx.fillStyle = "#8FE3FF"; rr(ctx, pr.sx - bw / 2 + 2, pr.sy - 6, (bw - 4) * clamp(rev.reviveProg || 0, 0, 1), 8, 4); ctx.fill();
      txt(ctx, rev.name + " revive " + Math.round(clamp(rev.reviveProg || 0, 0, 1) * 100) + "%", pr.sx, pr.sy - 14, 11, "#DFF6FF", { align: "center", weight: 800, shadow: "rgba(0,0,0,.85)", shadowY: 2 });
    }
    // porteiro (e copias do admin)
    const drawPorterAt = (e, isClone) => {
      if (!e || e.hiddenT > 0 || e.deadT > 0) return;
      let fr;
      if (e.stunT > 0) fr = EF.STUN;
      else if (e.attackT > 0) fr = EF.ATTACK;
      else if (e.moving) fr = EF.WALK + (Math.floor((e.animT || core.t) * 7.5) % 4);
      else fr = EF.IDLE + (Math.floor((e.animT || core.t) * 2.4) % 2);
      const d = Math.hypot(e.x - me.x, e.y - me.y);
      const gl = e.stunT > 0 ? Math.sin(core.t * 37) * 2.2 : (d < 4.5 ? (Math.random() - 0.5) * (4.5 - d) * 1.9 : 0);
      const sizeK = isClone ? 0.96 : (this.adminScale || 1);
      const hh = (fr === EF.ATTACK ? 1.9 : 1.74) * sizeK;
      const lunge = fr === EF.ATTACK ? 0.04 + Math.sin(core.t * 16) * 0.03 : (fr === EF.STUN ? 0 : Math.sin(core.t * 2.1) * 0.012);
      this.drawSprite(ctx, e.x, e.y, SPR.porter, fr, 8, ENT_FW, ENT_FH, hh, hh * 0.6, lunge, isClone ? 0.86 : 1, gl);
      if (!isClone) {
        if (e.stunT > 0) this.labelSprite(ctx, e.x, e.y, "ATORDADO " + Math.ceil(e.stunT) + "s", "#8FE3FF", 1.9 * sizeK);
        else if (e.immuneT > 0 && d < 8) this.labelSprite(ctx, e.x, e.y, "IMUNE " + Math.ceil(e.immuneT) + "s", "rgba(143,227,255,.75)", 1.9 * sizeK);
      }
    };
    const e = this.entity;
    drawPorterAt(e, false);
    if (Array.isArray(this.entityClones)) for (const c of this.entityClones) drawPorterAt(c, true);
    // silhueta falsa
    if (this.silhouetteT > 0 && this.silhouette) {
      this.drawSprite(ctx, this.silhouette.x, this.silhouette.y, SPR.porter, EF.IDLE, 8, ENT_FW, ENT_FH, 1.74, 1.04, 0, clamp(this.silhouetteT * 0.7, 0, 0.6));
    }
    // iluminacao
    const flick = me.battery < 18 && Math.random() < 0.24 ? 0.42 : 1;
    const lit = this.flash && me.battery > 0 && (this.blackoutT <= 0 || (this.fx && this.fx.blackout)) && !this.hiding;
    const dark = lit ? SPR.darkOn : SPR.darkOff;
    if (dark) { ctx.globalAlpha = (this.hiding ? 0.98 : 0.94) * flick; ctx.drawImage(dark, 0, 0, W, H); ctx.globalAlpha = 1; }
    if (T.rule === "fog") { ctx.fillStyle = `rgba(${fogRgb},.24)`; ctx.fillRect(0, 0, W, H); }
    if (T.rule === "nightmare") { ctx.fillStyle = "rgba(4,1,4,.28)"; ctx.fillRect(0, 0, W, H); }
    if (this.blackoutT > 0) { ctx.fillStyle = "rgba(3,2,6,.5)"; ctx.fillRect(0, 0, W, H); }
    if (lit) {
      const beam = beamCanvas(equippedSkin("lanterna").beamRgb || "255,224,160");
      if (beam) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.72 * flick; ctx.drawImage(beam, 0, 0, W, H); ctx.restore(); }
    }
    // poeira suspensa no ar
    if (!this.hiding) {
      for (let i = 0; i < 22; i++) {
        const px = ((i * 127.3 + core.t * (5 + (i % 5) * 2.6)) % (W + 60)) - 30;
        const py = ((i * 73.1 + Math.sin(core.t * 0.4 + i) * 28 + core.t * (3 + (i % 3) * 2.2)) % (H + 40)) - 20;
        ctx.globalAlpha = 0.05 + 0.07 * Math.abs(Math.sin(core.t * 0.7 + i * 1.7));
        ctx.fillStyle = i % 3 ? "#F2D9A8" : "#CFE4F2";
        ctx.fillRect(px, py, 2.2, 2.2);
      }
      ctx.globalAlpha = 1;
    }
    // maos em 1a pessoa (depois da escuridao e do facho: sempre visiveis)
    if (!this.hiding && this.phase === "play" && !me.down) {
      const fps = getFpsSprites(equippedSkin("lanterna"), equippedSkin("luvas"));
      if (fps) {
        const cK = this.crouchK || 0;
        const movingNow = !!me.moving || (this.stick.id !== null && Math.hypot(this.stick.dx, this.stick.dy) > 0.1) || (this.keys && (this.keys.has("KeyW") || this.keys.has("KeyS") || this.keys.has("KeyA") || this.keys.has("KeyD")));
        const walking = movingNow ? 1 : 0;
        const fear = (Math.hypot((e ? e.x : 99) - me.x, (e ? e.y : 99) - me.y) < 4.4 || me.sanity < 25 || this.scareT > 0) ? 1 : 0;
        const bobX = Math.cos((this.bobPhase || 0) * 0.5) * 8 * walking;
        const bobY = Math.sin((this.bobPhase || 0)) * 7 * walking;
        const shX = fear ? Math.sin(core.t * 31) * 2.4 : 0, shY = fear ? Math.cos(core.t * 27) * 2.4 : 0;
        const lunge = this.pulseFlash > 0 ? Math.sin(this.pulseFlash * Math.PI) * 28 : (this.scareT > 0 ? Math.sin(this.scareT * 9) * 12 : 0);
        const charge = this.pulseHold ? Math.sin(clamp(this.pulseCharge / (this.fx ? this.fx.pulseTime : 1), 0, 1) * Math.PI) * 12 : 0;
        const dropL = 115 * cK, dropR = 128 * cK, inL = 36 * cK, inR = 58 * cK;
        const runK = me.sprinting ? 1.45 : 1;
        const tilt = (this.pitch / PITCH_MAX) * 0.05;
        ctx.save();
        ctx.globalAlpha = 0.97;
        // mao esquerda
        ctx.save();
        ctx.translate(-bobX * 0.75 + inL + shX * 0.6 - lunge * 0.12, H - 330 + bobY * 0.9 * runK + dropL + shY * 0.5);
        ctx.rotate(-0.02 * fear + Math.sin(core.t * 1.7) * 0.012 + cK * 0.1 - runK * 0.015 * 0);
        ctx.drawImage(fps.left, -46, 0, 340 * 0.86, 360 * 0.86);
        ctx.restore();
        // mao direita com lanterna
        ctx.save();
        ctx.translate(W - 486 + bobX - inR + shX + lunge * 0.28 - charge * 0.25, H - 396 + bobY * runK + dropR + shY - (this.pitch / PITCH_MAX) * 12);
        ctx.rotate(tilt + (fear ? Math.sin(core.t * 29) * 0.014 : 0) + Math.sin(core.t * 1.3) * 0.009 + cK * 0.08 + lunge * 0.025);
        ctx.drawImage(fps.right, 0, 0, 560 * 0.86, 440 * 0.86);
        ctx.restore();
        if (this.pulseHold && this.pulseCharge > 0.04) {
          const pc = clamp(this.pulseCharge / (this.fx ? this.fx.pulseTime : 1), 0, 1);
          ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = `rgba(150,225,255,${(0.25 + pc * 0.55).toFixed(3)})`; ctx.lineWidth = 2.5;
          for (let i = 0; i < 4; i++) {
            const a = core.t * 7 + i * 1.6;
            ctx.beginPath(); ctx.arc(W * 0.68 + Math.cos(a) * (26 + pc * 26), H * 0.64 + Math.sin(a) * 15, 2.2 + pc * 2.2, 0, 7); ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      }
    }
    // lanternas dos bots por cima da escuridao (o facho deles tambem ilumina)
    for (const p of this.players) if (!p.isLocal && !p.hidden && !p.down) this.drawBotFlash(ctx, p);
    if (this.pulseFlash > 0) {
      ctx.fillStyle = `rgba(150,220,255,${(this.pulseFlash * 0.42).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
      // anel de choque do PULSO
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const rk = 1 - this.pulseFlash;
      ctx.strokeStyle = `rgba(170,235,255,${(this.pulseFlash * 0.75).toFixed(3)})`;
      ctx.lineWidth = 10 * this.pulseFlash + 2;
      ctx.beginPath(); ctx.arc(W / 2, horizon + H * 0.06, 30 + rk * W * 0.55, 0, 7); ctx.stroke();
      ctx.strokeStyle = `rgba(220,248,255,${(this.pulseFlash * 0.4).toFixed(3)})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(W / 2, horizon + H * 0.06, 12 + rk * W * 0.38, 0, 7); ctx.stroke();
      ctx.restore();
    }
    // susto (garra gigante)
    if (this.scareT > 0 && SPR.porter) {
      const k = clamp(this.scareT / 1.3, 0, 1);
      ctx.fillStyle = `rgba(150,18,12,${(k * 0.45).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = k;
      const s = 560 * (1.2 - k * 0.22);
      ctx.drawImage(SPR.porter, EF.ATTACK * ENT_FW, 0, ENT_FW, ENT_FH, W / 2 - s * 0.3 + Math.sin(core.t * 40) * 10, H / 2 - s * 0.52, s * 0.6, s);
      ctx.restore();
    }
    if (this.hiding) {
      ctx.fillStyle = "rgba(6,3,4,.26)"; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) {
        const sx = i * W / 9, sw = W / 9 - 36;
        const sg = ctx.createLinearGradient(sx, 0, sx + sw, 0);
        sg.addColorStop(0, "rgba(34,20,16,.94)"); sg.addColorStop(0.5, "rgba(18,11,10,.96)"); sg.addColorStop(1, "rgba(40,24,18,.94)");
        ctx.fillStyle = sg; ctx.fillRect(sx, 0, sw, H);
        ctx.fillStyle = "rgba(232,163,61,.06)"; ctx.fillRect(sx + sw - 5, 0, 3, H);
      }
      ctx.fillStyle = "#120B09"; ctx.fillRect(0, 0, W, 38); ctx.fillRect(0, H - 34, W, 34);
      ctx.fillStyle = "rgba(232,163,61,.12)"; ctx.fillRect(0, 38, W, 2); ctx.fillRect(0, H - 36, W, 2);
    }
    if (this.adminBloodT > 0) {
      ctx.fillStyle = `rgba(120,8,18,${(0.10 + Math.sin(core.t * 3) * 0.035).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
      txt(ctx, "LUA DE SANGUE", W / 2, 146, 16, "rgba(255,120,120,.85)", { align: "center", weight: 800, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
    }
    if (this.adminPowers && this.adminPowers.has("rainbow")) {
      ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = `hsl(${Math.floor(core.t * 90) % 360} 90% 60%)`; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    if (this.adminStormT > 0) txt(ctx, "TEMPESTADE DE EVENTOS " + Math.ceil(this.adminStormT) + "s", W / 2, 164, 13, "#C58CE8", { align: "center", weight: 800, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
    this.drawHUD(ctx);
    if (this.pingOpen) this.drawPing(ctx);
    if (this.tapeView) this.drawTape(ctx);
    if (this.paused && !this.adminOpen) this.drawPause(ctx);
    if (this.phase === "dead") this.drawDead(ctx);
    if (this.phase === "won") this.drawWon(ctx);
    if (this.adminOpen) this.drawAdmin(ctx);
  },
  // -------- HUD --------
  bar(ctx, x, y, w, label, val, col) {
    txt(ctx, label, x, y - 6, 11, "rgba(255,253,248,.75)", { weight: 800 });
    panel(ctx, x, y, w, 14, { r: 7, fill: "rgba(8,5,12,.7)", shadow: false, stroke: "rgba(255,255,255,.18)" });
    ctx.fillStyle = col; rr(ctx, x + 2, y + 2, Math.max(0, (w - 4) * clamp(val / 100, 0, 1)), 10, 5); ctx.fill();
  },
  drawHUD(ctx) {
    const me = this.me, T = this.theme, e = this.entity;
    if (!me) return;
    const active = this.phase === "play" && !this.paused && !this.tapeView;
    // pausa
    if (active) hbtn(ctx, "II", BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h, "rgba(20,16,24,.85)", () => { this.paused = true; sfx.click(); }, { size: 16 });
    if (active && account.isAdmin()) hbtn(ctx, "ADMIN", BTN.admin.x, BTN.admin.y, BTN.admin.w, BTN.admin.h, "#6B4C8A", () => { this.openAdmin(); }, { size: 13 });
    // topo
    panel(ctx, W / 2 - 300, 14, 600, 40, { r: 20, fill: "rgba(12,9,16,.8)", shadow: false, stroke: "rgba(232,163,61,.35)" });
    txt(ctx, `ANDAR ${this.floor}/6 • ${T.name.toUpperCase()} • ${T.obj.label} ${this.installed}/${this.need}`, W / 2, 39, 14, "#F7EFE1", { align: "center", weight: 800 });
    txt(ctx, T.ruleDesc, W / 2, 72, 12, "rgba(232,163,61,.9)", { align: "center", weight: 700 });
    if (this.noExit) {
      const mm = Math.floor(Math.max(0, this.surviveLeft) / 60), ss = String(Math.floor(Math.max(0, this.surviveLeft) % 60)).padStart(2, "0");
      txt(ctx, "SEM SAIDA — SOBREVIVA " + mm + ":" + ss, W / 2, 90, 13, "#E8836F", { align: "center", weight: 800 });
    } else if (this.endless) txt(ctx, "ANDAR 13 INFINITO", W / 2, 90, 13, "#C58CE8", { align: "center", weight: 800 });
    else if (this.chaosMode) txt(ctx, "ABUSO / CAOS", W / 2, 90, 13, "#C58CE8", { align: "center", weight: 800 });
    // seta objetivo
    let obj = null, objLabel = "";
    if (this.installed >= this.need) { obj = this.elevator; objLabel = "ELEVADOR"; }
    else if (me.carrying.some((c) => this.objNames.includes(c))) { obj = this.elevator; objLabel = "INSTALAR"; }
    else {
      let bd = 1e9;
      for (const it of this.items) if (it.objective && !it.taken) { const d = Math.hypot(it.x - me.x, it.y - me.y); if (d < bd) { bd = d; obj = it; } }
      objLabel = T.obj.label;
    }
    if (obj) {
      const rel = normA(Math.atan2(obj.y - me.y, obj.x - me.x) - me.a);
      const ax = W / 2 + clamp(rel / this.fovEff, -0.5, 0.5) * 320;
      const d = Math.hypot(obj.x - me.x, obj.y - me.y);
      ctx.fillStyle = this.installed >= this.need ? "#A8C8A0" : "#E8A33D";
      ctx.beginPath(); ctx.moveTo(ax, 106); ctx.lineTo(ax - 9, 90); ctx.lineTo(ax + 9, 90); ctx.closePath(); ctx.fill();
      txt(ctx, objLabel + " " + d.toFixed(0) + "m", ax, 122, 12, "#E8A33D", { align: "center", weight: 800, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
    }
    // barras
    this.bar(ctx, W - 330, 108, 300, "SANIDADE", me.sanity, me.sanity < 30 ? "#D9573F" : "#A8C8A0");
    this.bar(ctx, W - 330, 144, 300, "LANTERNA", me.battery, me.battery < 20 ? "#D9573F" : "#E8A33D");
    this.bar(ctx, W - 330, 180, 300, "FOLEGO", me.stamina, "#B8CFE0");
    const pCost = this.fx ? this.fx.pulseCost : 30;
    if (me.battery < pCost) txt(ctx, "PULSO indisponivel: bateria < " + pCost + "%", W - 330, 212, 12, "#E8836F", { weight: 800 });
    const carried = me.carrying.join(", ");
    if (carried) txt(ctx, "Mochila: " + carried, W - 330, 232, 13, "#F2C063", { weight: 800, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
    // toasts
    this.toasts.forEach((t, i) => {
      ctx.globalAlpha = clamp(t.t, 0, 1);
      txt(ctx, t.text, 24, 112 + i * 24, 15, "#F7EFE1", { weight: 800, shadow: "rgba(0,0,0,.85)", shadowY: 2 });
      ctx.globalAlpha = 1;
    });
    // prompt interagir
    const f = active && !me.down ? this.findInteract() : null;
    if (f) {
      const label = f.kind === "revive" && this.reviveTarget ? "REVIVENDO... " + Math.round(this.reviveProg * 100) + "%" : f.label;
      panel(ctx, W / 2 - 220, 486, 440, 46, { r: 23, fill: "rgba(232,163,61,.94)", shadow: false });
      txt(ctx, label, W / 2, 515, 16, "#2E1B0E", { align: "center", weight: 800 });
      if (this.reviveTarget) { ctx.fillStyle = "rgba(0,0,0,.25)"; rr(ctx, W / 2 - 170, 522, 340 * clamp(this.reviveProg, 0, 1), 6, 3); ctx.fill(); }
    }
    if (!active) return;
    // stick
    const bx = this.stick.id !== null ? this.stick.sx : 130, by = this.stick.id !== null ? this.stick.sy : 596;
    ctx.fillStyle = "rgba(255,253,248,.12)"; ctx.beginPath(); ctx.arc(bx, by, 62, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,253,248,.32)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "rgba(255,253,248,.45)"; ctx.beginPath(); ctx.arc(bx + this.stick.dx * 38, by + this.stick.dy * 38, 27, 0, 7); ctx.fill();
    txt(ctx, "MOVER", bx, by + 86, 11, "rgba(255,253,248,.55)", { align: "center", weight: 800 });
    // PULSO (segurar)
    const pr = BTN.pulse;
    const comboOpen = e && e.stunT > 0 && e.comboWindow > 0;
    const immune = e && (e.stunT > 0 || e.immuneT > 0);
    const canPulse = this.canPulseNow();
    panel(ctx, pr.x, pr.y, pr.w, pr.h, { r: 16, fill: this.pulseHold ? "#2F6484" : comboOpen ? "rgba(60,110,140,.95)" : canPulse ? "rgba(30,62,84,.92)" : "rgba(24,19,30,.8)", shadow: false, stroke: comboOpen ? "rgba(180,240,255,.9)" : "rgba(140,220,255,.5)", lw: comboOpen ? 3 : 2 });
    if (this.pulseHold || this.pulseCharge > 0) {
      const k = clamp(this.pulseHold ? this.pulseCharge / (this.fx ? this.fx.pulseTime : 1) : 0, 0, 1);
      ctx.fillStyle = "rgba(143,227,255,.85)"; rr(ctx, pr.x + 6, pr.y + pr.h - 16, (pr.w - 12) * k, 8, 4); ctx.fill();
    }
    txt(ctx, this.pulseHold ? Math.round(clamp(this.pulseCharge, 0, 1) * 100) + "%" : comboOpen ? "COMBO!" : "PULSO", pr.x + pr.w / 2, pr.y + 36, 20, canPulse ? "#DFF6FF" : "rgba(247,239,225,.42)", { align: "center", font: F.d, weight: 700 });
    txt(ctx, comboOpen ? "segure p/ 6s • " + Math.ceil(e.comboWindow) + "s" : e && e.stunT > 0 ? "CONGELADO " + Math.ceil(e.stunT) + "s" : e && e.immuneT > 0 ? "IMUNE " + Math.ceil(e.immuneT) + "s" : "segure " + (this.fx ? this.fx.pulseTime.toFixed(1) : "1") + "s • " + pCost + "%", pr.x + pr.w / 2, pr.y + 60, 11, comboOpen ? "#DFF6FF" : immune ? "#8FE3FF" : "rgba(220,240,255,.68)", { align: "center", weight: 700 });
    // acoes
    hbtn(ctx, this.pingOpen ? "PING..." : "PING", BTN.ping.x, BTN.ping.y, BTN.ping.w, BTN.ping.h, this.pingOpen ? "#6B4C8A" : "rgba(24,19,30,.88)", () => { this.pingOpen = !this.pingOpen; sfx.click(); }, { size: 15 });
    hbtn(ctx, this.runToggle ? "CORRENDO" : "CORRER", BTN.run.x, BTN.run.y, BTN.run.w, BTN.run.h, this.runToggle ? "#D9573F" : "rgba(24,19,30,.88)", () => { this.runToggle = !this.runToggle; sfx.click(); }, { size: 17 });
    hbtn(ctx, this.hiding ? "NO ARMARIO" : this.crouch ? "AGACHADO" : "AGACHAR", BTN.crouch.x, BTN.crouch.y, BTN.crouch.w, BTN.crouch.h, this.crouch ? "#7FA2BE" : "rgba(24,19,30,.88)", () => { if (!this.hiding) { this.crouch = !this.crouch; sfx.click(); } }, { size: 14 });
    hbtn(ctx, "GRITAR", BTN.shout.x, BTN.shout.y, BTN.shout.w, BTN.shout.h, "rgba(24,19,30,.88)", () => this.shout(), { size: 14 });
    hbtn(ctx, this.flash && me.battery > 0 ? "LANTERNA ON" : "LANTERNA", BTN.flash.x, BTN.flash.y, BTN.flash.w, BTN.flash.h, this.flash && me.battery > 0 ? "#C27E1C" : "rgba(24,19,30,.88)", () => { if (me.battery > 0) { this.flash = !this.flash; sfx.click(); } }, { size: 16 });
    hbtn(ctx, this.hiding ? "SAIR" : "INTERAGIR", BTN.interact.x, BTN.interact.y, BTN.interact.w, BTN.interact.h, "#E8A33D", () => { this.queueInteract = true; }, { size: 19 });
    if (me.down) txt(ctx, "VOCE CAIU", W / 2, 360, 34, "#E8836F", { align: "center", font: F.d, weight: 700 });
    if (this.blackoutT > 0) txt(ctx, "APAGAO " + Math.ceil(this.blackoutT) + "s", W / 2, 140, 15, "#8FE3FF", { align: "center", weight: 800, shadow: "rgba(0,0,0,.8)", shadowY: 2 });
    if (this.hiding) {
      panel(ctx, W / 2 - 300, 444, 600, 34, { r: 17, fill: "rgba(232,163,61,.92)", shadow: false });
      txt(ctx, "ESCONDIDO NO ARMARIO — espreite pelas frestas", W / 2, 467, 14, "#2E1B0E", { align: "center", weight: 800 });
    }
  },
  drawTape(ctx) {
    const tv = this.tapeView;
    if (!tv) return;
    ui.zone(0, 0, W, H, () => { this.tapeView = null; }, { silent: true });
    ctx.fillStyle = "rgba(5,3,8,.76)"; ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 340, 170, 680, 350, { r: 20, fill: "rgba(18,14,22,.97)", stroke: "rgba(232,163,61,.55)" });
    txt(ctx, tv.title, W / 2, 232, 30, "#E8A33D", { align: "center", font: F.d, weight: 700 });
    wrap(ctx, tv.text, W / 2 - 280, 288, 560, 18, 31, "#F7EFE1", { weight: 600 });
    txt(ctx, "Fita " + (store.tapes.length) + "/6 guardada. Toque para fechar.", W / 2, 490, 14, "rgba(247,239,225,.55)", { align: "center", weight: 700 });
  },
  // -------- painel admin abuse --------
  openAdmin() {
    if (!account.isAdmin()) { this.toast("So o admin abre este painel."); return; }
    this._pausedBeforeAdmin = this.paused;
    this.adminOpen = true; this.paused = true; this.adminMsg = "";
    if (!this.adminTarget) this.adminTarget = account.nick || "";
    sfx.click();
  },
  closeAdmin() {
    this.adminOpen = false; this.adminField = false;
    try { blurTyper(); } catch (e) {}
    this.paused = !!this._pausedBeforeAdmin;
  },
  adminLogAdd(cmd, arg = "", who = account.nick || "admin") {
    this.adminLog.unshift({ at: new Date().toLocaleTimeString("pt-BR"), who, cmd: cmd + (arg ? " → " + arg : "") });
    if (this.adminLog.length > 26) this.adminLog.pop();
  },
  adminDo(cmd, arg = "") {
    if (!account.isAdmin()) return;
    if (this.online && !this.authority) {
      NET.sendTo("host", { t: "admin", cmd, arg });
      this.adminMsg = "Enviado ao host: " + cmd + (arg ? " " + arg : "");
      this.adminLogAdd(cmd, arg + " (enviado)");
      return;
    }
    this.adminApply(cmd, arg, account.nick || "admin");
  },
  adminApply(cmd, arg = "", who = "admin") {
    const e = this.entity, me = this.me;
    if (cmd === "blackout") { this.blackoutT = 8; noiseAt(0, 0.35, 0.045, 120); this.toast("ADMIN: apagao forcado."); }
    else if (cmd === "knocks") { playKnocks(e ? this.panOf(e.x, e.y) : 0); this.toast("ADMIN: tres batidas."); }
    else if (cmd === "whisper") { playWhisper(Math.random() * 2 - 1); if (me) me.sanity = Math.max(1, me.sanity - 5); this.toast("ADMIN: sussurros."); }
    else if (cmd === "silhouette" && me) {
      const a = me.a + (Math.random() * 0.5 - 0.25);
      this.silhouette = { x: me.x + Math.cos(a) * 3.2, y: me.y + Math.sin(a) * 3.2 }; this.silhouetteT = 1.6;
      playCreak(0); this.toast("ADMIN: silhueta.");
    }
    else if (cmd === "blood") { this.adminBloodT = 45; this.toast("ADMIN: lua de sangue (45s)."); }
    else if (cmd === "rain") { this.adminRainT = 15; this.adminRainTick = 0; this.toast("ADMIN: chuva de itens."); }
    else if (cmd === "fog") { this.adminFogT = 30; this.toast("ADMIN: nevoa pesada (30s)."); }
    else if (cmd === "waltz") { this.musicOn = true; this.musicT = 30; playWaltz(); this.toast("ADMIN: a valsa toca."); }
    else if (cmd === "double") { this.adminDoubleT = 90; this.toast("ADMIN: cupons em dobro (90s)."); }
    else if (cmd === "storm") { this.adminStormT = 25; this.toast("ADMIN: tempestade de eventos (25s)."); }
    else if (cmd === "kill") { if (e) { e.deadT = 60; e.hiddenT = 0; e.stunT = 0; e.moving = false; this.toast("ADMIN: porteira banida por 60s."); } }
    else if (cmd === "revive_porter") { if (e) { e.deadT = 0; e.stunT = 0; e.hiddenT = 0; e.x = this.farSpawn.x; e.y = this.farSpawn.y; e.tx = e.x; e.ty = e.y; e.path = []; e.targetId = null; this.toast("ADMIN: porteira ressuscitada."); } }
    else if (cmd === "freeze") { if (e) { e.stunT = 30; e.immuneT = 0; e.comboWindow = 0; this.toast("ADMIN: porteira congelada 30s."); } }
    else if (cmd === "tp" && me && e) { e.x = me.x + Math.cos(me.a) * 1.5; e.y = me.y + Math.sin(me.a) * 1.5; e.tx = e.x; e.ty = e.y; e.path = []; e.targetId = me.id; e.repathT = 0; this.toast("ADMIN: porteira teleportada ate voce."); }
    else if (cmd === "clone" && e) {
      this.entityClones.push({ ...e, x: e.x + (Math.random() * 2 - 1), y: e.y + (Math.random() * 2 - 1), tx: e.x, ty: e.y, path: [], stunT: 0, deadT: 0, hiddenT: 0, clone: true, animT: Math.random() * 3 });
      this.toast("ADMIN: copia da porteira criada.");
    }
    else if (cmd === "clearclones") { this.entityClones = []; this.toast("ADMIN: copias removidas."); }
    else if (cmd === "fast") { this.adminEntityFast = !this.adminEntityFast; this.toast("ADMIN: porteira " + (this.adminEntityFast ? "rapida" : "normal")); }
    else if (cmd === "passive") { this.adminPassive = !this.adminPassive; this.toast("ADMIN: porteira " + (this.adminPassive ? "passiva" : "agressiva")); }
    else if (cmd === "size") { this.adminScale = this.adminScale === 1 ? 1.7 : this.adminScale === 1.7 ? 0.55 : 1; this.toast("ADMIN: tamanho da porteira " + this.adminScale.toFixed(2)); }
    else if (cmd === "diff") { store.diff = (store.diff + 1) % DIFFS.length; store.write(); this.diff = DIFFS[store.diff]; this.toast("ADMIN: dificuldade " + this.diff.n); }
    else if (cmd === "floor+") { if (this.floor < 6) this.setupFloor((Math.random() * 1e9) | 0, this.floor + 1, true); }
    else if (cmd === "floor-") { if (this.floor > 1) this.setupFloor((Math.random() * 1e9) | 0, this.floor - 1, true); }
    else if (cmd === "install") { this.installed = this.need; this.toast("ADMIN: elevador completo."); }
    else if (cmd === "win") { this.closeAdmin(); this.winGame(); }
    else if (cmd === "rewind") { this.closeAdmin(); this.rewind(); }
    else if (cmd === "restart") { this.closeAdmin(); this.restartRun(); }
    else if (cmd === "revive_player" || cmd === "down_player" || cmd === "tp_player") {
      const t = this.players.find((p) => p.name.toLowerCase() === String(arg).toLowerCase());
      if (!t) this.adminMsg = "Jogador nao encontrado: " + arg;
      else if (cmd === "revive_player") { t.down = false; t.riseT = 1.1; t.sanity = 100; this.toast("ADMIN: " + t.name + " revivido."); }
      else if (cmd === "down_player") { t.down = true; t.moving = false; this.toast("ADMIN: " + t.name + " derrubado."); }
      else if (me) { t.x = me.x + 0.8; t.y = me.y; t.tx = t.x; t.ty = t.y; this.toast("ADMIN: " + t.name + " teleportado."); }
    }
    else if (cmd === "power") { this.adminToggle(arg); }
    else if (cmd === "allpowers") { for (const k of ["invis", "noclip", "speed", "infbat", "invincible", "rainbow", "party", "rain", "giant"]) this.adminPowers.add(k); this.toast("ADMIN: todos os poderes."); }
    else if (cmd === "clearpowers") { this.adminPowers.clear(); this.adminScale = 1; this.adminPassive = false; this.adminEntityFast = false; this.toast("ADMIN: poderes removidos."); }
    else if (cmd === "code") {
      const code = "E13" + Math.random().toString(36).slice(2, 6).toUpperCase();
      let all = {};
      try { all = JSON.parse(localStorage.getItem("elevador13_codes_v1") || "{}") || {}; } catch (x) {}
      all[code] = { coupons: 500, frags: 50, createdAt: new Date().toISOString(), by: who };
      try { localStorage.setItem("elevador13_codes_v1", JSON.stringify(all)); } catch (x) {}
      this.adminMsg = "Codigo criado: " + code + " (500 cupons + 50 fragmentos)";
      this.toast("Codigo: " + code);
    }
    else { this.adminMsg = "Comando desconhecido: " + cmd; return; }
    this.adminLogAdd(cmd, arg, who);
  },
  adminToggle(power) {
    const P = this.adminPowers;
    if (P.has(power)) P.delete(power); else P.add(power);
    if (power === "giant" && P.has("giant")) P.delete("tiny");
    if (power === "tiny" && P.has("tiny")) P.delete("giant");
    if ((power === "giant" || power === "tiny") && !P.has("giant") && !P.has("tiny")) this.adminScale = 1;
    this.adminLogAdd("poder", power + " " + (P.has(power) ? "ON" : "OFF"));
  },
  async adminGrant(kind) {
    const nick = String(this.adminTarget || "").trim();
    if (!nick) { this.adminMsg = "Digite o nick do alvo."; return; }
    if (this.adminBusy) return;
    let payload = null;
    if (kind === "coupons") payload = { coupons: 1000 };
    else if (kind === "frags") payload = { frags: 100 };
    else if (kind === "skin_p") payload = { skinCat: "personagem", skinId: SKINS.personagem[SKINS.personagem.length - 1].id };
    else if (kind === "skin_l") payload = { skinCat: "lanterna", skinId: SKINS.lanterna[SKINS.lanterna.length - 1].id };
    else if (kind === "skin_g") payload = { skinCat: "luvas", skinId: SKINS.luvas[SKINS.luvas.length - 1].id };
    else if (kind === "tape") payload = { tapeId: TAPES[(Math.random() * TAPES.length) | 0].id };
    else if (kind === "stats") payload = { stats: { stuns: 50, escapes: 5, tapes: 2 } };
    if (!payload) return;
    this.adminBusy = true; this.adminMsg = "Entregando...";
    const r = await account.grant(nick, payload);
    this.adminBusy = false;
    this.adminMsg = r.message || r.error || "Falhou.";
    if (r.ok) this.adminLogAdd("grant:" + kind, nick);
  },
  adminSpawnItem() {
    const me = this.me; if (!me) return;
    const a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 2.6;
    let x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r;
    if (!passable(this.grid, Math.floor(x), Math.floor(y))) { x = me.x; y = me.y; }
    const roll = Math.random();
    const type = roll < 0.55 ? "battery" : roll < 0.82 ? "pill" : "part";
    this._admId = (this._admId || 0) + 1;
    this.items.push({
      id: "adm" + this._admId, type, kind: type, objective: type === "part",
      name: type === "battery" ? "Pilha" : type === "pill" ? "Calmante" : (this.objNames[0] || "Peca"), x, y, taken: false,
    });
  },
  updateAdmin(dt) {
    for (const k of ["adminBloodT", "adminFogT", "adminStormT", "adminRainT", "adminDoubleT"]) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    if (this.adminStormT > 0) this.eventT = Math.min(this.eventT, 1.1);
    const P = this.adminPowers;
    if (!P) return;
    if (P.has("party")) this.eventT = Math.min(this.eventT, 0.8);
    if (P.has("rain")) { this.adminRainTick -= dt; if (this.adminRainTick <= 0) { this.adminRainTick = 1.15; this.adminSpawnItem(); } }
    if (P.has("giant")) this.adminScale = 1.7; else if (P.has("tiny")) this.adminScale = 0.55;
    for (const c of this.entityClones) {
      c.animT = (c.animT || 0) + dt;
      const t = this.me, d = Math.hypot(t.x - c.x, t.y - c.y);
      if (d > 1.3) { c.x += (t.x - c.x) / d * dt * 1.1; c.y += (t.y - c.y) / d * dt * 1.1; c.moving = true; c.a = Math.atan2(t.y - c.y, t.x - c.x); }
      else c.moving = false;
    }
  },
  adminFocusNick() {
    this.adminField = true;
    setTyper({
      value: this.adminTarget || "", placeholder: "nick do alvo",
      rect: { x: 340, y: 196, w: 600, h: 48 },
      onInput: (v) => { this.adminTarget = String(v || "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 18); },
      onEnter: () => { this.adminField = false; blurTyper(); },
    });
    focusTyper();
  },
  adminGrid(ctx, items, y0 = 176, cols = 3) {
    const gap = 12, x0 = 40, w = (W - 80 - gap * (cols - 1)) / cols, h = 52;
    items.forEach(([label, fn, fill, on], i) => {
      const c = i % cols, r = Math.floor(i / cols);
      hbtn(ctx, label, x0 + c * (w + gap), y0 + r * (h + 10), w, h, on ? "#4F7A56" : (fill || "#3A2E44"), () => { fn(); sfx.click(); }, { size: 13 });
    });
  },
  drawAdmin(ctx) {
    const me = this.me;
    ctx.fillStyle = "rgba(4,2,8,.9)"; ctx.fillRect(0, 0, W, H);
    ui.zone(0, 0, W, H, () => {}, { silent: true });
    panel(ctx, 16, 14, W - 32, H - 28, { r: 18, fill: "rgba(18,13,24,.98)", stroke: "rgba(197,140,232,.5)" });
    txt(ctx, "PAINEL ADMIN ABUSE", 40, 56, 28, "#F7EFE1", { font: F.d, weight: 700 });
    txt(ctx, (account.nick || "admin") + (account.cloud ? " • nuvem" : " • local") + "  |  " + (this.online ? (this.authority ? "HOST" : "CLIENTE (manda ao host)") : "OFFLINE") + "  |  andar " + this.floor + "/6", 40, 78, 13, "#C58CE8", { weight: 700 });
    hbtn(ctx, "FECHAR", W - 170, 26, 120, 40, "#8E3B2C", () => this.closeAdmin(), { size: 14 });
    const tabs = [["EVENTOS", "eventos"], ["PORTEIRA", "porteiro"], ["PARTIDA", "partida"], ["CONTAS", "contas"], ["CAOS", "caos"], ["AUDITORIA", "auditoria"]];
    tabs.forEach(([label, key], i) => {
      hbtn(ctx, label, 40 + i * 198, 94, 190, 38, this.adminTab === key ? "#6B4C8A" : "rgba(34,26,42,.95)", () => { this.adminTab = key; this.adminMsg = ""; }, { size: 13 });
    });
    const P = this.adminPowers;
    if (this.adminTab === "eventos") {
      this.adminGrid(ctx, [
        ["APAGAO", () => this.adminDo("blackout")],
        ["BATIDAS", () => this.adminDo("knocks")],
        ["SUSSURROS", () => this.adminDo("whisper")],
        ["SILHUETA", () => this.adminDo("silhouette")],
        ["LUA DE SANGUE", () => this.adminDo("blood"), "#5A2430"],
        ["CHUVA DE ITENS", () => this.adminDo("rain"), "#2F5A46"],
        ["NEVOA PESADA", () => this.adminDo("fog"), "#3A4A5E"],
        ["VALSA", () => this.adminDo("waltz"), "#4A3A5E"],
        ["CUPONS 2X", () => this.adminDo("double"), "#5A4A20"],
        ["TEMPESTADE", () => this.adminDo("storm"), "#5E2F5A"],
      ]);
      txt(ctx, "Eventos valem para a partida atual. Lua/nevoa/tempestade duram 25-90s.", 40, 430, 12, "rgba(247,239,225,.55)", { weight: 700 });
    } else if (this.adminTab === "porteiro") {
      this.adminGrid(ctx, [
        ["MATAR / BANIR 60s", () => this.adminDo("kill"), "#6E2A26"],
        ["RESSUSCITAR", () => this.adminDo("revive_porter"), "#2F5A46"],
        ["CONGELAR 30s", () => this.adminDo("freeze"), "#2F4A6E"],
        ["TELEPORTAR ATE MIM", () => this.adminDo("tp"), "#5A3A6E"],
        ["SPAWNAR COPIA", () => this.adminDo("clone"), "#4A2E5E"],
        ["LIMPAR COPIAS", () => this.adminDo("clearclones")],
        ["VELOCIDADE", () => this.adminDo("fast"), "#4A3A20", this.adminEntityFast],
        ["PASSIVO", () => this.adminDo("passive"), "#2F4A46", this.adminPassive],
        ["TAMANHO: " + this.adminScale.toFixed(2), () => this.adminDo("size"), "#4A3A5E"],
      ]);
    } else if (this.adminTab === "partida") {
      this.adminGrid(ctx, [
        ["DIFICULDADE: " + this.diff.n.toUpperCase(), () => this.adminDo("diff"), "#4A3A5E"],
        ["ANDAR +1", () => this.adminDo("floor+")],
        ["ANDAR -1", () => this.adminDo("floor-")],
        ["INSTALAR TUDO", () => this.adminDo("install"), "#2F5A46"],
        ["FORCAR VITORIA", () => this.adminDo("win"), "#2F5A46"],
        ["FORCAR REWIND", () => this.adminDo("rewind"), "#6E2A26"],
        ["REINICIAR PARTIDA", () => this.adminDo("restart"), "#5A4A20"],
      ]);
      txt(ctx, "Trocar modo/regra: use os botoes de andar e o lobby (modos extras la).", 40, 330, 12, "rgba(247,239,225,.55)", { weight: 700 });
    } else if (this.adminTab === "contas") {
      txt(ctx, "ALVO (nick da conta)", 340, 188, 11, "#C58CE8", { weight: 800 });
      panel(ctx, 340, 196, 600, 48, { r: 12, fill: "rgba(255,253,248,.95)", stroke: this.adminField ? "#C58CE8" : "rgba(197,140,232,.45)", lw: this.adminField ? 3 : 2 });
      txt(ctx, this.adminTarget || "toque para digitar", 362, 228, 17, this.adminTarget ? "#4A3428" : "#A78B75", { weight: 700 });
      ui.zone(340, 196, 600, 48, () => this.adminFocusNick(), { silent: true });
      this.adminGrid(ctx, [
        ["+1000 CUPONS", () => this.adminGrant("coupons"), "#5A4A20"],
        ["+100 FRAGMENTOS", () => this.adminGrant("frags"), "#4A2E5E"],
        ["SKIN PERSONAGEM", () => this.adminGrant("skin_p"), "#2F4A6E"],
        ["SKIN LANTERNA", () => this.adminGrant("skin_l"), "#2F4A6E"],
        ["SKIN LUVAS", () => this.adminGrant("skin_g"), "#2F4A6E"],
        ["FITA VHS", () => this.adminGrant("tape"), "#4A3A5E"],
        ["+STATS", () => this.adminGrant("stats"), "#2F5A46"],
        ["REVIVER ALVO", () => this.adminDo("revive_player", this.adminTarget), "#2F5A46"],
        ["DERRUBAR ALVO", () => this.adminDo("down_player", this.adminTarget), "#6E2A26"],
        ["TELEPORTAR ALVO", () => this.adminDo("tp_player", this.adminTarget), "#5A3A6E"],
        ["GERAR CODIGO", () => this.adminDo("code"), "#5A4A20"],
      ], 258, 3);
      if (this.adminMsg) wrap(ctx, this.adminMsg, 40, 470, W - 80, 13, 18, "#A8C8A0", { weight: 700 });
    } else if (this.adminTab === "caos") {
      this.adminGrid(ctx, [
        ["INVISIVEL", () => this.adminDo("power", "invis"), "#2F4A6E", P.has("invis")],
        ["NO-CLIP", () => this.adminDo("power", "noclip"), "#2F4A6E", P.has("noclip")],
        ["VELOCIDADE 5x", () => this.adminDo("power", "speed"), "#5A4A20", P.has("speed")],
        ["BATERIA INFINITA", () => this.adminDo("power", "infbat"), "#5A4A20", P.has("infbat")],
        ["INVENCIVEL", () => this.adminDo("power", "invincible"), "#2F5A46", P.has("invincible")],
        ["PORTEIRO GIGANTE", () => this.adminDo("power", "giant"), "#4A2E5E", P.has("giant")],
        ["PORTEIRO MINI", () => this.adminDo("power", "tiny"), "#4A2E5E", P.has("tiny")],
        ["ARCO-IRIS", () => this.adminDo("power", "rainbow"), "#5E2F5A", P.has("rainbow")],
        ["FESTA (eventos)", () => this.adminDo("power", "party"), "#5E2F5A", P.has("party")],
        ["CHUVA CONSTANTE", () => this.adminDo("power", "rain"), "#2F5A46", P.has("rain")],
        ["TODOS OS PODERES", () => this.adminDo("allpowers"), "#6B4C8A"],
        ["LIMPAR PODERES", () => this.adminDo("clearpowers"), "#6E2A26"],
      ]);
    } else {
      txt(ctx, "AUDITORIA (ultimas acoes desta sessao)", 40, 170, 16, "#C58CE8", { weight: 800 });
      if (!this.adminLog.length) txt(ctx, "Nenhuma acao ainda.", 40, 200, 13, "rgba(247,239,225,.5)", { weight: 700 });
      this.adminLog.forEach((l, i) => {
        txt(ctx, l.at + "  " + l.who + "  " + l.cmd, 40, 200 + i * 18, 12, i % 2 ? "rgba(247,239,225,.75)" : "#F7EFE1", { weight: 700 });
      });
      txt(ctx, "No online, o host valida e aplica. Concessoes de conta gravam no perfil do nick.", 40, H - 40, 12, "rgba(247,239,225,.5)", { weight: 700 });
    }
  },
  drawPause(ctx) {
    ctx.fillStyle = "rgba(6,4,10,.84)"; ctx.fillRect(0, 0, W, H);
    txt(ctx, "PAUSADO", W / 2, 112, 54, "#F7EFE1", { align: "center", font: F.d, weight: 700, shadow: "rgba(0,0,0,.7)", shadowY: 3 });
    txt(ctx, "a entidade espera. pacientemente.", W / 2, 144, 15, "rgba(247,239,225,.65)", { align: "center", weight: 700 });
    if (account.isAdmin()) {
      hbtn(ctx, "CONTINUAR", W / 2 - 360, 170, 340, 54, "#C27E1C", () => { this.paused = false; sfx.click(); });
      hbtn(ctx, "PAINEL ADMIN", W / 2 + 20, 170, 340, 54, "#6B4C8A", () => { this.openAdmin(); }, { size: 16 });
    } else hbtn(ctx, "CONTINUAR", W / 2 - 180, 170, 360, 54, "#C27E1C", () => { this.paused = false; sfx.click(); });
    drawSlider(ctx, PAUSE_SENS, store.sens);
    drawSlider(ctx, PAUSE_FOV, store.fov);
    hbtn(ctx, core.muted ? "SOM: OFF" : "SOM: ON", W / 2 - 180, 398, 360, 48, "#5B4A5E", () => { core.muted = !core.muted; sfx.click(); }, { size: 16 });
    hbtn(ctx, "SAIR PARA O MENU", W / 2 - 180, 458, 360, 50, "#8E3B2C", () => { NET.destroy(); this.stopAmbient(); go("menu"); });
    txt(ctx, "Olhar: arraste o lado direito (sensibilidade acima, 0.40x a 2.00x).", W / 2, 562, 14, "rgba(247,239,225,.58)", { align: "center", weight: 600 });
    txt(ctx, "PULSO: segure o botao por 1s (custa 30% da bateria; ele fica imune 10s).", W / 2, 588, 13, "rgba(232,163,61,.8)", { align: "center", weight: 700 });
    const fxLine = "Skin " + equippedSkin("personagem").n + " [" + fxSummary("personagem", store.equipped.personagem) + "]  •  " + equippedSkin("lanterna").n + " [" + fxSummary("lanterna", store.equipped.lanterna) + "]  •  " + equippedSkin("luvas").n + " [" + fxSummary("luvas", store.equipped.luvas) + "]";
    wrap(ctx, fxLine, W / 2 - 380, 614, 760, 12, 17, "rgba(168,200,160,.9)", { align: "center", weight: 700 });
  },
  drawDead(ctx) {
    ctx.fillStyle = "rgba(10,2,4,.84)"; ctx.fillRect(0, 0, W, H);
    txt(ctx, "REWIND", W / 2, 286, 84, "#F7EFE1", { align: "center", font: F.d, weight: 700 });
    txt(ctx, "sua mente nao aguenta este andar. o tempo volta.", W / 2, 336, 18, "rgba(232,163,61,.92)", { align: "center", weight: 700 });
    hbtn(ctx, "REWIND — RECOMECAR ANDAR", W / 2 - 220, 392, 440, 60, "#C27E1C", () => { sfx.rewind(); this.rewind(); });
    hbtn(ctx, "MENU", W / 2 - 120, 470, 240, 50, "#5B4A5E", () => { NET.destroy(); this.stopAmbient(); go("menu"); });
  },
  drawWon(ctx) {
    ctx.fillStyle = "rgba(10,14,8,.86)"; ctx.fillRect(0, 0, W, H);
    txt(ctx, "AMANHECER", W / 2, 250, 74, "#F7EFE1", { align: "center", font: F.d, weight: 700 });
    wrap(ctx, "Voces atravessaram os 6 andares e o elevador 13 abriu no terreo. O sol nasceu. A porteira acenou na porta... e ainda esta la quando o grupo olha para tras.", W / 2 - 320, 300, 640, 19, 29, "rgba(247,239,225,.88)", { weight: 600 });
    txt(ctx, "Fugas registradas: " + store.wins + "   |   Fitas VHS: " + store.tapes.length + "/6", W / 2, 448, 18, "#E8A33D", { align: "center", weight: 800 });
    hbtn(ctx, "JOGAR DE NOVO", W / 2 - 190, 486, 380, 58, "#6F9A66", () => { sfx.click(); this.restartRun(); });
    hbtn(ctx, "MENU", W / 2 - 120, 558, 240, 50, "#5B4A5E", () => { NET.destroy(); this.stopAmbient(); go("menu"); });
  },
};

export default gameScene;

