# Elevador 13: O Ultimo Andar

Terror cooperativo 2.5D (raycast em Canvas 2D) para ate 4 jogadores. Voce e um tecnico preso num hotel onde o elevador para num andar que nao existe. Ache pecas e fusiveis (ou puxe as 2 alavancas do gerador em coop), instale no elevador e fuja andar por andar antes de o Porteiro pegar o grupo.

## Modos

- **Offline (bots)**: voce + 3 bots de IA completam o grupo ate 4. Sem internet.
- **Online (sala 4P)**: o host cria a sala e mostra um codigo de 6 letras/numeros. Os outros jogadores abrem o jogo, vao em ONLINE, digitam o codigo e entram. O host toca em PRONTO para iniciar. Conexao P2P via PeerJS/WebRTC; o host simula a entidade e os bots e sincroniza posicoes, itens e andares.
- **Dificuldade**: Normal, Pesadelo ou Pesadelo Extremo, escolhida no lobby.
- **Modos extras** (lobby): Classico, Sem Saida (sobreviva 3 minutos), Andar 13 Infinito e Abuso/Caos (eventos acelerados).

## Controles (paisagem)

- **Stick esquerdo analogico**: andar para qualquer lado.
- **Arraste em qualquer lugar da tela**: gira a camera com inercia; cima/baixo inclina ate 15 graus. Sensibilidade de 0.4 a 2.0 no menu e na pausa (multi-toque: mexer e olhar ao mesmo tempo).
- **PULSO**: segure ~1s. Gasta 30% da bateria e congela o Porteiro por 4s (+1s com lanterna lendaria). Dois pulsos em ate 2s = combo de 6s. Depois ele fica imune por 10s.
- **LANTERNA**: gasta bateria; pilhas restauram 100%. No apagao ela falha.
- **CORRER / AGACHAR**: correr acelera e faz barulho; agachar poupa sanidade e bateria.
- **INTERAGIR**: pegar pecas/fusíveis/alavancas/pilhas/calmantes/fitas, instalar no elevador, reviver caidos, entrar e sair do armario e chamar o elevador.
- **GRITAR**: chama a atencao do Porteiro (e dos aliados).
- Teclado PC: WASD/setas, Shift corre, F lanterna, E interagir, Q pulso.

## Sistemas

- **Porteiro**: corpo esquálido com costelas expostas, sangue e braços longos; animacoes de idle, perseguicao, ataque e atordoado. Aprende com o grupo; correr e gritar atraem.
- **6 andares tematicos**: Terreo, Lavanderia, Corredor dos Hospedes, Cozinha, Salao de Baile e ANDAR 13. Cada um tem paleta, nome, regra propria (apagao, nevoa, pesadelo), mapas e objetivos (pecas, fusiveis ou 2 alavancas em coop).
- **Armarios**: esconda-se para o Porteiro perder seu rastro; espie pelas frestas.
- **Eventos aleatorios**: apagao, batidas, sussurros, silhueta falsa e entidade que some e reaparece.
- **Fitas VHS**: 6 fitas escondidas contam a historia do hotel; ficam salvas.
- **Sanidade**: cai no escuro e perto dele. Zero = REWIND (o andar recomeca).
- **Missoes**: diarias, semanais e permanentes dao Cupons.
- **Roleta do 13**: Personagens, Lanternas e Luvas nas raridades Comum, Rara, Epica e Lendaria. Duplicatas viram fragmentos (100 = 1 giro). Pity garante Rara+ a cada 10 giros. Giros de 1x (100 Cupons) e 10x (900 Cupons).
- **Intro cinematica**: logo Udac Games, drone sobre o hotel e o Porteiro acenando na janela. Completa na primeira vez, curta depois (toque para pular).
- **Progressao**: 6 andares ate o amanhecer. Save local (`elevador13_horror_v3`) guarda nome, sensibilidade, FOV, andares, cupons, fragmentos, skins e fitas.

## Contas, extras e admin

- **Conta**: nick unico (3-18 letras/numeros/_), senha minima 6. O nick `cdxizz` e reservado e usa um e-mail de recuperacao dedicado (definido em `www/src/account.js`).
- **Nuvem**: com `firebaseConfig` preenchido em `www/config.js`, contas usam Firebase Auth + Firestore (`usernames/{nick}` e `profiles/{uid}`). Sem config, tudo funciona local no aparelho.
- **Admin**: o botao ADMIN aparece na partida e abre o painel (eventos, porteiro, partida, contas, caos e auditoria). No modo local, `cdxizz` e admin. Na nuvem, a autoridade vem do documento `admins/{uid}` criado no console do Firebase; nunca apenas do nick.
- **Extras** (botao EXTRAS no menu): login diario com streak, conquistas/titulos, loja de consumiveis, codigos de resgate, amigos/presentes, ranking local, temporada, diario/bestiario e eventos globais por horario.

## Build do APK

O APK e compilado na nuvem pelo GitHub Actions, nunca no celular:

1. Abra o repositorio no GitHub.
2. **Actions -> Build APK -> Run workflow** (push em `main` tambem dispara).
3. Baixe o artifact **Elevador13-APK** e instale `Elevador13.apk`.

A keystore de demonstracao em `signing/elevador13.p12` (senha `elevador13`) mantem a mesma assinatura entre builds, entao o APK novo instala por cima do antigo preservando dados locais. Troque a keystore antes de publicar na Play Store.

## Notas tecnicas

- Sem Phaser/3D: raycaster proprio em Canvas 2D, sprites e texturas pre-renderizados em cache.
- Arte procedural em canvas (`horrorArt.js`): porteiro, sobreviventes, maos em 1a pessoa, texturas e cenarios.
- Codigo dividido em `horrorData.js`, `progress.js`, `horrorNet.js`, `horrorUi.js`, `horrorArt.js`, `horrorGame.js` e `scenes/horror.js`.
- Online P2P via PeerJS (WebRTC) com host autoritativo. Sem internet, use o modo offline.
