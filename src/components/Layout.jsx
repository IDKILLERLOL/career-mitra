import React from "react";
import { NavLink, Link } from "react-router-dom";
import { LIFE_STAGES } from "../data/schemas";
import { useApp } from "../context/AppContext";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/learn", label: "Learn", icon: "school" },
  { to: "/goals", label: "Goals", icon: "flag" },
  { to: "/feed", label: "Feed", icon: "dynamic_feed" },
  { to: "/world", label: "World", icon: "public" },
  { to: "/money", label: "Money", icon: "account_balance_wallet" },
];

export default function Layout({ children }) {
  const { state, stageMeta, setLifeStage } = useApp();

  return (
    <div className="min-h-screen flex bg-light-bg text-light-text">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex w-60 shrink-0 min-h-screen bg-light-surface border-r border-light-border flex-col justify-between p-lg">
        <div className="flex flex-col gap-2xl">
          <Link to="/" className="flex items-center gap-sm px-sm">
            <span className="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">
              explore
            </span>
            <span className="font-headline text-headline-md text-light-text">CareerMitra</span>
          </Link>

          {/* Life Stage Switcher */}
          <div className="px-sm">
            <label htmlFor="global-life-stage-select" className="sr-only">
              Life Stage
            </label>
            <div className="inline-flex items-center gap-sm px-md py-xs rounded-full bg-light-surface-2 border border-light-border text-light-text">
              <span className={`w-sm h-sm rounded-full shrink-0 ${stageMeta.dotClass}`} aria-hidden="true" />
              <select
                id="global-life-stage-select"
                value={state.lifeStage}
                onChange={(e) => setLifeStage(e.target.value)}
                className="bg-transparent border-none p-0 pr-lg font-label text-label-md text-light-text focus:ring-0 cursor-pointer"
              >
                {LIFE_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav aria-label="Primary navigation">
            <ul className="flex flex-col gap-xs">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      `min-h-5xl px-md rounded-sm flex items-center gap-md transition-colors ${
                        isActive
                          ? "bg-light-primary-soft text-light-on-primary-soft"
                          : "text-light-text-muted hover:bg-light-surface-2 hover:text-light-text"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className="material-symbols-outlined text-headline-md"
                          style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                        <span className="font-label text-label-lg">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `min-h-5xl p-sm rounded-md border flex items-center gap-md ${
              isActive
                ? "border-2 border-light-primary bg-light-primary-soft"
                : "border-light-border bg-light-surface hover:border-light-primary"
            }`
          }
        >
          <div className="w-4xl h-4xl rounded-full bg-light-primary-soft text-light-on-primary-soft flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              person
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-label text-label-md text-light-text truncate">{stageMeta.personaName}</p>
            <p className="font-label text-label-sm text-light-text-muted tabular-nums">
              {state.userStats.xp.toLocaleString("en-IN")} XP · {state.userStats.streak}d streak
            </p>
          </div>
        </NavLink>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Navigation Bar */}
        <div className="md:hidden bg-light-surface border-b border-light-border px-lg py-sm flex flex-col gap-sm">
          <div className="flex items-center justify-between gap-sm">
            <Link to="/" className="font-headline text-headline-sm text-light-text">
              CareerMitra
            </Link>
            <div className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-light-surface-2 border border-light-border">
              <span className={`w-sm h-sm rounded-full shrink-0 ${stageMeta.dotClass}`} aria-hidden="true" />
              <select
                aria-label="Life Stage"
                value={state.lifeStage}
                onChange={(e) => setLifeStage(e.target.value)}
                className="bg-transparent border-none p-0 pr-lg font-label text-label-sm text-light-text focus:ring-0"
              >
                {LIFE_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <nav aria-label="Mobile navigation" className="flex items-center gap-xs overflow-x-auto pb-xs">
            {[...NAV_ITEMS, { to: "/profile", label: "Profile" }].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `shrink-0 px-md py-xs rounded-full font-label text-label-sm ${
                    isActive
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface-2 text-light-text-muted hover:text-light-text"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {children}
      </div>
    </div>
  );
}
