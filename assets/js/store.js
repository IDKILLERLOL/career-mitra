/* CareerMitra — data layer.
 *
 * One interface, two backends:
 *   • Firestore  — when a Firebase config is present and a user is signed in
 *   • Preview    — localStorage, so the UI is reviewable before Firebase exists
 *
 * Every page talks to CMStore only. Nothing else touches Firestore directly.
 */
(function () {
  var LOCAL_KEY = "careermitra:profile";
  var PREVIEW_KEY = "careermitra:preview";

  function previewRequested() {
    try {
      return sessionStorage.getItem(PREVIEW_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  /* Life stages drive navigation and feature availability (UI/UX plan §3.2). */
  var STAGES = [
    {
      id: "child",
      label: "Child",
      blurb: "Learning and curiosity, with a little structure.",
      accentVar: "--stage-child",
      nav: ["home", "learn", "goals"],
      detail: "School student",
    },
    {
      id: "student",
      label: "Student",
      blurb: "Syllabus, quizzes and scholarships in one place.",
      accentVar: "--stage-student",
      nav: ["home", "learn", "goals", "world"],
      detail: "Class 12 · NEET 2027",
    },
    {
      id: "young-pro",
      label: "Young Pro",
      blurb: "First job, first salary, first big decisions.",
      accentVar: "--stage-young-pro",
      nav: ["home", "learn", "goals", "world", "money"],
      detail: "Software Engineer · Bengaluru",
    },
    {
      id: "adult",
      label: "Adult",
      blurb: "Long-term goals, money and people who open doors.",
      accentVar: "--stage-adult",
      nav: ["home", "learn", "goals", "world", "money"],
      detail: "Product Manager · Pune",
    },
  ];

  /* Sections that exist today. Everything else is honestly marked "Soon". */
  var BUILT = ["home", "profile"];

  var NAV_META = {
    home: { label: "Home", icon: "home", href: "dashboard.html" },
    learn: { label: "Learn", icon: "school", href: null },
    goals: { label: "Goals", icon: "flag", href: null },
    world: { label: "World", icon: "public", href: null },
    money: { label: "Money", icon: "payments", href: null },
    profile: { label: "Profile", icon: "person", href: "profile.html" },
  };

  function getStage(id) {
    for (var i = 0; i < STAGES.length; i++) {
      if (STAGES[i].id === id) return STAGES[i];
    }
    return STAGES[1];
  }

  function emptyProfile() {
    return {
      displayName: "",
      email: "",
      photoURL: "",
      stage: "student",
      subRole: "",
      city: "",
      bio: "",
      skills: [],
      xp: 0,
      streak: 0,
      theme: "light",
    };
  }

  /* Seed used only in Preview mode, so the dashboard shows a real layout.
     It is always labelled as preview data in the UI. */
  function previewProfile() {
    return {
      displayName: "Riya Sharma",
      email: "riya.sharma@example.com",
      photoURL: "",
      stage: "student",
      subRole: "Class 12 · PCB",
      city: "Lucknow",
      bio: "Preparing for NEET 2027. Physics is finally starting to make sense.",
      skills: ["Physics", "Organic Chemistry", "Biology"],
      xp: 1240,
      streak: 12,
      theme: "light",
    };
  }

  /* ---- Backends --------------------------------------------------------------- */

  var local = {
    async getProfile() {
      try {
        var raw = localStorage.getItem(LOCAL_KEY);
        if (!raw) {
          var seeded = previewProfile();
          localStorage.setItem(LOCAL_KEY, JSON.stringify(seeded));
          return seeded;
        }
        return Object.assign(emptyProfile(), JSON.parse(raw));
      } catch (e) {
        return previewProfile();
      }
    },
    async saveProfile(patch) {
      var current = await local.getProfile();
      var next = Object.assign({}, current, patch);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      return next;
    },
  };

  var firestore = {
    async _ref(uid) {
      await window.CMFirebase.init();
      var dbFns = window.CMFirebase.dbFns;
      return { dbFns: dbFns, ref: dbFns.doc(window.CMFirebase.db, "users", uid) };
    },

    async getProfile(uid) {
      var r = await firestore._ref(uid);
      var snap = await r.dbFns.getDoc(r.ref);
      if (!snap.exists()) return null;
      return Object.assign(emptyProfile(), snap.data());
    },

    /* Creates the user document on first sign-in. Never overwrites an
       existing profile — a returning user keeps their stage, XP and history. */
    async ensureProfile(user) {
      var existing = await firestore.getProfile(user.uid);
      if (existing) return existing;

      var fresh = emptyProfile();
      fresh.displayName = user.displayName || "";
      fresh.email = user.email || "";
      fresh.photoURL = user.photoURL || "";
      fresh.createdAt = new Date().toISOString();
      fresh.updatedAt = fresh.createdAt;

      var r = await firestore._ref(user.uid);
      await r.dbFns.setDoc(r.ref, fresh);
      return fresh;
    },

    async saveProfile(uid, patch) {
      var r = await firestore._ref(uid);
      await r.dbFns.setDoc(
        r.ref,
        Object.assign({}, patch, { updatedAt: new Date().toISOString() }),
        { merge: true }
      );
      return firestore.getProfile(uid);
    },
  };

  /* ---- Public API ------------------------------------------------------------- */

  var session = { user: null, preview: false };

  window.CMStore = {
    STAGES: STAGES,
    BUILT: BUILT,
    NAV_META: NAV_META,
    getStage: getStage,
    emptyProfile: emptyProfile,

    session: session,

    isPreview: function () {
      return session.preview;
    },

    /* Resolves { user, profile, preview } for the current page.
       In Preview mode it returns the seeded profile instead of redirecting. */
    async ready() {
      /* Preview survives navigation within the tab, so "look around first"
         keeps working across pages. It never outlives the tab. */
      if (previewRequested()) {
        session.preview = true;
        return { user: null, profile: await local.getProfile(), preview: true };
      }

      /* Configured means lib/firebase.js loaded with real keys, or an inline
         config was supplied. Otherwise the app stays in Preview mode. */
      var configured = window.CMFirebase ? await window.CMFirebase.init() : false;
      if (!configured) {
        session.preview = true;
        return { user: null, profile: await local.getProfile(), preview: true };
      }

      var user = await new Promise(function (resolve) {
        window.CMFirebase.onAuth(function (u) {
          resolve(u);
        });
      });

      if (!user) {
        session.preview = false;
        return { user: null, profile: null, preview: false };
      }

      session.user = user;
      var profile = await firestore.ensureProfile(user);
      return { user: user, profile: profile, preview: false };
    },

    async saveProfile(patch) {
      if (session.preview || !session.user) {
        var next = await local.saveProfile(patch);
        return next;
      }
      return firestore.saveProfile(session.user.uid, patch);
    },

    async signIn() {
      return window.CMFirebase.signInWithGoogle();
    },

    async signOut() {
      session.preview = false;
      try {
        sessionStorage.removeItem(PREVIEW_KEY);
      } catch (e) {}
      if (!window.CMFirebase || !(await window.CMFirebase.init())) return;
      await window.CMFirebase.signOut();
    },

    /* Preview mode is entered deliberately from the sign-in page. */
    usePreview: function () {
      session.preview = true;
      try {
        sessionStorage.setItem(PREVIEW_KEY, "1");
      } catch (e) {}
    },
  };
})();
