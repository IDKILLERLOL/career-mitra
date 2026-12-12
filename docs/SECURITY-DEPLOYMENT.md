# Security & Admin Deployment Checklist

Everything in this repo is coded; the steps below need project-console access
and credentials, so they must be run by the project owner.

## 1. Deploy Firestore rules

The rules now cover:

- owner-only profile reads/writes
- custom-claim roles (`admin`, `superAdmin`)
- pending → verified content flow for courses and events
- `blocks/{blockerId_blockedId}` (both sides filter each other's content)
- `reports` (members create, admins read/update/delete)
- `supportRequests` (members create + read their own, admins read/triage)
- default deny for everything else

```cmd
firebase deploy --only firestore:rules
```

Until this runs, the new admin/safety features will fail with permission
errors. No composite indexes are required; filtering/sorting happens client-side.

## 2. Set the first super admin claim

Add your Firebase service-account JSON path, then run:

```powershell
$env:SA_PATH="C:\keys\careermitra-sa.json"
node scripts/set-claims.mjs i.doshi30@gmail.com superAdmin
```

The owner email `i.doshi30@gmail.com` is also a temporary rules fallback. It is
intentionally duplicated in `firestore.rules` and `AuthContext` so the owner can
reach the admin console before the claim exists. Remove both fallbacks after the
claim is set.

Newly granted admins must sign out and back in (or force-refresh their token)
before the new claim is visible.

## 3. Server secrets

Copy `.env.example` to `.env` for local development and add the same values in
Vercel → Project → Settings → Environment Variables.

| Variable | Used by |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_B64` | all guarded `/api/*` endpoints |
| `GEMINI_API_KEY` | AI discovery endpoints |
| `GITHUB_TOKEN` | `api/github.ts` proxy |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | shared API rate limiting |
| `GMAIL_CLIENT_ID` / `GMAIL_CLIENT_SECRET` / `GMAIL_REFRESH_TOKEN` / `GMAIL_SENDER` | signup verification email |
| `REQUIRE_APP_CHECK` | set `true` only after App Check enforcement |
| `VITE_RECAPTCHA_SITE_KEY` | public App Check site key |

`FIREBASE_SERVICE_ACCOUNT_B64`:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\keys\careermitra-sa.json"))
```

## 4. Gmail API verification email

1. Google Cloud Console → APIs & Services → enable **Gmail API**.
2. OAuth consent screen → add scope `https://www.googleapis.com/auth/gmail.send`.
3. Create an OAuth 2.0 Client ID (Web application).
4. Authorize the sending account once and exchange the code for a refresh token
   (for example with the OAuth 2.0 Playground, using your own client ID/secret).
5. Set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`.
6. Set `GMAIL_SENDER` to the authorized account or a verified "Send as" alias,
   e.g. `CareerMitra <hello@yourdomain.com>`.

`/api/send-verification-email` verifies the caller's ID token, generates the
Firebase verification link server-side, and sends the branded mail through
Gmail. If Gmail env vars are missing, the client automatically falls back to
Firebase's built-in verification email so signup never loses the step.

## 5. App Check

1. Firebase Console → App Check → register the web app with reCAPTCHA Enterprise.
2. Put the site key in `VITE_RECAPTCHA_SITE_KEY`.
3. Monitor traffic until requests are attested successfully.
4. Set `REQUIRE_APP_CHECK=true` in Vercel only after step 3.

The API guard skips App Check while `REQUIRE_APP_CHECK` is not `true`.

## 6. Rate limiting

Create a free Upstash Redis database and add its REST URL/token. Without it the
API falls back to per-instance memory limiting, which is weaker on serverless.

## 7. Content-Security-Policy

`vercel.json` sends the CSP as `Content-Security-Policy-Report-Only`. After one
clean production deploy with no blocked resources in the browser console, change
the header name to `Content-Security-Policy` to enforce it.

## 8. Firebase Auth console

- Authentication → Settings → Password policy: require length 12+.
- Authentication → Settings → Authorized domains: add the Vercel/custom domain.
- Authentication → Templates: optionally edit the fallback verification email.
- Google Cloud Console → API key restrictions: restrict the browser key to the
  production domains and to the Firebase APIs actually used.

## Admin console

Routes (admin claim or owner email required):

| Route | Purpose |
|---|---|
| `/app/admin/courses` | search/sort/filter/verify/delete courses |
| `/app/admin/opportunities` | search/sort/filter/verify/delete events |
| `/app/admin/users` | search users, grant or reduce XP (floored at 0) |
| `/app/admin/reports` | assess member reports (review/resolve/dismiss/delete) |
| `/app/admin/support` | triage support requests, reply by email |
| `/app/admin/roles` | super-admin only: grant/revoke moderator access |

The admin console has its own sidebar and is reachable from Profile → Account →
Open admin console (visible to admins only).

## Member safety features

- **Block**: offered on discovered people cards; also unblock from Profile.
  A block hides the pair's courses, events, and discovered connections both ways.
- **Report**: offered on discovered people cards. Reports land in the admin
  Reports page.
- **Support**: form in Profile → Safety & support; requests land in the admin
  Support page.
