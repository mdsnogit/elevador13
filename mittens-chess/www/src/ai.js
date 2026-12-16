// Bot de xadrez: negamax com alpha-beta, quiescencia, ordenacao e niveis.
import { legalMoves, makeMove, inCheck, other } from "./engine.js";

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const MATE = 100000;

function table(fn) { const a = new Array(64); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) a[r * 8 + c] = fn(r, c); return a; }
const PST = {
  p: table((r, c) => 12 * (6 - r) + (c >= 3 && c <= 4 ? 8 : 0) + (c === 0 || c === 7 ? -4 : 0)),
  n: table((r, c) => 30 - (Math.abs(3.5 - r) + Math.abs(3.5 - c)) * 8),
  b: table((r, c) => 24 - Math.abs(3.5 - r) * 4 - Math.abs(3.5 - c) * 2),
  r: table((r, c) => (r === 1 || r === 6 ? 12 : 0) + (c === 3 || c === 4 ? 6 : 0)),
  q: table((r, c) => 10 - (Math.abs(3.5 - r) + Math.abs(3.5 - c)) * 2),
  k: table((r, c) => (r >= 5 ? 18 : -10) + (c === 0 || c === 7 ? 8 : 0)),
};
const KING_END = table((r, c) => 40 - (Math.abs(3.5 - r) + Math.abs(3.5 - c)) * 10);

export function evaluate(pos) {
  let mat = 0;
  for (let i = 0; i < 64; i++) { const p = pos.b[i]; if (p && p.toLowerCase() !== "k") mat += VAL[p.toLowerCase()]; }
  const endgame = mat < 2600;
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = pos.b[i]; if (!p) continue;
    const t = p.toLowerCase(), white = p === p.toUpperCase();
    const idx = white ? i : (i ^ 56);
    const table = t === "k" ? (endgame ? KING_END : PST.k) : PST[t];
    const s = VAL[t] + (table ? table[idx] : 0);
    score += white ? s : -s;
  }
  const wb = pos.b.filter((p) => p === "B").length, bb = pos.b.filter((p) => p === "b").length;
  if (wb >= 2) score += 22;
  if (bb >= 2) score -= 22;
  return pos.turn === "w" ? score : -score;
}

function order(moves, pos) {
  return moves.map((m) => {
    const victim = pos.b[m.to], attacker = pos.b[m.from];
    let s = 0;
    if (victim) s += 1000 + VAL[victim.toLowerCase()] * 10 - VAL[attacker.toLowerCase()];
    if (m.promo) s += 800 + VAL[m.promo];
    if (m.flag === "k" || m.flag === "q") s += 120;
    return { m, s };
  }).sort((a, b) => b.s - a.s).map((x) => x.m);
}

let nodes = 0, deadline = 0, aborted = false;
function timeUp() { if ((nodes & 511) === 0 && Date.now() > deadline) aborted = true; return aborted; }

function quiesce(pos, alpha, beta, ply) {
  nodes++;
  if (timeUp()) return alpha;
  const stand = evaluate(pos);
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  if (ply > 4) return alpha;
  const caps = legalMoves(pos).filter((m) => pos.b[m.to] || m.promo);
  for (const m of order(caps, pos)) {
    const score = -quiesce(makeMove(pos, m), -beta, -alpha, ply + 1);
    if (aborted) return alpha;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(pos, depth, alpha, beta, ply) {
  nodes++;
  if (timeUp()) return alpha;
  const moves = legalMoves(pos);
  if (!moves.length) return inCheck(pos) ? -MATE + ply : 0;
  if (depth <= 0) return quiesce(pos, alpha, beta, 0);
  for (const m of order(moves, pos)) {
    const score = -negamax(makeMove(pos, m), depth - 1, -beta, -alpha, ply + 1);
    if (aborted) return alpha;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

const LEVELS = [
  { d: 1, t: 40, noise: 220, blunder: 0.55 },
  { d: 1, t: 60, noise: 150, blunder: 0.35 },
  { d: 2, t: 100, noise: 90, blunder: 0.2 },
  { d: 2, t: 150, noise: 55, blunder: 0.12 },
  { d: 3, t: 250, noise: 30, blunder: 0.06 },
  { d: 3, t: 350, noise: 18, blunder: 0.03 },
  { d: 4, t: 500, noise: 10, blunder: 0.01 },
  { d: 4, t: 700, noise: 5, blunder: 0 },
  { d: 5, t: 950, noise: 0, blunder: 0 },
  { d: 5, t: 1300, noise: 0, blunder: 0 },
];

export function chooseMove(pos, level = 5) {
  const cfg = LEVELS[Math.max(0, Math.min(9, Math.round(level) - 1))];
  const moves = legalMoves(pos);
  if (!moves.length) return null;
  if (moves.length === 1) return moves[0];
  if (cfg.blunder && Math.random() < cfg.blunder) return moves[(Math.random() * moves.length) | 0];

  nodes = 0; aborted = false; deadline = Date.now() + cfg.t;
  let best = moves[0], bestScore = -Infinity;
  const scored = [];
  for (let d = 1; d <= cfg.d; d++) {
    let localBest = null, localScore = -Infinity;
    const alpha0 = -Infinity;
    for (const m of order(moves, pos)) {
      const sc = -negamax(makeMove(pos, m), d - 1, -Infinity, -alpha0, 1) + (cfg.noise ? (Math.random() * cfg.noise - cfg.noise / 2) : 0);
      if (aborted) break;
      scored.push({ m, sc, d });
      if (sc > localScore) { localScore = sc; localBest = m; }
    }
    if (aborted) break;
    if (localBest) { best = localBest; bestScore = localScore; }
  }
  return best;
}

export function bestHint(pos) {
  const old = Math.random;
  try { Math.random = () => 0.5; return chooseMove(pos, 9); } finally { Math.random = old; }
}
export const LEVEL_NAMES = ["Gatinho", "Curioso", "Aprendiz", "Casual", "Medio", "Bom", "Forte", "Mestre", "Grande Mestre", "Mittens Supremo"];
