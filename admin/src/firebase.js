import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBKX6jrMsMM6jvdWzcQ_wwY6A7Wevw37To",
  authDomain: "satvic-7c0b1.firebaseapp.com",
  projectId: "satvic-7c0b1",
  storageBucket: "satvic-7c0b1.firebasestorage.app",
  messagingSenderId: "1012262463726",
  appId: "1:1012262463726:web:819eb84a5213d3c4d2abff"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const createSecondaryApp = () => {
    return initializeApp(firebaseConfig, 'Secondary_' + Date.now());
};
