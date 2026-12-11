import React, { useState } from "react";
import { useApp } from "../context/AppContext";

export default function World() {
  const { state } = useApp();
  const [tab, setTab] = useState("opportunities");

  const opps = state.opportunities.filter((o) => !o.stages || o.stages.includes(state.lifeStage));
  const people = state.networkNodes.filter((p) => !p.stages || p.stages.includes(state.lifeStage));

  return (
    <>
      <header className="bg-light-surface border-b border-light-border px-3xl py-lg flex items-center justify-between gap-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-text">World</h1>
          <p className="font-body text-body-md text-light-text-muted">
            Opportunities and people matched to your {state.lifeStage} goals
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3xl py-2xl flex flex-col gap-2xl">
        <div role="tablist" aria-label="World sections" className="grid grid-cols-2 p-xs rounded-full bg-light-surface-2 border border-light-border w-72">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "opportunities"}
            onClick={() => setTab("opportunities")}
            className={`min-h-5xl rounded-full font-label text-label-md ${
              tab === "opportunities"
                ? "bg-light-surface text-light-text border border-light-border shadow-sm"
                : "text-light-text-muted hover:text-light-text"
            }`}
          >
            Opportunities ({opps.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "people"}
            onClick={() => setTab("people")}
            className={`min-h-5xl rounded-full font-label text-label-md ${
              tab === "people"
                ? "bg-light-surface text-light-text border border-light-border shadow-sm"
                : "text-light-text-muted hover:text-light-text"
            }`}
          >
            People ({people.length})
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-lg">
            {tab === "opportunities" ? (
              opps.length > 0 ? (
                opps.map((o) => (
                  <article
                    key={o.id}
                    className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-md shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-md">
                      <div>
                        <span className="font-label text-label-sm text-light-text-muted">{o.source}</span>
                        <h2 className="font-headline text-headline-md text-light-text mt-xs">{o.title}</h2>
                      </div>
                      <span className="px-md py-xs rounded-full bg-light-primary-soft text-light-on-primary-soft font-label text-label-md tabular-nums shrink-0">
                        {o.matchScore}% match
                      </span>
                    </div>
                    <p className="font-body text-body-lg text-light-text-muted">{o.summary}</p>
                  </article>
                ))
              ) : (
                <div className="bg-light-surface border border-light-border rounded-md p-3xl text-center flex flex-col items-center gap-md">
                  <span className="material-symbols-outlined text-headline-lg text-light-text-muted" aria-hidden="true">
                    public
                  </span>
                  <p className="font-headline text-headline-md text-light-text">No opportunities loaded yet</p>
                  <p className="font-body text-body-md text-light-text-muted">
                    Connect an external dataset via <code>hydrateDataset()</code> to populate scholarships, jobs,
                    courses, and events.
                  </p>
                </div>
              )
            ) : people.length > 0 ? (
              people.map((p) => (
                <article
                  key={p.id}
                  className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-sm shadow-sm"
                >
                  <h2 className="font-headline text-headline-md text-light-text">{p.name}</h2>
                  <p className="font-body text-body-md text-light-text-muted">{p.role}</p>
                  <p className="font-body text-body-md text-light-text">{p.matchReason}</p>
                </article>
              ))
            ) : (
              <div className="bg-light-surface border border-light-border rounded-md p-3xl text-center flex flex-col items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg text-light-text-muted" aria-hidden="true">
                  hub
                </span>
                <p className="font-headline text-headline-md text-light-text">No network nodes loaded yet</p>
                <p className="font-body text-body-md text-light-text-muted">
                  Connect an external dataset in <code>src/data/schemas.js</code> to render mentors and collaborators.
                </p>
              </div>
            )}
          </div>

          <aside className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-lg shadow-sm">
            <h2 className="font-headline text-headline-md text-light-text">People who can help</h2>
            {people.length > 0 ? (
              people.slice(0, 2).map((p) => (
                <div key={p.id} className="p-md rounded-md bg-light-bg border border-light-border">
                  <p className="font-headline text-headline-sm text-light-text">{p.name}</p>
                  <p className="font-body text-body-md text-light-text-muted">{p.role}</p>
                </div>
              ))
            ) : (
              <p className="font-body text-body-md text-light-text-muted">
                No mentor or collaborator profiles loaded yet.
              </p>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
