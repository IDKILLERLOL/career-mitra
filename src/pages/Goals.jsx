import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";

const CATEGORIES = ["All", "Learning", "Career", "Financial", "Health", "Personal"];

const CATEGORY_DOT = {
  Learning: "bg-stage-young-pro",
  Career: "bg-stage-student",
  Financial: "bg-stage-adult",
  Health: "bg-accent",
  Personal: "bg-stage-child",
};

function buildAiActionPlan(title, category) {
  const plans = {
    Learning: {
      tip: `Use free NCERT, NPTEL, or official docs + spaced-repetition quizzes before paid courses for "${title}".`,
      milestones: [
        `Audit syllabus & core concepts for ${title}`,
        "Complete structured lessons with real-world analogies",
        "Score 80%+ on 2 topic quizzes",
        "Final timed revision & weak-topic drill",
      ],
      weekly: [
        "Week 1: Finish foundational chapter & notes",
        "Week 2: Solve 20 practice problems",
        "Week 3: Take 4-question diagnostic quiz",
        "Week 4: Review weak areas & summarize",
      ],
    },
    Financial: {
      tip: `Automate a Direct-plan Index/Liquid SIP on salary day (saves ~1% annual TER) to reach "${title}" faster.`,
      milestones: [
        "Calculate monthly target & emergency buffer",
        "Automate SIP / recurring transfer on 1st of month",
        "Cut 2 low-value recurring expenses",
        "Reach 100% corpus & rebalance",
      ],
      weekly: [
        "Week 1: Audit bank statement & subscriptions",
        "Week 2: Set up automated transfer",
        "Week 3: Check savings rate vs target",
        "Week 4: Log monthly net-worth update",
      ],
    },
    Career: {
      tip: "Target warm referrals & verified portals with tailored proof-of-work instead of mass cold applications.",
      milestones: [
        `Align resume & portfolio with ${title}`,
        "Complete 1 flagship project or certification",
        "Connect with 2 mentors working in target domain",
        "Submit 3 high-match applications",
      ],
      weekly: [
        "Week 1: Polish portfolio & GitHub README",
        "Week 2: Reach out to 1 mentor in Network",
        "Week 3: Practice 2 mock interviews",
        "Week 4: Submit applications & track follow-ups",
      ],
    },
  };
  return (
    plans[category] || {
      tip: `Use time-boxed 30-minute weekly sprints and free community tools to achieve "${title}" at zero extra cost.`,
      milestones: [
        `Define measurable target for ${title}`,
        "Complete first 50% habit streak",
        "Review mid-point progress",
        "Finish & archive completion milestone",
      ],
      weekly: [
        "Week 1: Set daily 30-minute reminder",
        "Week 2: Complete 4 of 7 days",
        "Week 3: Adjust routine for consistency",
        "Week 4: Log final check-in",
      ],
    }
  );
}

export default function Goals() {
  const { state, addGoal, toggleMilestone, toggleWeeklyStep, logWeeklyCheckIn, archiveGoal } = useApp();

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCompletedTab, setShowCompletedTab] = useState(false);
  const [expandedGoalId, setExpandedGoalId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Learning");
  const [goalDeadline, setGoalDeadline] = useState("2027-05-01");
  const [pendingPlan, setPendingPlan] = useState(null);
  const [toast, setToast] = useState("");

  const stageGoals = state.goals.filter((g) => g.stage === state.lifeStage);
  const activeGoals = stageGoals.filter((g) => !g.archived);
  const completedGoals = stageGoals.filter((g) => g.archived);
  const baseList = showCompletedTab ? completedGoals : activeGoals;
  const filteredGoals = baseList.filter((g) => selectedCategory === "All" || g.category === selectedCategory);

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const plan = pendingPlan || buildAiActionPlan(goalTitle.trim(), goalCategory);
    const created = addGoal({
      title: goalTitle.trim(),
      category: goalCategory,
      deadline: goalDeadline,
      costTip: plan.tip,
      milestones: plan.milestones,
      weeklySteps: plan.weekly,
    });
    setIsModalOpen(false);
    setGoalTitle("");
    setPendingPlan(null);
    if (created && goalCategory === "Learning") {
      setToast(`Goal "${created.title}" created & study topic added to Learn → Syllabus (+15 XP)!`);
    } else if (created) {
      setToast(`Goal "${created.title}" created with AI milestones (+15 XP)!`);
    }
  };

  return (
    <>
      <header className="bg-light-surface border-b border-light-border px-3xl py-lg flex items-center justify-between gap-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-text">Goals</h1>
          <p className="font-body text-body-md text-light-text-muted">
            {activeGoals.length} active goals in {state.lifeStage} · progress updates from weekly action steps
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPendingPlan(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-sm min-h-5xl px-2xl py-md rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">Create goal</span>
        </button>
      </header>

      {toast && (
        <div className="mx-3xl mt-lg px-lg py-md rounded-md bg-light-primary-soft border border-light-primary text-light-on-primary-soft font-label text-label-md flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast("")} className="font-label text-label-sm underline">
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-3xl py-2xl flex flex-col gap-2xl">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Filter goals by category">
            {CATEGORIES.map((cat) => {
              const count = cat === "All" ? baseList.length : baseList.filter((g) => g.category === cat).length;
              const isSel = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-5xl px-lg rounded-sm font-label text-label-md ${
                    isSel
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface border border-light-border text-light-text hover:border-light-primary"
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShowCompletedTab((v) => !v)}
            className="min-h-5xl px-lg rounded-sm bg-light-surface-2 border border-light-border text-light-text-muted hover:text-light-text font-label text-label-md inline-flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              inventory_2
            </span>
            <span>
              {showCompletedTab
                ? `Back to Active (${activeGoals.length})`
                : `Completed Goals (${completedGoals.length})`}
            </span>
          </button>
        </div>

        <section aria-label="Goals list" className="grid grid-cols-1 md:grid-cols-2 gap-xl">
          {filteredGoals.length === 0 ? (
            <div className="md:col-span-2 bg-light-surface border border-light-border rounded-md p-3xl text-center flex flex-col items-center gap-md">
              <span className="material-symbols-outlined text-headline-lg text-light-text-muted" aria-hidden="true">
                {showCompletedTab ? "inventory_2" : "flag"}
              </span>
              <p className="font-headline text-headline-md text-light-text">
                {showCompletedTab ? "No completed goals archived yet" : `No goals yet for ${state.lifeStage}`}
              </p>
              <p className="font-body text-body-md text-light-text-muted">
                {showCompletedTab
                  ? "Reach 100% on a goal and archive it to build your completion timeline."
                  : "Click Create goal to generate AI milestones, weekly checklists, and a cheaper/faster tip."}
              </p>
            </div>
          ) : (
            filteredGoals.map((g) => {
              const isExpanded = expandedGoalId === g.id;
              const dotCls = CATEGORY_DOT[g.category] || "bg-light-primary";
              const statusDot =
                g.progress === 100 ? "bg-success" : g.status === "Needs check-in" ? "bg-warning" : "bg-success";

              if (showCompletedTab) {
                return (
                  <article
                    key={g.id}
                    className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-md shadow-sm"
                  >
                    <header className="flex items-start justify-between gap-md">
                      <div>
                        <span className="inline-flex items-center gap-xs font-label text-label-sm text-success">
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            check_circle
                          </span>
                          <span>Completed · {g.completedAt || "Done"}</span>
                        </span>
                        <h2 className="font-headline text-headline-md text-light-text mt-xs">{g.title}</h2>
                      </div>
                      <span className="font-headline text-headline-md text-success tabular-nums">{g.progress}%</span>
                    </header>
                    <div className="border-l-2 border-light-primary pl-md flex flex-col gap-xs">
                      <p className="font-label text-label-sm text-light-text">Completion Timeline</p>
                      {g.milestones.map((m) => (
                        <p key={m.id} className="font-body text-body-md text-light-text-muted">
                          • {m.title}
                        </p>
                      ))}
                      {(g.checkIns || []).map((c, idx) => (
                        <p key={idx} className="font-body text-body-md text-light-text">
                          <strong>{c.date}:</strong> {c.note}
                        </p>
                      ))}
                    </div>
                    <footer className="flex justify-end pt-sm border-t border-light-border">
                      <button
                        type="button"
                        onClick={() => archiveGoal(g.id)}
                        className="font-label text-label-md text-light-primary hover:underline"
                      >
                        Restore to Active
                      </button>
                    </footer>
                  </article>
                );
              }

              return (
                <article
                  key={g.id}
                  className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm"
                >
                  <header className="flex items-start justify-between gap-md">
                    <div className="flex flex-col gap-xs">
                      <span className="inline-flex items-center gap-xs font-label text-label-sm text-light-text-muted">
                        <span className={`w-sm h-sm rounded-full ${dotCls}`} aria-hidden="true" />
                        <span>
                          {g.category} · Due {g.deadline}
                        </span>
                      </span>
                      <h2 className="font-headline text-headline-md text-light-text">{g.title}</h2>
                    </div>
                    <span className="font-headline text-headline-md text-light-primary tabular-nums">{g.progress}%</span>
                  </header>

                  <div className="w-full h-sm rounded-full bg-light-surface-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-light-primary transition-all duration-progress-fill"
                      style={{ width: `${g.progress}%` }}
                    />
                  </div>

                  <div className="p-md rounded-sm bg-light-primary-soft border border-light-primary/30">
                    <p className="font-label text-label-sm text-light-on-primary-soft">Cheaper / Faster Way</p>
                    <p className="font-body text-body-md text-light-text">{g.costTip}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    {g.category === "Learning" && (
                      <Link
                        to={`/learn?mode=syllabus&goalId=${encodeURIComponent(g.id)}`}
                        className="px-md py-xs rounded-full bg-light-primary-soft text-light-on-primary-soft font-label text-label-sm hover:underline inline-flex items-center gap-xs"
                      >
                        Open in Learn / Syllabus →
                      </Link>
                    )}
                    {g.category === "Career" && (
                      <Link
                        to="/world"
                        className="px-md py-xs rounded-full bg-light-surface-2 border border-light-border text-light-text font-label text-label-sm hover:border-light-primary inline-flex items-center gap-xs"
                      >
                        Opportunities →
                      </Link>
                    )}
                    {g.category === "Financial" && (
                      <Link
                        to="/money"
                        className="px-md py-xs rounded-full bg-light-surface-2 border border-light-border text-light-text font-label text-label-sm hover:border-light-primary inline-flex items-center gap-xs"
                      >
                        Finance savings pace →
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const note = window.prompt("Log your weekly check-in note:");
                        if (!note) return;
                        logWeeklyCheckIn(g.id, note);
                        setToast("Weekly check-in logged! +15 XP & +1 day streak.");
                      }}
                      className="min-h-5xl px-md rounded-sm border border-light-border bg-light-surface hover:border-light-primary font-label text-label-sm inline-flex items-center gap-xs"
                    >
                      <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                        edit_note
                      </span>
                      <span>Weekly Check-in (+15 XP)</span>
                    </button>
                  </div>

                  {g.checkIns && g.checkIns.length > 0 && (
                    <div className="p-sm rounded-sm bg-light-bg border border-light-border font-body text-body-md text-light-text-muted">
                      <strong>Latest check-in ({g.checkIns[0].date}):</strong> {g.checkIns[0].note}
                    </div>
                  )}

                  {isExpanded && (
                    <div className="bg-light-bg border border-light-border rounded-md p-lg flex flex-col gap-md">
                      <div>
                        <p className="font-label text-label-sm text-light-text mb-xs">
                          Weekly Action Steps (updates live progress)
                        </p>
                        <ul className="flex flex-col gap-xs">
                          {g.weeklySteps.map((s) => (
                            <li key={s.id}>
                              <label className="flex items-center gap-sm font-body text-body-md text-light-text cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={s.done}
                                  onChange={() => toggleWeeklyStep(g.id, s.id)}
                                  className="rounded text-light-primary focus:ring-light-primary"
                                />
                                <span className={s.done ? "line-through text-light-text-muted" : ""}>{s.title}</span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-label text-label-sm text-light-text mb-xs">Milestones (+25 XP each)</p>
                        <ul className="flex flex-col gap-xs">
                          {g.milestones.map((m) => (
                            <li key={m.id}>
                              <label className="flex items-center gap-sm font-body text-body-md text-light-text cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={m.done}
                                  onChange={() => toggleMilestone(g.id, m.id)}
                                  className="rounded text-light-primary focus:ring-light-primary"
                                />
                                <span className={m.done ? "line-through text-light-text-muted" : ""}>{m.title}</span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  <footer className="flex items-center justify-between pt-md border-t border-light-border">
                    <span className="inline-flex items-center gap-xs font-label text-label-sm text-light-text">
                      <span className={`w-sm h-sm rounded-full ${statusDot}`} aria-hidden="true" />
                      <span>{g.progress === 100 ? "Ready to archive" : g.status}</span>
                    </span>
                    <div className="flex items-center gap-md">
                      <button
                        type="button"
                        onClick={() => {
                          archiveGoal(g.id);
                          setToast("Goal archived to Completed Goals!");
                        }}
                        className={
                          g.progress === 100
                            ? "px-md py-xs rounded-sm bg-success text-on-success font-label text-label-sm"
                            : "font-label text-label-sm text-light-text-muted hover:text-light-text"
                        }
                      >
                        {g.progress === 100 ? "Archive to Completed" : "Archive"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedGoalId(isExpanded ? null : g.id)}
                        className="font-label text-label-md text-light-primary hover:underline"
                      >
                        {isExpanded ? "Hide checklist" : "Open weekly plan →"}
                      </button>
                    </div>
                  </footer>
                </article>
              );
            })
          )}
        </section>
      </main>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-light-text/40 flex items-center justify-center p-lg overflow-y-auto">
          <div className="bg-light-surface border border-light-border rounded-md p-2xl max-w-xl w-full shadow-lg flex flex-col gap-lg my-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-text">Create a new goal</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-5xl min-w-5xl rounded-full hover:bg-light-surface-2 inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-md">
              <div>
                <label htmlFor="goal-title" className="block font-label text-label-md text-light-text mb-xs">
                  Goal Name
                </label>
                <input
                  id="goal-title"
                  type="text"
                  required
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Enter your goal..."
                  className="w-full min-h-5xl px-lg rounded-sm border border-light-border bg-light-bg text-body-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-md">
                <div>
                  <label htmlFor="goal-category" className="block font-label text-label-md text-light-text mb-xs">
                    Category
                  </label>
                  <select
                    id="goal-category"
                    value={goalCategory}
                    onChange={(e) => setGoalCategory(e.target.value)}
                    className="w-full min-h-5xl px-md rounded-sm border border-light-border bg-light-bg text-body-md"
                  >
                    <option value="Learning">Learning (links to Syllabus)</option>
                    <option value="Career">Career (links to Opportunities)</option>
                    <option value="Financial">Financial (links to Finance)</option>
                    <option value="Health">Health</option>
                    <option value="Personal">Personal</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="goal-deadline" className="block font-label text-label-md text-light-text mb-xs">
                    Target Deadline
                  </label>
                  <input
                    id="goal-deadline"
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    className="w-full min-h-5xl px-md rounded-sm border border-light-border bg-light-bg text-body-md"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-xs">
                <button
                  type="button"
                  onClick={() => setPendingPlan(buildAiActionPlan(goalTitle.trim() || "My Goal", goalCategory))}
                  className="min-h-5xl px-lg rounded-sm bg-light-primary-soft text-light-on-primary-soft border border-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-md inline-flex items-center gap-sm"
                >
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span>Generate AI Action Plan</span>
                </button>
                <span className="font-label text-label-sm text-light-text-muted">
                  Breaks into milestones &amp; weekly steps
                </span>
              </div>

              {pendingPlan && (
                <div className="bg-light-bg border border-light-border rounded-md p-lg flex flex-col gap-md">
                  <div className="p-md rounded-sm bg-light-primary-soft border border-light-primary">
                    <p className="font-label text-label-sm text-light-on-primary-soft">Cheaper / Faster Way</p>
                    <p className="font-body text-body-md text-light-text">{pendingPlan.tip}</p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-text mb-xs">4 Sequential Milestones</p>
                    <ul className="flex flex-col gap-xs font-body text-body-md text-light-text-muted">
                      {pendingPlan.milestones.map((m, i) => (
                        <li key={i}>
                          {i + 1}. {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-light-text mb-xs">Weekly Action Checklist</p>
                    <ul className="flex flex-col gap-xs font-body text-body-md text-light-text-muted">
                      {pendingPlan.weekly.map((w, i) => (
                        <li key={i}>☐ {w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-sm pt-sm">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-5xl px-lg rounded-sm border border-light-border bg-light-surface font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-5xl px-2xl rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
                >
                  Save Goal (+15 XP)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
