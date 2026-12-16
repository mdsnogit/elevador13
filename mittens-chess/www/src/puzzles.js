// Puzzles embutidos: mate em 1 verificados pelo motor.
export const PUZZLES = [
  { id: "backrank", n: "Mate do corredor", fen: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", sol: ["a1a8"], hint: "A coluna a esta livre. O rei preto nao tem casa.", theme: "mate em 1" },
  { id: "scholar", n: "Mate do estudante", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4", sol: ["f3f7"], hint: "Dama e bispo olham para f7. Sacrifique a dama.", theme: "mate em 1" },
  { id: "queen", n: "Dama na oitava", fen: "7k/6pp/8/8/8/8/5Q2/6K1 w - - 0 1", sol: ["f2f8"], hint: "Suba a dama pela coluna f.", theme: "mate em 1" },
  { id: "rook-e", n: "Torre na oitava", fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1", sol: ["e1e8"], hint: "A torre entra na oitava com apoio do rei.", theme: "mate em 1" },
  { id: "rook-d", n: "Captura decisiva", fen: "3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", sol: ["d1d8"], hint: "Pegue a torre preta e feche a oitava.", theme: "mate em 1" },
  { id: "rook-c", n: "Torre faminta", fen: "2r3k1/5ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1", sol: ["c1c8"], hint: "Mesma ideia: capture a torre na oitava.", theme: "mate em 1" },
];
