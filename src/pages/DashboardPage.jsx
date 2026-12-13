import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { syncPeerProfile } from "../features/network/services/networkStore";
import { getStage, timeGreeting, relativeDate } from "../lib/stages";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";
import { Magnetic } from "../components/Magnetic";
import GoalCompletionModal from "../components/GoalCompletionModal";
import GoalRoadmap, { GoalRecommendations } from "../components/GoalRoadmap";
import { generateGoalRoadmap } from "../services/goals/goalRoadmap";
import { monitorGoalProgress } from "../services/goals/goalMonitor";

const GOAL_CATEGORIES = ["Learning", "Career", "Financial", "Health", "Personal"];

export default function DashboardPage() {
  const { user, profile, saveProfile, showToast } = useAuth();
  const [tab, setTab] = useState("today");

  const [goals, setGoals] = useState([]);
  const [expandedGoalIds, setExpandedGoalIds] = useState({});
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const [skillsSearch, setSkillsSearch] = useState("");
  const [loadingGoals, setLoadingGoals] = useState(true);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Learning");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);
  const [completingGoal, setCompletingGoal] = useState(null);
  const [progressDrafts, setProgressDrafts] = useState({});

  const [showNotifs, setShowNotifs] = useState(false);
  const [notificationDismissed, setNotificationDismissed] = useState(() => {
    try {
      return localStorage.getItem("careermitra_dashboard_notification_dismissed") === "1";
    } catch {
      return false;
    }
  });

  const stage = getStage(profile?.stage);
  const firstName = (profile?.displayName || "").trim().split(/\s+/)[0] || "there";
  const subtitle = [profile?.subRole, profile?.city].filter(Boolean).join(" · ");

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const q = query(
          collection(db, "users", user.uid, "goals"),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        if (!active) return;
        setGoals(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error("Failed to load goals:", err);
      } finally {
        if (active) setLoadingGoals(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!user) return;
    const title = goalTitle.trim();
    if (!title) {
      showToast("Please enter a goal title.", "error");
      return;
    }
    setSavingGoal(true);
    try {
      const roadmap = await generateGoalRoadmap({ title, category: goalCategory, deadline: goalDeadline, stage: profile?.stage });
      if (!roadmap) {
        throw new Error("The grounded roadmap API is unavailable. Configure server authentication and try again.");
      }
      const newGoal = {
        title,
        category: goalCategory,
        deadline: goalDeadline || "",
        progress: 0,
        createdAt: new Date().toISOString(),
        roadmap,
      };
      const ref = await addDoc(collection(db, "users", user.uid, "goals"), newGoal);
      const nextGoals = [{ id: ref.id, ...newGoal }, ...goals];
      setGoals(nextGoals);
      if (profile?.communityDiscoverable) {
        void syncPeerProfile(user.uid, profile, {
          publicGoals: nextGoals.slice(0, 20).map((g) => ({
            title: g.title,
            category: g.category || "General",
            progress: g.progress || 0,
          })),
        });
      }
      setGoalTitle("");
      setGoalDeadline("");
      setShowGoalForm(false);
      showToast("Goal added!");
    } catch (err) {
      console.error("Failed to add goal:", err);
      showToast(`Could not save goal (${err?.code || err?.message || "error"}).`, "error");
    } finally {
      setSavingGoal(false);
    }
  };

  const handleSetGoalProgress = async (goal, rawProgress) => {
    if (!user) return;
    const nextProgress = Math.max(0, Math.min(100, Number(rawProgress)));
    if (nextProgress >= 100) {
      setCompletingGoal({ ...goal, progress: 99 });
      return;
    }
    try {
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), {
        progress: nextProgress,
      });
      setGoals((prev) => {
        const nextGoals = prev.map((g) => (g.id === goal.id ? { ...g, progress: nextProgress } : g));
        if (profile?.communityDiscoverable) {
          void syncPeerProfile(user.uid, profile, {
            publicGoals: nextGoals.slice(0, 20).map((g) => ({
              title: g.title,
              category: g.category || "General",
              progress: g.progress || 0,
            })),
          });
        }
        return nextGoals;
      });
      void monitorGoalProgress({ ...goal, progress: nextProgress }).then((monitor) => {
        if (monitor) setGoals((current) => current.map((g) => (g.id === goal.id ? { ...g, aiMonitor: monitor } : g)));
      });
      setProgressDrafts((prev) => ({ ...prev, [goal.id]: nextProgress }));
      showToast("Progress updated.");
    } catch (err) {
      console.error("Failed to update goal:", err);
      showToast("Could not update goal.", "error");
    }
  };

  const handleSelectGoalPath = async (goal, path) => {
    if (!user || goal.selectedPathId === path.id) return;
    try {
      const learningSteps = (path.steps || []).filter((step) =>
        step.requiresLearning === true || (typeof step.requiresLearning !== "boolean" && path.requiresLearning === true),
      );
      const syllabusTopicIds = [];
      for (const step of learningSteps) {
        const ref = await addDoc(collection(db, "users", user.uid, "syllabus"), {
          title: step.title,
          description: step.description || "",
          status: "Not Started",
          minutes: Math.max(15, Math.min(120, Number(step.estimatedDays || 1) * 10)),
          source: "goal-roadmap",
          sourceGoalId: goal.id,
          sourcePathId: path.id,
          createdAt: new Date().toISOString(),
        });
        syllabusTopicIds.push(ref.id);
      }
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), {
        selectedPathId: path.id,
        selectedPathTitle: path.title,
        syllabusTopicIds,
      });
      setGoals((current) => current.map((item) => (item.id === goal.id ? { ...item, selectedPathId: path.id, selectedPathTitle: path.title, syllabusTopicIds } : item)));
      showToast(learningSteps.length ? "Path selected and learning steps added to Syllabus." : "Path selected.");
    } catch (err) {
      console.error("Failed to select roadmap path:", err);
      showToast("Could not select that path.", "error");
    }
  };

  const handleVerifiedCompletion = async (result) => {
    if (!completingGoal) return;
    setGoals((prev) => {
      const nextGoals = prev.map((g) => (g.id === completingGoal.id ? { ...g, ...result } : g));
      if (profile?.communityDiscoverable) {
        void syncPeerProfile(user.uid, profile, {
          publicGoals: nextGoals.slice(0, 20).map((g) => ({
            title: g.title,
            category: g.category || "General",
            progress: g.progress || 0,
          })),
        });
      }
      return nextGoals;
    });
    setCompletingGoal(null);
    await saveProfile({ xp: (profile?.xp || 0) + 25 }).catch(() => {});
    showToast("Goal verified and completed! +25 XP");
  };

  const handleDeleteGoal = async (goalId) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "goals", goalId));
      setGoals((prev) => {
        const nextGoals = prev.filter((g) => g.id !== goalId);
        if (profile?.communityDiscoverable) {
          void syncPeerProfile(user.uid, profile, {
            publicGoals: nextGoals.slice(0, 20).map((g) => ({
              title: g.title,
              category: g.category || "General",
              progress: g.progress || 0,
            })),
          });
        }
        return nextGoals;
      });
      showToast("Goal removed.");
    } catch (err) {
      console.error("Failed to delete goal:", err);
      showToast("Could not remove goal.", "error");
    }
  };

  const checks = [
    { label: "Add your name", done: Boolean((profile?.displayName || "").trim()) },
    { label: "Choose your life stage", done: Boolean(profile?.stage) },
    { label: "Add what you are studying or doing", done: Boolean((profile?.subRole || "").trim()) },
    { label: "Add your location", done: Boolean((profile?.city || "").trim()) },
    { label: "Add 3 interests", done: (profile?.interests || []).length >= 3 },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  const pct = Math.round((doneCount / checks.length) * 100);
  const complete = pct === 100;

  const activeGoals = goals.filter((g) => (g.progress || 0) < 100);

  return (
    <>
      <AppShell
      active="home"
      headerTitle={`${timeGreeting()}, ${firstName}`}
      headerSubtitle={subtitle}
      headerRight={
        <>
          <button
            type="button"
            onClick={() => {
              setShowNotifs((p) => !p);
            }}
            aria-label="Notifications"
            className="relative inline-flex items-center justify-center min-h-5xl min-w-5xl rounded-full cm-surface border cm-border hover:[background-color:var(--surface-2)]"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              notifications
            </span>
            {!complete && !notificationDismissed && (
              <span
                className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full"
                style={{ backgroundColor: "var(--primary)" }}
              />
            )}
          </button>

          <Link to="/app/profile" className="lg:hidden" aria-label="Your profile">
            <Avatar profile={profile} sizeClass="w-10 h-10" />
          </Link>
        </>
      }
    >
      {/* Notifications Panel */}
      {showNotifs && !notificationDismissed && (
        <div className="cm-card cm-shadow-1 p-lg flex flex-col gap-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm font-bold cm-text">Notifications</h2>
            <button
              type="button"
              onClick={() => {
                setNotificationDismissed(true);
                setShowNotifs(false);
                try {
                  localStorage.setItem("careermitra_dashboard_notification_dismissed", "1");
                } catch {
                  // Ignore storage errors; the in-memory dismissal still applies.
                }
              }}
              className="font-label text-label-sm cm-muted"
            >
              Dismiss
            </button>
          </div>
          {!complete ? (
            <p className="font-body text-body-md cm-muted">
              Your profile is {pct}% complete.{" "}
              <Link to="/app/profile?edit=1" className="cm-ink underline">
                Finish setting up
              </Link>{" "}
              to personalise your dashboard.
            </p>
          ) : activeGoals.length > 0 ? (
            <p className="font-body text-body-md cm-muted">
              You have {activeGoals.length} active {activeGoals.length === 1 ? "goal" : "goals"} in progress.
            </p>
          ) : (
            <p className="font-body text-body-md cm-muted">You are all caught up.</p>
          )}
        </div>
      )}

      {/* Segmented control: Today / For You */}
      <div className="max-w-[320px]">
        <div
          role="tablist"
          aria-label="Home view"
          className="relative grid grid-cols-2 p-xs rounded-full cm-surface-2 border cm-border overflow-hidden"
        >
          <span
            aria-hidden="true"
            className={`cm-liquid-thumb ${tab === "for-you" ? "cm-liquid-thumb-right" : ""}`}
          />
          <button
            role="tab"
            type="button"
            aria-selected={tab === "today"}
            onClick={() => setTab("today")}
            className="relative z-10 min-h-5xl rounded-full font-label text-label-lg cm-text"
          >
            Today
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === "for-you"}
            onClick={() => setTab("for-you")}
            className="relative z-10 min-h-5xl rounded-full font-label text-label-lg cm-text"
          >
            For You
          </button>
        </div>
      </div>

      {tab === "today" ? (
        <div key="today-view" className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-2xl">
            {/* Your Day */}
            <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-md">
                <div>
                  <h2 className="font-headline text-headline-md cm-text">Your day</h2>
                  <p className="font-body text-body-md cm-muted">
                    {activeGoals.length
                      ? `${activeGoals.length} active ${activeGoals.length === 1 ? "goal" : "goals"} to work on`
                      : "Nothing scheduled yet"}
                  </p>
                </div>
                <Magnetic>
                  <button
                    type="button"
                    onClick={() => setShowGoalForm((p) => !p)}
                    className="cm-btn cm-btn-primary"
                  >
                    {showGoalForm ? "Close" : "New goal"}
                  </button>
                </Magnetic>
              </div>

              {showGoalForm && (
                <form
                  onSubmit={handleCreateGoal}
                  className="p-lg rounded-md cm-surface-2 border cm-border flex flex-col gap-md"
                >
                  <div>
                    <label className="cm-label" htmlFor="goal-title-input">
                      What do you want to achieve?
                    </label>
                    <input
                      id="goal-title-input"
                      type="text"
                      className="cm-input"
                      maxLength={80}
                      placeholder="e.g. Complete Data Structures course"
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                    <div>
                      <label className="cm-label" htmlFor="goal-category">
                        Category
                      </label>
                      <select
                        id="goal-category"
                        className="cm-input"
                        value={goalCategory}
                        onChange={(e) => setGoalCategory(e.target.value)}
                      >
                        {GOAL_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cm-label" htmlFor="goal-deadline">
                        Target date (optional)
                      </label>
                      <input
                        id="goal-deadline"
                        type="date"
                        className="cm-input"
                        value={goalDeadline}
                        onChange={(e) => setGoalDeadline(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex gap-sm">
                    <Magnetic>
                      <button type="submit" disabled={savingGoal} className="cm-btn cm-btn-primary">
                        {savingGoal ? "Saving…" : "Save goal"}
                      </button>
                    </Magnetic>
                    <button
                      type="button"
                      onClick={() => setShowGoalForm(false)}
                      className="cm-btn cm-btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {!showGoalForm && activeGoals.length === 0 && (
                <div className="flex flex-col items-center text-center gap-md py-lg">
                  <span className="material-symbols-outlined text-[40px] cm-muted" aria-hidden="true">
                    event_available
                  </span>
                  <div>
                    <p className="font-body text-body-lg cm-text">Your day is clear</p>
                    <p className="font-body text-body-md cm-muted max-w-[46ch] mx-auto mt-xs">
                      Add your first goal to start tracking weekly progress and earning XP.
                    </p>
                  </div>
                </div>
              )}

            </section>

            {/* Quick stats */}
            <section aria-label="Quick stats" className="grid grid-cols-2 md:grid-cols-4 gap-md">
              <div className="cm-card p-lg flex items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg cm-accent-ink" data-fill="1" aria-hidden="true">
                  local_fire_department
                </span>
                <div className="min-w-0">
                  <p className="font-headline text-headline-md cm-text cm-num">
                    {(profile?.streak || 0).toLocaleString("en-IN")}
                  </p>
                  <p className="font-label text-label-sm cm-muted">Day streak</p>
                </div>
              </div>
              <div className="cm-card p-lg flex items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg cm-ink" aria-hidden="true">
                  flag
                </span>
                <div className="min-w-0">
                  <p className="font-headline text-headline-md cm-text cm-num">
                    {activeGoals.length}
                  </p>
                  <p className="font-label text-label-sm cm-muted">Active goals</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSkillsModalOpen(true)}
                className="cm-card p-lg flex items-center gap-md text-left hover:border-[color:var(--primary)] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-headline-lg cm-ink" aria-hidden="true">
                  workspace_premium
                </span>
                <div className="min-w-0">
                  <p className="font-headline text-headline-md cm-text cm-num">
                    {(profile?.skills || []).length}
                  </p>
                  <p className="font-label text-label-sm cm-muted">Skills</p>
                </div>
              </button>
              {skillsModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-lg"
                  onClick={() => setSkillsModalOpen(false)}
                >
                  <div
                    className="cm-card w-full max-w-md p-xl flex flex-col gap-md max-h-[80vh]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between gap-sm">
                      <h3 className="font-headline text-headline-md font-bold cm-text">
                        Your Skills ({(profile?.skills || []).length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSkillsModalOpen(false)}
                        className="cm-btn cm-btn-secondary cm-btn-sm"
                        aria-label="Close skills modal"
                      >
                        <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={skillsSearch}
                      onChange={(e) => setSkillsSearch(e.target.value)}
                      placeholder="Search skills..."
                      className="cm-input w-full"
                    />
                    <div className="overflow-y-auto flex flex-col gap-xs pr-xs">
                      {(() => {
                        const q = skillsSearch.trim().toLowerCase();
                        const list = (profile?.skills || []).filter((s) =>
                          String(s || "").toLowerCase().includes(q)
                        );
                        if (!list.length) {
                          return (
                            <p className="font-body text-body-sm cm-muted py-md text-center">
                              {q ? "No matching skills found." : "No skills added yet."}
                            </p>
                          );
                        }
                        return list.map((skill, idx) => (
                          <div
                            key={`${skill}-${idx}`}
                            className="cm-surface-2 border cm-border rounded-sm px-md py-sm flex items-center gap-sm"
                          >
                            <span className="material-symbols-outlined text-body-md cm-ink" aria-hidden="true">
                              verified
                            </span>
                            <span className="font-body text-body-md cm-text">{skill}</span>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              )}
              <div className="cm-card p-lg flex items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg cm-accent-ink" data-fill="1" aria-hidden="true">
                  star
                </span>
                <div className="min-w-0">
                  <p className="font-headline text-headline-md cm-text cm-num">
                    {(profile?.xp || 0).toLocaleString("en-IN")}
                  </p>
                  <p className="font-label text-label-sm cm-muted">Total XP</p>
                </div>
              </div>
            </section>

            {/* Goal progress */}
            <section className="flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md cm-text">Goal progress</h2>
              </div>

              {loadingGoals ? (
                <div className="cm-card p-2xl">
                  <p className="font-body text-body-md cm-muted">Loading goals…</p>
                </div>
              ) : goals.length === 0 ? (
                <div className="cm-card p-2xl flex flex-col gap-md">
                  <div className="flex items-center gap-md">
                    <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
                      flag
                    </span>
                    <p className="font-body text-body-lg cm-text">No goals yet</p>
                  </div>
                  <p className="font-body text-body-md cm-muted">
                    Pick one thing you want in the next three months and track your progress here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowGoalForm(true)}
                    className="cm-btn cm-btn-secondary self-start"
                  >
                    Add a goal
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-md">
                  {goals.map((g) => {
                    const isExpanded = Boolean(expandedGoalIds[g.id]);
                    return (
                    <div key={g.id} className="cm-card p-xl flex flex-col gap-md">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGoalIds((prev) => ({ ...prev, [g.id]: !prev[g.id] }))
                        }
                        aria-expanded={isExpanded}
                        className="w-full text-left flex items-start justify-between gap-md cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-sm flex-wrap">
                            <h3 className="font-headline text-headline-sm font-bold cm-text">
                              {g.title}
                            </h3>
                            <span className="cm-pill !py-xs !px-sm font-label text-label-sm">
                              {g.category}
                            </span>
                          </div>
                          {g.deadline && (
                            <p className="font-body text-body-md cm-muted mt-xs">
                              Target: {g.deadline}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-sm shrink-0">
                          <span className="font-mono text-body-md font-bold cm-ink cm-num">
                            {g.progress || 0}%
                          </span>
                          <span className="material-symbols-outlined cm-muted" aria-hidden="true">
                            {isExpanded ? "expand_less" : "expand_more"}
                          </span>
                        </div>
                      </button>

                      <div className="w-full h-2 rounded-full cm-surface-2 overflow-hidden">
                        <div
                          className="h-full rounded-full cm-primary transition-all duration-300"
                          style={{ width: `${g.progress || 0}%` }}
                        />
                      </div>

                      {isExpanded && (
                        <>
                          <GoalRoadmap roadmap={g.roadmap} goal={g} onSelectPath={(path) => handleSelectGoalPath(g, path)} />
                      <GoalRecommendations monitor={g.aiMonitor} />

                      <div className="flex flex-col gap-sm">
                        {(g.progress || 0) >= 100 ? <span className="font-label text-label-md cm-success-ink">Completed and verified</span> : (
                          <>
                            <label className="font-label text-label-sm cm-muted" htmlFor={`dashboard-progress-${g.id}`}>
                              Adjust progress from 0% to 99%
                            </label>
                            <input
                              id={`dashboard-progress-${g.id}`}
                              type="range"
                              min="0"
                              max="99"
                              step="1"
                              value={progressDrafts[g.id] ?? g.progress ?? 0}
                              onChange={(event) => setProgressDrafts((prev) => ({ ...prev, [g.id]: Number(event.target.value) }))}
                              className="w-full"
                            />
                            <div className="flex items-center justify-between gap-md">
                              <span className="font-mono text-label-md cm-ink">{progressDrafts[g.id] ?? g.progress ?? 0}%</span>
                              <div className="flex flex-wrap justify-end gap-sm">
                                <button
                                  type="button"
                                  onClick={() => handleSetGoalProgress(g, progressDrafts[g.id] ?? g.progress ?? 0)}
                                  className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                                >
                                  Save progress
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCompletingGoal({ ...g, progress: 99 })}
                                  className="cm-btn cm-btn-primary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                                >
                                  Submit completion proof
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(g.id)}
                          className="font-label text-label-sm cm-muted hover:[color:var(--danger)] py-xs px-sm"
                        >
                          Remove
                        </button>
                      </div>
                        </>
                      )}
                    </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <div className="flex flex-col gap-2xl">
            <section className="flex flex-col gap-md">
              <h2 className="font-headline text-headline-md cm-text">
                {complete ? "Profile complete" : "Finish setting up"}
              </h2>
              <div className="cm-card cm-shadow-1 p-lg flex flex-col gap-md">
                <div className="flex items-center justify-between gap-md">
                  <p className="font-label text-label-lg cm-text">Profile {pct}%</p>
                  <p className="font-label text-label-md cm-ink cm-num">
                    {doneCount} of {checks.length}
                  </p>
                </div>
                <div className="w-full h-2 rounded-full cm-surface-2 overflow-hidden">
                  <div className="h-full rounded-full cm-primary" style={{ width: `${pct}%` }} />
                </div>
                {complete ? (
                  <p className="font-body text-body-md cm-success-ink flex items-center gap-sm mt-xs">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      check_circle
                    </span>
                    Everything is filled in.
                  </p>
                ) : (
                  <>
                    <ul className="flex flex-col gap-sm mt-xs">
                      {checks.map((c) => (
                        <li
                          key={c.label}
                          className={`flex items-start gap-sm font-body text-body-md ${
                            c.done ? "cm-muted" : "cm-text"
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-headline-md ${
                              c.done ? "cm-success-ink" : "cm-muted"
                            }`}
                            aria-hidden="true"
                          >
                            {c.done ? "check_circle" : "radio_button_unchecked"}
                          </span>
                          <span>{c.label}</span>
                        </li>
                      ))}
                    </ul>
                    <Magnetic className="inline-flex w-full">
                      <Link to="/app/profile?edit=1" className="cm-btn cm-btn-secondary w-full mt-xs">
                        Complete profile
                      </Link>
                    </Magnetic>
                  </>
                )}
              </div>
            </section>

          </div>
        </div>
      ) : (
        <div key="for-you-view" className="flex flex-col gap-lg">
          <div className="cm-card p-2xl flex flex-col gap-lg">
            <div className="flex items-center justify-between gap-md flex-wrap">
              <div>
                <h2 className="font-headline text-headline-md font-bold cm-text">For You</h2>
                <p className="font-body text-body-md cm-muted">
                  Picked for your {stage.label} stage · verified publishers only
                </p>
              </div>
              <Link to="/app/learn" className="cm-btn cm-btn-secondary">
                Explore topics
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {[
              {
                id: "feed-1",
                type: "Article",
                title: "How spaced repetition doubles long-term recall",
                source: "Nature Education",
                tier: "Highest trust",
                summary:
                  "Reviewing a concept right before you forget it strengthens memory far better than re-reading notes.",
                href: "https://www.nature.com/search?q=spaced%20repetition",
              },
              {
                id: "feed-2",
                type: "Opportunity",
                title: `${stage.label} opportunities matched to your profile`,
                source: "CareerMitra Radar",
                tier: "Well established",
                summary:
                  "Check scholarships, internships, and events filtered by your current stage and skills.",
                to: "/opportunities",
              },
              {
                id: "feed-3",
                type: "Goal nudge",
                title: "Turn one big milestone into a 25-minute weekly step",
                source: "CareerMitra Goals",
                tier: "Well established",
                summary:
                  "Small weekly check-ins keep momentum high without burnout.",
                to: "/app/goals",
              },
            ].map((card) => (
              <article key={card.id} className="cm-card cm-shadow-1 p-2xl flex flex-col gap-md">
                <div className="flex items-center justify-between gap-sm">
                  <span className="cm-pill font-label text-label-sm">{card.type}</span>
                  <span className="font-label text-label-sm cm-success-ink flex items-center gap-xs">
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      verified
                    </span>
                    {card.tier}
                  </span>
                </div>
                <h3 className="font-headline text-headline-md font-bold cm-text">{card.title}</h3>
                <p className="font-body text-body-md cm-muted">{card.summary}</p>
                <div className="mt-auto pt-md border-t cm-border flex items-center justify-between">
                  <span className="font-label text-label-sm cm-muted">{card.source}</span>
                  {card.href ? (
                    <a
                      href={card.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-label text-label-md cm-ink hover:underline"
                    >
                      Open →
                    </a>
                  ) : (
                    <Link to={card.to} className="font-label text-label-md cm-ink hover:underline">
                      Open →
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
      </AppShell>
      {completingGoal && (
        <GoalCompletionModal
          goal={completingGoal}
          onClose={() => setCompletingGoal(null)}
          onVerified={handleVerifiedCompletion}
        />
      )}
    </>
  );
}
