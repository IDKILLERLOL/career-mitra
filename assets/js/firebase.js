/* CareerMitra — Firebase setup.
 *
 * Config comes from the project's own lib/firebase.js, which already holds the
 * live keys for the careermitra-app project. Nothing is duplicated here.
 *
 * Fallback: if lib/firebase.js is missing or fails to load, an inline config can
 * be supplied instead — fill INLINE_CONFIG below, or set
 * window.__CM_FIREBASE_CONFIG__ in a local file loaded before this one.
 *
 * If neither works the app runs in Preview mode against localStorage, and every
 * page says so. Preview mode never pretends to be signed in.
 *
 * These keys are public by design for Firebase web apps; access is enforced by
 * firestore.rules, not by hiding them. See docs/FIREBASE-SETUP.md.
 */
(function () {
  var INLINE_CONFIG = {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
  };

  if (window.__CM_FIREBASE_CONFIG__) {
    INLINE_CONFIG = Object.assign({}, INLINE_CONFIG, window.__CM_FIREBASE_CONFIG__);
  }

  /* Version must match lib/firebase.js, or auth instances and their functions
     come from different SDK copies and every call fails. */
  var SDK = "https://www.gstatic.com/firebasejs/11.0.0";

  /* Resolve the shared config against this script, not the page, so the same
     path works from / and from /app/. */
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || location.href;
  var LIB_URL = new URL("../../lib/firebase.js", SCRIPT_SRC).href;

  var state = {
    configured: null, // null = not checked yet
    auth: null,
    db: null,
    authFns: null,
    dbFns: null,
  };

  function inlineReady() {
    return Boolean(INLINE_CONFIG.apiKey && INLINE_CONFIG.projectId && INLINE_CONFIG.appId);
  }

  /* Resolves true when a real backend is available. Safe to call repeatedly. */
  async function init() {
    if (state.configured !== null) return state.configured;

    var authMod;
    var dbMod;
    try {
      authMod = await import(SDK + "/firebase-auth.js");
      dbMod = await import(SDK + "/firebase-firestore.js");
    } catch (e) {
      state.configured = false;
      return false;
    }

    /* 1. The project's own config. */
    try {
      var lib = await import(LIB_URL);
      if (lib && lib.auth && lib.db) {
        state.auth = lib.auth;
        state.db = lib.db;
        state.authFns = authMod;
        state.dbFns = dbMod;
        state.configured = true;
        return true;
      }
    } catch (e) {
      /* fall through to the inline config */
    }

    /* 2. Inline config. */
    if (!inlineReady()) {
      state.configured = false;
      return false;
    }

    try {
      var appMod = await import(SDK + "/firebase-app.js");
      var app = appMod.initializeApp(INLINE_CONFIG);
      state.auth = authMod.getAuth(app);
      state.db = dbMod.getFirestore(app);
      state.authFns = authMod;
      state.dbFns = dbMod;
      state.configured = true;
      return true;
    } catch (e) {
      state.configured = false;
      return false;
    }
  }

  window.CMFirebase = {
    init: init,

    /* Only meaningful after init(). */
    get isConfigured() {
      return state.configured === true;
    },

    get auth() {
      return state.auth;
    },

    get db() {
      return state.db;
    },

    get authFns() {
      return state.authFns;
    },

    get dbFns() {
      return state.dbFns;
    },

    /* Google popup, falling back to a redirect when the popup is blocked. */
    async signInWithGoogle() {
      if (!(await init())) throw new Error("Firebase is not configured.");
      var provider = new state.authFns.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      try {
        var result = await state.authFns.signInWithPopup(state.auth, provider);
        return result.user;
      } catch (err) {
        if (err.code === "auth/popup-blocked") {
          await state.authFns.signInWithRedirect(state.auth, provider);
          return null; // the redirect takes over
        }
        throw err;
      }
    },

    async signOut() {
      if (!(await init())) return;
      await state.authFns.signOut(state.auth);
    },

    /* Calls back with the user (or null) now and on every auth change.
       Also completes a pending redirect sign-in. */
    async onAuth(callback) {
      if (!(await init())) {
        callback(null);
        return;
      }
      state.authFns.onAuthStateChanged(state.auth, callback);
      try {
        await state.authFns.getRedirectResult(state.auth);
      } catch (e) {
        /* A cancelled redirect is not an error worth surfacing. */
      }
    },
  };
})();
