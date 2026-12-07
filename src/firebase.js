// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut } from "firebase/auth";

const firebaseConfig = {

  apiKey: "AIzaSyBI-HHubz8vbv_UE7DBZXNGTvLr8SwF5PU",
  authDomain: "radio-heaven-777.firebaseapp.com",
  projectId: "radio-heaven-777",
  storageBucket: "radio-heaven-777.firebasestorage.app",
  messagingSenderId: "772738807635",
  appId: "1:772738807635:web:8c4a16c077bb40b60113a6",
  measurementId: "G-457ES9VNVT"
};


const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const signOut = () => fbSignOut(auth);
export const getIdToken = async (user) => user ? user.getIdToken(/* forceRefresh=false */) : null;