// Testes do motor: perft, FEN, SAN e status.
import { initialPos, fromFen, toFen, perft, legalMoves, makeMove, san, gameStatus } from "../www/src/engine.js";

let fails = 0;
const ok = (n, c, e = "") => { console.log((c ? "PASS " : "FAIL ") + n + (e ? " — " + e : "")); if (!c) fails++; };

const p = initialPos();
ok("perft inicial 1", perft(p, 1) === 20);
ok("perft inicial 2", perft(p, 2) === 400);
ok("perft inicial 3", perft(p, 3) === 8902);
ok("perft inicial 4", perft(p, 4) === 197281, String(perft(p, 4)));
const kiwi = fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
ok("perft kiwipete 1", perft(kiwi, 1) === 48);
ok("perft kiwipete 2", perft(kiwi, 2) === 2039);
ok("perft kiwipete 3", perft(kiwi, 3) === 97862);
const p3 = fromFen("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1");
ok("perft posicao 3", perft(p3, 4) === 43238, String(perft(p3, 4)));
ok("FEN ida e volta", toFen(fromFen(toFen(p))) === toFen(p));
const mate = fromFen("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1");
const m = legalMoves(mate).find((x) => san(mate, x) === "Ra8#");
ok("SAN mate", !!m);
if (m) ok("status checkmate", gameStatus(makeMove(mate, m)).result === "checkmate");
const stale = fromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
ok("status afogamento", gameStatus(stale).result === "stalemate");
console.log(fails ? fails + " FALHAS" : "ALL-DONE");
process.exit(fails ? 1 : 0);
