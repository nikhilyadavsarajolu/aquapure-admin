
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBmL5oUk4gs2eSvrCoSAilxcLund6VrhQ4",
  authDomain: "aquapure-d39a6.firebaseapp.com",
  projectId: "aquapure-d39a6",
  storageBucket: "aquapure-d39a6.firebasestorage.app",
  messagingSenderId: "55107545517",
  appId: "1:55107545517:web:7d540f6217f99662385924",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
