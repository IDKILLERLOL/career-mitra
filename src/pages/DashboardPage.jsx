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
import { getStage, timeGreeting, relativeDate } from "../lib/stages";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";

const GOAL_CATEGORIES = ["Learning", "Career", "Financial", "Health", "Personal"];

export default function DashboardPage() {
  const { user, profile, saveProfile, showToast } = useAuth();
  const [tab, setTab] = useState("today");

  const [goals, setGoals] = useState([]);
  const [loadingGoals, setLoadingGoals] = useState(true);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Learning");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);

  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifs, setShowNotifs] = useState(false);

  const stage = getStage(profile?.stage);
  const firstName = (profile?.displayName || "").trim().split(/\s+/)[0] || "there";
  const subtitle = [stage.label, profile?.subRole, profile?.city].filter(Boolean).join(" · ");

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
        setShowSearch((prev) => !prev);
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
      const newGoal = {
        title,
        category: goalCategory,
        deadline: goalDeadline || "",
        progress: 0,
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, "users", user.uid, "goals"), newGoal);
      setGoals((prev) => [{ id: ref.id, ...newGoal }, ...prev]);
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

  const handleStepGoal = async (goal) => {
    if (!user) return;
    const nextProgress = Math.min(100, (goal.progress || 0) + 25);
    try {
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), {
        progress: nextProgress,
      });
      setGoals((prev) =>
        prev.map((g) => (g.id === goal.id ? { ...g, progress: nextProgress } : g))
      );
      if (nextProgress > (goal.progress || 0)) {
        await saveProfile({ xp: (profile?.xp || 0) + 25 }).catch(() => {});
        showToast(nextProgress === 100 ? "Goal completed! +25 XP" : "Progress updated! +25 XP");
      }
    } catch (err) {
      console.error("Failed to update goal:", err);
      showToast("Could not update goal.", "error");
    }
  };

  const handleDeleteGoal = async (goalId) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "goals", goalId));
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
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
    { label: "List at least 3 skills", done: (profile?.skills || []).length >= 3 },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  const pct = Math.round((doneCount / checks.length) * 100);
  const complete = pct === 100;

  const activeGoals = goals.filter((g) => (g.progress || 0) < 100);
  const qLower = searchQuery.trim().toLowerCase();
  const filteredGoals = qLower
    ? goals.filter(
        (g) =>
          g.title.toLowerCase().includes(qLower) ||
          (g.category || "").toLowerCase().includes(qLower)
      )
    : [];
  const filteredSkills = qLower
    ? (profile?.skills || []).filter((s) => s.toLowerCase().includes(qLower))
    : [];

  const activityItems = [];
  if (goals.length > 0) {
    activityItems.push({
      icon: "flag",
      text: `Added goal "${goals[0].title}"`,
      when: relativeDate(goals[0].createdAt),
    });
  }
  if (profile?.updatedAt) {
    activityItems.push({
      icon: "edit",
      text: "Updated your profile",
      when: relativeDate(profile.updatedAt),
    });
  }
  if ((profile?.skills || []).length) {
    activityItems.push({
      icon: "workspace_premium",
      text: `Listed ${profile.skills.length} skills`,
      when: profile?.updatedAt ? relativeDate(profile.updatedAt) : "Recently",
    });
  }
  if (profile?.createdAt) {
    activityItems.push({
      icon: "person_add",
      text: "Joined CareerMitra",
      when: relativeDate(profile.createdAt),
    });
  }

  return (
    <AppShell
      active="home"
      headerTitle={`${timeGreeting()}, ${firstName}`}
      headerSubtitle={subtitle}
      headerRight={
        <>
          <button
            type="button"
            onClick={() => {
              setShowSearch((p) => !p);
              setShowNotifs(false);
            }}
            className="hidden md:inline-flex items-center gap-md min-h-5xl px-lg rounded-sm cm-surface-2 border cm-border cm-muted hover:[color:var(--text)]"
            aria-label="Search"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              search
            </span>
            <span className="font-body text-body-md">Search</span>
            <span className="font-label text-label-sm cm-surface border cm-border px-sm py-xs rounded-sm">
              ⌘K
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowNotifs((p) => !p);
              setShowSearch(false);
            }}
            aria-label="Notifications"
            className="relative inline-flex items-center justify-center min-h-5xl min-w-5xl rounded-full cm-surface border cm-border hover:[background-color:var(--surface-2)]"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              notifications
            </span>
            {!complete && (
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
      {/* Search Bar */}
      {showSearch && (
        <div className="cm-card cm-shadow-1 p-lg flex flex-col gap-md">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-headline-md cm-muted" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              autoFocus
              className="cm-input flex-1"
              placeholder="Search your goals or skills…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                setShowSearch(false);
                setSearchQuery("");
              }}
              className="cm-btn cm-btn-ghost"
            >
              Close
            </button>
          </div>
          {qLower && (
            <div className="flex flex-col gap-sm pt-sm border-t cm-border">
              {filteredGoals.length === 0 && filteredSkills.length === 0 ? (
                <p className="font-body text-body-md cm-muted">No matches for "{searchQuery}".</p>
              ) : (
                <>
                  {filteredGoals.map((g) => (
                    <div key={g.id} className="flex items-center justify-between text-body-md cm-text">
                      <span>Goal: {g.title}</span>
                      <span className="font-mono text-label-sm cm-muted">{g.progress || 0}%</span>
                    </div>
                  ))}
                  {filteredSkills.map((s) => (
                    <div key={s} className="text-body-md cm-text">
                      Skill: {s}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Notifications Panel */}
      {showNotifs && (
        <div className="cm-card cm-shadow-1 p-lg flex flex-col gap-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm font-bold cm-text">Notifications</h2>
            <button type="button" onClick={() => setShowNotifs(false)} className="font-label text-label-sm cm-muted">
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
          className="grid grid-cols-2 p-xs rounded-full cm-surface-2 border cm-border"
        >
          <button
            role="tab"
            type="button"
            aria-selected={tab === "today"}
            onClick={() => setTab("today")}
            className={`min-h-5xl rounded-full font-label text-label-lg ${
              tab === "today" ? "cm-surface cm-text border cm-border cm-shadow-1" : "cm-muted"
            }`}
          >
            Today
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === "for-you"}
            onClick={() => setTab("for-you")}
            className={`min-h-5xl rounded-full font-label text-label-lg ${
              tab === "for-you" ? "cm-surface cm-text border cm-border cm-shadow-1" : "cm-muted"
            }`}
          >
            For You
          </button>
        </div>
      </div>

      {tab === "today" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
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
                <button
                  type="button"
                  onClick={() => setShowGoalForm((p) => !p)}
                  className="cm-btn cm-btn-primary"
                >
                  {showGoalForm ? "Close" : "New goal"}
                </button>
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
                    <button type="submit" disabled={savingGoal} className="cm-btn cm-btn-primary">
                      {savingGoal ? "Saving…" : "Save goal"}
                    </button>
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

              <p className="font-label text-label-sm cm-muted text-center">
                You are on the {stage.label} plan. {stage.blurb}
              </p>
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
              <div className="cm-card p-lg flex items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg cm-ink" aria-hidden="true">
                  workspace_premium
                </span>
                <div className="min-w-0">
                  <p className="font-headline text-headline-md cm-text cm-num">
                    {(profile?.skills || []).length}
                  </p>
                  <p className="font-label text-label-sm cm-muted">Skills</p>
                </div>
              </div>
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
                <button
                  type="button"
                  onClick={() => setShowGoalForm(true)}
                  className="font-label text-label-md cm-ink"
                >
                  + Add goal
                </button>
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
                  {goals.map((g) => (
                    <div key={g.id} className="cm-card p-xl flex flex-col gap-md">
                      <div className="flex items-start justify-between gap-md">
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
                        <span className="font-mono text-body-md font-bold cm-ink cm-num">
                          {g.progress || 0}%
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full cm-surface-2 overflow-hidden">
                        <div
                          className="h-full rounded-full cm-primary transition-all duration-300"
                          style={{ width: `${g.progress || 0}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-md">
                        <button
                          type="button"
                          disabled={(g.progress || 0) >= 100}
                          onClick={() => handleStepGoal(g)}
                          className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                        >
                          {(g.progress || 0) >= 100 ? "Completed" : "+25% progress"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(g.id)}
                          className="font-label text-label-sm cm-muted hover:[color:var(--danger)] py-xs px-sm"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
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
                    <Link to="/app/profile?edit=1" className="cm-btn cm-btn-secondary w-full mt-xs">
                      Complete profile
                    </Link>
                  </>
                )}
              </div>
            </section>

            <section className="flex flex-col gap-md">
              <div className="flex items-center justify-between gap-md">
                <h2 className="font-headline text-headline-md cm-text">Your skills</h2>
                <Link to="/app/profile?edit=1" className="font-label text-label-md cm-ink">
                  Edit
                </Link>
              </div>
              <div className="cm-card p-lg">
                {(profile?.skills || []).length ? (
                  <ul className="flex flex-wrap gap-sm">
                    {profile.skills.map((skill) => (
                      <li key={skill} className="cm-pill">
                        <span className="font-label text-label-md">{skill}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-body-md cm-muted">
                    No skills added yet. Add them so CareerMitra can match you to the right
                    opportunities.
                  </p>
                )}
              </div>
            </section>

            <section className="flex flex-col gap-md">
              <h2 className="font-headline text-headline-md cm-text">Recent activity</h2>
              <div className="cm-card divide-y" style={{ "--tw-divide-opacity": 1 }}>
                {activityItems.length === 0 ? (
                  <div className="p-lg">
                    <p className="font-body text-body-md cm-muted">No activity yet.</p>
                  </div>
                ) : (
                  activityItems.map((item) => (
                    <div key={item.text} className="p-lg flex items-center justify-between gap-md">
                      <div className="flex items-center gap-md min-w-0">
                        <span className="material-symbols-outlined text-headline-md cm-ink shrink-0" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className="font-body text-body-md cm-text truncate">{item.text}</span>
                      </div>
                      <span className="font-label text-label-sm cm-muted shrink-0">{item.when}</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-lg">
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
                to: "/app/learn",
              },
              {
                id: "feed-2",
                type: "Opportunity",
                title: `${stage.label} opportunities matched to your profile`,
                source: "CareerMitra Radar",
                tier: "Well established",
                summary:
                  "Check scholarships, internships, and events filtered by your current stage and skills.",
                to: "/app/world",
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
                  <Link to={card.to} className="font-label text-label-md cm-ink hover:underline">
                    Open →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
