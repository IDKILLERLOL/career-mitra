import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signOut as fbSignOut,
  onAuthStateChanged,
} from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, getToken } from "firebase/app-check";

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
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

// App Check attests that requests come from the real app. Set
// VITE_RECAPTCHA_SITE_KEY after registering the app in the Firebase console;
// until then this stays null and the API layer simply skips the header.
const recaptchaSiteKey = import.meta.env?.VITE_RECAPTCHA_SITE_KEY;
export const appCheck = recaptchaSiteKey
  ? (() => {
      try {
        if (import.meta.env.DEV) {
          self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
        }
        return initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
          isTokenAutoRefreshEnabled: true,
        });
      } catch (err) {
        console.warn("App Check could not start:", err);
        return null;
      }
    })()
  : null;

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    if (err.code === "auth/popup-blocked") {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw err;
  }
}

export async function completeRedirectIfAny() {
  try {
    await getRedirectResult(auth);
  } catch {
    // Ignore cancelled redirect
  }
}

export async function signUpWithEmail(email, password, displayName) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) {
    await updateProfile(cred.user, { displayName });
  }
  await sendVerificationEmailWithFallback(cred.user).catch(() => {});
  return cred.user;
}

/**
 * Sends the verification link through our Gmail API endpoint. If the server
 * sender is not configured yet, fall back to Firebase's built-in mailer so
 * signup never silently loses its verification step.
 */
async function sendVerificationEmailWithFallback(user) {
  try {
    const headers = { "Content-Type": "application/json" };
    const idToken = await user.getIdToken();
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    if (appCheck) {
      const { token } = await getToken(appCheck, false);
      if (token) headers["X-Firebase-AppCheck"] = token;
    }
    const res = await fetch("/api/send-verification-email", { method: "POST", headers });
    if (!res.ok) throw new Error("GMAIL_SEND_FAILED");
  } catch {
    await sendEmailVerification(user);
  }
}

export async function sendVerificationEmail() {
  if (!auth.currentUser) throw new Error("Not signed in");
  await sendVerificationEmailWithFallback(auth.currentUser);
}

export async function signInWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export function signOutUser() {
  return fbSignOut(auth);
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
