import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { AnimatePresence, motion } from "motion/react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import {
  db,
  signInWithGoogle,
  signUpWithEmail,
  signInWithEmail,
  signOutUser,
  subscribeAuth,
  completeRedirectIfAny,
} from "../lib/firebase";
import { emptyProfile } from "../lib/stages";
import { fetchBlockState } from "../lib/blocks";
import { syncPeerProfile } from "../features/network/services/networkStore";

const THEME_KEY = "careermitra:theme";
const OWNER_EMAIL = "i.doshi30@gmail.com";
const AuthContext = createContext(null);

function applyThemeToDom(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  document.documentElement.classList.toggle("dark", next === "dark");
}

function readStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return "light";
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore request timed out")), ms)),
  ]);
}

async function getFirestoreProfile(uid) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { ...emptyProfile(), ...snap.data() };
}

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayDateStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function ensureFirestoreProfile(user) {
  const today = todayDateStr();
  const existing = await getFirestoreProfile(user.uid);

  if (existing) {
    if (existing.lastActiveDate !== today) {
      const nextStreak =
        existing.lastActiveDate === yesterdayDateStr() ? (existing.streak || 0) + 1 : 1;
      const updated = {
        ...existing,
        streak: nextStreak,
        lastActiveDate: today,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(
        doc(db, "users", user.uid),
        { streak: nextStreak, lastActiveDate: today, updatedAt: updated.updatedAt },
        { merge: true }
      );
      void syncPeerProfile(user.uid, updated);
      return updated;
    }
    void syncPeerProfile(user.uid, existing);
    return existing;
  }

  const now = new Date().toISOString();
  const fresh = {
    ...emptyProfile(),
    displayName: user.displayName || "",
    email: user.email || "",
    photoURL: user.photoURL || "",
    streak: 1,
    lastActiveDate: today,
    onboardingComplete: false,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, "users", user.uid), fresh);
  void syncPeerProfile(user.uid, fresh);
  return fresh;
}

async function saveFirestoreProfile(uid, patch) {
  const ref = doc(db, "users", uid);
  await withTimeout(
    setDoc(ref, { ...patch, updatedAt: new Date().toISOString() }, { merge: true }),
    10000
  );
  const updated = await withTimeout(getFirestoreProfile(uid), 10000);
  if (updated) {
    void syncPeerProfile(uid, updated);
  }
  return updated;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claims, setClaims] = useState({});
  const [blockedIds, setBlockedIds] = useState([]);
  const [blockedByIds, setBlockedByIds] = useState([]);
  const [blockedPeople, setBlockedPeople] = useState([]);
  const [theme, setThemeState] = useState(() => {
    const initial = readStoredTheme();
    applyThemeToDom(initial);
    return initial;
  });
  const [toast, setToastState] = useState(null);

  const showToast = useCallback((message, tone = "info") => {
    setToastState({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const duration = toast.tone === "error" ? 4200 : 3400;
    const timer = setTimeout(() => setToastState(null), duration);
    return () => clearTimeout(timer);
  }, [toast]);

  const setTheme = useCallback((nextTheme) => {
    const normalized = nextTheme === "dark" ? "dark" : "light";
    setThemeState(normalized);
    applyThemeToDom(normalized);
    try {
      localStorage.setItem(THEME_KEY, normalized);
    } catch {}
  }, []);

  const refreshBlocks = useCallback(async () => {
    if (!user) {
      setBlockedIds([]);
      setBlockedByIds([]);
      setBlockedPeople([]);
      return;
    }
    try {
      const state = await fetchBlockState(user.uid);
      setBlockedIds(state.blocked);
      setBlockedByIds(state.blockedBy);
      setBlockedPeople(state.blockedPeople || []);
    } catch {
      // The blocks collection may not exist before the rules are deployed.
      setBlockedIds([]);
      setBlockedByIds([]);
      setBlockedPeople([]);
    }
  }, [user]);

  useEffect(() => {
    void refreshBlocks();
  }, [refreshBlocks]);

  // Roles are issued by Firebase as signed custom claims, not stored in the
  // user-writable profile document.
  useEffect(() => {
    let active = true;
    if (!user) {
      setClaims({});
      return () => {
        active = false;
      };
    }
    user
      .getIdTokenResult()
      .then((result) => {
        if (active) setClaims(result.claims || {});
      })
      .catch(() => {
        if (active) setClaims({});
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    let active = true;
    completeRedirectIfAny();

    const unsub = subscribeAuth(async (fbUser) => {
      if (!active) return;
      if (fbUser) {
        setUser(fbUser);

        const fallback = {
          ...emptyProfile(),
          displayName: fbUser.displayName || "",
          email: fbUser.email || "",
          photoURL: fbUser.photoURL || "",
        };

        try {
          const p = await withTimeout(ensureFirestoreProfile(fbUser), 6000);
          if (!active) return;
          setProfile(p);
          if (p.theme === "light" || p.theme === "dark") {
            setTheme(p.theme);
          }
        } catch (err) {
          console.error("Failed to load Firestore profile:", err);
          if (!active) return;
          setProfile(fallback);
        }
        setLoading(false);
        return;
      }

      setUser(null);
      setProfile(null);
      setLoading(false);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [setTheme]);

  const signIn = useCallback(async () => {
    const fbUser = await signInWithGoogle();
    if (fbUser) {
      setUser(fbUser);
      const p = await withTimeout(ensureFirestoreProfile(fbUser), 6000);
      setProfile(p);
      if (p.theme === "light" || p.theme === "dark") {
        setTheme(p.theme);
      }
    }
    return fbUser;
  }, [setTheme]);

  const signUpEmail = useCallback(
    async (email, password, displayName) => {
      const fbUser = await signUpWithEmail(email, password, displayName);
      setUser(fbUser);
      const p = await withTimeout(ensureFirestoreProfile(fbUser), 6000);
      setProfile(p);
      return fbUser;
    },
    []
  );

  const signInEmail = useCallback(
    async (email, password) => {
      const fbUser = await signInWithEmail(email, password);
      setUser(fbUser);
      const p = await withTimeout(ensureFirestoreProfile(fbUser), 6000);
      setProfile(p);
      if (p.theme === "light" || p.theme === "dark") {
        setTheme(p.theme);
      }
      return fbUser;
    },
    [setTheme]
  );

  const signOut = useCallback(async () => {
    setUser(null);
    setProfile(null);
    await signOutUser();
  }, []);

  const saveProfile = useCallback(
    async (patch) => {
      if (!user) throw new Error("Not signed in");
      const next = await saveFirestoreProfile(user.uid, patch);
      setProfile(next);
      return next;
    },
    [user]
  );

  const needsOnboarding = Boolean(user && profile && profile.onboardingComplete === false);

  // The owner email mirrors the Firestore rules bootstrap fallback, so the
  // owner can reach the admin console before running scripts/set-claims.mjs.
  // Firestore still enforces authorization on the server; this only drives UI.
  const ownerEmail = String(claims.email || user?.email || "").toLowerCase();
  const isOwner = ownerEmail === OWNER_EMAIL;
  const isSuperAdmin = claims.superAdmin === true || isOwner;
  const isAdmin = isSuperAdmin || claims.admin === true || Boolean(profile?.isAdmin);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        needsOnboarding,
        claims,
        isAdmin,
        isSuperAdmin,
        blockedIds,
        blockedByIds,
        blockedPeople,
        refreshBlocks,
        theme,
        setTheme,
        signIn,
        signUpEmail,
        signInEmail,
        signOut,
        saveProfile,
        showToast,
      }}
    >
      {children}
      <div className="fixed top-4 md:top-6 inset-x-0 z-[200] flex justify-center px-md pointer-events-none">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              id="cm-toast"
              role={toast.tone === "error" ? "alert" : "status"}
              aria-live={toast.tone === "error" ? "assertive" : "polite"}
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className={`pointer-events-auto cm-surface border-2 cm-shadow-2 rounded-md px-lg py-md max-w-[min(92vw,520px)] flex items-center gap-sm font-body text-body-md ${
                toast.tone === "error" ? "cm-danger-ink" : "cm-text"
              }`}
              style={{
                borderColor: toast.tone === "error" ? "var(--danger)" : "#8B5CF6",
              }}
            >
              <span
                className="material-symbols-outlined text-headline-sm shrink-0"
                style={{ color: toast.tone === "error" ? "var(--danger)" : "#8B5CF6" }}
                aria-hidden="true"
              >
                {toast.tone === "error" ? "error" : "check_circle"}
              </span>
              <span className="flex-1 text-left">{toast.message}</span>
              <button
                type="button"
                onClick={() => setToastState(null)}
                aria-label="Dismiss notification"
                className="shrink-0 cm-muted hover:cm-text p-0.5 leading-none"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
