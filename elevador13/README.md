# Elevador 13: O Ultimo Andar

Terror cooperativo 2.5D (raycast em Canvas 2D) para ate 4 jogadores. Voce e um tecnico preso num hotel onde o elevador para num andar que nao existe. Ache as 4 pecas, instale no elevador e fuja pelo andar 13 antes de a entidade do porteiro pegar o grupo.

## Modos

- **Offline (bots)**: voce + 3 bots de IA completam o grupo ate 4. Sem internet.
- **Online (sala 4P)**: o host cria a sala e mostra um codigo de 6 letras/numeros. Os outros jogadores abrem o jogo, vao em ONLINE, digitam o codigo e entram. O host toca em PRONTO para iniciar. Conexão P2P via PeerJS/WebRTC; o host simula a entidade e os bots e sincroniza posicoes, itens e andares.
- **Dificuldade**: Normal, Pesadelo ou Sem Saida, escolhida no lobby.

## Controles (paisagem)

- **Stick esquerdo analogico**: andar para qualquer lado.
- **Arrastar lado direito**: gira a camera (olhar analogico).
- **FOV**: botao -/+ no menu e pausa, de 60° a 110°. Correr aumenta o FOV.
- **CORRER**: liga/desliga corrida; gasta folego e faz barulho.
- **AGACHAR**: devagar e silencioso; sanidade cai menos.
- **LANTERNA**: gasta bateria. Pilhas pelo mapa restauram.
- **INTERAGIR**: pegar pecas/pilhas/calmante, reviver companheiro caido, instalar pecas e sair pelo elevador.
- **GRITAR**: chama aliados, mas atrai a entidade.
- Teclado PC: WASD/setas, Shift corre, F lanterna, E interagir.

## Sistemas

- **Sanidade**: cai no escuro e perto da entidade. Zero = REWIND (o andar recomeca).
- **Entidade**: o antigo porteiro. Aprende com o grupo; correr e gritar atraem.
- **Bots**: buscam pecas, fogem, instalam e revivem uns aos outros. No online, os bots sao simulados pelo host.
- **Progressao**: 3 andares ate o amanhecer. Save local guarda nome, FOV, dificuldade, andar maximo e fugas.

## Build do APK

O APK e compilado na nuvem pelo GitHub Actions, nunca no celular:

1. Abra o repositorio `elevador13` no GitHub.
2. **Actions -> Build APK -> Run workflow** (push em `main` tambem dispara).
3. Baixe o artifact **Elevador13-APK** e instale `Elevador13.apk`.

A keystore de demonstracao em `signing/elevador13.p12` (senha `elevador13`) mantem a mesma assinatura entre builds, entao o APK novo instala por cima do antigo preservando dados locais. Troque a keystore antes de publicar na Play Store.

## Notas tecnicas

- Sem Phaser/3D: raycaster proprio em Canvas 2D, texturas e sprites pre-renderizados em cache.
- Anti-lag: sprites estaticos em cache, sombras pre-renderizadas, resolucao adaptativa e teto de 60 FPS.
- Online nao usa Firebase para gameplay (tempo real): usa PeerJS (WebRTC) com host autoritativo. Sem internet, use o modo offline.
