# CareerMitra — UI/UX Plan

> Companion to the product brief. This document is the **design contract**: what gets designed,
> in what order, with which rules, and how a Stitch/Figma export becomes app code without a rewrite.
>
> Status: draft v1 · Scope: all four life stages · Platforms: responsive web + mobile

---

## 1. The one-line strategy

**Design a calm, one-hand-operable system of five destinations that visibly grows with the user,
and treat the Stitch export as a sketch of the hero screens — never as the component library.**

Everything below serves those two ideas. The nav grows (3 → 4 → 5 items) as the user's life stage
advances, and the design system lives in code as the single source of truth so 50 screens can't drift.

---

## 2. Design principles

These are decision rules for when the brief doesn't say. When two options are possible, the higher
principle wins.

| # | Principle | What it means in practice |
|---|---|---|
| P1 | **Non-technical by default** | No jargon in the UI. "We read your syllabus and built a plan", not "Parsing PDF with LLM". Every AI output shows *what it did* in human words. Grade 6–8 reading level. |
| P2 | **The stage is the context, not a setting** | Life stage changes nav, home cards, and feed — and it must *announce* itself. Never silently hide a section a user saw yesterday. |
| P3 | **Five destinations, maximum** | Bottom bar / rail never exceeds 5 items. New sections are grouped, not appended. |
| P4 | **Sources are first-class UI, not footnotes** | Credibility is a visible chip on every answer and opportunity. A user must be able to answer "why should I believe this?" in one tap. |
| P5 | **One primary action per screen** | Especially true for a non-technical audience. Dashboards get crowded; hero actions don't. |
| P6 | **Show progress, not pressure** | Streaks and XP celebrate. Missed days reset gently. No red badges for a skipped study day — that punishes the exact user we want back. |
| P7 | **Design the empty, loading and offline state first** | A new user sees empty states on day one and offline states on Indian mobile networks. These are the *default* experience, not the edge case. |
| P8 | **Money is legible at a glance** | Large numerals, clear currency, no clever charts where a number works. Financial anxiety is a real UX constraint. |
| P9 | **Progressive enhancement for heavy surfaces** | The 3D graph, charts, and PDF export degrade gracefully. Mobile gets a 2D fallback, not a spinning canvas. |
| P10 | **Both hands-free and hands-busy** | Tap targets ≥48px, primary actions in the lower third of mobile screens, nothing critical within 16px of an edge. |

---

## 3. Information architecture

### 3.1 The grouping decision

The brief lists 8 sections. Eight top-level destinations is unusable on mobile, so sections group by
**what the user is trying to do**, not by internal feature name:

| Destination | Contains | Available in |
|---|---|---|
| **Home** | Dashboard *Today* tab + Feed *For You* tab | All stages |
| **Learn** | Explore, Syllabus, Quiz & Tests | All (Syllabus/Quiz only Student) |
| **Goals** | Goals, milestones, check-ins, archive | All stages |
| **World** | Opportunities + Network (people, collaboration board, graph) | Student, Young Pro, Adult |
| **Money** | Finance tracker + Financial Products | Young Pro, Adult |

Two deliberate calls:

1. **Feed is a tab inside Home, not its own destination.** The brief's dashboard already shows a
   compact activity feed; splitting them into two top-level tabs wastes a nav slot on two views of
   the same "what's new for me" intent. Home = *Today* | *For You*.
2. **Opportunities and Network merge into "World".** Both answer "what's out there that can move me
   forward" — jobs, scholarships, events, people. Grouping them frees the slot that would otherwise
   be buried in an overflow menu, and it's the natural mental model for a 20-year-old job hunting.

**Profile is not a nav slot.** It's the avatar in the top-right of every screen — the universal
pattern, and it keeps all 5 slots for daily-use surfaces.

### 3.2 Navigation per life stage

The nav literally grows with the user. This is the visual embodiment of "one system that grows with
a person", and it's worth making explicit in the product.

| Stage | Bottom bar (mobile) / rail (desktop) | Count |
|---|---|---|
| **Child** | Home · Learn · Goals · *(avatar)* | 3 |
| **Student** | Home · Learn · Goals · World · *(avatar)* | 4 |
| **Young Pro** | Home · Learn · Goals · World · Money · *(avatar)* | 5 |
| **Adult** | Home · Learn · Goals · World · Money · *(avatar)* | 5 |

World and Money **appear** at the right stage and never disappear again. When they appear, the user
sees a one-time, dismissible announcement:

> **New: Money is here.** Since you're starting your first job, CareerMitra can now track spending,
> bills and savings. → *Set it up* / *Later*

That is principle P2 in one component. It costs one sheet and prevents the "where did my app go?"
reaction when a user switches stage.

### 3.3 Inside each destination

| Destination | Sub-navigation | Notes |
|---|---|---|
| **Home** | Segmented control: *Today* / *For You* | Sticky under header. Today = dashboard. For You = feed. |
| **Learn** | Tabs: *Explore* · *Syllabus* · *Quizzes* | Tabs render only for Student. Explore-only for Child/Pro/Adult. |
| **Goals** | Filter chips: All / Financial / Career / Learning / Health / Personal + *Archived* toggle | Chips, not tabs — goals are browsed, not switched. |
| **World** | Tabs: *Opportunities* · *People* | Opportunities itself has type chips: Scholarships / Internships & Jobs / Courses / Events. Adult sees only *People* + *Events*. |
| **Money** | Tabs: *Overview* · *Spending* · *Bills* · *Products* | Overview is the default; Products is the brief's Financial Products section. |

### 3.4 The stage switcher

Reached from **Profile → Life stage**. It is a *preview* sheet, not a silent toggle:

```
┌──────────────────────────────────────────┐
│  Switch to Student                       │
│                                          │
│  You'll gain                             │
│   ✓ Syllabus upload & study plans        │
│   ✓ Quizzes and scheduled tests          │
│   ✓ Scholarships                         │
│                                          │
│  You'll keep                             │
│   • All goals, XP and history            │
│   • Every saved search and note          │
│                                          │
│  You'll pause                            │
│   – Finance tracker (data is kept)       │
│                                          │
│         [ Cancel ]  [ Switch stage ]     │
└──────────────────────────────────────────┘
```

**Never** present stage switching as a plain dropdown. The brief promises history carries forward;
this sheet is where that promise becomes visible and trustworthy.

---

## 4. Screen inventory

Every screen gets a stable ID. Use the ID as the Stitch/Figma frame name and the file name on
export — it makes the export→code mapping mechanical instead of guesswork.

**Priority:** `P0` = design and build in the first vertical slice · `P1` = next · `P2` = later polish.
**States:** every P0/P1 screen needs *empty*, *loading*, *error* and *offline* defined (§7.4).

### 4.1 Shell & onboarding

| ID | Screen | Priority | Notes |
|---|---|---|---|
| S-01 | Splash / boot | P0 | 800ms max, then straight to Home if signed in |
| S-02 | Onboarding — welcome | P0 | Value promise in one sentence, no feature list |
| S-03 | Onboarding — **life stage pick** | P0 | The single most important screen in the app. Illustrated cards. |
| S-04 | Onboarding — sub-role (e.g. Undergrad / Postgrad) | P1 | Shown only for stages that have sub-roles |
| S-05 | Onboarding — interests picker | P1 | Seeds Feed + World matching. Multi-select chips, min 3. |
| S-06 | Onboarding — language | P0 | English + Hindi at launch; preview the choice live |
| S-07 | Onboarding — notifications permission | P1 | Explains *what* it will notify, per section |
| S-08 | Sign in / sign up | P0 | Email, Google, LinkedIn (LinkedIn labelled "for finding people") |
| S-09 | Nav shell (tab bar + header) | P0 | The frame every other screen sits in |
| S-10 | Global search (⌘K / search icon) | P1 | Searches Learn, Goals, People, Transactions |
| S-11 | Notifications centre | P1 | Grouped by section, all clearable |
| S-12 | Offline state banner + offline home | P0 | Must look *intentional*, not broken |

### 4.2 Home

| ID | Screen | Priority | Notes |
|---|---|---|---|
| H-01 | Dashboard — *Today* | P0 | Stage indicator, daily summary, quick stats, pinned, compact activity |
| H-02 | Dashboard — pinning sheet | P1 | "Pin to Home" from any section |
| H-03 | Feed — *For You* | P0 | Card stream, source filter, upvote/save/dismiss |
| H-04 | Article reader + "Explain this" | P0 | Reading view with the explain sheet anchored to selection |
| H-05 | Weekly digest | P2 | In-app summary of top content |
| H-06 | Weather + motivation card | P2 | Toggleable; last in priority because it's decoration |

### 4.3 Learn

| ID | Screen | Priority | Notes |
|---|---|---|---|
| L-01 | Explore — search + suggestions | P0 | Empty state teaches by example (the brief's own sample questions) |
| L-02 | **Answer view** | P0 | Format switcher (ELI5 / Technical / Steps / Compare) + source panel |
| L-03 | Source & credibility drawer | P0 | Tier badge, publisher, date, link out. The trust surface. |
| L-04 | Search history + knowledge graph preview | P1 | Personal knowledge graph, browsable |
| L-05 | Syllabus upload | P0 | PDF / image / paste. Shows parse progress in human steps. |
| L-06 | Syllabus topic tree | P0 | Per-topic status + time estimate + overall progress |
| L-07 | Lesson view | P0 | Lesson body + sticky "Ask a doubt" button |
| L-08 | Doubt sheet | P1 | Context-aware; shows which lesson it's answering in |
| L-09 | Spaced-repetition review queue | P1 | "5 topics due today" — a queue, not a calendar |
| L-10 | Quiz — taking | P0 | One question per screen, progress bar, no timer pressure by default |
| L-11 | Quiz — results | P0 | Score, per-topic breakdown, weak-topic callout, next action |
| L-12 | Tests & exam countdown | P1 | Scheduled tests, revision plan, days remaining |

### 4.4 Goals

| ID | Screen | Priority | Notes |
|---|---|---|---|
| G-01 | Goals list | P0 | Progress cards with category colour, deadline, linked section |
| G-02 | Create goal — wizard | P0 | Name → category → deadline → **review AI breakdown** (editable, not imposed) |
| G-03 | Goal detail | P0 | Milestones, weekly steps, progress ring, linked destination |
| G-04 | Weekly check-in sheet | P1 | 3 taps max: on track / behind / done |
| G-05 | Goal archive / history | P2 | Completed goals with timeline |
| G-06 | "Cheaper / faster way" suggestion card | P2 | Inline suggestion on goal detail |

### 4.5 World — Opportunities

| ID | Screen | Priority | Notes |
|---|---|---|---|
| W-01 | Opportunities hub | P0 | Type chips + filter bar + match score on each card |
| W-02 | Filter sheet | P0 | Field, location, deadline, stipend, income, age — progressive disclosure |
| W-03 | Opportunity detail | P0 | Deadline countdown, eligibility checklist, "why this matched you" |
| W-04 | Apply flow | P1 | Auto-fill from Profile documents; review before submit |
| W-05 | Saved & applied tracker | P1 | Board view: Saved / Applied / Interviewing / Closed |
| W-06 | Courses & certifications | P1 | Free-first filter, completion tracking |
| W-07 | Events & competitions | P1 | City + domain, register interest + calendar reminder |
| W-08 | Financial products comparison | P1 | Cards / accounts / investments ranked by the user's own pattern |

### 4.6 World — Network

| ID | Screen | Priority | Notes |
|---|---|---|---|
| W-09 | People discovery — intent search | P0 | "I want to learn ML" → people. Natural-language input. |
| W-10 | People card grid | P0 | Why you matched is the headline, not the job title |
| W-11 | Person detail | P0 | Role, shared context, what they're open to, one-click reach out |
| W-12 | Collaboration board | P1 | Posts of "what I'm building / what I need" |
| W-13 | Compose post / set availability | P1 | Skills + openness |
| W-14 | **3D connection graph** | P1 | Desktop 3D; mobile 2D fallback. See §7.5 |
| W-15 | Warm intro / path finder | P2 | "Rahul knows 3 people at Google" |
| W-16 | Privacy controls | P0 | What CareerMitra reads, what is never shared. Ships *with* W-09. |
| W-17 | Reach-out composer | P1 | Context-aware draft message |

### 4.7 Money

| ID | Screen | Priority | Notes |
|---|---|---|---|
| M-01 | Finance overview | P0 | Spend this month, savings rate, net worth, goal pace — four big numbers |
| M-02 | Quick add expense | P0 | Amount-first keypad; category auto-suggested |
| M-03 | CSV import + mapping review | P1 | Show detected columns, let user fix, preview before commit |
| M-04 | Transactions list | P1 | Grouped by day, swipe to recategorise |
| M-05 | Budgets per category | P1 | Progress bars with overspend alert threshold |
| M-06 | Bills & subscriptions | P1 | Due dates, reminders, cancel guidance |
| M-07 | Salary log & savings rate | P1 | |
| M-08 | Net worth (assets / liabilities) | P2 | Manual entry |
| M-09 | Goal-linked savings projection | P1 | "At this pace you'll reach ₹X by March — 4 months late" |
| M-10 | Tax calendar | P2 | ITR deadlines, advance tax dates |
| M-11 | Expense report export (PDF) | P2 | |

### 4.8 Profile & settings

| ID | Screen | Priority | Notes |
|---|---|---|---|
| P-01 | Profile overview | P0 | Stage, sub-role, XP, streak, skills, documents |
| P-02 | Edit profile | P1 | |
| P-03 | Life stage switcher | P0 | The preview sheet from §3.4 |
| P-04 | Documents vault | P1 | Resume, marksheets, certificates — feeds opportunity auto-fill |
| P-05 | Skills | P1 | Manual + auto-populated from syllabus/courses |
| P-06 | Settings | P0 | Theme, language, notifications per section, offline, privacy |
| P-07 | Theme picker | P0 | Light / Dark / **Bold high-contrast** — three, not two |
| P-08 | Data export | P2 | |

**Total: 59 screens.** Of these, **22 are P0** and form the first vertical slice.

---

## 5. Design waves

Design in this order. Each wave ends with a review gate: *does this work for a non-technical user
on a mid-range Android phone, in one hand, on 3G?*

| Wave | Screens | Why this order | Gate |
|---|---|---|---|
| **0 — Contract** | Design tokens (§6), nav shell S-09 | Everything else inherits from here. Writing this first is the single biggest anti-drift move. | Tokens approved, one screen rendered in all 3 themes |
| **1 — First impression** | S-02, S-03, S-06, S-08, H-01 | Stage pick + home is the whole product promise in 4 screens | 5 non-technical testers pick their stage without help |
| **2 — Learn** | L-01, L-02, L-03, L-05, L-06, L-07, L-10, L-11 | The most-used section and the hardest trust problem (sources) | A tester can judge whether an answer is trustworthy in <10s |
| **3 — Goals + Feed** | G-01, G-02, G-03, H-03, H-04 | Goal detail links *into* other sections — do it once Learn exists | Goal creation in under 90 seconds |
| **4 — World** | W-01, W-02, W-03, W-09, W-10, W-11, W-16 | Two very different surfaces; do opportunities before people | Match reasons are understood without explanation |
| **5 — Money** | M-01, M-02, M-03, M-05, M-06, M-09 | Highest data-entry friction; needs the most iteration | Expense added in under 15 seconds |
| **6 — System pass** | S-12, W-14, P-01→P-07, all P1s | States, offline, graph, settings | Full screen set in dark + bold + Hindi |

Waves 0–3 = **the vertical slice**: a real product for the Student stage that you can put in front of
Riya (17) from the brief. Do not start Wave 4 until that slice is usable.

---

## 6. Design system

This is the part that must be **written before the first Stitch prompt** and pasted into every
prompt. Without it, 59 screens from an AI generator become 59 different products.

### 6.1 Colour

Three themes, one token set. Never hardcode a hex in a screen; always reference the token.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | `#F7F8FB` | `#0B0F19` | Page background |
| `--surface` | `#FFFFFF` | `#141A26` | Cards, sheets |
| `--surface-2` | `#F1F3F9` | `#1D2534` | Nested surfaces, input fills |
| `--border` | `#E3E7F0` | `#27303F` | Hairlines, dividers |
| `--text` | `#0F172A` | `#F1F5F9` | Primary text |
| `--text-muted` | `#5B6577` | `#94A3B8` | Secondary text, metadata |
| `--primary` | `#4338CA` | `#818CF8` | Brand, primary actions, active nav |
| `--primary-hover` | `#3730A3` | `#A5B4FC` | |
| `--primary-soft` | `#EEF0FF` | `#1E2140` | Selected chips, tinted rows |
| `--accent` | `#F59E0B` | `#FBBF24` | XP, streaks, achievements |
| `--success` | `#059669` | `#34D399` | Topic done, on budget, on track |
| `--warning` | `#D97706` | `#FBBF24` | Due soon, near budget |
| `--danger` | `#DC2626` | `#F87171` | Over budget, missed deadline, destructive |
| `--focus` | `#4338CA` | `#A5B4FC` | 3px focus ring, 2px offset |

**Stage accent colours** — used only as thin accents (a 3px top border, a chip, the stage badge),
never as a full theme. The app must not feel like four apps.

| Stage | Accent |
|---|---|
| Child | `#EC4899` |
| Student | `#3B82F6` |
| Young Pro | `#8B5CF6` |
| Adult | `#0D9488` |

**Domain colours** (3D graph, category tags, goal categories):

| Domain | Colour |
|---|---|
| Tech | `#3B82F6` |
| Finance | `#10B981` |
| Design | `#EC4899` |
| Health | `#F59E0B` |
| Learning | `#8B5CF6` |
| Business | `#EF4444` |

**Source credibility tiers** — this is a trust UI, so it gets its own scale. Never colour-code it
alone; always pair with a label and an icon (P4 + colour-blind safety).

| Tier | Label | Colour | Meaning |
|---|---|---|---|
| T1 | Verified | `#059669` | Government, peer-reviewed, official documentation |
| T2 | Established | `#2563EB` | Wikipedia, Britannica, major news, recognised institutions |
| T3 | Community | `#D97706` | Reputable industry blogs, expert forums — never shown alone |
| T4 | Unverified | `#64748B` | General web — only shown as "more context", flagged |

**Bold high-contrast theme** (the brief's third option, not just dark mode): `#000000` background,
`#FFFFFF` text, primary `#A5B4FC` on dark, borders `#3F3F46` at 2px, focus rings 4px, no soft
shadows (use borders instead). Target WCAG AAA (7:1) for body text.

### 6.2 Typography

| Role | Size / line-height | Weight | Notes |
|---|---|---|---|
| Display (big money numbers, score) | 36 / 1.1 | 700 | Tabular numerals |
| H1 (screen title) | 28 / 1.25 | 700 | |
| H2 (section) | 20 / 1.3 | 600 | |
| H3 (card title) | 17 / 1.4 | 600 | |
| Body | 16 / 1.6 | 400 | Minimum size anywhere in the app |
| Body small | 14 / 1.5 | 400 | Metadata only |
| Caption | 12 / 1.4 | 500 | **Never** for anything actionable |
| Button | 16 / 1 | 600 | |

**Families:** `Manrope` (Latin UI, headings + body) · `Noto Sans Devanagari` / `Noto Sans Tamil` /
`Noto Sans Telugu` / `Noto Sans Bengali` for vernacular · `JetBrains Mono` for amounts in tables only.

Rules:
- Body never below 16px. Financial amounts get **tabular numerals** so columns align.
- Indic scripts: line-height **×1.15**, and **never uppercase, never letter-space** — Indic scripts
  have no case, and `text-transform: uppercase` + `letter-spacing` breaks conjuncts visually.
- Support **200% font scale** without clipping. Test at 200% on every P0 screen.
- Long-form lesson reading: 62–72 characters per line, max width `68ch`.

### 6.3 Spacing, radius, elevation

- **4pt grid:** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Screen padding: 16 (mobile), 24 (tablet), 32 (desktop).
- **Radius:** 8 (inputs, chips) · 12 (cards) · 16 (bottom sheets) · 24 (modals) · 999 (pills, avatars).
- **Elevation — 3 levels only:** `e0` flat + border (default) · `e1` `0 1px 2px rgba(15,23,42,.06)` (cards) · `e2` `0 8px 24px rgba(15,23,42,.12)` (sheets, popovers). Nothing else. Shadows are a smell in this app; borders carry structure.
- **Grid:** 4 columns mobile · 8 tablet · 12 desktop, 16px gutter.

### 6.4 Component inventory

Build these ~40 components once, in code, as the real design system. Stitch output gets *replaced*
by these, not merged with them.

**Primitives:** Button (primary / secondary / ghost / destructive, 3 sizes, loading + disabled) ·
IconButton · Input · Textarea · Select · Combobox · Checkbox · Radio · Switch · Slider ·
Segmented control · Tabs · Chip / filter chip (removable) · Badge · Avatar · Tooltip · Progress bar ·
Progress ring · Skeleton · Divider · Keypad (money entry).

**Navigation:** Bottom tab bar (3–5 items, stage-aware) · Desktop rail · Header (title + back + avatar) ·
Breadcrumb (desktop, Learn only) · Sheet (bottom, mobile) · Modal (desktop) · Popover · Command palette.

**Data display:** Stat tile · Big-number block (money) · Card (generic) · Goal card · Topic row ·
Opportunity card · Person card · Feed card (6 variants) · Source chip · Credibility panel ·
Timeline · Sparkline · Bar chart · Donut chart · Transaction row · Data table (desktop).

**Feedback:** Inline validation · Toast · Snackbar with undo · Empty state · Error state ·
Offline banner · Confirmation dialog · XP / streak toast · Onboarding coach mark.

**Domain:** Life stage badge · Life stage picker card · AI breakdown review (editable milestones) ·
Quiz question card · Answer format switcher · Doubt sheet · CSV mapping row · Graph canvas.

**Rules that apply to every component:**
- 48×48 minimum tap target (visual size may be smaller; hit area may not).
- Every icon-only button needs an `aria-label`; primary nav always shows icon **and** label.
- Every async action has a loading state *and* a failure state with a retry.
- Every list has an empty state with one action, never a dead end.

### 6.5 Motion

Purposeful, short, and reducible to zero.

| Interaction | Duration | Easing |
|---|---|---|
| Button press / ripple | 120ms | ease-out |
| Sheet in/out | 260ms | cubic-bezier(.32,.72,0,1) |
| Page transition | 200ms | ease-out |
| Progress ring fill | 600ms | ease-out |
| XP / streak toast | 2000ms visible | spring in, fade out |
| Skeleton shimmer | 1200ms loop | linear |

- Honour `prefers-reduced-motion`: replace all transforms with opacity fades, disable the graph's
  auto-rotation and the confetti.
- **No confetti on financial screens.** Celebrating spending is a dark pattern.
- No motion on the answer view while text is streaming — it makes long text unreadable.

### 6.6 Accessibility floor (non-negotiable)

- Contrast: **4.5:1** body, **3:1** large text and UI borders; AAA (7:1) in the Bold theme.
- Full keyboard navigation on web; visible focus ring at 3px, never `outline: none`.
- Screen reader: semantic landmarks, labelled regions, live regions for quiz feedback and toasts.
- Colour is never the only signal — credibility, budget status and goal state all carry a label/icon.
- Charts need a table or text alternative (`aria-describedby` with the numbers in words).
- Forms: label always visible (no placeholder-as-label), errors announced, no time-limited inputs.
- The quiz has **no timer by default**; if one is enabled, it can be extended and paused.

### 6.7 Vernacular / localisation UX

Launch with **English + Hindi**. Then Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam,
Punjabi.

- **Live preview in onboarding:** switching the language choice re-renders the sample card instantly,
  so a non-English user sees the app in their language *before* committing.
- Layout must tolerate **+35% string growth** (Hindi is typically longer than English). No fixed-width
  buttons, no single-line truncation on primary actions.
- Numerals: keep **Latin digits for money** (`₹12,500`) — they're what bank statements and ITR forms
  use, and switching them breaks trust. Localise the words, not the digits.
- Dates: `12 Dec 2026` in English; localised month names elsewhere. Never `12/12/26`.
- Currency: `₹` with Indian digit grouping (`1,25,000`), not `125,000`.
- Translation must not translate: source names, brand names, code, ticker symbols.
- The 3D graph labels and PDF exports need separate localisation passes — flag both as known gaps.

### 6.8 Copy and tone

The brief's hardest constraint is *"usable by someone with no technical background"* — that is a
copy problem as much as a layout one.

| Don't | Do |
|---|---|
| "AI-generated quiz from parsed syllabus" | "We made a quiz from your chapter" |
| "No results for query" | "Nothing found for that. Try asking it a different way?" |
| "Authentication failed" | "That email and password don't match. Try again?" |
| "Sync error: 409 conflict" | "We couldn't save that yet. We'll try again when you're online." |
| "LLM" / "RAG" / "embeddings" / "API" | Never in the UI. Not once. |
| "Insufficient funds allocated" | "You've used your Food budget for this month" |

Voice: warm, plain, second person, no exclamation marks except genuine celebration. Buttons are verbs
(*Save*, *Add expense*, *Start quiz*) and never *Submit* or *OK*. Errors say what happened, why, and
what to do next — in that order.

---

## 7. Key screen specifications

Layout intent for the P0 screens. These descriptions double as Stitch prompts (§8.3).

### 7.1 H-01 — Dashboard *Today*

The most crowded screen in the app. Rank ruthlessly by "what changes my behaviour today".

```
┌─ Header ────────────────────────────────┐
│ [Stage badge: Student]        [🔔] [AV] │
│ Good morning, Riya                      │
├─ Segmented: [ Today ] [ For You ] ──────┤
│                                         │
│ ┌ Daily summary ──────────────────────┐ │
│ │ 2 things due today                  │ │
│ │ • Physics — Thermodynamics  ⏱ 25m   │ │
│ │ • Quiz on Chapter 4         ⏱ 10m   │ │
│ │                          [ Start ]  │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌ Quick stats (4 across, scroll on sm)┐ │
│ │ 🔥 12   🎯 4    🧭 7    ⭐ 1,240    │ │
│ │ streak  goals  found   XP           │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌ Pinned ─────────────────────────────┐ │
│ │ 2 pinned cards, horizontal scroll    │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌ Goal progress ──────────────────────┐ │
│ │ NEET 2027        ▓▓▓▓░░░░ 48%       │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Recent activity (compact, 3 rows)       │
│                                         │
├─ Tab bar: Home Learn Goals World ───────┤
```

Decisions:
- **Daily summary is one card with one primary action**, not a list of 6 widgets. It is the only
  thing above the fold on a 640px viewport.
- Quick stats are **tappable** (streak → XP detail, goals → Goals, found → World, XP → profile).
  A stat you can't tap is a dead pixel.
- **Pinned items are optional** and appear only once the user has pinned something — no empty pinned
  shelf on day one. Empty state is not rendered; the section simply doesn't exist until used.
- Weather/motivation card sits **last**, above the activity feed, and is off by default for Child.
- Child stage variant: hide the goal-progress block, larger type, more illustration, 3 stat tiles
  instead of 4 (no "opportunities found").

### 7.2 L-02 — Answer view (the trust surface)

This screen decides whether CareerMitra is credible. Treat it as the most important screen in Learn.

```
┌─ Header: [←]  "How does a TV work?"  [⋯]┐
├─ Format switcher (sticky) ──────────────┤
│ [ Explain simply ] [ Technical ]        │
│ [ Step by step ]  [ Compare ]           │
├─ Answer body ───────────────────────────┤
│                                         │
│  ## How a TV works                      │
│  Plain-language explanation, 16px,      │
│  68ch max width, generous 1.7 line-     │
│  height for long reading.               │
│                                         │
│  Inline citation chips: [¹] [²]         │
│  tap → opens source drawer (L-03)       │
│                                         │
│  ┌ Diagram / visual if applicable ────┐ │
│  └────────────────────────────────────┘ │
│                                         │
│  ┌ Sources (2)  ✓ Verified ───────────┐ │
│  │ ✓ Britannica        T2  2024-03-11 │ │
│  │ ✓ MIT OpenCourseWare T1  2023-08-02│ │
│  │                    [ See all → ]   │ │
│  └────────────────────────────────────┘ │
│                                         │
│  [ 💾 Save ]  [ 🔗 Share ]  [ 🎯 Make a goal ]
└─────────────────────────────────────────┘
```

Decisions:
- **Sources are above the fold's end, always visible** — a collapsible sources block at the bottom of
  the answer that is expanded by default. Never a footnote link.
- **Every factual claim carries a citation chip.** If the engine can't cite a claim, the claim
  doesn't render. When nothing can be sourced, show an explicit "we couldn't verify this" state with
  a broader-search action — this is a designed screen, not an error toast.
- The format switcher **does not re-run the search**; it re-renders the same sourced answer in a
  different shape. Users switch formats constantly and must not lose their place.
- Streaming text: render progressively with no layout shift — reserve the block height.

### 7.3 W-10 — People card

The differentiator is *why* the match happened. Lead with that.

```
┌──────────────────────────────────────────┐
│ (AV)  Ananya Rao            [ 94% match ]│
│       Frontend Engineer @ Razorpay       │
│                                          │
│  Why you matched                         │
│  • You're learning React, she posts      │
│    about React weekly                    │
│  • Same college, 3 years ahead           │
│                                          │
│  Open to:  [Mentoring] [Coffee chat]     │
│                                          │
│  [ Message ]  [ View profile ]           │
└──────────────────────────────────────────┘
```

- "Why you matched" is **above** the role in reading order on the detail screen; on the grid card the
  match chip sits top-right and one reason line sits below the name.
- Open-to chips use the **success** colour, not primary — this is an availability signal, not an action.
- Reach-out has one primary button. LinkedIn DM vs email vs in-app is a *secondary* choice inside the
  composer, not three equal buttons on the card.

### 7.4 State matrix

Every P0/P1 screen must define these. Bake them into the design file as separate frames per screen —
they are not optional and they are not "later".

| State | Rule | Example |
|---|---|---|
| **Empty (new user)** | One illustration or icon, one sentence, one primary action | Goals: "No goals yet. What do you want to achieve this year? → *Create a goal*" |
| **Empty (filtered)** | Say why it's empty and offer to clear the filter | "No scholarships match all 5 filters. → *Clear filters*" |
| **Loading** | Skeleton matching final layout. Spinners only for actions <1s | Answer view: skeleton title + 4 text lines + source block |
| **Error** | What happened, why, what to do. Never a code | "We couldn't load your feed. Check your connection. → *Try again*" |
| **Offline** | Amber banner, not red. Say what *still works* | "You're offline. Learn, Goals and Money still work. → *Saved changes: 3*" |
| **Partial / degraded** | Say what's missing rather than failing whole | "3 sources loaded, 1 timed out" |
| **Success** | Confirm and point to the next step | "Expense saved. You've used 62% of your Food budget." |
| **Permission denied** | Explain the value, offer the manual path | "We can't read your LinkedIn yet. You can upload your data export instead." |
| **Locked by stage** | Never shown as locked inside a section; only in the stage-switcher preview | — |

### 7.5 The 3D connection graph (W-14) — a deliberate compromise

The brief asks for a Three.js / react-force-graph-3d graph. It's a strong differentiator and a real
usability risk on the devices this product targets. The plan:

| Device / condition | Experience |
|---|---|
| Desktop, capable GPU | 3D force graph, slow auto-rotate, orbit controls, hover tooltips |
| Tablet | 3D, no auto-rotate, reduced node count (cap 150) |
| Mobile | **2D canvas force graph** (same data, same interactions, no WebGL) |
| `prefers-reduced-motion` | 2D, static layout, no rotation |
| Low-end device detected | 2D |

Non-negotiable UX requirements:
- **A list toggle.** Every graph screen has a "View as list" switch. Graph is an *exploration* mode,
  never the only way to reach a person.
- **Cap and cluster.** Show ≤150 nodes; cluster the rest behind a "24 more in Finance" node. An
  unreadable hairball is worse than no graph.
- **Never the entry point.** People discovery (W-09) is search-first; the graph is reached from a
  "See your network map" action. Users who don't understand the graph can still use Network fully.
- Node size = interaction frequency, colour = domain, edge thickness = strength. **Always** show a
  legend; colour alone fails accessibility.
- Tap a node → a bottom sheet with the person card, not a full navigation jump. Keeps context.
- Rendering stays client-side (also the brief's privacy requirement) — no node positions stored.

### 7.6 Responsive behaviour

| Breakpoint | Layout |
|---|---|
| **< 640px** (mobile) | Single column · bottom tab bar (3–5) · header with back + avatar · sheets for all secondary flows · 16px padding · primary actions in lower third |
| **640–1023px** (tablet) | Single column, max 640px content, bottom tab bar → 72px icon rail · 24px padding · modals instead of sheets |
| **≥ 1024px** (desktop) | 240px expanded rail · content max 1200px · optional 320px right context panel for detail views (source drawer, person detail, transaction detail) · command palette (⌘K) |

Mobile specifics:
- Respect safe areas (`env(safe-area-inset-bottom)`) — the tab bar must clear the home indicator.
- Header collapses on scroll (title moves to the bar) to reclaim vertical space on Learn and Feed.
- **One-handed reach:** destructive and rare actions go top-right; primary actions go bottom.
- Keyboard: money and quiz inputs must not be covered by the on-screen keyboard — use
  `scroll-into-view` on focus and a sticky action bar above the keyboard.

### 7.7 Offline mode (S-12)

The brief requires offline Learn, Goals and Finance. UX rules:

- Offline is a **state, not an error**: amber pill in the header, plus a dedicated offline Home
  variant showing only what's available.
- Sections that don't work offline (Feed, World) are visually de-emphasised with a clear reason,
  not removed.
- **Writes queue visibly:** "3 changes will sync when you're back online" with a tap to inspect the
  queue. Silent queues destroy trust in a finance app.
- Conflict resolution: last-write-wins is unacceptable for money. On conflict, show both versions and
  ask. This needs a designed screen in Wave 5.

---

## 8. The design → code workflow

Your stated plan is: design in Stitch/Vercel/Figma → download the UI → start building. That works,
with one critical change: **the design system has to exist before the designs do**, or the download
arrives as 59 unrelated pages and you'll spend longer reconciling them than designing them.

### 8.1 Which tool for what

| Tool | Use it for | Don't use it for |
|---|---|---|
| **Google Stitch** | Fast exploration of the hero screens, variant generation ("show me 3 layouts for Home"), getting to a clickable feel in an hour | Final component library, state matrices, data-dense screens (finance tables), the 3D graph, dark-mode parity |
| **Figma** | The source of truth once a direction is chosen: component library, variants, auto-layout, tokens as variables, all states, dev handoff | Rapid first-pass exploration (too slow for that) |
| **Vercel / v0** | Prompt-to-React for individual components once the tokens exist — good for porting Stitch output into real components | Whole-app generation (produces plausible but inconsistent code) |

**Recommended path:** Stitch for exploration (Wave 0–1) → **Figma for the real design system** →
export code per component → build in React. Stitch's own code export is useful as a *reference
implementation of a layout*, not as the shipped component.

Stitch can export to Figma with editable layers, and to HTML/CSS, Tailwind, React, or Flutter.
Tailwind + React is the closest match to the recommended stack, so aim for that.

### 8.2 The token contract (paste into every prompt)

This block is the anti-drift device. Every Stitch prompt starts or ends with it, verbatim.

```
DESIGN SYSTEM — CareerMitra
Theme: light, background #F7F8FB, surfaces #FFFFFF, borders #E3E7F0
Text: #0F172A primary, #5B6577 muted
Primary: #4338CA (hover #3730A3, soft #EEF0FF)
Accent (XP/streaks): #F59E0B · Success #059669 · Warning #D97706 · Danger #DC2626
Stage accents (thin accents only): Child #EC4899 · Student #3B82F6 · YoungPro #8B5CF6 · Adult #0D9488
Type: Manrope. H1 28/1.25 700 · H2 20/1.3 600 · Body 16/1.6 400 · Caption 12/1.4 500
Spacing: 4pt grid (4/8/12/16/20/24/32/40/48/64). Screen padding 16px.
Radius: 8 inputs & chips · 12 cards · 16 bottom sheets · 24 modals · 999 pills
Elevation: flat + 1px border by default; shadows only on sheets/popovers.
Density: comfortable. Tap targets ≥48px. Body text never below 16px.
Style: calm, friendly, generous whitespace, rounded cards, one primary action per screen.
Audience: a 17-year-old student in India with no technical background.
No gradients as decoration. No glassmorphism. No dark hero sections. No emoji as UI icons.
```

### 8.3 Prompt template

```
[TOKEN CONTRACT]

SCREEN: {ID} — {name}
STAGE CONTEXT: {life stage the screen is shown in}
PURPOSE: {the one job this screen does}
LAYOUT: {sections top to bottom, with hierarchy}
CONTENT: {realistic Indian sample data — real names, ₹ amounts, chapter names}
REQUIRED ELEMENTS: {components that must appear}
STATE TO SHOW: {default | empty | loading | offline}
CONSTRAINTS: mobile 390×844, bottom tab bar with {N} items, no content above the fold except {X}
```

**Write the sample content yourself, in the prompt.** Generic "Lorem ipsum" or "John Doe / $100"
produces generic layouts, and it hides overflow problems that real Indian names and ₹1,25,000 amounts
would reveal immediately.

### 8.4 Example prompts

**S-03 — Life stage pick (the most important onboarding screen):**

```
[TOKEN CONTRACT]

SCREEN: S-03 — Life stage selection
PURPOSE: Let a first-time user tell us where they are in life, in one tap, with no fear of choosing wrong.
LAYOUT: Title "Where are you right now?" + one-line subtitle "You can change this anytime — nothing
is lost." Then 4 stacked selectable cards, each with an illustration on the left, stage name, one-line
description, and a list of what they'll get. Primary button "Continue" pinned to the bottom.
CONTENT:
  Child — "I'm in school, under 15" — Learn, Goals, Daily feed
  Student — "I'm in college or preparing for exams" — Syllabus, Quizzes, Scholarships, Internships
  Young Pro — "I've just started working" — Jobs, Money tracking, Mentorship
  Adult — "I'm established in my career" — Investments, Financial products, Network
REQUIRED ELEMENTS: 4 cards, one selected state (Student selected, 2px #4338CA border, #EEF0FF fill),
radio indicator, illustration per card, sticky Continue button.
STATE: default with Student selected.
CONSTRAINTS: mobile 390×844, all 4 cards visible without scrolling or clearly scrollable with the
Continue button sticky, no tab bar on this screen.
```

**H-01 — Dashboard (stage-aware):**

```
[TOKEN CONTRACT]

SCREEN: H-01 — Dashboard "Today"
STAGE CONTEXT: Student
PURPOSE: Tell the user what to do in the next 30 minutes.
LAYOUT: Header (Student stage badge, greeting "Good morning, Riya", bell, avatar). Segmented control
Today | For You. Then: daily summary card with 2 due items and one "Start" button; row of 4 quick stat
tiles (streak 12, goals 4, opportunities 7, XP 1240); horizontal pinned cards; one goal progress card;
compact recent activity (3 rows). Bottom tab bar: Home, Learn, Goals, World.
CONTENT: Physics — Thermodynamics (25 min), Quiz on Chapter 4 (10 min), Goal "NEET 2027" 48%.
REQUIRED ELEMENTS: stage badge, segmented control, summary card, 4 stat tiles, progress bar, tab bar.
STATE: default, populated.
CONSTRAINTS: mobile 390×844. Only the daily summary card above the fold. No weather card.
```

**L-02 — Answer view (the trust screen):**

```
[TOKEN CONTRACT]

SCREEN: L-02 — Answer view
PURPOSE: Answer a question and make the user confident it's true.
LAYOUT: Header with back arrow and the question as title. Sticky segmented format switcher
(Explain simply | Technical | Step by step | Compare). Long-form answer body, max 68ch, 16px/1.7,
with inline superscript citation chips. A sources card at the end, expanded by default, listing
2 sources with a green "Verified" tier badge, publisher name, date, and a "See all" link.
Action row: Save, Share, Make a goal.
CONTENT: Question "How does a TV work?" Answer explains pixels, backlight and signal. Sources:
Britannica (Established, 2024), MIT OpenCourseWare (Verified, 2023).
REQUIRED ELEMENTS: format switcher, citation chips, sources card with tier badges, action row.
STATE: default, populated.
CONSTRAINTS: mobile 390×844. Sources must be reachable without scrolling past a paywall-style block.
```

### 8.5 Export → code mapping

Name every export with its screen ID. Then mapping is mechanical:

| Screen ID | Route (Next.js App Router) | Primary components |
|---|---|---|
| S-03 | `/onboarding/stage` | `StagePickerCard` |
| H-01 | `/(app)/home` | `DailySummary`, `StatTile`, `PinnedRail`, `GoalProgressCard` |
| H-03 | `/(app)/home?tab=for-you` | `FeedCard` (6 variants) |
| L-01 | `/(app)/learn` | `SearchField`, `SuggestionChips` |
| L-02 | `/(app)/learn/answer/[id]` | `AnswerBody`, `CitationChip`, `SourcesCard`, `FormatSwitcher` |
| L-06 | `/(app)/learn/syllabus/[id]` | `TopicTree`, `TopicRow`, `ProgressRing` |
| L-10 | `/(app)/learn/quiz/[id]` | `QuizQuestion`, `QuizProgress` |
| G-01 | `/(app)/goals` | `GoalCard`, `FilterChips` |
| G-03 | `/(app)/goals/[id]` | `MilestoneList`, `CheckInSheet` |
| W-01 | `/(app)/world/opportunities` | `OpportunityCard`, `MatchScore` |
| W-09 | `/(app)/world/people` | `IntentSearch`, `PersonCard` |
| W-14 | `/(app)/world/map` | `ConnectionGraph` (+ `GraphFallback2D`) |
| M-01 | `/(app)/money` | `BigNumber`, `SpendChart`, `BudgetBar` |
| P-03 | `/(app)/profile/stage` | `StageSwitchPreview` |

### 8.6 Port checklist (run on every exported screen)

Exporting gives you markup. Shipping it needs this pass, every time:

1. **Replace every hex** with a token / Tailwind theme value. `grep` for `#` — zero hardcoded colours should survive.
2. **Swap to the shared primitives** (Button, Card, Sheet…). If a screen has a bespoke button, fix the primitive, not the screen.
3. **Wire the real states** — empty, loading, error, offline. Export gives you the happy path only.
4. **Add semantics** — landmarks, heading order, labels, `aria-*`, focus order.
5. **Responsive re-check** at 390, 768, 1440 and at 200% font scale.
6. **Localise** — run the screen in Hindi and check nothing clips or overflows.
7. **Delete the leftovers** — unused divs, inline styles, absolute positioning, magic pixel values.
8. **Screenshot diff** against the design before calling it done.

Step 7 is where most prompt-to-code projects quietly rot. Budget real time for it.

---

## 9. UX risks and mitigations

| Risk | Why it bites here | Mitigation |
|---|---|---|
| **Nav changes across stages** | A section vanishing feels like data loss | Stage-switch preview sheet (§3.4) + one-time "new section" announcement |
| **59 screens drift apart** | AI-generated screens are individually fine and collectively inconsistent | Token contract + build the component library in code first; replace exports with primitives |
| **Trust UI fails** | "Verified sources only" is the core promise; if credibility chips are confusing the promise is invisible | Sources expanded by default, tier labels in words not just colour, test comprehension with 5 users in Wave 2 |
| **3D graph unusable on mobile** | Targets mid-range Android on 3G | 2D fallback, node cap, list toggle, never the entry point (§7.5) |
| **Finance data entry friction** | Manual entry is the only input method — friction kills the section | Amount-first keypad, auto-category, CSV import with preview, 15-second target |
| **Dashboard overload** | Brief lists 7 blocks; all 7 above the fold is noise | Strict ranking, one primary action, optional blocks hidden until used |
| **Non-technical users + AI** | Users can't see *why* the app did something | Every AI output shows its reasoning in one plain sentence + an edit affordance (never impose the AI's plan) |
| **Offline conflicts on money** | Silent last-write-wins loses transactions | Visible sync queue, conflict screen that shows both versions |
| **Vernacular layout breakage** | Hindi runs ~15–35% longer | Design at +35%, test every P0 screen in Hindi, never uppercase Indic scripts |
| **Streak anxiety** | Gamification can drive churn for the users it's meant to retain | Gentle resets, freeze option, no red badges for missed days (P6) |
| **Onboarding length** | 7 steps before value = drop-off | 4 required steps (stage, language, sign-in, done); interests and notifications deferrable to first use |

---

## 10. Validation plan

Design is not done when it's pretty. Gates:

| Gate | Method | Pass condition |
|---|---|---|
| Stage selection | 5 non-technical testers, unmoderated | 5/5 pick their stage in <15s, none ask what the stages mean |
| Trust comprehension | 5 testers, 3 tasks | 4/5 can say whether an answer is trustworthy and why, in <10s |
| Goal creation | 5 testers | Median <90s, no help needed |
| Expense entry | 5 testers | Median <15s |
| Reachability | Every P0 screen | Every destination reachable in ≤2 taps from Home |
| Accessibility | Axe + manual keyboard + VoiceOver/TalkBack | Zero critical issues; full task completion by keyboard only |
| Vernacular | Full P0 set in Hindi | Zero clipped text, zero overflow at 200% font scale |

Test with the brief's own personas: **Riya (17, Student)**, **Arjun (26, Young Pro)**, **Meera (34, Adult)**.

---

## 11. Sequence and timeline

Solo designer-developer estimate. Compresses with a second person on design.

| Week | Work | Output |
|---|---|---|
| **1** | §6 tokens into Figma variables + Tailwind config; S-09 nav shell; Wave 1 screens (S-02/03/06/08, H-01) in Stitch then Figma | Design system + onboarding + Home |
| **2** | Wave 2 Learn (L-01, L-02, L-03, L-05→L-07, L-10, L-11); build primitives in code alongside | Learn cluster, component library v1 |
| **3** | Wave 3 Goals + Feed (G-01→G-03, H-03, H-04); state matrix pass on everything so far | **Student vertical slice complete** — testable |
| **4** | Usability test with Riya persona; fix; Wave 4 World (W-01→W-03, W-09→W-11, W-16) | World: opportunities + people |
| **5** | Wave 5 Money (M-01→M-03, M-05, M-06, M-09); dark + bold theme pass | Money section |
| **6** | Wave 6 system pass: S-12 offline, W-14 graph + 2D fallback, P-01→P-07, Hindi pass on all P0 | Full screen set, 3 themes, 2 languages |

**Do not design Wave 4 before the Wave 3 slice is tested.** The Learn and Goals screens will change
once a real 17-year-old touches them, and every screen after them inherits those changes.

---

## 12. What to do first (concrete, today)

1. Paste the token contract (§8.2) into Stitch as project context.
2. Generate **S-03 (stage pick)** and **H-01 (dashboard)**. Three variants of each.
3. Pick one. Export to Figma.
4. Rebuild that one screen in Figma using **variables** for every token — not raw hex.
5. Only then generate the rest, reusing the Figma library.

Steps 1–4 are the whole plan in miniature: context, explore, choose, formalise, then scale.

---

## Appendix — open questions to settle before Wave 1

- **App name in the UI:** repo is `career-mitra`, product brief says `LifeOS`. This document assumes
  **CareerMitra** throughout. Confirm before any copy is written.
- **Illustration style:** flat vector vs 3D-ish vs line. Needed for onboarding and empty states —
  pick one and never mix.
- **Icon set:** one family only (Lucide or Phosphor recommended). No emoji as UI icons, anywhere.
- **Onboarding illustrations:** 4 stage cards need 4 illustrations. Generate or commission before Wave 1.
- **Currency and locale defaults:** INR + `en-IN` assumed; confirm before building money formatting.
- **Legal copy:** LinkedIn privacy scope (W-16) and financial-product disclaimers need real text from
  someone qualified — design the space for it, don't invent it.
