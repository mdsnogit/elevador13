// Configuração do Firebase.
// 1. Crie um projeto em https://console.firebase.google.com
// 2. Ative Authentication > Google e Firestore Database.
// 3. Registre um app Android com o package com.elevador13.game
//    e as digitais SHA-1/SHA-256 do keystore (veja README).
// 4. Cole aqui os dados de "Configurações do projeto > Seus apps".
// Sem apiKey, o jogo funciona offline com chat simulado.
export const firebaseConfig = {
  apiKey: "AIzaSyATu5t_QJRAn7Qm1nzKzCjeqMB3Im_deM4",
  authDomain: "elevador13dd.firebaseapp.com",
  projectId: "elevador13dd",
  storageBucket: "elevador13dd.firebasestorage.app",
  messagingSenderId: "466331658487",
  appId: "1:466331658487:web:b07f6253b536e170c38bf2",
};

// Painel admin local para testes antes de configurar o Firebase.
// Mude para false antes de publicar o APK.
export const DEV_ADMIN = true;
