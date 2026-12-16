// Motor de xadrez puro: regras completas, FEN, SAN, PGN e status.
// Tabuleiro: 64 casas, indice 0 = a8 ... 63 = h1 (linha 0 no topo).

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const FILES = "abcdefgh";
export const PROMOS = ["q", "r", "b", "n"];

const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK_DIR = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIR = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const QUEEN_DIR = [...ROOK_DIR, ...BISHOP_DIR];

export const colorOf = (p) => (p ? (p === p.toUpperCase() ? "w" : "b") : null);
export const other = (c) => (c === "w" ? "b" : "w");
export const fileOf = (sq) => sq % 8;
export const rankOf = (sq) => 8 - Math.floor(sq / 8);
export const sqName = (sq) => FILES[fileOf(sq)] + rankOf(sq);
export function sqIndex(name) {
  if (!name || name.length < 2) return -1;
  const f = FILES.indexOf(name[0].toLowerCase()), r = Number(name[1]);
  if (f < 0 || r < 1 || r > 8) return -1;
  return (8 - r) * 8 + f;
}
const onBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function fromFen(fen) {
  const parts = String(fen || START_FEN).trim().split(/\s+/);
  const b = new Array(64).fill(null);
  let r = 0, c = 0;
  for (const ch of parts[0] || "") {
    if (ch === "/") { r++; c = 0; }
    else if (/\d/.test(ch)) c += Number(ch);
    else { if (onBoard(r, c)) b[r * 8 + c] = ch; c++; }
  }
  const pos = {
    b, turn: parts[1] === "b" ? "b" : "w", castling: parts[2] && parts[2] !== "-" ? parts[2] : "",
    ep: parts[3] && parts[3] !== "-" ? sqIndex(parts[3]) : -1,
    half: Number(parts[4] || 0), full: Number(parts[5] || 1),
  };
  pos.rep = [positionKey(pos)];
  return pos;
}
export function initialPos() { return fromFen(START_FEN); }

export function toFen(pos) {
  let out = "";
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = pos.b[r * 8 + c];
      if (!p) empty++;
      else { if (empty) { out += empty; empty = 0; } out += p; }
    }
    if (empty) out += empty;
    if (r < 7) out += "/";
  }
  return out + " " + pos.turn + " " + (pos.castling || "-") + " " + (pos.ep >= 0 ? sqName(pos.ep) : "-") + " " + pos.half + " " + pos.full;
}

export function positionKey(pos) {
  return pos.b.map((p) => p || ".").join("") + pos.turn + pos.castling + pos.ep;
}
function repetitionCount(pos) {
  if (!pos.rep) return 1;
  const k = positionKey(pos);
  let n = 0;
  for (const x of pos.rep) if (x === k) n++;
  return n;
}

function clonePos(pos) {
  return {
    b: pos.b.slice(), turn: pos.turn, castling: pos.castling, ep: pos.ep,
    half: pos.half, full: pos.full, rep: pos.rep ? pos.rep.slice() : [positionKey(pos)],
  };
}

export function pieceAt(pos, sq) { return pos.b[sq]; }

export function isAttacked(pos, sq, byColor) {
  const r = Math.floor(sq / 8), c = sq % 8;
  const pawn = byColor === "w" ? "P" : "p";
  const pr = byColor === "w" ? r + 1 : r - 1;
  for (const dc of [-1, 1]) if (onBoard(pr, c + dc) && pos.b[pr * 8 + c + dc] === pawn) return true;
  const kn = byColor === "w" ? "N" : "n";
  for (const [dr, dc] of KNIGHT) if (onBoard(r + dr, c + dc) && pos.b[(r + dr) * 8 + c + dc] === kn) return true;
  const king = byColor === "w" ? "K" : "k";
  for (const [dr, dc] of KING) if (onBoard(r + dr, c + dc) && pos.b[(r + dr) * 8 + c + dc] === king) return true;
  const checkDir = (dirs, types) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (onBoard(rr, cc)) {
        const p = pos.b[rr * 8 + cc];
        if (p) { if (types.includes(p)) return true; break; }
        rr += dr; cc += dc;
      }
    }
    return false;
  };
  const rookT = byColor === "w" ? ["R", "Q"] : ["r", "q"];
  const bishopT = byColor === "w" ? ["B", "Q"] : ["b", "q"];
  return checkDir(ROOK_DIR, rookT) || checkDir(BISHOP_DIR, bishopT);
}

export function kingSquare(pos, color) {
  const k = color === "w" ? "K" : "k";
  for (let i = 0; i < 64; i++) if (pos.b[i] === k) return i;
  return -1;
}
export function inCheck(pos, color = pos.turn) {
  const k = kingSquare(pos, color);
  return k >= 0 && isAttacked(pos, k, other(color));
}

function addMove(out, from, to, flag = "n", promo = null) {
  out.push({ from, to, promo, flag });
}
function pawnMoves(pos, from, r, c, out) {
  const p = pos.b[from], white = p === "P";
  const dir = white ? -1 : 1, startR = white ? 6 : 1, promoR = white ? 0 : 7;
  const one = (r + dir) * 8 + c;
  if (onBoard(r + dir, c) && !pos.b[one]) {
    if (r + dir === promoR) for (const q of PROMOS) addMove(out, from, one, "p", q);
    else addMove(out, from, one, "n");
    const two = (r + dir * 2) * 8 + c;
    if (r === startR && !pos.b[two]) addMove(out, from, two, "b");
  }
  for (const dc of [-1, 1]) {
    const rr = r + dir, cc = c + dc;
    if (!onBoard(rr, cc)) continue;
    const to = rr * 8 + cc, tp = pos.b[to];
    if (tp && colorOf(tp) !== colorOf(p)) {
      if (rr === promoR) for (const q of PROMOS) addMove(out, from, to, "p", q);
      else addMove(out, from, to, "c");
    } else if (to === pos.ep && !tp) addMove(out, from, to, "e");
  }
}
function slideMoves(pos, from, dirs, out) {
  const p = pos.b[from], r = Math.floor(from / 8), c = from % 8;
  for (const [dr, dc] of dirs) {
    let rr = r + dr, cc = c + dc;
    while (onBoard(rr, cc)) {
      const to = rr * 8 + cc, tp = pos.b[to];
      if (!tp) addMove(out, from, to, "n");
      else { if (colorOf(tp) !== colorOf(p)) addMove(out, from, to, "c"); break; }
      rr += dr; cc += dc;
    }
  }
}

export function pseudoMoves(pos, color = pos.turn) {
  const out = [];
  for (let from = 0; from < 64; from++) {
    const p = pos.b[from]; if (!p || colorOf(p) !== color) continue;
    const r = Math.floor(from / 8), c = from % 8, t = p.toLowerCase();
    if (t === "p") pawnMoves(pos, from, r, c, out);
    else if (t === "n") {
      for (const [dr, dc] of KNIGHT) if (onBoard(r + dr, c + dc)) {
        const to = (r + dr) * 8 + c + dc, tp = pos.b[to];
        if (!tp || colorOf(tp) !== color) addMove(out, from, to, tp ? "c" : "n");
      }
    }
    else if (t === "b") slideMoves(pos, from, BISHOP_DIR, out);
    else if (t === "r") slideMoves(pos, from, ROOK_DIR, out);
    else if (t === "q") slideMoves(pos, from, QUEEN_DIR, out);
    else if (t === "k") {
      for (const [dr, dc] of KING) if (onBoard(r + dr, c + dc)) {
        const to = (r + dr) * 8 + c + dc, tp = pos.b[to];
        if (!tp || colorOf(tp) !== color) addMove(out, from, to, tp ? "c" : "n");
      }
      const home = color === "w" ? 60 : 4, rookK = color === "w" ? "R" : "r";
      if (from === home) {
        if (pos.castling.includes(color === "w" ? "K" : "k") && !pos.b[home + 1] && !pos.b[home + 2] && pos.b[home + 3] === rookK &&
          !isAttacked(pos, home, other(color)) && !isAttacked(pos, home + 1, other(color)) && !isAttacked(pos, home + 2, other(color))) addMove(out, from, home + 2, "k");
        if (pos.castling.includes(color === "w" ? "Q" : "q") && !pos.b[home - 1] && !pos.b[home - 2] && !pos.b[home - 3] && pos.b[home - 4] === rookK &&
          !isAttacked(pos, home, other(color)) && !isAttacked(pos, home - 1, other(color)) && !isAttacked(pos, home - 2, other(color))) addMove(out, from, home - 2, "q");
      }
    }
  }
  return out;
}

export function makeMove(pos, m) {
  const np = clonePos(pos);
  const p = np.b[m.from];
  np.b[m.from] = null;
  if (m.flag === "e") np.b[m.to + (np.turn === "w" ? 8 : -8)] = null;
  np.b[m.to] = m.promo ? (np.turn === "w" ? m.promo.toUpperCase() : m.promo.toLowerCase()) : p;
  if (m.flag === "k") { np.b[m.to - 1] = np.b[m.to + 1]; np.b[m.to + 1] = null; }
  if (m.flag === "q") { np.b[m.to + 1] = np.b[m.to - 2]; np.b[m.to - 2] = null; }
  // direitos de roque
  let cast = np.castling;
  const rm = (ch) => { cast = cast.replace(ch, ""); };
  if (p === "K") cast = cast.replace(/[KQ]/g, "");
  if (p === "k") cast = cast.replace(/[kq]/g, "");
  if (m.from === 63 || m.to === 63) rm("K");
  if (m.from === 56 || m.to === 56) rm("Q");
  if (m.from === 7 || m.to === 7) rm("k");
  if (m.from === 0 || m.to === 0) rm("q");
  np.castling = cast;
  np.ep = m.flag === "b" ? (m.from + m.to) / 2 : -1;
  np.half = (p.toLowerCase() === "p" || m.flag === "c" || m.flag === "e") ? 0 : np.half + 1;
  if (np.turn === "b") np.full++;
  np.turn = other(np.turn);
  np.rep.push(positionKey(np));
  return np;
}

export function legalMoves(pos, color = pos.turn) {
  const out = [];
  for (const m of pseudoMoves(pos, color)) {
    const np = makeMove(pos, m);
    const k = kingSquare(np, color);
    if (k >= 0 && !isAttacked(np, k, other(color))) out.push(m);
  }
  return out;
}

export function insufficientMaterial(pos) {
  const pieces = [];
  for (let i = 0; i < 64; i++) { const p = pos.b[i]; if (p && p.toLowerCase() !== "k") pieces.push({ p: p.toLowerCase(), sq: i }); }
  if (!pieces.length) return true;
  if (pieces.length === 1 && (pieces[0].p === "b" || pieces[0].p === "n")) return true;
  if (pieces.every((x) => x.p === "b")) {
    const colors = new Set(pieces.map((x) => (Math.floor(x.sq / 8) + x.sq % 8) % 2));
    if (colors.size === 1) return true;
  }
  return false;
}

export function gameStatus(pos) {
  const moves = legalMoves(pos);
  if (!moves.length) {
    if (inCheck(pos)) return { over: true, result: "checkmate", winner: other(pos.turn), moves, reason: "xeque-mate" };
    return { over: true, result: "stalemate", winner: null, moves, reason: "afogamento" };
  }
  if (pos.half >= 100) return { over: true, result: "draw", winner: null, moves, reason: "regra dos 50 lances" };
  if (repetitionCount(pos) >= 3) return { over: true, result: "draw", winner: null, moves, reason: "repeticao tripla" };
  if (insufficientMaterial(pos)) return { over: true, result: "draw", winner: null, moves, reason: "material insuficiente" };
  return { over: false, result: null, winner: null, moves, check: inCheck(pos) };
}

export function moveToUci(m) { return sqName(m.from) + sqName(m.to) + (m.promo || ""); }
export function uciToMove(pos, uci) {
  if (!uci || uci.length < 4) return null;
  const from = sqIndex(uci.slice(0, 2)), to = sqIndex(uci.slice(2, 4)), promo = uci[4] || null;
  return legalMoves(pos).find((m) => m.from === from && m.to === to && (!promo || m.promo === promo)) || null;
}

export function san(pos, m) {
  const p = pos.b[m.from], t = p.toLowerCase();
  if (m.flag === "k") return "O-O";
  if (m.flag === "q") return "O-O-O";
  const cap = m.flag === "c" || m.flag === "e" || (pos.b[m.to] && colorOf(pos.b[m.to]) !== colorOf(p));
  let s = "";
  if (t !== "p") {
    const same = legalMoves(pos).filter((x) => !(x.from === m.from && x.to === m.to && x.promo === m.promo) && x.to === m.to && pos.b[x.from] && pos.b[x.from].toLowerCase() === t);
    if (same.length) {
      const sameFile = same.some((x) => fileOf(x.from) === fileOf(m.from));
      const sameRank = same.some((x) => Math.floor(x.from / 8) === Math.floor(m.from / 8));
      if (!sameFile) s += FILES[fileOf(m.from)];
      else if (!sameRank) s += rankOf(m.from);
      else s += sqName(m.from);
    }
    s += t.toUpperCase();
  } else if (cap) s += FILES[fileOf(m.from)];
  if (cap) s += "x";
  s += sqName(m.to);
  if (m.promo) s += "=" + m.promo.toUpperCase();
  const np = makeMove(pos, m);
  if (inCheck(np)) s += legalMoves(np).length ? "+" : "#";
  return s;
}

export function toPgn(pos, sans, headers = {}) {
  const hs = Object.entries({ Event: "Mittens Chess", Site: "Mittens Chess App", Date: new Date().toISOString().slice(0, 10).replace(/-/g, "."), Round: "1", White: "Brancas", Black: "Pretas", Result: "*", ...headers }).map(([k, v]) => `[${k} "${String(v).replace(/"/g, "'")}"]`).join("\n");
  const startTurn = pos.turn;
  let body = "", n = pos.full;
  const arr = sans.slice();
  if (startTurn === "b") { body += n + "... " + arr.shift() + " "; n++; }
  while (arr.length) {
    body += n + ". " + arr.shift();
    if (arr.length) body += " " + arr.shift();
    body += " "; n++;
  }
  return hs + "\n\n" + body.trim() + " *";
}

// perft para testes do motor
export function perft(pos, depth) {
  if (depth === 0) return 1;
  const moves = legalMoves(pos);
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) n += perft(makeMove(pos, m), depth - 1);
  return n;
}
