# Career Mitra — Feature 4 (Opportunities) & Feature 7 (Network) Integration Guide

Branch: `Mann`
Isolation: All feature code lives in `src/features/_shared/`, `src/features/opportunities/`, `src/features/network/`, and live serverless endpoints in `api/`. No teammate Dashboard, Profile, Goals, Learn, or `firestore.rules` files were modified.

---

## 1. Environment Setup (`.env`)

Copy `.env.example` to `.env`:

- `GEMINI_API_KEY` — Required for live Google Search Grounding endpoints (`/api/discover-opportunities`, `/api/discover-people`, `/api/financial-products`).
- `GITHUB_TOKEN` — Server-side only (used by `api/github.ts`). Raises GitHub REST API rate limits from 60/hr to 5,000/hr. Never prefix with `VITE_`: that would publish it to the browser bundle.
- `FIREBASE_SERVICE_ACCOUNT_B64` — Server-side only. Base64 of the Firebase service-account JSON; verifies user ID tokens on `/api/*`.

---

## 2. Router Integration (2 lines)

In your App Router / `react-router-dom` route table:

```tsx
import { opportunityRoutes } from '@/features/opportunities/routes';
import { networkRoutes } from '@/features/network/routes';

// Add to your routes array:
...opportunityRoutes,
...networkRoutes,
```

---

## 3. Plug-and-Play Dashboard & Profile Mounts

Import any of these self-contained mounts into Ishaan's Dashboard, Profile, or Money pages:

```tsx
import {
  OpportunitiesFoundStat,
  PinnedOpportunitiesRail,
  OpportunityActivityList,
  useSkillsAutoFill,
  FinancialProductsPanel,
} from '@/features/opportunities/hooks/mounts';
```

- `<OpportunitiesFoundStat />` — Live count of discovered opportunities.
- `<PinnedOpportunitiesRail />` — Renders pinned opportunities (returns `null` when empty).
- `<OpportunityActivityList />` — Recent saves, applications, course completions, and connections.
- `useSkillsAutoFill()` — React hook returning user skills merged with completed course skills.
- `<FinancialProductsPanel />` — Mountable directly in Money → Products as well as Opportunities (`?type=financial`).

---

## 4. Shell Signal & Event Bridge (`window.__cm`)

To pass live user signals from the main app shell into Features 4 & 7 without coupling:

```ts
window.__cm = {
  getUserSignals: async () => ({ /* stage, city, skills, goals, documents */ }),
  onWorldEvent: (event) => { /* handle xp, streak, skills:add, notification, activity */ },
  t: (key) => undefined, // optional i18n override
};
```
