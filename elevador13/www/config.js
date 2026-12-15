// Configuração do Firebase.
// 1. Crie um projeto em https://console.firebase.google.com
// 2. Ative Authentication > Google e Firestore Database.
// 3. Registre um app Android com o package com.elevador13.game
//    e as digitais SHA-1/SHA-256 do keystore (veja README).
// 4. Cole aqui os dados de "Configurações do projeto > Seus apps".
// Sem apiKey, o jogo funciona offline com chat simulado.
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

// Painel admin local para testes antes de configurar o Firebase.
// Mude para false antes de publicar o APK.
export const DEV_ADMIN = true;
