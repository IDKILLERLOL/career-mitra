import React from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";

export default function Dashboard() {
  const { state } = useApp();

  const stageGoals = state.goals.filter((g) => g.stage === state.lifeStage && !g.archived);
  const stageTopics = state.syllabusTopics.filter((t) => t.stage === state.lifeStage && t.status !== "Done");
  const stageOpps = state.opportunities.filter((o) => !o.stages || o.stages.includes(state.lifeStage));
  const topGoal = stageGoals[0];

  return (
    <>
      <header className="bg-light-surface border-b border-light-border px-3xl py-lg flex items-center justify-between gap-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-text">Welcome back</h1>
          <p className="font-body text-body-md text-light-text-muted">
            {state.lifeStage} workspace · {stageGoals.length} active goals
          </p>
        </div>
        <Link
          to="/learn"
          className="inline-flex items-center justify-center gap-sm min-h-5xl px-xl rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            school
          </span>
          <span>Open Learn</span>
        </Link>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3xl py-2xl grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
        {/* Primary Column */}
        <div className="lg:col-span-2 flex flex-col gap-2xl">
          {/* Daily Summary */}
          <article className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
            <header className="flex items-start justify-between gap-md">
              <div>
                <h2 className="font-headline text-headline-md text-light-text">
                  {stageTopics.length} things due today
                </h2>
                <p className="font-body text-body-md text-light-text-muted">
                  {stageTopics.length
                    ? `Ready for your ${state.lifeStage} study plan`
                    : "Add syllabus topics or goals to build your daily plan"}
                </p>
              </div>
              <Link
                to="/learn?mode=syllabus"
                className="inline-flex items-center justify-center gap-sm min-h-5xl px-2xl py-md rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  play_arrow
                </span>
                <span>Start</span>
              </Link>
            </header>

            {stageTopics.length > 0 && (
              <ul className="flex flex-col divide-y divide-light-border">
                {stageTopics.slice(0, 3).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-md py-md">
                    <span className="font-body text-body-lg text-light-text">{t.title}</span>
                    <span className="font-label text-label-md text-light-text-muted tabular-nums">
                      {t.estimatedMinutes || 30}m
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          {/* Quick Stats */}
          <section aria-label="Quick stats" className="grid grid-cols-2 sm:grid-cols-4 gap-md">
            <Link
              to="/profile"
              className="bg-light-surface border border-light-border rounded-md p-lg flex items-center gap-md hover:border-light-primary"
            >
              <span
                className="material-symbols-outlined text-headline-lg text-accent"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                local_fire_department
              </span>
              <div>
                <p className="font-headline text-headline-md text-light-text tabular-nums">{state.userStats.streak}</p>
                <p className="font-label text-label-sm text-light-text-muted">Day streak</p>
              </div>
            </Link>
            <Link
              to="/goals"
              className="bg-light-surface border border-light-border rounded-md p-lg flex items-center gap-md hover:border-light-primary"
            >
              <span className="material-symbols-outlined text-headline-lg text-light-primary" aria-hidden="true">
                flag
              </span>
              <div>
                <p className="font-headline text-headline-md text-light-text tabular-nums">{stageGoals.length}</p>
                <p className="font-label text-label-sm text-light-text-muted">Active goals</p>
              </div>
            </Link>
            <Link
              to="/world"
              className="bg-light-surface border border-light-border rounded-md p-lg flex items-center gap-md hover:border-light-primary"
            >
              <span className="material-symbols-outlined text-headline-lg text-stage-student" aria-hidden="true">
                explore
              </span>
              <div>
                <p className="font-headline text-headline-md text-light-text tabular-nums">{stageOpps.length}</p>
                <p className="font-label text-label-sm text-light-text-muted">Opportunities</p>
              </div>
            </Link>
            <Link
              to="/profile"
              className="bg-light-surface border border-light-border rounded-md p-lg flex items-center gap-md hover:border-light-primary"
            >
              <span
                className="material-symbols-outlined text-headline-lg text-accent"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                star
              </span>
              <div>
                <p className="font-headline text-headline-md text-light-text tabular-nums">
                  {state.userStats.xp.toLocaleString("en-IN")}
                </p>
                <p className="font-label text-label-sm text-light-text-muted">Total XP</p>
              </div>
            </Link>
          </section>

          {/* Pinned */}
          <section aria-label="Pinned items" className="flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-light-text">Pinned</h2>
            <div className="bg-light-surface border border-light-border rounded-md p-lg font-body text-body-md text-light-text-muted">
              No pinned items yet.
            </div>
          </section>
        </div>

        {/* Right Context Column */}
        <div className="flex flex-col gap-2xl">
          <section aria-label="Goal progress" className="flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-light-text">Goal progress</h2>
            {topGoal ? (
              <article className="bg-light-surface border border-light-border rounded-md p-lg flex flex-col gap-md shadow-sm">
                <header className="flex items-center justify-between">
                  <h3 className="font-headline text-headline-sm text-light-text">{topGoal.title}</h3>
                  <span className="font-headline text-headline-sm text-light-primary tabular-nums">
                    {topGoal.progress}%
                  </span>
                </header>
                <div className="w-full h-sm rounded-full bg-light-surface-2 overflow-hidden">
                  <div className="h-full rounded-full bg-light-primary" style={{ width: `${topGoal.progress}%` }} />
                </div>
              </article>
            ) : (
              <div className="bg-light-surface border border-light-border rounded-md p-lg font-body text-body-md text-light-text-muted shadow-sm">
                No active goals yet.
              </div>
            )}
          </section>

          <section aria-label="Recent activity" className="flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-light-text">Recent activity</h2>
            <div className="bg-light-surface border border-light-border rounded-md divide-y divide-light-border p-lg font-body text-body-md text-light-text-muted">
              {state.dashboardActivities.length > 0
                ? state.dashboardActivities.map((a) => (
                    <div key={a.id} className="py-sm flex items-center justify-between gap-md">
                      <span className="text-light-text">{a.text}</span>
                      <span className="font-label text-label-sm shrink-0">{a.timeLabel}</span>
                    </div>
                  ))
                : "No recent activity yet."}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
