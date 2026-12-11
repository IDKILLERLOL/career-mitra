import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getStage, timeGreeting, relativeDate } from "../lib/stages";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";

export default function DashboardPage() {
  const { profile, showToast } = useAuth();
  const [tab, setTab] = useState("today");

  const stage = getStage(profile?.stage);
  const firstName = (profile?.displayName || "").trim().split(/\s+/)[0] || "there";
  const subtitle = [stage.label, profile?.subRole, profile?.city].filter(Boolean).join(" · ");

  const checks = [
    { label: "Add your name", done: Boolean((profile?.displayName || "").trim()) },
    { label: "Choose your life stage", done: Boolean(profile?.stage) },
    { label: "Add what you are studying or doing", done: Boolean((profile?.subRole || "").trim()) },
    { label: "Add your city", done: Boolean((profile?.city || "").trim()) },
    { label: "List at least 3 skills", done: (profile?.skills || []).length >= 3 },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  const pct = Math.round((doneCount / checks.length) * 100);
  const complete = pct === 100;

  const activityItems = [];
  if (profile?.updatedAt) {
    activityItems.push({ icon: "edit", text: "Updated your profile", when: relativeDate(profile.updatedAt) });
  }
  if ((profile?.skills || []).length) {
    activityItems.push({
      icon: "workspace_premium",
      text: `Listed ${profile.skills.length} skills`,
      when: profile?.updatedAt ? relativeDate(profile.updatedAt) : "Recently",
    });
  }
  activityItems.push(
    profile?.createdAt
      ? { icon: "person_add", text: "Joined CareerMitra", when: relativeDate(profile.createdAt) }
      : { icon: "person_add", text: "Preview profile loaded", when: "Just now" }
  );

  return (
    <AppShell
      active="home"
      headerTitle={`${timeGreeting()}, ${firstName}`}
      headerSubtitle={subtitle}
      headerRight={
        <>
          <button
            type="button"
            onClick={() => showToast("Search arrives with the Learn build.")}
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
            onClick={() => showToast("No new notifications.")}
            aria-label="Notifications"
            className="relative inline-flex items-center justify-center min-h-5xl min-w-5xl rounded-full cm-surface border cm-border hover:[background-color:var(--surface-2)]"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              notifications
            </span>
          </button>

          <Link to="/app/profile" className="lg:hidden" aria-label="Your profile">
            <Avatar profile={profile} sizeClass="w-10 h-10" />
          </Link>
        </>
      }
    >
      {/* Segmented control: Today / For You */}
      <div className="max-w-[320px]">
        <div role="tablist" aria-label="Home view" className="grid grid-cols-2 p-xs rounded-full cm-surface-2 border cm-border">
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
            <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
              <div>
                <h2 className="font-headline text-headline-md cm-text">Your day</h2>
                <p className="font-body text-body-md cm-muted">Nothing scheduled yet</p>
              </div>
              <div className="flex flex-col items-center text-center gap-md py-xl">
                <span className="material-symbols-outlined text-[40px] cm-muted" aria-hidden="true">
                  event_available
                </span>
                <div>
                  <p className="font-body text-body-lg cm-text">Your day is clear</p>
                  <p className="font-body text-body-md cm-muted max-w-[46ch] mx-auto mt-xs">
                    Once you set a goal or start a lesson, what is due today shows up right here —
                    lessons, quizzes and bills, all in one place.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => showToast("Goals is coming in the next build.")}
                  className="cm-btn cm-btn-primary mt-sm"
                >
                  Create your first goal
                </button>
              </div>
              <p className="font-label text-label-sm cm-muted text-center">
                You are on the {stage.label} plan. {stage.blurb}
              </p>
            </section>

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
                  <p className="font-headline text-headline-md cm-text cm-num">0</p>
                  <p className="font-label text-label-sm cm-muted">Active goals</p>
                </div>
              </div>
              <div className="cm-card p-lg flex items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg cm-ink" aria-hidden="true">
                  explore
                </span>
                <div className="min-w-0">
                  <p className="font-headline text-headline-md cm-text cm-num">0</p>
                  <p className="font-label text-label-sm cm-muted">Opportunities</p>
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

            <section className="flex flex-col gap-md">
              <h2 className="font-headline text-headline-md cm-text">Goal progress</h2>
              <div className="cm-card p-2xl flex flex-col gap-md">
                <div className="flex items-center gap-md">
                  <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
                    flag
                  </span>
                  <p className="font-body text-body-lg cm-text">No goals yet</p>
                </div>
                <p className="font-body text-body-md cm-muted">
                  Pick one thing you want in the next three months. CareerMitra will break it into
                  weekly steps and track the progress for you.
                </p>
                <div className="w-full h-2 rounded-full cm-surface-2 overflow-hidden" role="progressbar" aria-valuenow={0} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full cm-primary" style={{ width: "0%" }} />
                </div>
                <button
                  type="button"
                  onClick={() => showToast("Goals is coming in the next build.")}
                  className="cm-btn cm-btn-secondary self-start"
                >
                  Add a goal
                </button>
              </div>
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
                <div className="w-full h-2 rounded-full cm-surface-2 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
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
                {activityItems.map((item) => (
                  <div key={item.text} className="p-lg flex items-center justify-between gap-md">
                    <div className="flex items-center gap-md min-w-0">
                      <span className="material-symbols-outlined text-headline-md cm-ink shrink-0" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="font-body text-body-md cm-text truncate">{item.text}</span>
                    </div>
                    <span className="font-label text-label-sm cm-muted shrink-0">{item.when}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="cm-card p-3xl flex flex-col items-center text-center gap-md max-w-[560px] mx-auto">
          <span className="material-symbols-outlined text-[40px] cm-muted" aria-hidden="true">
            dynamic_feed
          </span>
          <h2 className="font-headline text-headline-md cm-text">Your feed is warming up</h2>
          <p className="font-body text-body-lg cm-muted">
            For You fills with articles, opportunities and tips picked for your stage and your
            goals. It needs a little more to go on first.
          </p>
          <Link to="/app/profile?edit=1" className="cm-btn cm-btn-primary mt-sm">
            Add your interests
          </Link>
        </div>
      )}
    </AppShell>
  );
}
