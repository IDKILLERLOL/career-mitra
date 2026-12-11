---
name: "CareerMitra Design System"
description: "Calm, one-hand-operable, stage-aware design system for CareerMitra across Child, Student, Young Pro, and Adult life stages."
---

## Overview

CareerMitra is a calm, friendly, high-trust companion designed for non-technical users across India—from 17-year-old students preparing for exams to established professionals. The visual language prioritizes generous whitespace, crisp 1px borders over heavy shadows, legible 16px+ body typography, and one primary action per screen. It adapts subtly across four life stages using thin stage accents rather than becoming four separate apps.

## Colors

Three themes share one semantic token set. Never hardcode hex values in screens; always reference semantic tokens. Stage accents (`stage-child`, `stage-student`, `stage-young-pro`, `stage-adult`) are used only as thin accents (a 3px border, badge, or chip), never as full-screen themes. Source credibility tiers and status hues are always paired with a text label and icon.

```yaml
colors:
  accent: "#F59E0B"
  on-accent: "#0F172A"
  success: "#059669"
  on-success: "#1C1C1C"
  warning: "#D97706"
  on-warning: "#0F172A"
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  stage-child: "#EC4899"
  stage-student: "#3B82F6"
  stage-young-pro: "#8B5CF6"
  stage-adult: "#0D9488"
  light:
    bg: "#F7F8FB"
    surface: "#FFFFFF"
    surface-2: "#F1F3F9"
    border: "#E3E7F0"
    text: "#0F172A"
    on-surface: "#0F172A"
    text-muted: "#5B6577"
    primary: "#4338CA"
    on-primary: "#FFFFFF"
    primary-hover: "#3730A3"
    primary-soft: "#EEF0FF"
    on-primary-soft: "#4338CA"
    focus: "#4338CA"
  dark:
    bg: "#0B0F19"
    surface: "#141A26"
    surface-2: "#1D2534"
    border: "#27303F"
    text: "#F1F5F9"
    on-surface: "#F1F5F9"
    text-muted: "#94A3B8"
    primary: "#818CF8"
    on-primary: "#0B0F19"
    primary-hover: "#A5B4FC"
    primary-soft: "#1E2140"
    on-primary-soft: "#A5B4FC"
    focus: "#A5B4FC"
```

## Typography

**Manrope** carries all Latin UI headings, body copy, and controls for clear legibility on mid-range mobile screens. **JetBrains Mono** is reserved for tabular financial figures in tables. Body text is never smaller than 16px, and all numeric metrics, streaks, and currency values use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 35px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
  body-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 16px
  label-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 17px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
```

## Layout & Spacing

A strict 4pt grid governs all padding, gaps, and component dimensions. Mobile screens use a single-column layout with 16px screen padding, 48px minimum tap targets, and primary actions anchored in the lower third for comfortable one-hand operation. Tablet expands to 24px padding with a 72px icon rail, and desktop expands to a 240px navigation rail with a 1200px max content width.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
  4xl: 40px
  5xl: 48px
  6xl: 64px
```

## Elevation & Depth

Structure relies on flat surfaces and crisp 1px borders (`border`) by default rather than drop shadows. Only three elevation levels exist: flat bordered containers (`e0`), subtle card lift (`0 1px 2px rgba(15,23,42,0.06)`, `e1`), and floating bottom sheets or popovers (`0 8px 24px rgba(15,23,42,0.12)`, `e2`).

## Shapes

Friendly, approachable rounded geometry scales consistently from controls to overlays: 8px for inputs and filter chips, 12px for cards, 16px for bottom sheets, 24px for modals, and full pills for avatars, badges, and primary segmented controls.

```yaml
rounded:
  DEFAULT: 8px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is purposeful, short, and honours `prefers-reduced-motion` by falling back to opacity fades. Button feedback lands in 120ms, page transitions in 200ms, bottom sheets in 260ms, and progress rings fill over 600ms. Financial screens never use celebratory confetti.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  page-transition:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.32, 0.72, 0, 1)
  progress-fill:
    duration: 600ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

Copy is warm, plain-spoken, and written at a Grade 6–8 reading level in the second person. Technical AI or engineering jargon ("LLM", "RAG", "embeddings", "API") never appears in the UI. Every button is a clear verb phrase ("Continue", "Start", "Save", "Add expense") rather than generic "Submit" or "OK". Indian names, realistic chapter names, and Indian Rupee (`₹`) formatting with Indian digit grouping (`1,25,000`) are used throughout.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** keep tap targets at least 48×48px and place primary actions in the lower third on mobile.
- **Do** keep body copy at 16px or larger and pair every status/credibility color with a label and icon.
- **Don't** use gradients as decoration, glassmorphism (`backdrop-blur`), or dark hero sections.
- **Don't** use emojis as UI icons—use Google Material Symbols Outlined (`material-symbols-outlined`) uniformly.
- **Don't** show red badges for missed study days; celebrate progress gently.
