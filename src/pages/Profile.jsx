import React from "react";
import { LIFE_STAGES } from "../data/schemas";
import { useApp } from "../context/AppContext";

export default function Profile() {
  const { state, stageMeta, setLifeStage } = useApp();
  const nextStage = state.lifeStage === "Young Pro" ? "Student" : "Young Pro";

  return (
    <>
      <header className="bg-light-surface border-b border-light-border px-3xl py-lg flex items-center justify-between gap-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-text">Profile &amp; Settings</h1>
          <p className="font-body text-body-md text-light-text-muted">
            Manage your life stage, history, and preferences
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3xl py-2xl grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
        <div className="lg:col-span-2 flex flex-col gap-2xl">
          <section className="bg-light-surface border border-light-border rounded-md p-2xl flex items-center gap-xl shadow-sm">
            <div className="w-6xl h-6xl rounded-full bg-light-primary-soft text-light-on-primary-soft flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                person
              </span>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-light-text">{stageMeta.personaName}</h2>
              <p className="font-body text-body-md text-light-text-muted">
                {state.lifeStage} · {stageMeta.personaSubtitle}
              </p>
              <div className="flex items-center gap-md mt-sm">
                <span className="font-label text-label-md text-light-primary tabular-nums">
                  {state.userStats.xp.toLocaleString("en-IN")} XP
                </span>
                <span className="font-label text-label-md text-light-text-muted tabular-nums">
                  {state.userStats.streak}-day streak
                </span>
              </div>
            </div>
          </section>

          <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
            <h2 className="font-headline text-headline-md text-light-text">Select Life Stage</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
              {LIFE_STAGES.map((stage) => {
                const active = state.lifeStage === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setLifeStage(stage)}
                    className={`min-h-5xl p-lg rounded-md border text-left ${
                      active
                        ? "border-2 border-light-primary bg-light-primary-soft"
                        : "border-light-border bg-light-surface hover:border-light-primary"
                    }`}
                  >
                    <p className="font-headline text-headline-sm text-light-text">{stage}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
          <div>
            <span className="font-label text-label-sm text-light-primary">Life stage preview</span>
            <h2 className="font-headline text-headline-md text-light-text mt-xs">Switch to {nextStage}</h2>
          </div>

          <div className="flex flex-col gap-xs">
            <p className="font-label text-label-md text-light-text">You&apos;ll keep</p>
            <ul className="flex flex-col gap-xs font-body text-body-md text-light-text-muted">
              <li>• All goals, XP and history</li>
              <li>• Every saved search and note</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => setLifeStage(nextStage)}
            className="w-full min-h-5xl rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-lg"
          >
            Switch stage
          </button>
        </aside>
      </main>
    </>
  );
}
