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
import AppShell from "../components/AppShell";

const CATEGORIES = ["All", "Learning", "Career", "Financial", "Health", "Personal"];

function suggestSteps(title, category) {
  if (category === "Financial") {
    return {
      steps: [
        `Set a monthly target for "${title}"`,
        "Log all fixed bills and subscriptions in Finance",
        "Review savings pace at the end of each week",
      ],
      tip: "Automating a small transfer on payday is usually faster and cheaper than relying on leftover cash.",
      linkTo: "/app/finance",
      linkLabel: "Open Finance tracker",
    };
  }
  if (category === "Career") {
    return {
      steps: [
        `List 3 required skills for "${title}" in your Profile`,
        "Shortlist 2 matching opportunities in World",
        "Reach out to 1 mentor or peer in Network",
      ],
      tip: "Warm introductions from peers in your domain shorten job searches significantly.",
      linkTo: "/app/world",
      linkLabel: "Explore Opportunities",
    };
  }
  return {
    steps: [
      `Break "${title}" into 25-minute focused sessions`,
      "Track each topic in Learn → Syllabus",
      "Test yourself weekly to lock it in",
    ],
    tip: "Short daily sessions with spaced repetition beat cramming and cost nothing extra.",
    linkTo: "/app/learn",
    linkLabel: "Open Learn",
  };
}

export default function GoalsPage() {
  const { user, profile, saveProfile, showToast } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Learning");
  const [deadline, setDeadline] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const q = query(collection(db, "users", user.uid, "goals"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        if (!active) return;
        setGoals(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!user) return;
    const t = title.trim();
    if (!t) {
      showToast("Please name your goal first.", "error");
      return;
    }
    setSaving(true);
    try {
      const plan = suggestSteps(t, category);
      const item = {
        title: t,
        category,
        deadline: deadline || "",
        progress: 0,
        steps: plan.steps,
        tip: plan.tip,
        linkTo: plan.linkTo,
        linkLabel: plan.linkLabel,
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, "users", user.uid, "goals"), item);
      const nextGoals = [{ id: ref.id, ...item }, ...goals];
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
      setTitle("");
      setDeadline("");
      showToast("Goal created with weekly steps!");
    } catch (err) {
      console.error(err);
      showToast("Could not create goal.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleStep = async (goal) => {
    if (!user) return;
    const next = Math.min(100, (goal.progress || 0) + 25);
    try {
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), { progress: next });
      const nextGoals = goals.map((g) => (g.id === goal.id ? { ...g, progress: next } : g));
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
      if (next > (goal.progress || 0)) {
        await saveProfile({ xp: (profile?.xp || 0) + 25 }).catch(() => {});
        showToast(next === 100 ? "Goal completed & archived! +25 XP" : "Progress updated! +25 XP");
      }
    } catch {
      showToast("Could not update progress.", "error");
    }
  };

  const handleDelete = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "goals", id));
      const nextGoals = goals.filter((g) => g.id !== id);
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
      showToast("Goal removed.");
    } catch {
      showToast("Could not remove goal.", "error");
    }
  };

  const visibleGoals = goals.filter((g) => {
    if ((g.progress || 0) >= 100) return false;
    if (filter !== "All" && g.category !== filter) return false;
    return true;
  });

  return (
    <AppShell
      active="goals"
      headerTitle="Goals"
      headerSubtitle="Break big milestones into calm weekly steps"
      headerRight={null}
    >
      {/* Create Goal */}
      {(
        <section className="cm-card cm-shadow-1 p-2xl">
          <h2 className="font-headline text-headline-md font-bold cm-text mb-md">Create a goal</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-md items-end">
            <div className="md:col-span-2">
              <label className="cm-label" htmlFor="goals-title">
                Goal name
              </label>
              <input
                id="goals-title"
                type="text"
                className="cm-input"
                maxLength={80}
                placeholder="e.g. Save ₹1,00,000 emergency fund"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="cm-label" htmlFor="goals-cat">
                Category
              </label>
              <select
                id="goals-cat"
                className="cm-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="cm-label" htmlFor="goals-date">
                Deadline
              </label>
              <input
                id="goals-date"
                type="date"
                className="cm-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div className="md:col-span-4">
              <button type="submit" disabled={saving} className="cm-btn cm-btn-primary">
                {saving ? "Creating…" : "Create goal with steps"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Category Filter Chips */}
      <div className="flex flex-wrap gap-sm">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilter(c)}
            className={`cm-pill cursor-pointer ${
              filter === c ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]" : ""
            }`}
          >
            <span className="font-label text-label-md">{c}</span>
          </button>
        ))}
      </div>

      {/* Goals List */}
      {loading ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-muted">Loading goals…</p>
        </div>
      ) : visibleGoals.length === 0 ? (
        <div className="cm-card p-3xl text-center">
          <p className="font-body text-body-lg cm-muted">
            No active goals here yet. Create one above to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl">
          {visibleGoals.map((g) => {
            const plan = suggestSteps(g.title, g.category);
            const steps = g.steps || plan.steps;
            const tip = g.tip || plan.tip;
            const linkTo = g.linkTo || plan.linkTo;
            const linkLabel = g.linkLabel || plan.linkLabel;

            return (
              <article key={g.id} className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
                <div className="flex items-start justify-between gap-md">
                  <div>
                    <span className="cm-pill font-label text-label-sm mb-sm">{g.category}</span>
                    <h3 className="font-headline text-headline-md font-bold cm-text">{g.title}</h3>
                    {g.deadline && (
                      <p className="font-body text-body-md cm-muted mt-xs">Target: {g.deadline}</p>
                    )}
                  </div>
                  <span className="font-mono text-headline-sm font-bold cm-ink cm-num">
                    {g.progress || 0}%
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full cm-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full cm-primary transition-all duration-300"
                    style={{ width: `${g.progress || 0}%` }}
                  />
                </div>

                <div className="flex flex-col gap-xs">
                  <p className="font-label text-label-md cm-text">Weekly steps</p>
                  <ul className="flex flex-col gap-xs font-body text-body-md cm-muted">
                    {steps.map((s) => (
                      <li key={s} className="flex items-start gap-sm">
                        <span className="material-symbols-outlined text-body-lg cm-ink shrink-0 mt-xs" aria-hidden="true">
                          arrow_right
                        </span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-md rounded-sm cm-surface-2 border cm-border font-body text-body-md cm-muted">
                  <strong className="cm-text">Faster / cheaper tip:</strong> {tip}
                </div>

                <div className="mt-auto pt-md border-t cm-border flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    {!showArchived && (
                      <button
                        type="button"
                        onClick={() => handleStep(g)}
                        className="cm-btn cm-btn-primary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                      >
                        +25% check-in
                      </button>
                    )}
                    <Link to={linkTo} className="font-label text-label-md cm-ink hover:underline px-sm">
                      {linkLabel}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(g.id)}
                    className="font-label text-label-sm cm-muted hover:[color:var(--danger)]"
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
