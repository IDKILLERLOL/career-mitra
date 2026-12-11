import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  GithubAuthProvider,
  OAuthProvider,
  signInWithPopup,
  linkWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyDrhceg8gaYM9fGrUc5DYR3pBInA4Qp4AE",
  authDomain: "careermitra-app.firebaseapp.com",
  projectId: "careermitra-app",
  storageBucket: "careermitra-app.firebasestorage.app",
  messagingSenderId: "250869523941",
  appId: "1:250869523941:web:46d9c96f53cb081edabb0c",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();
export const linkedinProvider = new OAuthProvider("oidc.linkedin");

export function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export function signInWithGitHub() {
  return signInWithPopup(auth, githubProvider);
}

export function signInWithLinkedIn() {
  return signInWithPopup(auth, linkedinProvider);
}

export function linkProvider(provider) {
  if (!auth.currentUser) {
    throw new Error("User must be signed in before linking another OAuth provider.");
  }
  return linkWithPopup(auth.currentUser, provider);
}

export function logOut() {
  return signOut(auth);
}
