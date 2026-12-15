# Elevador 13 — Oficina de Engenharia

Puzzle 2D em paisagem sobre consertar elevadores de hotel. Visual aconchegante, 6 hotéis, 30 fases, pets, patrocínios, chat global real e painel de administração escondido.

- Canvas 2D puro, 1280×720 virtuais, sem engine pesada.
- Capacitor 9 para o APK Android.
- Firebase opcional: login Google, chat global e moderação.
- Sem Firebase, o jogo roda offline com chat simulado e admin local.

## Estrutura

```
www/                 jogo (HTML, JS, fontes, Firebase SDK vendorizado)
  config.js          configuração do Firebase (preenchida no build)
  src/               cenas, arte, dados, rede, save
resources/           ícone e splash de origem
scripts/             injeção de config e patches do Android
signing/             keystore de demonstração (assinatura estável)
firestore.rules      regras de segurança do Firestore
.github/workflows/   build do APK na raiz do repositório
```

## Testar no navegador do celular

```bash
npm run serve
```

Abra `http://127.0.0.1:8080`. O login Google web pode ser bloqueado no navegador; o alvo real é o APK.

## Construir o APK no GitHub Actions

O repositório já contém o workflow na raiz. Não precisa instalar Android SDK.

### 1. Rodar o build

1. Abra o repositório no GitHub.
2. Vá em **Actions → Build APK → Run workflow**.
3. Espere o fim. Baixe o artifact **Elevador13-APK**.
4. Instale o `Elevador13.apk` no Android (permita instalar de fonte desconhecida).

Esse APK tem chat simulado, sem login, e painel admin local para demonstração.

### 2. Atualizações

Rode o workflow de novo. A keystore em `elevador13/signing/elevador13.p12` mantém a mesma assinatura, então o APK novo instala por cima e preserva o save local.

## Ligar o Firebase (chat real + login Google)

### 1. Criar o projeto

1. Abra <https://console.firebase.google.com> e crie um projeto.
2. Em **Authentication → Sign-in method**, ative **Google**. Escolha um e-mail de suporte.
3. Em **Firestore Database**, crie o banco em modo de produção. Região sugerida: `southamerica-east1`.

### 2. Registrar o app Android

1. Em **Project settings → Your apps → Add app → Android**.
2. Package name: `com.elevador13.game`.
3. Nickname: `Elevador 13`.
4. Clique em **Register app**.
5. Em **SHA certificate fingerprints**, adicione as duas digitais abaixo.

```
SHA-1:   8B:68:B8:85:01:EC:28:4F:B8:42:BB:A6:D9:57:8F:A6:45:AE:2C:2C
SHA-256: 88:AE:64:65:0A:66:62:A5:E0:71:AF:97:9F:CD:3A:9A:8D:5A:F5:19:9F:83:84:72:DF:22:34:77:6C:F8:C4:BB
```

6. Baixe o `google-services.json`.

### 3. Registrar o app Web

1. Em **Project settings → Your apps → Add app → Web**.
2. Apelido: `Elevador 13 Web`.
3. Copie o objeto `firebaseConfig` gerado.

### 4. Publicar as regras do Firestore

1. Em **Firestore Database → Rules**.
2. Apague o conteúdo e cole o arquivo `firestore.rules` deste repositório.
3. Clique em **Publish**.

### 5. Adicionar os secrets no GitHub

Em **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Conteúdo |
|---|---|
| `GOOGLE_SERVICES_JSON` | conteúdo completo do `google-services.json` |
| `FIREBASE_WEB_CONFIG` | JSON de uma linha do `firebaseConfig` web |

Exemplo do segundo secret:

```json
{"apiKey":"AIza...","authDomain":"seu-projeto.firebaseapp.com","projectId":"seu-projeto","storageBucket":"seu-projeto.firebasestorage.app","messagingSenderId":"123","appId":"1:123:android:abc"}
```

Rode **Actions → Build APK** de novo. Agora o APK tem login Google, chat real e banimentos que sobrevivem a reinstalar.

### 6. Virar administrador

1. Instale o APK com Firebase e entre com Google.
2. No console do Firestore, abra a coleção `players`.
3. Copie o ID do documento da sua conta (o UID do Firebase Auth).
4. Crie a coleção `admins` com documento de ID igual ao UID. Pode adicionar o campo `name`.
5. No jogo, abra o chat e digite:

```
/elevador13 --override
```

O comando é interceptado no aparelho e nunca vai para o servidor. A permissão real vem do documento `admins/{uid}` e das regras do Firestore.

## O que o painel admin faz

- Banir todos ou um jogador específico.
- Duração: 30s, 5min, 30min, 1h, 24h, permanente ou valor personalizado em segundos, minutos ou horas.
- Desbanir, inclusive o ban global.
- Publicar aviso falso de ban por até 30 minutos, para todos ou um jogador. Aparece a cada abertura do jogo enquanto estiver válido.
- Silenciar jogador no chat.
- Remover mensagem individual do chat.
- Enviar mensagem como SISTEMA para todos.
- Dar moedas ou pets para um jogador (chega no próximo login).
- Ver registro de auditoria de todas as ações.

## Segurança e limites

- As regras do Firestore são a autoridade. `DEV_ADMIN` só funciona no modo offline, sem Firebase; o build com Firebase troca para `false`.
- O comando secreto só abre a interface. Sem `admins/{uid}`, as escritas são negadas.
- Banimento é aplicado no cliente e nas regras do chat. Um APK modificado ainda pode jogar offline; não existe DRM em app local.
- A keystore em `signing/elevador13.p12` é de demonstração, com senha `elevador13`. Ela dá assinatura estável entre builds, então atualizações instalam por cima sem perder o save local. Para publicar na Play Store, troque a keystore, guarde a nova e atualize as digitais SHA no Firebase.
- Nunca suba `google-services.json` nem senhas para o repositório. Use os secrets do GitHub.

## Se algo falhar

- **Login Google falha no APK:** confira o package `com.elevador13.game`, as digitais SHA-1/SHA-256 e se o secret `GOOGLE_SERVICES_JSON` é o arquivo inteiro. Ative o provedor Google em Authentication.
- **Chat vazio ou "permissão negada":** publique as regras do `firestore.rules` e faça login. O chat global exige conta Google para escrever.
- **Comando secreto não abre o painel:** crie `admins/{seu-uid}` no Firestore. O UID aparece em Authentication ou na coleção `players`.
- **Build falhou no Gradle:** veja o log do step "Build release APK". O projeto usa JDK 21 e compileSdk 37, baixados pelo runner.
- **Aviso falso não aparece:** ele só aparece se `expiresAt` ainda não venceu e o alvo é `all` ou o seu UID.

## Comandos úteis

```bash
npm run serve       # servidor local em 127.0.0.1:8080
npm run android:add # gera a pasta android (uma vez)
npm run assets      # regenera ícones e splash
```

## Créditos técnicos

Capacitor, Canvas 2D, Firebase, Web Audio. Feito para rodar leve em celular.
