
import { initializeApp } from "firebase/app";

import { getAuth } from "firebase/auth";

import { getFirestore } from "firebase/firestore";

// Configurações do seu projeto Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDhKhLFj7KrAtvm7qxPU8PHBqg0hbsK3nM",
    authDomain: "runtracker5k.firebaseapp.com",
    projectId: "runtracker5k",
    storageBucket: "runtracker5k.firebasestorage.app",
    messagingSenderId: "491882448594",
    appId: "1:491882448594:web:5778935ca8fdcdbefa8f0b"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Inicializa autenticação
export const auth = getAuth(app);

// Inicializa banco de dados
export const db = getFirestore(app);
