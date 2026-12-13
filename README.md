# CareerMitra

**Live App:** https://career-mitra-app.vercel.app

CareerMitra is an AI-powered lifelong personal growth companion built for Indian **Students**, **Young Professionals**, and **Adults**. It brings learning, goal tracking, opportunity discovery, personal finance, and peer networking into one unified platform.

---

## Features

- **Life-Stage Adaptive Experience:** Supports **Student**, **Young Pro**, and **Adult** stages with tailored recommendations, XP/streaks, and light/dark themes.
- **Learn:**
  - **Explore:** Multi-format AI answers (`ELI5`, `Technical Deep Dive`, `Step-by-Step`, `Comparison Table`) with source credibility tiers, Wikipedia verification links, and searchable history.
  - **Syllabus & Study Plans:** Upload `.pdf`, `.txt`, `.md`, `.csv`, or `.json` syllabi to generate a paced day-by-day study roadmap, ask mid-lesson doubts, and pass AI concept checks to complete tasks.
  - **Quizzes & Community Courses:** Adaptive MCQ quizzes that flag weak areas and update your study schedule, plus verified community courses.
- **Goals:**
  - Clarifies Indian career/learning pathways and generates phased milestones, checklists, and cost-saving tips.
  - Syncs learning steps to your Syllabus, surfaces matching Opportunities, and requires **AI verification** (written or screenshot evidence) for both intermediate progress (`1%–99%`) and `100%` completion.
- **Opportunities & Financial Products:**
  - Matches scholarships, jobs, courses, and events against your skills, goals, location, and deadlines with explainable match scores, `.ics` calendar export, and a Saved/Applied tracker.
  - **Financial Products Advisor:** Compares Credit Cards, Savings Accounts, and Investments using interactive spend, balance, and horizon sliders.
- **Finance Tracker:**
  - Unified transaction-driven tracker in INR (`₹`) covering **Overview**, **Spending** (with auto-categorization, CSV import, and `.xlsx` export), **Bills & Subscriptions** (with recurring due-date scheduling), **Salary & Savings** (synced with income transactions and goal allocations), **Budgets & Goals**, and **Net Worth & Indian Tax Estimator/Calendar**.
- **Feed & Network:**
  - **Feed:** Interest-curated news stream with recency filters.
  - **Network:** Opt-in peer discovery filtered by branch, career track, and city, with friend requests and shared goal context.
- **Trust, Safety & Admin Console:**
  - Bidirectional user blocking, reporting, in-app support requests, and a role-gated Admin Console (`/app/admin/*`) for moderating courses, opportunities, users, reports, and support tickets.

---

## Tech Stack

- **Frontend:** React 19, TypeScript / JSX, Vite 6, Tailwind CSS, Motion, `pdfjs-dist`
- **Backend & Auth:** Firebase Auth, Cloud Firestore (with security rules), Vercel Serverless Functions (`/api/*`)
- **AI & Grounding:** Google Gemini API (with Google Search grounding and deterministic local fallbacks)
- **Testing:** Vitest

---

## Local Development

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the Vite dev server with local `/api/*` middleware
- `npm run build` — Type-check (`tsc --noEmit`) and build for production
- `npm test` — Run Vitest test suites
