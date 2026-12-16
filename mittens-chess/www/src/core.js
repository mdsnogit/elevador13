import { W, H } from "./theme.js";
import { ui, clamp } from "./ui.js";

export const core = {
  canvas: null,
  ctx: null,
  scenes: {},
  scene: null,
  sceneName: "",
  t: 0,
  flash: 0,
  audioCtx: null,
  muted: false,
  typer: null,
  typerRect: null,
  pending: null,
  // 0 = alta, 1 = média, 2 = baixa. Cai sozinho quando o aparelho sofre.
  quality: 0,
  fpsCap: 60,
  dpr: 1,
};

export function register(name, scene) { core.scenes[name] = scene; }

export function go(name, params = {}) {
  const next = core.scenes[name];
  if (!next) { console.warn("cena inexistente", name); return; }
  if (core.scene && core.scene.leave) core.scene.leave();
  core.scene = next;
  core.sceneName = name;
  core.flash = 1;
  if (next.enter) next.enter(params);
}

export function audio() {
  if (!core.audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) core.audioCtx = new AC();
  }
  if (core.audioCtx && core.audioCtx.state === "suspended") core.audioCtx.resume();
  return core.audioCtx;
}

function tone(freq, dur, type = "sine", gain = 0.08, slide = null, when = 0) {
  const ac = audio();
  if (!ac || core.muted) return;
  const t0 = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, when = 0) {
  const ac = audio();
  if (!ac || core.muted) return;
  const t0 = ac.currentTime + when;
  const n = ac.sampleRate * dur;
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const f = ac.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = 900;
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(520, 0.05, "triangle", 0.05, 640); },
  snap() { tone(300, 0.06, "square", 0.04, 420); tone(600, 0.05, "sine", 0.03, 800, 0.02); },
  coin() { tone(880, 0.08, "sine", 0.05); tone(1320, 0.1, "sine", 0.04, null, 0.06); },
  star(i = 0) { tone(660 + i * 160, 0.18, "triangle", 0.06); tone(990 + i * 160, 0.22, "sine", 0.03, null, 0.05); },
  ok() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.055, null, i * 0.09)); },
  error() { tone(220, 0.3, "sawtooth", 0.05, 90); tone(160, 0.45, "square", 0.03, 60, 0.08); },
  rewind() { noise(0.55, 0.09); tone(900, 0.5, "sine", 0.03, 180); },
  ding() { tone(1046, 0.25, "sine", 0.05); tone(1568, 0.3, "sine", 0.025, null, 0.06); },
  door() { noise(0.18, 0.03); tone(320, 0.16, "triangle", 0.03, 240); },
  motor() { tone(80, 0.5, "sawtooth", 0.025, 120); },
};

export function setTyper({ value = "", placeholder = "", onInput, onEnter, onBlur, rect = null } = {}) {
  const el = document.getElementById("typer");
  if (!el) return null;
  if (rect) core.typerRect = rect;
  el.value = value;
  el.placeholder = placeholder;
  el.oninput = () => onInput && onInput(el.value);
  el.onkeydown = (e) => {
    if (e.key === "Enter") { e.preventDefault(); onEnter && onEnter(el.value); }
  };
  el.onblur = () => onBlur && onBlur(el.value);
  el.style.display = "block";
  core.typer = el;
  positionTyper();
  return el;
}

function positionTyper() {
  const el = core.typer, r = core.typerRect, c = core.canvas;
  if (!el || !r || !c) return;
  const box = c.getBoundingClientRect();
  const k = box.width / W;
  el.style.left = box.left + r.x * k + "px";
  el.style.top = box.top + r.y * k + "px";
  el.style.width = Math.max(24, r.w * k) + "px";
  el.style.height = Math.max(24, r.h * k) + "px";
  el.style.padding = "0 " + Math.max(12, Math.round(22 * k)) + "px";
  el.style.fontSize = Math.max(16, Math.round(17 * k)) + "px";
}

export function focusTyper() {
  const el = document.getElementById("typer");
  if (!el) return;
  el.style.display = "block";
  positionTyper();
  el.readOnly = false;
  el.focus({ preventScroll: true });
  const v = el.value;
  try { el.setSelectionRange(v.length, v.length); } catch (e) {}
}

export function blurTyper() {
  const el = document.getElementById("typer");
  if (el) {
    el.blur();
    el.value = "";
    el.oninput = null;
    el.onkeydown = null;
    el.onblur = null;
    el.style.display = "none";
  }
  core.typerRect = null;
}

const DPR_STEPS = [1.5, 1.2, 1.0];

export function resize() {
  const cap = DPR_STEPS[core.quality] ?? 1.5;
  const dpr = Math.min(window.devicePixelRatio || 1, cap);
  const stage = document.getElementById("stage");
  const cw = (stage && stage.clientWidth) || window.innerWidth;
  const ch = (stage && stage.clientHeight) || window.innerHeight;
  const scale = Math.min(cw / W, ch / H);
  const dw = Math.floor(W * scale), dh = Math.floor(H * scale);
  const c = core.canvas;
  c.style.width = dw + "px";
  c.style.height = dh + "px";
  const bw = Math.floor(W * dpr), bh = Math.floor(H * dpr);
  if (c.width !== bw || c.height !== bh) {
    c.width = bw;
    c.height = bh;
  }
  core.dpr = dpr;
  const ctx = core.ctx;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  core.scale = scale;
  core.rect = c.getBoundingClientRect();
  if (core.typer) positionTyper();
}

function toLocal(ev) {
  const r = core.canvas.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
}

let last = 0, drawn = 0, avg = 16, samples = 0;
const activePointers = new Set();

function frame(ts) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = 0; return; }
  // trava em 60fps mesmo em tela de 90/120Hz: metade do trabalho de GPU
  const target = core.fpsCap >= 60 ? 15.5 : 32;
  if (drawn && ts - drawn < target) return;
  drawn = ts;
  const raw = last ? ts - last : 16;
  const dt = Math.min(0.05, raw / 1000 || 0.016);
  last = ts;
  // medidor de desempenho: baixa a resolução antes de virar carroça
  avg += (raw - avg) * 0.06;
  if (++samples > 90) {
    samples = 0;
    if (avg > 25 && core.quality < 2) { core.quality++; resize(); }
    else if (avg > 32 && core.fpsCap > 30) core.fpsCap = 30;
  }
  core.t += dt;
  if (core.flash > 0) core.flash = Math.max(0, core.flash - dt * 2.8);
  const ctx = core.ctx;
  ui.pointer.down = core.down || false;
  ui.begin();
  if (core.scene && core.scene.update) core.scene.update(dt);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (core.scene && core.scene.draw) core.scene.draw(ctx, dt);
  ctx.restore();
  if (core.flash > 0) {
    ctx.save();
    ctx.globalAlpha = core.flash * 0.85;
    ctx.fillStyle = "#F7EFE1";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

export function init(canvas) {
  core.canvas = canvas;
  core.ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 120));
  window.addEventListener("pointerdown", (ev) => {
    audio();
    if (ev.target !== core.canvas) return;
    ev.preventDefault();
    const p = toLocal(ev);
    ui.pointer.x = p.x; ui.pointer.y = p.y; ui.pointer.down = true;
    core.down = true;
    const id = ev.pointerId ?? 1;
    activePointers.add(id);
    const hit = ui.pick(p.x, p.y);
    if (hit) { if (hit.opts?.silent) sfx.click(); hit.fn && hit.fn(p); }
    if (core.scene && core.scene.down) core.scene.down(p.x, p.y, id);
  }, { passive: false });
  function endPointer(ev) {
    const id = ev.pointerId ?? 1;
    if (!activePointers.has(id)) return;
    activePointers.delete(id);
    if (!activePointers.size) { ui.pointer.down = false; core.down = false; }
    const p = toLocal(ev);
    if (core.scene && core.scene.up) core.scene.up(p.x, p.y, id);
  }
  window.addEventListener("pointerup", endPointer, { passive: true });
  window.addEventListener("pointercancel", endPointer, { passive: true });
  window.addEventListener("pointermove", (ev) => {
    const p = toLocal(ev);
    ui.pointer.x = p.x; ui.pointer.y = p.y;
    const id = ev.pointerId ?? 1;
    if (activePointers.size && !activePointers.has(id)) return;
    if (core.scene && core.scene.move) core.scene.move(p.x, p.y, id);
  }, { passive: true });
  window.addEventListener("keydown", (e) => {
    if (core.typer && document.activeElement === core.typer) return;
    if (core.scene && core.scene.key) core.scene.key(e);
  });
  requestAnimationFrame(frame);
}
