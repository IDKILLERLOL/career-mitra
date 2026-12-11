# Connecting Firebase

The project is **already configured**. `lib/firebase.js` holds the live config for
the `careermitra-app` project, and `assets/js/firebase.js` loads it — the keys are
never duplicated.

If that file cannot load (no network, or the module is moved), the app falls back
to **Preview mode**: every screen still works, edits save to `localStorage`, and
each page says "Preview mode" so sample data is never mistaken for real data.

---

## What is already done

- Firebase project `careermitra-app` (`.firebaserc`)
- Web app config in `lib/firebase.js`
- `firestore.rules` — per-user ownership, field validation, default deny
- `firebase.json` wiring those rules for `firebase deploy`

## What still needs doing

### 1. Enable Google sign-in

**Build → Authentication → Get started → Sign-in method → Google → Enable**, and
pick a support email.

### 2. Create the Firestore database

**Build → Firestore Database → Create database**. Production mode is correct —
`firestore.rules` is what grants access.

### 3. Deploy the rules

```cmd
firebase deploy --only firestore:rules
```

Until this runs, the database uses whatever rules were last published. The rules
in the repo restrict every document to its owner and deny everything else, so an
undeployed ruleset is the difference between "only you can read your profile" and
"anyone signed in can read everything".

### 4. Authorise your domains

**Authentication → Settings → Authorised domains** must include:

- `localhost` (already there)
- your Vercel domain, e.g. `career-mitra.vercel.app`
- any custom domain you add

Google sign-in fails with `auth/unauthorized-domain` until the domain is listed.

---

## How the config is resolved

`assets/js/firebase.js` tries, in order:

1. `lib/firebase.js` — the project's own config. Used in normal operation.
2. An inline config, if you fill `INLINE_CONFIG` in that file or define
   `window.__CM_FIREBASE_CONFIG__` in a local script loaded before it.
3. Neither works → Preview mode.

The SDK version in `assets/js/firebase.js` is pinned to match `lib/firebase.js`
(currently `11.0.0`). If you bump one, bump both — mixing versions means the auth
instance and the functions operating on it come from different SDK copies, and
every call fails.

Firebase web API keys are public by design; they identify the project rather than
granting access. Never paste a service-account key into frontend code.

---

## Data model

One document per user at `users/{uid}`:

| Field | Type | Notes |
|---|---|---|
| `displayName` | string | Editable |
| `email` | string | From Google, read-only in the UI |
| `photoURL` | string | Google avatar; falls back to initials |
| `stage` | string | `child` \| `student` \| `young-pro` \| `adult` |
| `subRole` | string | e.g. "Class 12 · PCB" |
| `city` | string | |
| `bio` | string | Max 280 characters |
| `skills` | array&lt;string&gt; | Max 20 |
| `xp` | number | |
| `streak` | number | |
| `theme` | string | `light` \| `dark` |
| `createdAt` | ISO string | Set once on first sign-in |
| `updatedAt` | ISO string | Set on every save |

The document is created on first sign-in and **never overwritten afterwards**, so a
returning user keeps their stage, XP and history.

---

## Running it locally

The app must be served over `http://`, not opened as a `file://` path — Firebase
auth and the ES-module imports it loads will not work from the filesystem.

```cmd
cd career-mitra
npx serve .
```

Then open <http://localhost:3000>.

On Vercel this is already handled: `vercel.json` turns on clean URLs, so `/login`,
`/app/dashboard` and `/app/profile` all resolve.

---

## What still needs building

The nav shows **Learn**, **Goals**, **World** and **Money** with a "Soon" label
because those screens are not built yet. Clicking one says so instead of pretending
to load. The dashboard's goal and opportunity counts are `0` for the same reason —
they will read from real collections once those sections exist.
