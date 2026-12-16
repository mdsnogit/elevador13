# Mittens Chess

Xadrez para Android com tres modos:

- **Presencial**: dois jogadores no mesmo aparelho, tabuleiro vira a cada lance.
- **Contra bot**: 10 niveis, engine propria com alpha-beta.
- **Online**: sala por codigo P2P (PeerJS). Sala publica aparece em **Jogos agora** pelo Firestore.

Inclui **Mittens**, o gato treinador, com dicas, aulas e puzzles. Tem **premove**: arme seu lance na vez do oponente.

## Rodar no navegador

```bash
npm run serve
# abra http://127.0.0.1:8080
```

## APK

O APK e gerado pelo GitHub Actions, nunca no celular:

1. GitHub -> Actions -> **Build Mittens Chess APK** -> Run workflow.
2. Baixe o artifact **MittensChess-APK**.
3. Instale `MittensChess.apk`.

## Firebase (Jogos agora)

O app usa o mesmo projeto Firebase `elevador13dd`, com a colecao `chess_rooms`.

1. Authentication -> Sign-in method -> ative **Anonimo**.
2. Firestore Database -> Regras -> publique o conteudo de `firestore.rules`.
3. Sem isso, entrar por codigo continua funcionando; a lista publica mostra erro.

## Estrutura

- `www/src/engine.js`: regras completas, FEN, SAN, PGN, perft.
- `www/src/ai.js`: bot.
- `www/src/boardview.js`: tabuleiro Canvas.
- `www/src/pieces.js`: pecas vetoriais.
- `www/src/share.js`: PeerJS + Firestore.
- `www/src/scenes/`: telas.
- `www/src/store.js`: save local.
- `tests/engine.test.mjs`: perft, FEN, SAN e status.
