# PLAN.md — Career Mitra · Feature 4 (Opportunities) + Feature 7 (Network)

**Document version:** 1.0 · **Branch:** `Mann` · **Audited commit:** `b4747e4` · **Status:** awaiting Phase 0 sign-off
**Scope:** 100% of Feature 4 and Feature 7, merge-safe against Ishaan / Pratham / Meet

---

## Contents

1. [Executive summary](#1-executive-summary)
2. [Codebase audit](#2-codebase-audit)
3. [Merge-safety map](#3-merge-safety-map)
4. [Shared interfaces & cross-feature contracts](#4-shared-interfaces--cross-feature-contracts)
5. [Feature 4 — Opportunities](#5-feature-4--opportunities)
6. [Feature 7 — Network](#6-feature-7--network)
7. [Cross-cutting requirements](#7-cross-cutting-requirements)
8. [Phased build order & verification](#8-phased-build-order--verification)
9. [Risk register](#9-risk-register)
10. [Open decisions](#10-open-decisions)
11. [Appendix](#11-appendix)

---

## 1. Executive summary

| Item | Decision |
|---|---|
| **Blocker found** | The repository contains **no application code** — only design docs, 8 static Stitch mockups, and Firebase config. `Mann` is identical to `origin/main` at `b4747e4`; `package.json` has never existed in history. |
| **Consequence** | Phase 0 is a decision gate: bootstrap a provisional Vite + React 18 + TS shell, **or** ship Features 4 & 7 as drop-in modules with a static sandbox. Everything after Phase 0 is identical either way. |
| **Isolation strategy** | All new code in `src/features/_shared/`, `src/features/opportunities/`, `src/features/network/`, `docs/mann/`. Shared files touched: **≤ 6, each ≤ 5 lines, all additive**. |
| **3D graph** | `react-force-graph-3d@1.29.1` + `react-force-graph-2d`, lazy-loaded behind a WebGL/motion/device gate. Not raw Three.js. |
| **Data honesty** | No live APIs exist for any source named in the brief. Curated, source-linked, tier-tagged seed catalogue with `asOf` dates + visible "sample catalogue" badge + **computed** (never asserted) rankings. |
| **Cross-feature safety** | Features export *mounts* and emit on a `cm:world` event bus. No teammate page is ever edited. |

---

## 2. Codebase audit

### 2.1 Inventory

| Path | What it actually is |
|---|---|
| `docs/UI-UX-PLAN.md` | 882-line design contract — IA, tokens, 59-screen inventory, waves, state matrix |
| `stitch_careermitra_ui_ux_design_system/*.html` (8) | Static Stitch mockups — Tailwind **CDN** config inlined per file, Material Symbols, Manrope |
| `stitch_careermitra_ui_ux_design_system/careermitra_design_system.md` | Token spec — light + dark only |
| `lib/firebase.js` | Browser-ESM Firebase 11 (gstatic imports); Google / GitHub / **LinkedIn OIDC** auth; Firestore handle |
| `firestore.rules` | Owner-scoped rules; declares `users/{uid}/{goals, learnHistory, syllabus, quizzes, opportunities, finance, feedPreferences}` |
| `firestore.indexes.json` | Empty |
| `.firebaserc` / `firebase.json` | Project `careermitra-app` |
| `vercel.json` | One static rewrite: `/` → dashboard mockup |
| `README.md` | One line |

**Verified absent** (also absent from git history): `package.json`, `src/`, React/Next/Vite, router, state store, component library, i18n layer, tests, lint, CI, `node_modules`.

### 2.2 Stack — specified vs. built

| Layer | Specified | Actually present | Impact |
|---|---|---|---|
| Framework | Next.js App Router (§8.5) | none | Q1 decision gate |
| Styling | Tailwind + token contract | CDN config object duplicated ×8 | Copy verbatim into real config — zero drift |
| UI components | ~40 primitives (§6.4) | markup only | Build feature-local, namespaced primitives |
| Router | Next.js routes | `#anchor` links | Feature-local route objects |
| State | unspecified | none | Local-first persistence adapter |
| Backend | Next route handlers implied | **none** — static hosting | All logic client-side |
| Auth/DB | Firebase Auth + Firestore | config + rules only | Feature 4 can persist with **zero rules change** |
| AI SDK | "AI-powered" | **none** | Deterministic local engines + optional LLM adapter |
| i18n | English + Hindi (§6.7) | **none** | Dictionary layer built now |

### 2.3 Feature status

| Area | Status | Gap |
|---|---|---|
| Life-stage switching | **Design only** — `p_01`, `s_03` frames; rules allow `stage` string | No matrix, no context, no gate |
| Light / Dark tokens | **Design only** — duplicated CDN configs | No CSS variables, no runtime switch |
| Bold high-contrast | **Doc only** (§6.1) | Absent from design system md and all 8 HTML files |
| Dashboard | Static mockup `h_01_*` — stage badge, 4 quick stats, pinned rail, goal progress, activity | No components |
| Profile | Partial mockup `p_01` — nav + stage chip | Skills / documents vault / notification prefs exist only as doc rows P-04/05/06 |
| Goals / Learn / Feed | Mockups `g_01`, `l_02`; Feed has **no frame** | No state |
| Opportunities route | Mockup `w_01_world_desktop` — World rail item, Opportunities/People tabs, 4 chips, "Verified · <source>" + `96% match` cards, "People who can help" aside | Not routed, no logic |
| Network route | Same file — People tab has **no frame** | Board, graph, privacy screens all missing |
| Financial Products | **No route anywhere** | Design doc places it under Money → *Products*; brief places it in Opportunities |

### 2.4 Gaps that shape this plan

1. **No stage gate exists** — matrix must be authored, not reconciled.
2. **No notification scheduler or prefs schema** — build in-feature, emit events.
3. **No documents schema** — read through adapter with local fallback.
4. **No server** — seed catalogue is the only honest option.
5. **`.gitignore`** lacks `node_modules/`, `dist/`, `.firebase/`, `.vercel/`.
6. **`lib/firebase.js:14`** reads `apiKey=[REDACTED],` — possibly a redaction artifact of my read, possibly a real typo. Verify in the editor; nothing here depends on it.

### 2.5 Life-stage matrix (single source of truth to author)

| Capability | Child | Student | Young Pro | Adult | Authority |
|---|---|---|---|---|---|
| World nav entry | — | ✓ | ✓ | ✓ | §3.2 |
| Scholarships | — | ✓ | — | — | Brief |
| Internships & Jobs | — | ✓ | ✓ | — | Brief |
| Courses & Certifications | — | ✓ | ✓ | — | Brief |
| Events & Competitions | — | ✓ | ✓ | ⚠ conflict | Brief (no) vs §3.3 (yes) |
| Financial Products | — | — | ✓ | ✓ | Brief |
| Network / People | — | ✓ | ✓ | ✓ | Brief |
| Board / Graph | — | ✓ | ✓ | ✓ | Derived |

**Resolution:** one `LIFE_STAGE_MATRIX` object + a single `adultSeesEvents` flag (default `true`, per §3.3). Financial Products is **built once in Feature 4 and mounted in two places** — World → Opportunities (5th chip) and an exported panel for Money → *Products* — so both documents are satisfied.

### 2.6 Dependency compatibility

| Check | Result | Decision |
|---|---|---|
| `react-force-graph-3d` version | `1.29.1`, MIT, actively maintained | Acceptable |
| React peer | No enforced minimum; community runs 18.3.1 | **Pin React 18.3.1**; React 19 shell → verify in isolation (Q2) |
| Bundler | None today; works under Vite | `resolve.dedupe: ['three']` from day one |
| Known failure | `Cannot read properties of undefined (reading 'VERTEX')` when a **second `three` instance** is bundled (upstream #595) | Never import `three` directly; single version pin; dedupe |
| Bundle weight | `three` ≈ 600 KB gz | Lazy-load only on `/world/map`; 2D + list in main chunk |
| 2D fallback | `react-force-graph-2d` — same props, canvas | Install both; no hand-rolled SVG |

**Verdict:** `react-force-graph-3d` + `react-force-graph-2d` behind a capability gate. Raw Three.js means hand-writing orbit controls, raycasting and label sprites — more code, more demo risk, zero product gain.

---

## 3. Merge-safety map

### 3.1 Principle

> Features never edit a teammate's file. They **export mounts** and **listen on an event bus**.

### 3.2 Created (Mann-owned, conflict-free by construction)

```
src/features/_shared/                    # kernel — `_` signals "hoist later if Ishaan wants"
  types.ts  lifeStage.ts  credibility.ts  domain.ts
  storage.ts  events.ts  shellAdapter.ts  notifications.ts
  i18n.ts  copy/en.ts  copy/hi.ts
  theme/tokens.css                       # --cm-* vars: light | dark | bold
  ui/                                    # Button Card Chip Badge Sheet Drawer Segmented Tabs
                                         # ProgressBar Skeleton EmptyState Icon
  personas/riya.ts  arjun.ts  meera.ts

src/features/opportunities/              # ≈45 files
  routes.tsx  pages/  components/  categories/  hooks/  services/  data/  __tests__/

src/features/network/                    # ≈55 files
  routes.tsx  pages/  components/  components/graph/  components/privacy/
  engines/  adapters/  data/  hooks/  services/  __tests__/

docs/mann/PLAN.md  docs/mann/INTEGRATION.md  docs/mann/DATA-SOURCES.md
```

### 3.3 Modified (minimal, additive, each revertible alone)

| File | Change | Conflict risk |
|---|---|---|
| `package.json` | create if absent, then add deps (§11.4) | **Medium** — Q1 gate |
| Shell `routes.tsx` | +2 lines: `...opportunityRoutes, ...networkRoutes` | Low |
| Shell nav config | +1 entry `World`, `stages: ['student','young-pro','adult']` | Low |
| `firestore.rules` | +1 block `match /network/{docId}` — **optional, Q5** | Low |
| `.gitignore` | +4 lines | Very low |
| `vercel.json` | SPA rewrite (only if Phase 0 bootstraps Vite) | Low |
| `tailwind.config.*` | append verbatim token block from `h_01_*` + `cm-` prefix | Low |

### 3.4 Deliberately untouched

`docs/UI-UX-PLAN.md`, all 8 Stitch HTML files, `lib/firebase.js`, `firestore.indexes.json`, `firebase.json`, `.firebaserc`, `README.md`, and **every** Dashboard / Profile / Goals / Learn / Feed page. Those receive our components by importing our exports:

```tsx
import { OpportunitiesFoundStat, PinnedOpportunitiesRail,
         OpportunityActivityList, useSkillsAutoFill } from '@/features/opportunities/hooks/mounts';
```

Each mount owns its data and its loading/empty state, and renders `null` rather than breaking — one import, zero conflict.

---

## 4. Shared interfaces & cross-feature contracts

### 4.1 Core domain types

```ts
export type LifeStage = 'child' | 'student' | 'young-pro' | 'adult';
export type Domain = 'tech' | 'finance' | 'design' | 'product' | 'medical' | 'learning' | 'business';
export type SourceTier = 'T1' | 'T2' | 'T3' | 'T4';   // Verified / Established / Community / Unverified

export interface SourceRef {
  name: string;                 // "Vidyasaarathi Portal", "NPTEL", "BankBazaar"
  tier: SourceTier;
  url: string;                  // always openable
  asOf: string;                 // ISO — mandatory for financial products
  note?: string;                // "Rates change — verify with the provider"
}

export type OpportunityCategory = 'scholarship' | 'job' | 'course' | 'event' | 'financial';

interface OpportunityBase {
  id: string; category: OpportunityCategory; title: string; org: string; summary: string;
  domain: Domain; tags: string[]; source: SourceRef;
  deadline?: string; city?: string; remote?: boolean; pinned?: boolean; goalIds?: string[];
}
export interface Scholarship extends OpportunityBase { category:'scholarship'; field:string[]; ageMin?:number; ageMax?:number; incomeMax?:number; educationLevel:string; award:string; }
export interface JobOpportunity extends OpportunityBase { category:'job'; role:string; experience:'internship'|'fresher'|'1-3y'|'3+y'; stipendMin?:number; stipendMax?:number; requiredSkills:string[]; niceToHave?:string[]; board:'linkedin'|'internshala'|'naukri'|'company'; }
export interface CourseOpportunity extends OpportunityBase { category:'course'; provider:string; free:boolean; auditFree:boolean; hours?:number; skillsTaught:string[]; syllabusTopics?:string[]; }
export interface EventOpportunity extends OpportunityBase { category:'event'; kind:'hackathon'|'workshop'|'fest'|'webinar'; mode:'online'|'offline'|'hybrid'; startsAt:string; endsAt?:string; platform:'devfolio'|'unstop'|'linkedin'|'college'; }
export interface FinancialProduct extends OpportunityBase { category:'financial'; product:'credit-card'|'savings'|'investment'; issuer:string; facts:Record<string, number|string>; riskLevel?:'low'|'medium'|'high'; lockInMonths?:number; }
export type Opportunity = Scholarship | JobOpportunity | CourseOpportunity | EventOpportunity | FinancialProduct;

export interface MatchResult { score:number; reasons:MatchReason[]; matchedSkills:string[]; missingSkills:string[]; eligible:boolean; blockedBy?:string[]; }
export interface MatchReason { kind:'skill'|'goal'|'location'|'deadline'|'eligibility'|'interest'; text:string; weight:number; }
```

### 4.2 Person / Network types

```ts
export type Openness = 'mentorship' | 'collaboration' | 'just-connecting';
export type Platform = 'linkedin' | 'github' | 'twitter' | 'devfolio' | 'unstop' | 'career-mitra';

export interface Person {
  id: string; name: string; headline: string;
  role: string; company?: string; college?: string; city: string;
  lifeStage: LifeStage; domain: Domain;
  skills: string[]; topics: string[]; openness: Openness[];
  platforms: { platform: Platform; handle?: string; url?: string; tier: SourceTier }[];
  signals: PersonSignal[];                 // "posts about React weekly", "cleared NEET 685/720"
  linkedinUrl?: string; email?: string;    // email only when publicly listed
  isCommunityUser?: boolean;
  lastInteractionAt?: string; strength: number;      // 0..1
  successPath?: SuccessPathStep[];
}
export interface CollaborationPost { id:string; authorId:string; building:string; needs:string[]; offering:string[]; openness:Openness[]; postedAt:string; city?:string; }
export interface ConnectionEdge { from:string; to:string; strength:number; lastInteractionAt?:string; }
export interface PathResult { nodes:string[]; edges:ConnectionEdge[]; hops:number; explanation:string[]; }
```

### 4.3 Signal bus — the contract that makes both features work

```ts
export interface UserSignals {
  stage: LifeStage; city?: string; age?: number;
  skills: string[];                          // Profile + completed courses
  learningTopics: string[];                  // Learn / syllabus
  goals: { id:string; title:string; domain:Domain; tags:string[] }[];
  appliedCategories: OpportunityCategory[];
  savedOpportunityIds: string[];
  documents: ProfileDocument[];              // may be []
  spendingProfile?: { monthlyByCategory: Record<string, number>; annualFeeTolerance?: number };
  riskAppetite?: 'low'|'medium'|'high';
  notificationPrefs: NotificationPrefs;
}
export interface ProfileDocument { id:string; kind:'resume'|'marksheet'|'certificate'|'id'; name:string; updatedAt:string; url?:string; }
export interface NotificationPrefs { opportunities:boolean; deadlines:'3d'|'7d'|'14d'|'off'; quietHours?:{from:string;to:string}; channels:('in-app')[]; }

// shellAdapter.ts — every reader has a documented fallback, so features run with zero shell
export const readUserSignals = async (): Promise<UserSignals> => ({
  ...fallbackFromPersona(currentStage()),
  ...(window.__cm?.getUserSignals ? await window.__cm.getUserSignals() : {}),
});
```

### 4.4 Event bus — XP, streaks, notifications, dashboard/feed hooks

```ts
export type WorldEvent =
  | { type:'xp'; amount:number; reason:'save'|'apply'|'course-complete'|'event-register'|'connect'|'post-availability' }
  | { type:'streak'; kind:'activity' }
  | { type:'skills:add'; skills:string[] }
  | { type:'notification'; payload:{ id:string; title:string; body:string; kind:'deadline'|'match'|'network'; at:string } }
  | { type:'activity'; entry:{ id:string; feature:'opportunities'|'network'; text:string; at:string } };

export function emitWorldEvent(e: WorldEvent) {
  window.dispatchEvent(new CustomEvent('cm:world', { detail: e }));   // shell listens once, if it wants
  window.__cm?.onWorldEvent?.(e);
  if (e.type === 'xp') localXpLedger.add(e.amount);                   // works with no shell at all
}
```

### 4.5 Persistence adapter + API fallback

```ts
export interface PersistenceAdapter { get<T>(k:string):Promise<T|null>; set<T>(k:string,v:T):Promise<void>; remove(k:string):Promise<void>; keys(prefix:string):Promise<string[]>; }
```

* `LocalPersistence` — `localStorage`, prefix `cm.mann.v1.`, `schemaVersion` + `migrate()`.
* `FirestorePersistence` — `users/{uid}/opportunities/{id}` (**already permitted by existing rules**), `users/{uid}/network/{docId}` (needs the one additive rule — Q5).
* `createPersistence()` — Firestore when `window.__cm?.db` exists and a user is signed in, else local. Always **local-first write**, best-effort remote sync, visible "3 changes will sync" counter (§7.7).

Keys: `opportunities:saved|applications|pins|courseProgress|eventInterest|filters|remindersSent` · `network:connections|boardPosts|privacy|pins|intents|messages`.
⚠ `isBoundedDoc` caps a document at **50 keys** — network state is several small docs, never one blob.

---

## 5. Feature 4 — Opportunities

### 5.1 Routes

| Route | Screen | Stages |
|---|---|---|
| `/world/opportunities?type=` | W-01 hub | student, young-pro, adult |
| `/world/opportunities/:id` | W-03 detail | same |
| `/world/opportunities/saved` | W-05 tracker | same |
| `/world/*` (child) | `StageGate` | child |

### 5.2 Component tree

```
OpportunitiesPage
├── WorldTabs (Opportunities | People)              ← shared with Feature 7
├── CategoryChips  [Scholarships][Internships & Jobs][Courses][Events][Financial Products*]
│                   * young-pro | adult only
├── FilterBar (inline ≥1024px) / FilterSheet (mobile, progressive disclosure)
├── SortControl (Match · Deadline · Newest)
├── ResultsHeader ("12 opportunities · 3 you fully qualify for") + SampleDataNotice
├── OpportunityCard[] ── SourceCredibilityChip · MatchScoreBadge · DeadlineCountdown
│                        SaveButton · PinButton · primary CTA
├── EmptyState (filtered → Clear filters | stage-empty → friendly)
└── StickySavedBar → SavedTrackerPage (board: Saved → In Progress → Applied → Closed)

OpportunityDetailPage
├── Header (title, org, source chip, countdown)
├── WhyMatchedList (top-3 reasons, plain language)
├── EligibilityChecklist (✓/✗, hard blockers named)
├── SkillGapList
├── ApplyDrawer ── PrefillReview → AttachDocuments → Review & Submit
├── RegisterInterestToggle + AddToCalendar (.ics)
└── RelatedGoals / RelatedPeople (bridge to Feature 7)

FinancialProductsPanel  (exported; mounted at ?type=financial AND in Money → Products)
├── SpendProfileQuickInput (3 taps) | reads finance adapter
├── RiskAppetiteInput (investments only)
├── ProductRankList (Credit Cards | Savings | Investments)
├── ProductCompareTable (desktop) / stacked cards (mobile)
└── SourceDisclaimer (issuer T1 vs comparison platform T2, asOf, "not financial advice")
```

### 5.3 Stage behaviour

| Stage | Chips | Default | Seed |
|---|---|---|---|
| child | none — `StageGate` | — | "World opens up a little later. Your Home, Learn and Goals are all yours today." + *Go to Home*. **No locked teasers** (§7.4) |
| student | Scholarships, Jobs, Courses, Events | Scholarships | Riya |
| young-pro | Jobs, Courses, Events, **Financial** | Jobs | Arjun |
| adult | **Financial** (+ Events if flag on) | Financial | Meera |

Switching stage re-filters through `useMemo` on `stage`. Saved items, applications, course progress, pins and connections are keyed **by id, never by stage** — nothing is lost. A one-time toast announces the change (§3.2 "Money is here" pattern).

### 5.4 Match score — deterministic and explainable

```
score = 100 × (0.35·skillFit + 0.25·goalFit + 0.20·eligibilityFit + 0.10·locationFit + 0.10·urgencyFit)

skillFit       = Σ(weight of matched required skills) / Σ(weight)   must-have ×2, nice-to-have ×1, alias-normalised
goalFit        = max Jaccard(opportunity.tags ∪ domain, goal.title tokens ∪ goal.tags); floor 0.15
eligibilityFit = 1 all pass · 0.5 soft miss · HARD fail → hidden behind "1 doesn't qualify"
locationFit    = same city 1.0 · remote/national 0.8 · same state 0.6 · else 0.2
urgencyFit     = ≤14d 1.0 · ≤30d 0.8 · ≤60d 0.5 · no deadline 0.4
```

Rules: never a bare number — always ≥2 human reasons ("You have 4 of the 6 skills listed", "Closes in 9 days", "Matches your goal 'NEET 2027'"). A failed hard filter is **shown, not silently dropped** — that is the trust guarantee.

### 5.5 Category specifics

| Category | Filters | Logic |
|---|---|---|
| **Scholarships** | field, age, income, location, deadline | Eligibility evaluator; status stepper Saved → In Progress → Applied with `appliedAt`; reminders at 30/14/7/3/1 days via `useDeadlineReminders` → respects prefs + quiet hours, dedupes in `remindersSent` |
| **Jobs** | domain, city, experience, stipend | `SkillGapList` = required − user skills; matched = success chips, gaps = warning chips + "learn this →" deep link to Learn. Boards: LinkedIn/Internshala/Naukri T2, company careers T1 |
| **Courses** | free-first toggle, provider, duration, skills | Ranked by overlap with `learningTopics` **and** goal tags. Free-first surfaces **Coursera audit / NPTEL / YouTube playlists**. `markComplete` → `skills:add` + XP 60 + activity → Profile skills auto-populate. Progress % persisted |
| **Events** | domain, city, kind | `RegisterInterestToggle` (optimistic, persisted); in-app reminder + **`.ics` export** (RFC 5545, Blob download, no server). Devfolio/Unstop T2, college portal T3 |
| **Financial** | product type, issuer, fee, risk | Three rankers (§5.6). Every row: issuer site T1 or BankBazaar/ET Money T2 + `asOf` + disclaimer |

### 5.6 Financial ranking — computed, not asserted

```
rankCreditCards({monthlyByCategory, annualFeeTolerance}):
  score = 0.45·rewardRateOnTop3Categories + 0.20·feeWaiverFit + 0.15·welcomeBenefit
        + 0.10·featureMatch + 0.10·networkAcceptance − capOverflowPenalty
  → top 3 + "≈₹740/month back on your current spend (estimate)" + per-card reasons

rankSavingsAccounts({avgMonthlyBalance, needLiquidity}):
  HARD filter: minBalance ≤ avgMonthlyBalance
  score = 0.50·interestRate + 0.20·minBalanceFit + 0.15·digitalFeatures + 0.15·accessibility

rankInvestments({riskAppetite, horizonYears, goalType, monthlyCapacity}):
  HARD filter: lockInMonths ≤ horizonYears×12
  score = 0.35·expectedReturnBand + 0.25·riskMatch + 0.20·taxEfficiency + 0.20·liquidityFit
```

Meera's card ranks first because her seeded spend (groceries + travel + utilities) hits that card's top reward categories — and the reason line says exactly that.

### 5.7 Document auto-fill (W-04)

1. **Apply** → `ApplyDrawer` (bottom sheet mobile / right drawer ≥1024px).
2. **PrefillReview** — 8 target fields, "From your profile" badge on filled ones: name, email, phone, DOB, college, degree, graduation year, skills. Header: "5 of 8 filled from your profile · edit anything".
3. **AttachDocuments** — resume (primary), latest marksheet, certificates. **Empty state:** "No documents yet — add a resume to fill this in next time" + upload + **"Continue without documents"** (never a dead end).
4. **Review & Submit** — nothing auto-submits; on submit → status `Applied`, XP 40, activity entry, optional reminder.
5. Documents referenced by metadata only; v1 uploads stay in-browser (object URL) — no server, no rule change.

### 5.8 Cross-section hooks

| Hook | Export | Consumer |
|---|---|---|
| "Opportunities found this week" stat | `OpportunitiesFoundStat` | Dashboard quick stats |
| Pinned opportunities | `PinnedOpportunitiesRail` | Dashboard pinned shelf |
| Recent activity | `OpportunityActivityList` | Dashboard activity block |
| Feed cards | `toFeedCard(opportunity)` | Feed (H-03) |
| Course → skills | `useSkillsAutoFill()` | Profile skills (P-05) |
| Goal highlight | `goalIds` on every item + `RelatedGoals` on detail | Goals (G-03) |

---

## 6. Feature 7 — Network

### 6.1 Routes

| Route | Screen |
|---|---|
| `/world/people?q=` | W-09 discovery (intent search) |
| `/world/people/:id` | W-11 person detail (also a panel) |
| `/world/board` | W-12/W-13 collaboration board |
| `/world/network-opportunities` | Bridge into Feature 4 |
| `/world/smart` | Smart networking (4 engines) |
| `/world/paths` | "People like you who succeeded" |
| `/world/map` | W-14 graph |
| `/world/privacy` | W-16 (route-backed, linkable) |

### 6.2 Component tree

```
NetworkPage
├── WorldTabs (Opportunities | People)
├── NetworkSubnav: Discover · Board · Network Opportunities · Smart · Graph · (privacy)
├── LinkedInConnectCard ── "Connect LinkedIn — for signal, not contacts"
│                          states: oauth-live | simulated (banner: "Demo mode — sample signals")
├── IntentSearchBar ── tappable examples: "I want to learn ML" · "I'm building a fintech app"
│                      · "I want to break into product management"
├── PlatformFilterChips (LinkedIn · GitHub · Twitter/X · Devfolio/Unstop · Career Mitra)
├── PeopleFilterBar (field, company, city, college, life stage, openness)
├── PersonCard[]  (grid ≥768px, single column mobile)
└── SmartNetworkingPanel
    ├── WhoCanHelpPanel     "Who can help me with X?"
    ├── WarmIntroCard[]     "You want to work at Google. Rahul knows 3 people there." → IntroComposer
    ├── WeakTieCard[]       45+ days idle + goal-relevant → 3 templates
    └── PathFinderPanel     → PathVisualization (chip breadcrumb) + "Show on graph"

PersonCard
├── Avatar · name · role @ company · life-stage chip
├── PlatformSourceBadge · TierChip           (top-right: 94% match chip)
├── WhyMatchedBlock   ← the headline, above the role
├── OpenToChips [Mentoring][Collaboration][Coffee chat]   (success colour, not primary)
├── MutualContextLine "Same college, 3 years ahead · both at Unstop Hack 2025"
└── Actions: [Message] (primary → ReachOutMenu) · [Pin] · [Connect / Add to graph] · [···]

ReachOutMenu → LinkedIn DM · Email (pre-filled mailto:) · In-app MessageModal

CollaborationBoardPage
├── ComposeAvailabilityForm (building / good at / open to) → MyAvailabilityCard
└── CollaborationPostCard[] — "Building a SaaS — need a frontend dev" ·
                              "Preparing for UPSC — looking for a study partner" ·
                              "Starting a finance YouTube channel — need a brainstorming partner"

NetworkOpportunitiesPage — jobs at companies where connections work ·
                           events connections attend or speak at ·
                           courses connections completed & rated ≥4★   → deep-link to Feature 4

GraphPage (lazy)
├── GraphFilters (field, company, city, college, life stage)
├── GraphLegend (colour = domain, size = strength — always visible)
├── ConnectionGraph ── Graph3D (WebGL) | Graph2D (canvas) | GraphListView
├── GraphNodePanel (side panel / bottom sheet): profile · shared context · how they can help ·
│                    shortest path · one-click reach out
└── [View as list] toggle — always available

PrivacyControlsDrawer
├── LinkedInSignalScopes (activity / posts / skills — granular)
├── DiscoverabilityToggle (native community opt-in)
└── PrivacyAssurancePanel ("what we read · what we store · what is never shared")
```

### 6.3 Three discovery modes

| Mode | Engine | Output |
|---|---|---|
| **Find by intent** | `intentEngine.ts` — tokenise → lexicon (`"ml" → machine learning, deep learning, pytorch`) → intent verb (`learn` / `building` / `break into`) → `IntentQuery { topics[], domain?, opennessNeeded[], stageDelta }`. Deterministic, offline, instant. Optional `LlmIntentEngine` behind the same interface | Ranked cards + "3 study groups · 2 mentors open to mentoring" |
| **Collaboration board** | `boardService` over seeds + the user's own post | Filter by need/offer overlap |
| **Skill & interest matching** | `matchEngine` + success paths | "People like you who succeeded at X" with step-by-step path |

```
peopleScore = 100 × (0.30·interestOverlap + 0.25·skillComplement + 0.20·opennessFit
                   + 0.15·stageProximity + 0.10·tieStrength)

interestOverlap = Jaccard(user topics ∪ goals ∪ applied domains, person topics ∪ skills)
skillComplement = |person.skills ∩ userSkillGaps| / |userSkillGaps|      ("knows what you want to learn")
opennessFit     = intent→openness map (learn→mentorship, building→collaboration, break-into→just-connecting)
stageProximity  = same 0.9 · +1 1.0 · +2 0.85 · +3 0.6 · behind 0.5     ("similar or a few steps ahead")
tieStrength     = normalised interactions (0 for strangers — discovery is not limited to connections)
```

Every card renders ≥1 `MatchReason`; a score without a reason is a test failure.

### 6.4 LinkedIn OAuth + beyond-LinkedIn adapters

```ts
interface LinkedInAdapter {
  readonly mode: 'oauth' | 'simulated';
  connect(scopes: LinkedInScopes): Promise<LinkedInConnection>;
  fetchSignals(scopes: LinkedInScopes): Promise<LinkedInSignals>;  // scopes filtered BEFORE return
  // No getConnections(). No connections field exists anywhere in the type system.
}
```

* **`FirebaseLinkedInAdapter`** — wraps the existing `signInWithLinkedIn` from `lib/firebase.js` (imported, never modified).
* **`SimulatedLinkedInAdapter`** — auto-selected when keys are absent; 3-step "Reading your public activity… / Finding people in your niche… / Building your interest graph", then rich curated signals for the active persona. **The demo never dead-ends on a missing key.**
* **Platform adapters** — `githubAdapter` (T3), `twitterAdapter` (T3), `devfolioAdapter` / `unstopAdapter` (T2), `communityAdapter` (T1-internal), all returning `{ mode:'sample', people }`. No scraping, no keys, honest labels.

### 6.5 Smart networking engines

| Engine | File | Behaviour |
|---|---|---|
| **Who can help me with X?** | `matchEngine.rankForTopic` | peopleScore with the topic as intent; top 8 + explanations ("Mentors 3 people in ML · open to mentoring") |
| **Warm intros** | `warmIntro.ts` | For a target company: 1st-degree connections with edges to people there → `{ via, targets[], hops:2, draft }`, ranked by tie strength × targets × recency. Editable draft + copy + mailto |
| **Weak ties** | `weakTies.ts` | `daysSince(lastInteraction) > 45 && strength < 0.4 && goalOverlap > 0` → 3 templates (congratulate / shared-interest nudge / specific small ask) |
| **Path finder** | `pathFinder.ts` | BFS, depth ≤ 4, adjacency = connections + virtual `company:*` nodes → `PathResult`; UI renders a chip breadcrumb **and** sets `highlightPath` on the graph |

### 6.6 3D graph architecture

```
useWebGLCapability() → { can3D, reason }
  can3D = webgl2 context && innerWidth ≥ 768 && !prefers-reduced-motion && deviceMemory ≥ 4

graphModel.ts → { nodes, links } in useMemo from connections + signals
  centre: user · hubs: one per domain · people · optional company nodes
  node size = 2 + 6·strength · colour = DOMAIN_COLORS · link width = strength
  cap 150 person nodes → overflow becomes cluster nodes ("24 more in Finance")

ConnectionGraph.tsx
  can3D  → <Suspense fallback={<GraphSkeleton/>}><Graph3D/></Suspense>   (lazy: three ≈600 KB gz)
  else   → <Graph2D/>  (react-force-graph-2d, identical props)
  always → [View as list] → GraphListView

Graph3D: autoRotate only when motion is allowed · onNodeClick → GraphNodePanel
         cameraPosition() frames a highlighted path · positions never persisted
```

Privacy enforced in code, not copy: `graphModel` is in-memory, `onEngineStop` writes nothing, the module makes no network call, and a unit test asserts no `fetch`/Firestore import exists in the graph directory.

### 6.7 Privacy controls

| Control | Stored at | Enforcement |
|---|---|---|
| Read activity / posts / skills | `network:privacy` | `fetchSignals(scopes)` filters before returning; toggling off clears derived signal cache |
| Community discoverability | `network:privacy` | `communityAdapter` returns `[]` when off — the user cannot appear in anyone else's results |
| "Connections never shared" | — | No connections field exists in any type or adapter; nothing to leak |
| "Graph is client-side only" | — | No persistence path for nodes or positions; asserted by test |

The drawer's "What we store" list is **generated from the adapter's actual stored keys**, so the promise cannot drift from the code.

---

## 7. Cross-cutting requirements

### 7.1 Source credibility engine

`credibility.ts` is the only place tiers live: `T1 Verified #059669` (gov, official docs) · `T2 Established #2563EB` (major institutions, comparison platforms) · `T3 Community #D97706` (industry blogs, hackathon platforms) · `T4 Unverified #64748B` (general web, flagged). **Never colour alone** — always label + icon (P4 + colour-blind safety). Every opportunity, financial product and external person carries a `SourceRef`; a missing source is a type error, not a runtime bug.

### 7.2 Theme & accessibility

Three themes on one `--cm-*` token set: **light** (`#F7F8FB`), **dark** (`#0B0F19`), **bold** (`#000` bg, `#FFF` text, `#A5B4FC` primary, 2px borders, 4px focus rings, no shadows, AAA 7:1). `ThemeScope` sets `data-theme` on a wrapper so a shell theme (if Ishaan ships one) wins without conflict. Floor: 4.5:1 body, 48px tap targets, visible focus, semantic landmarks, `aria-label` on every icon button, chart/graph alternatives in text.

### 7.3 Vernacular readiness

No hardcoded UI strings. `copy/en.ts` and `copy/hi.ts` behind a typed `CopyKey`; `useCopy()` prefers `window.__cm?.t` when the shell provides i18n, else the local dictionary. Layout tolerates +35% growth; no uppercase/letter-spacing on Indic scripts; Latin digits and Indian grouping for money (`₹1,25,000`); dates as `12 Dec 2026`.

### 7.4 Gamification & notifications

| Action | XP | Also emits |
|---|---|---|
| Save opportunity | +5 | activity |
| Apply | +40 | activity, streak |
| Complete course | +60 | `skills:add`, activity, streak |
| Register for event | +10 | activity |
| Connect with someone | +15 | activity, graph growth |
| Post availability | +25 | activity |

`useDeadlineReminders` evaluates at 30/14/7/3/1 days, respects `notificationPrefs.opportunities` + `deadlines` window + quiet hours, dedupes against `remindersSent`. If no shell notification service exists, reminders land in the in-app notification list + a toast — never a silent no-op.

### 7.5 Demo personas (curated, consistent with the existing `w_01` mockup)

| Persona | Stage | Must show |
|---|---|---|
| **Riya**, 17, Class 12 PCB, Lucknow, family income ₹4.5L | Student | 3 medical entrance scholarships she qualifies for — **INSPIRE SHE (DST)**, **NSDL Shiksha Sahyog**, **HDFC Parivartan ECS** — each with source + tier + deadline; NEET/biology peers incl. **Ananya Rao** (MBBS 3rd yr, AIIMS — continuity with the existing mockup) |
| **Arjun**, 26, first job, Bengaluru, ₹9.5L | Young Pro | Best savings account ranked with reasons; **AWS Certified Solutions Architect – Associate** + free NPTEL alternative; a senior engineer mentor at +2 stages; one warm intro |
| **Meera**, 34, buying a house in 5 years | Adult | A better credit card ranked from her real spend mix with the estimate line; finance/real-estate contacts; path finder to a company in ≤3 hops |

Switching stage swaps the entire dataset **without** clearing anything the user saved.

---

## 8. Phased build order & verification

### 8.1 Phases

| # | Phase | Deliverable | Depends on |
|---|---|---|---|
| **0** | Decision gate + scaffolding | Vite + React 18 + TS + Tailwind 3.4 (tokens copied verbatim) · `_shared` kernel · `ThemeScope` (light/dark/**bold**) · `StageGate` · provisional `AppShell` + `WorldTabs` · `.gitignore` · `vercel.json` | Q1–Q3 |
| **1** | Contracts & data | `types`, `lifeStage` matrix, `credibility`, `storage`, `events`, `i18n`, seed catalogue v1 (5 categories × 3 personas) + **60–80 people**, `DATA-SOURCES.md` | 0 |
| **2** | Feature 4 core | Hub, chips, filters, card, match badge, save/pin, stage gating, saved tracker, detail, empty/loading/error | 1 |
| **3** | Feature 4 categories | Scholarships (+reminders) · Jobs (+gaps) · Courses (free-first + completion→skills/XP) · Events (+`.ics`) · Financial (3 rankers) | 2 |
| **4** | Feature 4 hooks | Found-stat, pinned rail, activity list, Feed adapter, Goals link, `ApplyDrawer` with document prefill | 3 |
| **5** | Feature 7 core | Intent search, `PersonCard`, platform adapters, filters, reach-out + message modal, pin/connect, LinkedIn card (oauth + simulated), privacy drawer | 1 |
| **6** | Feature 7 breadth | Collaboration board + compose, Network Opportunities bridge, People-like-you paths | 5 |
| **7** | Smart networking | 4 engines + panels + path visualisation | 5, 6 |
| **8** | Graph | `graphModel`, capability gate, lazy 3D, 2D, list, filters, node panel, path highlight | 7 |
| **9** | Hardening | Persona walkthroughs, 3 themes, i18n sweep, responsive, a11y, dead-button sweep, `INTEGRATION.md`, tests | all |

### 8.2 Verification checklist

**Build / static**
- [ ] `npm ci` clean · `npm run typecheck` → **0 errors**
- [ ] `npm run build` succeeds · **`three` absent from the main chunk** (separate graph chunk in `dist/assets`)
- [ ] `npm run test` — BFS (no-path + cycle), `intentEngine` (3 brief queries), match-score monotonicity, 3 rankers (Meera/Arjun fixtures), `.ics` round-trip, `LIFE_STAGE_MATRIX` snapshot, graph-module no-network assertion
- [ ] `grep -rn "#[0-9A-Fa-f]\{6\}" src/features` → only `tokens.css` and `domain.ts`

**Life-stage switching**
- [ ] `student → young-pro → adult → child → student` in one session: saved items, applications, course %, pins, connections, board post **all survive**
- [ ] `child` opens `/world/opportunities`, `/world/people`, `/world/map` directly → friendly gate, **no locked teaser**, working "Go to Home"
- [ ] `student` has no Financial chip; `young-pro`/`adult` do; `adult` has no Scholarships/Jobs/Courses

**Persona walkthroughs**
- [ ] Riya: 3 qualifying medical scholarships with source + tier + deadline; ≥2 NEET peers incl. Ananya
- [ ] Arjun: ranked savings account with "why"; cloud certification with free-first visible; senior mentor; one warm intro
- [ ] Meera: credit card ranked from her spend mix with estimate; finance/real-estate contacts; path ≤3 hops

**Interaction integrity (zero dead buttons)**
- [ ] Every `<button>`/`<a>` has a handler, navigates, or is `disabled` with a visible reason — swept across 5 categories + 6 network surfaces (~40 interactions)
- [ ] Every list has empty · loading · error · offline; filtered-empty offers *Clear filters*
- [ ] Apply drawer with 0 documents completes via fallback; with documents prefills ≥5 fields
- [ ] `.ics` imports into Google Calendar; reminder dedupe survives reload

**Responsive / theme / a11y**
- [ ] 390×844 · 768×1024 · 1440×900 — no horizontal scroll, ≥48px targets, primary action in lower third
- [ ] Light / Dark / Bold — Bold = `#000`, 2px borders, 4px focus ring, no shadows, ≥7:1 body
- [ ] Keyboard-only pass on both features; visible focus; `aria-label` on icon buttons; graph has a list alternative
- [ ] `prefers-reduced-motion` → no auto-rotate, no confetti
- [ ] Hindi dictionary: no clipping at 200% font scale, no uppercase/letter-spacing on Indic

**Merge safety**
- [ ] `git diff --stat origin/main` shows only `src/features/**`, `docs/mann/**`, and ≤6 shared files each with a 1–5 line change
- [ ] Rebase `Mann` on fresh `origin/main` → zero conflicts

---

## 9. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| No shell exists; Phase 0 conflicts with Ishaan's eventual scaffold | **High** | High | Q1 gate; provisional shell isolated behind `shellAdapter.ts`; features never import shell directly |
| `three` duplication → `VERTEX` crash at demo | Medium | High | `resolve.dedupe: ['three']`, single pin, never import `three` directly, 2D fallback always available |
| Judges see "sample data" as fake | Medium | High | Visible SampleDataNotice, real source URLs, `asOf` dates, computed rankings, `DATA-SOURCES.md` audit trail |
| 3D graph unusable on mid-range Android | High | Medium | Capability gate → 2D → list; graph is never the entry point; node cap 150 |
| Stage switch feels like data loss | Medium | High | Everything keyed by id; one-time announcement; stage preview copy |
| Teammates edit shared files simultaneously | Medium | Medium | ≤6 shared files, each ≤5 lines; exports + event bus instead of edits |
| Feature creep past demo scope | Medium | Medium | Phase 9 is the only polish phase; every item above is a checkbox, not an ambition |

---

## 10. Open decisions

**Blocking**

1. **No app shell exists.** `Mann` == `origin/main` == `b4747e4`; no `package.json` in history. Is Ishaan's app on an **unpushed** branch? If not: may I bootstrap a provisional Vite + React 18 + TS shell (clearly marked provisional), or must Features 4 & 7 ship as drop-in modules plus a zero-build static sandbox?
2. **React pin** — 18.3.1 (safe for the graph) or 19 (whatever Ishaan picks)? Decides whether 3D is launch or 2D-only.
3. **Data honesty sign-off** — no API keys or proxies exist for LinkedIn, Internshala, Naukri, Devfolio, Unstop, BankBazaar, ET Money. Confirm the curated, source-linked, tier-tagged seed catalogue with `asOf` + computed rankings satisfies "no hallucinated facts", or name the one source you want truly integrated.

**Worth a sentence**

4. **Firestore rules** — may I add the one additive `match /network/{docId}` block, or keep Feature 7 localStorage-only?
5. **Adult + Events** — brief says Financial Products only; §3.3 says People + Events. Default `adultSeesEvents = true`?
6. **Financial Products placement** — World only, Money → Products only, or both via one shared export (my default)?
7. **Icon family** — Material Symbols (matches all 8 mockups, zero new dep) or Lucide (plan doc recommendation)? Default: Material Symbols behind an `Icon` wrapper.
8. **Product name in UI** — `CareerMitra` (mockups), `Career Mitra` (your brief), or `LifeOS` (plan doc appendix flags it unresolved)?
9. **Profile documents** — is a documents schema landing from Pratham/Meet? Either way the auto-fill UX is identical; only the adapter changes.

---

## 11. Appendix

### 11.1 Seed data inventory

| Category | Rows | Real sources (all openable) |
|---|---|---|
| Scholarships | 12 (Student only) | INSPIRE SHE (DST, T1) · Vidyasaarathi / NSDL Shiksha Sahyog (T2) · HDFC Parivartan ECS (T2) · Reliance Foundation (T2) |
| Internships & Jobs | 18 | LinkedIn (T2) · Internshala (T2) · Naukri (T2) · company careers (T1) |
| Courses & Certifications | 16 | NPTEL (T1) · Coursera audit (T2) · AWS Skill Builder (T1) · YouTube playlists (T3, labelled) |
| Events & Competitions | 12 | Devfolio (T2) · Unstop (T2) · LinkedIn Events (T2) · college portal (T3) |
| Financial Products | 15 | Issuer sites (T1) · BankBazaar (T2) · ET Money (T2) — all with `asOf` |
| People | 60–80 | LinkedIn · GitHub · Twitter/X · Devfolio/Unstop · Career Mitra Community — each with platform + tier |

### 11.2 XP table

`save +5` · `apply +40` · `course complete +60` · `event register +10` · `connect +15` · `post availability +25`

### 11.3 Source tier scale

`T1 Verified #059669` · `T2 Established #2563EB` · `T3 Community #D97706` · `T4 Unverified #64748B` — always with a text label and icon.

### 11.4 Dependency manifest (Phase 0)

| Package | Version | Why |
|---|---|---|
| `react`, `react-dom` | 18.3.1 | graph-library stability (Q2) |
| `vite`, `@vitejs/plugin-react` | latest 5/6 | dev + build |
| `typescript` | 5.x | typecheck gate |
| `tailwindcss` | 3.4 | must match the CDN token config format in the mockups |
| `postcss`, `autoprefixer` | latest | Tailwind pipeline |
| `react-router-dom` | 6.x | feature route objects |
| `react-force-graph-3d`, `react-force-graph-2d`, `three` | 1.29.1 / matched / single pin | graph + fallback |
| `vitest` | latest | the 8 engine/unit test suites |

### 11.5 Commands

```bash
npm ci
npm run dev            # local walkthrough
npm run typecheck      # tsc --noEmit
npm run test           # engines + matrix + no-network assertion
npm run build          # verify graph chunk is separate
git diff --stat origin/main    # merge-safety check
```

---

**Next step:** Phase 0 decision gate — answers to Q1–Q3 in §10 unblock the first commit.
