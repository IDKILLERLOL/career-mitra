import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "article", label: "Verified Article" },
  { id: "opportunity", label: "Opportunity Alert" },
  { id: "quiz", label: "Quick Quiz" },
  { id: "goal_nudge", label: "Goal Nudge" },
  { id: "trending_field", label: "Trending in Your Field" },
  { id: "saved", label: "Saved" },
];

const TYPE_LABELS = {
  article: "Verified Article",
  opportunity: "Opportunity Alert",
  quiz: "Quick Quiz",
  goal_nudge: "Goal Nudge",
  trending_field: "Trending in Your Field",
};

function findMatchingGoal(item, stageGoals) {
  const text = `${item.title} ${item.summary} ${(item.tags || []).join(" ")}`.toLowerCase();
  return stageGoals.find((g) => {
    const words = g.title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3);
    return words.some((w) => text.includes(w));
  });
}

export default function Feed() {
  const { state, toggleSaveItem, upvoteFeedItem, dismissFeedItem } = useApp();
  const [activeFilter, setActiveFilter] = useState("all");
  const [explainItem, setExplainItem] = useState(null);
  const [isDigestOpen, setIsDigestOpen] = useState(false);

  const stageGoals = state.goals.filter((g) => g.stage === state.lifeStage && !g.archived);
  const stageItems = state.feedItems
    .filter((item) => (!item.stages || item.stages.includes(state.lifeStage)) && !state.dismissedFeedIds.includes(item.id))
    .sort((a, b) => (findMatchingGoal(b, stageGoals) ? 1 : 0) - (findMatchingGoal(a, stageGoals) ? 1 : 0));

  const filtered = stageItems.filter((item) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "saved") return state.savedItems.includes(item.id);
    return item.type === activeFilter;
  });

  const trending = stageItems.filter((i) => i.trending || i.type === "trending_field");
  const savedFeed = state.feedItems.filter((i) => state.savedItems.includes(i.id));
  const upvotedFeed = state.feedItems.filter((i) => state.upvotedIds.includes(i.id));
  const matchedGoalForExplain = explainItem ? findMatchingGoal(explainItem, stageGoals) : null;

  return (
    <>
      <header className="bg-light-surface border-b border-light-border px-3xl py-lg flex flex-wrap items-center justify-between gap-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-text">Daily Feed</h1>
          <p className="font-body text-body-md text-light-text-muted">
            {stageItems.length} verified cards for {state.lifeStage} · tailored to your active goals
          </p>
        </div>
        <div className="flex items-center gap-sm">
          <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-success text-on-success font-label text-label-sm">
            <span className="material-symbols-outlined text-label-md" aria-hidden="true">
              verified
            </span>
            <span>No clickbait</span>
          </span>
          <button
            type="button"
            onClick={() => setIsDigestOpen(true)}
            className="min-h-5xl px-lg rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md inline-flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              summarize
            </span>
            <span>Weekly Digest</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3xl py-2xl flex flex-col gap-2xl">
        <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Filter feed">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`min-h-5xl px-md rounded-sm font-label text-label-sm ${
                activeFilter === f.id
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface border border-light-border text-light-text hover:border-light-primary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          {/* Feed Stream */}
          <div className="lg:col-span-2 flex flex-col gap-lg">
            {filtered.length === 0 ? (
              <div className="bg-light-surface border border-light-border rounded-md p-3xl text-center flex flex-col items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg text-light-text-muted" aria-hidden="true">
                  dynamic_feed
                </span>
                <p className="font-headline text-headline-md text-light-text">No feed items loaded yet</p>
                <p className="font-body text-body-md text-light-text-muted">
                  Connect an external dataset via <code>hydrateDataset()</code> in <code>src/data/schemas.js</code> to
                  populate your {state.lifeStage} stream.
                </p>
              </div>
            ) : (
              filtered.map((item) => {
                const isSaved = state.savedItems.includes(item.id);
                const isUpvoted = state.upvotedIds.includes(item.id);
                const matchedGoal = findMatchingGoal(item, stageGoals);
                const canExplain = item.type === "article" || item.type === "trending_field";

                return (
                  <article
                    key={item.id}
                    className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-md shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-sm">
                      <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-light-surface-2 border border-light-border font-label text-label-sm text-light-text">
                        <span className="w-sm h-sm rounded-full bg-success" aria-hidden="true" />
                        <span>
                          {item.credibilityTier} · {item.source}
                        </span>
                      </span>
                      <div className="flex items-center gap-xs">
                        {matchedGoal && (
                          <span className="px-md py-xs rounded-full bg-light-primary-soft text-light-on-primary-soft font-label text-label-sm">
                            Matches goal: {matchedGoal.title}
                          </span>
                        )}
                        <span className="px-md py-xs rounded-full bg-light-surface-2 border border-light-border font-label text-label-sm text-light-text">
                          {TYPE_LABELS[item.type] || item.type}
                        </span>
                      </div>
                    </div>

                    <h2 className="font-headline text-headline-md text-light-text">{item.title}</h2>
                    <p className="font-body text-body-lg text-light-text-muted">{item.summary}</p>

                    <div className="flex flex-wrap items-center justify-between gap-sm pt-md border-t border-light-border">
                      <div className="flex flex-wrap items-center gap-sm">
                        <button
                          type="button"
                          onClick={() => upvoteFeedItem(item.id)}
                          className={`min-h-5xl px-md rounded-sm border font-label text-label-sm inline-flex items-center gap-xs ${
                            isUpvoted
                              ? "bg-light-primary-soft border-light-primary text-light-on-primary-soft"
                              : "bg-light-surface border-light-border text-light-text hover:border-light-primary"
                          }`}
                        >
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            thumb_up
                          </span>
                          <span>{isUpvoted ? "Upvoted" : "Upvote (+5 XP)"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaveItem(item.id)}
                          className={`min-h-5xl px-md rounded-sm border font-label text-label-sm inline-flex items-center gap-xs ${
                            isSaved
                              ? "bg-light-primary-soft border-light-primary text-light-on-primary-soft"
                              : "bg-light-surface border-light-border text-light-text hover:border-light-primary"
                          }`}
                        >
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            bookmark
                          </span>
                          <span>{isSaved ? "Saved" : "Save"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissFeedItem(item.id)}
                          className="min-h-5xl px-md rounded-sm border border-light-border bg-light-surface text-light-text-muted hover:text-danger font-label text-label-sm"
                        >
                          Dismiss
                        </button>
                      </div>
                      {canExplain ? (
                        <button
                          type="button"
                          onClick={() => setExplainItem(item)}
                          className="min-h-5xl px-lg rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
                        >
                          Explain This
                        </button>
                      ) : item.type === "quiz" ? (
                        <Link
                          to="/learn?mode=quiz"
                          className="min-h-5xl px-lg rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md inline-flex items-center"
                        >
                          Take Quiz →
                        </Link>
                      ) : (
                        <Link to="/goals" className="font-label text-label-md text-light-primary hover:underline">
                          Open Goals →
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Trending Sidebar */}
          <aside className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-lg shadow-sm">
            <h2 className="font-headline text-headline-md text-light-text">Trending in Your Field</h2>
            {trending.length > 0 ? (
              <ul className="flex flex-col gap-md">
                {trending.slice(0, 4).map((t) => (
                  <li key={t.id} className="p-md rounded-md bg-light-bg border border-light-border">
                    <p className="font-label text-label-sm text-light-primary">{t.credibilityTier}</p>
                    <p className="font-body text-body-md text-light-text mt-xs">{t.title}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-body-md text-light-text-muted">
                No trending items yet. Connect an external feed dataset to populate.
              </p>
            )}
          </aside>
        </div>
      </main>

      {/* Explain This Modal */}
      {explainItem && (
        <div className="fixed inset-0 z-50 bg-light-text/40 flex items-center justify-center p-lg">
          <div className="bg-light-surface border border-light-border rounded-md p-2xl max-w-lg w-full shadow-lg flex flex-col gap-lg">
            <div className="flex items-start justify-between gap-md">
              <div>
                <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-success text-on-success font-label text-label-sm">
                  {explainItem.credibilityTier}
                </span>
                <h2 className="font-headline text-headline-md text-light-text mt-xs">{explainItem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setExplainItem(null)}
                className="min-h-5xl min-w-5xl rounded-full hover:bg-light-surface-2 inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div>
              <p className="font-label text-label-md text-light-text mb-xs">3-Bullet Summary</p>
              <ul className="flex flex-col gap-xs font-body text-body-md text-light-text-muted">
                {(
                  explainItem.explainBullets || [
                    explainItem.summary,
                    `Published by ${explainItem.source} (${explainItem.credibilityTier}).`,
                    explainItem.explainSummary || "Verified summary.",
                  ]
                )
                  .slice(0, 3)
                  .map((b, i) => (
                    <li key={i}>• {b}</li>
                  ))}
              </ul>
            </div>
            <div className="p-md rounded-md bg-light-primary-soft border border-light-primary">
              <p className="font-label text-label-sm text-light-on-primary-soft mb-xs">
                Why it matters for your Life Stage &amp; Goals
              </p>
              <p className="font-body text-body-md text-light-text">
                {matchedGoalForExplain
                  ? `As a ${state.lifeStage}, this directly supports your active goal "${matchedGoalForExplain.title}" (${matchedGoalForExplain.progress}% complete).`
                  : `Tailored for your ${state.lifeStage} stage: ${explainItem.explainSummary || explainItem.summary}`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Weekly Digest Modal */}
      {isDigestOpen && (
        <div className="fixed inset-0 z-50 bg-light-text/40 flex items-center justify-center p-lg overflow-y-auto">
          <div className="bg-light-surface border border-light-border rounded-md p-2xl max-w-xl w-full shadow-lg flex flex-col gap-lg my-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-md text-light-text">Weekly Digest</h2>
                <p className="font-body text-body-md text-light-text-muted">
                  {state.lifeStage} stage · {savedFeed.length} saved · {upvotedFeed.length} upvoted
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDigestOpen(false)}
                className="min-h-5xl min-w-5xl rounded-full hover:bg-light-surface-2 inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div>
              <h3 className="font-headline text-headline-sm text-light-text mb-xs">
                Top Saved Items ({savedFeed.length})
              </h3>
              {savedFeed.length > 0 ? (
                <div className="flex flex-col gap-xs">
                  {savedFeed.map((i) => (
                    <div key={i.id} className="p-md rounded-sm bg-light-bg border border-light-border">
                      <p className="font-label text-label-sm text-light-primary">
                        {i.credibilityTier} · {i.source}
                      </p>
                      <p className="font-body text-body-md text-light-text">{i.title}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-md text-light-text-muted">No saved feed articles yet.</p>
              )}
            </div>
            <div className="pt-md border-t border-light-border">
              <h3 className="font-headline text-headline-sm text-light-text mb-xs">
                Top Upvoted Items ({upvotedFeed.length})
              </h3>
              {upvotedFeed.length > 0 ? (
                <div className="flex flex-col gap-xs">
                  {upvotedFeed.map((i) => (
                    <div key={i.id} className="p-md rounded-sm bg-light-bg border border-light-border">
                      <p className="font-label text-label-sm text-light-primary">
                        {i.credibilityTier} · {i.source}
                      </p>
                      <p className="font-body text-body-md text-light-text">{i.title}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-md text-light-text-muted">
                  Upvote cards to train your weekly digest.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
