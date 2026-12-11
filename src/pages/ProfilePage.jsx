import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { STAGES, NAV_META, getStage } from "../lib/stages";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";
import LocationSelect from "../components/LocationSelect";

export default function ProfilePage() {
  const { profile, theme, setTheme, saveProfile, signOut, showToast } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [editing, setEditing] = useState(searchParams.get("edit") === "1");
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [draft, setDraft] = useState({
    displayName: "",
    country: "",
    state: "",
    city: "",
    subRole: "",
    bio: "",
    skills: [],
    stage: "student",
  });
  const [skillInput, setSkillInput] = useState("");

  useEffect(() => {
    if (!profile) return;
    setDraft({
      displayName: profile.displayName || "",
      country: profile.country || "",
      state: profile.state || "",
      city: profile.city || "",
      subRole: profile.subRole || "",
      bio: profile.bio || "",
      skills: (profile.skills || []).slice(),
      stage: profile.stage || "student",
    });
  }, [profile]);

  const currentStage = getStage(profile?.stage);
  const fromStage = getStage(profile?.stage);
  const toStage = getStage(draft.stage);
  const gained = toStage.nav.filter((k) => !fromStage.nav.includes(k));
  const paused = fromStage.nav.filter((k) => !toStage.nav.includes(k));

  const enterEdit = () => {
    if (!profile) return;
    setDraft({
      displayName: profile.displayName || "",
      country: profile.country || "",
      state: profile.state || "",
      city: profile.city || "",
      subRole: profile.subRole || "",
      bio: profile.bio || "",
      skills: (profile.skills || []).slice(),
      stage: profile.stage || "student",
    });
    setSkillInput("");
    setEditing(true);
  };

  const addSkill = () => {
    const parts = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;

    setDraft((prev) => {
      const nextSkills = prev.skills.slice();
      parts.forEach((part) => {
        if (nextSkills.length >= 20) return;
        if (!nextSkills.some((s) => s.toLowerCase() === part.toLowerCase())) {
          nextSkills.push(part);
        }
      });
      return { ...prev, skills: nextSkills };
    });
    setSkillInput("");
  };

  const removeSkill = (idx) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const name = draft.displayName.trim();
    if (!name) {
      showToast("Please add your name first.", "error");
      return;
    }

    let finalSkills = draft.skills.slice();
    if (skillInput.trim()) {
      const extra = skillInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      extra.forEach((part) => {
        if (finalSkills.length < 20 && !finalSkills.some((s) => s.toLowerCase() === part.toLowerCase())) {
          finalSkills.push(part);
        }
      });
      setSkillInput("");
    }

    setSaving(true);
    try {
      await saveProfile({
        displayName: name,
        country: draft.country,
        state: draft.state,
        city: draft.city,
        subRole: draft.subRole.trim(),
        bio: draft.bio.trim(),
        skills: finalSkills.slice(0, 20),
        stage: draft.stage,
      });
      setEditing(false);
      showToast("Saved. Your profile is up to date.");
    } catch (err) {
      console.error("Profile save failed:", err);
      const detail = err?.code || err?.message || "Unknown error";
      showToast(`Could not save to Firestore (${detail}).`, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      await saveProfile({ theme: nextTheme });
      showToast("Theme updated.");
    } catch {
      // Best-effort Firestore persistence; local theme still applies
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      navigate("/login");
    }
  };

  return (
    <AppShell
      active="profile"
      headerTitle="Profile & settings"
      headerSubtitle="Your stage, skills and how the app looks"
      headerRight={
        <button
          type="button"
          onClick={() => (editing ? setEditing(false) : enterEdit())}
          className={editing ? "cm-btn cm-btn-secondary" : "cm-btn cm-btn-primary"}
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            {editing ? "close" : "edit"}
          </span>
          <span>{editing ? "Cancel" : "Edit profile"}</span>
        </button>
      }
    >
      {!editing ? (
        /* ── View Mode (P-01) ── */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-2xl">
            {/* Identity Card */}
            <section className="cm-card cm-shadow-1 p-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-lg">
                <div className="flex items-center gap-lg min-w-0">
                  <Avatar profile={profile} sizeClass="w-16 h-16" />
                  <div className="min-w-0">
                    <h2 className="font-headline text-headline-md font-bold cm-text truncate">
                      {profile?.displayName || "Add your name"}
                    </h2>
                    <p className="font-body text-body-md cm-muted truncate">
                      {[profile?.subRole, profile?.city].filter(Boolean).join(" · ") ||
                        "Tell us what you are working on"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-md shrink-0">
                  <div className="px-md py-sm rounded-sm cm-surface-2 border cm-border flex items-center gap-sm">
                    <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
                      bolt
                    </span>
                    <span className="font-mono text-body-md font-semibold cm-text cm-num">
                      {(profile?.xp || 0).toLocaleString("en-IN")} XP
                    </span>
                  </div>
                  <div className="px-md py-sm rounded-sm cm-surface-2 border cm-border flex items-center gap-sm">
                    <span className="material-symbols-outlined text-headline-md cm-accent-ink" data-fill="1" aria-hidden="true">
                      local_fire_department
                    </span>
                    <span className="font-mono text-body-md font-semibold cm-text cm-num">
                      {profile?.streak || 0}-day streak
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* About You Card */}
            <section className="cm-card p-2xl flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-md">
                <h2 className="font-headline text-headline-md font-bold cm-text">About you</h2>
                <button
                  type="button"
                  onClick={enterEdit}
                  className="font-label text-label-md cm-ink hover:underline py-xs px-sm"
                >
                  Edit details
                </button>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
                <div>
                  <dt className="font-label text-label-sm cm-muted">Life stage</dt>
                  <dd className="font-body text-body-lg cm-text mt-xs">{currentStage.label}</dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm cm-muted">Email</dt>
                  <dd className="font-body text-body-lg cm-text mt-xs break-all">
                    {profile?.email || "Not connected"}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm cm-muted">Studying or working on</dt>
                  <dd className="font-body text-body-lg cm-text mt-xs">
                    {profile?.subRole || "Not added yet"}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm cm-muted">City</dt>
                  <dd className="font-body text-body-lg cm-text mt-xs">
                    {profile?.city || "Not added yet"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-label text-label-sm cm-muted">About</dt>
                  <dd className="font-body text-body-lg cm-text mt-xs">
                    {profile?.bio || "Not added yet"}
                  </dd>
                </div>
              </dl>

              <div className="pt-lg border-t cm-border">
                <p className="font-label text-label-sm cm-muted mb-sm">Skills</p>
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
                    No skills yet. Edit your profile to add a few.
                  </p>
                )}
              </div>
            </section>

            {/* Appearance Card */}
            <section className="cm-card p-2xl flex flex-col gap-lg">
              <div>
                <h2 className="font-headline text-headline-md font-bold cm-text">Appearance</h2>
                <p className="font-body text-body-md cm-muted mt-xs">
                  Choose the look that is easiest on your eyes.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md" role="radiogroup" aria-label="Theme">
                {[
                  { id: "light", label: "Light", desc: "Calm daytime", icon: "light_mode" },
                  { id: "dark", label: "Dark", desc: "Low-light reading", icon: "dark_mode" },
                ].map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleThemeChange(opt.id)}
                      className={`min-h-5xl p-lg rounded-md border cm-surface text-left flex items-start gap-md hover:[border-color:var(--primary)] transition-colors ${
                        active ? "cm-primary-soft" : ""
                      }`}
                      style={{
                        borderColor: active ? "var(--primary)" : "var(--border)",
                        borderWidth: active ? "2px" : "1px",
                      }}
                    >
                      <span className="w-10 h-10 rounded-sm cm-surface-2 border cm-border flex items-center justify-center shrink-0">
                        <span
                          className={`material-symbols-outlined text-headline-md ${
                            active ? "cm-ink" : "cm-muted"
                          }`}
                          aria-hidden="true"
                        >
                          {opt.icon}
                        </span>
                      </span>
                      <div>
                        <p className="font-headline text-headline-sm font-bold cm-text">{opt.label}</p>
                        <p className="font-body text-body-md cm-muted">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="flex flex-col gap-2xl">
            <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
              <div>
                <span className="font-label text-label-sm cm-ink">Life stage</span>
                <h2 className="font-headline text-headline-md font-bold cm-text mt-xs">
                  You are a {currentStage.label}
                </h2>
              </div>

              <div className="flex flex-col gap-sm">
                <p className="font-label text-label-md cm-text">You have now</p>
                <ul className="flex flex-col gap-xs font-body text-body-md cm-muted">
                  {currentStage.nav.map((key) => (
                    <li key={key} className="flex items-center gap-sm">
                      <span className="material-symbols-outlined text-headline-md cm-success-ink" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{NAV_META[key].label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="font-body text-body-md cm-muted">
                Changing your stage later keeps every goal, lesson and note you already have.
              </p>

              <button type="button" onClick={enterEdit} className="w-full cm-btn cm-btn-secondary">
                Change life stage
              </button>
            </section>

            <section className="cm-card p-2xl flex flex-col gap-lg">
              <h2 className="font-headline text-headline-md font-bold cm-text">Account</h2>
              <div className="flex items-start gap-md p-md rounded-sm cm-surface-2 border cm-border">
                <span className="material-symbols-outlined text-headline-md cm-ink shrink-0 mt-xs" aria-hidden="true">
                  verified_user
                </span>
                <div>
                  <p className="font-label text-label-md cm-text">Signed in</p>
                  <p className="font-body text-body-md cm-muted mt-xs">
                    Signed in as {profile?.email || "your account"}. Saved to Firestore.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="cm-btn cm-btn-danger w-full"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  logout
                </span>
                <span>{signingOut ? "Signing out…" : "Sign out"}</span>
              </button>
            </section>
          </aside>
        </div>
      ) : (
        /* ── Edit Mode (P-02) ── */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <form onSubmit={handleSave} className="lg:col-span-2 flex flex-col gap-2xl" noValidate>
            <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-xl">
              <div>
                <h2 className="font-headline text-headline-md font-bold cm-text">About you</h2>
                <p className="font-body text-body-md cm-muted mt-xs">
                  Update your details below. Changes sync to your account.
                </p>
              </div>

              <div>
                <label className="cm-label" htmlFor="field-name">
                  Your name
                </label>
                <input
                  className="cm-input"
                  id="field-name"
                  type="text"
                  maxLength={60}
                  placeholder="e.g. John Doe"
                  value={draft.displayName}
                  onChange={(e) => setDraft((p) => ({ ...p, displayName: e.target.value }))}
                />
                <p className="font-body text-body-md cm-muted mt-xs">
                  This is what we call you in the app.
                </p>
              </div>

              <LocationSelect
                country={draft.country}
                state={draft.state}
                city={draft.city}
                onChange={(loc) =>
                  setDraft((p) => ({
                    ...p,
                    country: loc.country,
                    state: loc.state,
                    city: loc.city,
                  }))
                }
              />

              <div>
                <label className="cm-label" htmlFor="field-subrole">
                  Studying or working on
                </label>
                <input
                  className="cm-input"
                  id="field-subrole"
                  type="text"
                  maxLength={80}
                  placeholder="e.g. Computer Science, or Product Manager"
                  value={draft.subRole}
                  onChange={(e) => setDraft((p) => ({ ...p, subRole: e.target.value }))}
                />
                <p className="font-body text-body-md cm-muted mt-xs">A few words is plenty.</p>
              </div>

              <div>
                <div className="flex items-center justify-between gap-md mb-sm">
                  <label className="cm-label !mb-0" htmlFor="field-bio">
                    A line about you
                  </label>
                  <span className="font-mono text-label-sm cm-muted cm-num">
                    {draft.bio.length}/280 characters
                  </span>
                </div>
                <textarea
                  className="cm-input"
                  id="field-bio"
                  rows={3}
                  maxLength={280}
                  placeholder="What are you working towards right now?"
                  value={draft.bio}
                  onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
                />
              </div>

              <div>
                <label className="cm-label" htmlFor="field-skill-input">
                  Skills
                </label>
                <div className="flex gap-sm">
                  <input
                    className="cm-input flex-1"
                    id="field-skill-input"
                    type="text"
                    maxLength={40}
                    placeholder="Add a skill and press Enter (e.g. Physics)"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                  />
                  <button type="button" onClick={addSkill} className="cm-btn cm-btn-secondary shrink-0">
                    Add
                  </button>
                </div>
                <p className="font-body text-body-md cm-muted mt-xs">
                  Add up to 20 skills, or tap a skill's × to remove it.
                </p>

                <div className="flex flex-wrap gap-sm mt-md" aria-live="polite">
                  {draft.skills.length ? (
                    draft.skills.map((skill, idx) => (
                      <span key={`${skill}-${idx}`} className="cm-pill !pr-sm">
                        <span className="font-label text-label-md cm-text">{skill}</span>
                        <button
                          type="button"
                          onClick={() => removeSkill(idx)}
                          aria-label={`Remove ${skill}`}
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full cm-muted hover:[color:var(--text)] hover:[background-color:var(--surface)]"
                        >
                          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                            close
                          </span>
                        </button>
                      </span>
                    ))
                  ) : (
                    <p className="font-body text-body-md cm-muted">
                      No skills added yet. Type one above and press Enter.
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-sm border-t cm-border flex flex-col sm:flex-row gap-md">
                <button type="submit" disabled={saving} className="cm-btn cm-btn-primary">
                  {saving ? "Saving…" : "Save changes"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="cm-btn cm-btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </section>
          </form>

          <aside className="flex flex-col gap-2xl">
            <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
              <div>
                <h2 className="font-headline text-headline-md font-bold cm-text">Life stage</h2>
                <p className="font-body text-body-md cm-muted mt-xs">Switch anytime as you grow.</p>
              </div>

              <div className="flex flex-col gap-sm" role="radiogroup" aria-label="Life stage">
                {STAGES.map((stage) => {
                  const active = draft.stage === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setDraft((p) => ({ ...p, stage: stage.id }))}
                      className={`min-h-5xl w-full p-md rounded-md border cm-surface flex items-center justify-between gap-md text-left hover:[border-color:var(--primary)] transition-colors ${
                        active ? "cm-primary-soft" : ""
                      }`}
                      style={{
                        borderColor: active ? "var(--primary)" : "var(--border)",
                        borderWidth: active ? "2px" : "1px",
                      }}
                    >
                      <div className="flex items-center gap-md min-w-0">
                        <span className="cm-dot" style={{ backgroundColor: `var(${stage.accentVar})` }} />
                        <div className="min-w-0">
                          <p className="font-headline text-headline-sm cm-text">{stage.label}</p>
                          <p className="font-body text-body-md cm-muted">{stage.blurb}</p>
                        </div>
                      </div>
                      <span
                        className={`material-symbols-outlined text-headline-md shrink-0 ${
                          active ? "cm-ink" : "cm-muted"
                        }`}
                        aria-hidden="true"
                      >
                        {active ? "radio_button_checked" : "radio_button_unchecked"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Stage Switcher Preview */}
              <div className="flex flex-col gap-md p-lg rounded-md cm-surface-2 border cm-border">
                <p className="font-label text-label-sm uppercase tracking-wider cm-muted">
                  {fromStage.id === toStage.id
                    ? "Stage Switcher Preview"
                    : `Switching to ${toStage.label}`}
                </p>
                <div className="flex flex-col gap-sm font-body text-body-md cm-text">
                  {fromStage.id === toStage.id ? (
                    <div className="flex items-start gap-sm">
                      <span className="material-symbols-outlined text-headline-md cm-success-ink shrink-0" aria-hidden="true">
                        check_circle
                      </span>
                      <span>
                        <strong>Current stage:</strong> {toStage.label} (
                        {toStage.nav.map((k) => NAV_META[k].label).join(", ")})
                      </span>
                    </div>
                  ) : (
                    gained.length > 0 && (
                      <div className="flex items-start gap-sm">
                        <span className="material-symbols-outlined text-headline-md cm-success-ink shrink-0" aria-hidden="true">
                          add_circle
                        </span>
                        <span>
                          <strong>You will gain:</strong>{" "}
                          {gained.map((k) => NAV_META[k].label).join(", ")}
                        </span>
                      </div>
                    )
                  )}

                  <div className="flex items-start gap-sm">
                    <span className="material-symbols-outlined text-headline-md cm-ink shrink-0" aria-hidden="true">
                      verified
                    </span>
                    <span>
                      <strong>You will keep:</strong> All goals, XP, streak &amp; saved notes
                    </span>
                  </div>

                  {fromStage.id !== toStage.id && paused.length > 0 && (
                    <div className="flex items-start gap-sm">
                      <span className="material-symbols-outlined text-headline-md cm-muted shrink-0" aria-hidden="true">
                        pause_circle
                      </span>
                      <span>
                        <strong>You will pause:</strong>{" "}
                        {paused.map((k) => NAV_META[k].label).join(", ")} (data is kept, not deleted)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            <div className="cm-card p-lg flex flex-col gap-sm">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
                  lock
                </span>
                <p className="font-label text-label-lg cm-text">Where this is saved</p>
              </div>
              <p className="font-body text-body-md cm-muted">
                Saved directly to your account in Firestore.
              </p>
            </div>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
