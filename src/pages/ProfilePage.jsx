import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ACCOUNT_TYPES, NAV_META, getStage } from "../lib/stages";
import { submitSupportRequest, unblockUser } from "../lib/blocks";
import { getPrivacySettings, savePrivacySettings } from "../features/network/services/networkStore";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";
import LocationSelect from "../components/LocationSelect";
import InterestPicker from "../components/InterestPicker";

export default function ProfilePage() {
  const { profile, saveProfile, signOut, showToast, user, isAdmin, blockedPeople, refreshBlocks } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [editing, setEditing] = useState(searchParams.get("edit") === "1");
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [supportSubject, setSupportSubject] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const [supportSending, setSupportSending] = useState(false);
  const [privacyDiscoverable, setPrivacyDiscoverable] = useState(Boolean(profile?.communityDiscoverable));
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const [draft, setDraft] = useState({
    displayName: "",
    accountType: "learner",
    country: "",
    state: "",
    city: "",
    subRole: "",
    bio: "",
    interests: [],
    stage: "student",
  });

  useEffect(() => {
    if (!profile) return;
    setPrivacyDiscoverable(Boolean(profile.communityDiscoverable));
    setDraft({
      displayName: profile.displayName || "",
      accountType: "learner",
      country: profile.country || "",
      state: profile.state || "",
      city: profile.city || "",
      subRole: profile.subRole || "",
      bio: profile.bio || "",
      interests: (profile.interests || []).slice(),
      stage: profile.stage || "student",
    });
  }, [profile]);

  const currentStage = getStage(profile?.stage);
  const currentAccountType =
    ACCOUNT_TYPES.find((t) => t.id === (profile?.accountType || "learner")) || ACCOUNT_TYPES[0];

  const enterEdit = () => {
    if (!profile) return;
    setDraft({
      displayName: profile.displayName || "",
      accountType: profile.accountType || "learner",
      country: profile.country || "",
      state: profile.state || "",
      city: profile.city || "",
      subRole: profile.subRole || "",
      bio: profile.bio || "",
      interests: (profile.interests || []).slice(),
      stage: profile.stage || "student",
    });
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const name = draft.displayName.trim();
    if (!name) {
      showToast("Please add your name first.", "error");
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        displayName: name,
        accountType: "learner",
        country: draft.country,
        state: draft.state,
        city: draft.city,
        subRole: draft.subRole.trim(),
        bio: draft.bio.trim(),
        interests: draft.interests.slice(0, 20),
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

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      navigate("/login");
    }
  };

  const handleTogglePrivacy = async () => {
    if (!user || savingPrivacy) return;
    const next = !privacyDiscoverable;
    setPrivacyDiscoverable(next);
    setSavingPrivacy(true);
    try {
      await saveProfile({ communityDiscoverable: next });
      const currentLocal = await getPrivacySettings();
      await savePrivacySettings({ ...currentLocal, communityDiscoverable: next });
      showToast(
        next
          ? "Networking privacy updated: Your profile is now discoverable to peers."
          : "Networking privacy updated: Your profile is now private.",
      );
    } catch (err) {
      setPrivacyDiscoverable(!next);
      const detail = err?.code || err?.message || "Unknown error";
      showToast(`Could not update privacy setting (${detail}).`, "error");
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleUnblock = async (blockedId) => {
    if (!user) return;
    try {
      await unblockUser(user.uid, blockedId);
      await refreshBlocks();
      showToast("Person unblocked.");
    } catch {
      showToast("Could not unblock this person.", "error");
    }
  };

  const handleSupport = async (e) => {
    e.preventDefault();
    if (!user) return;
    const subject = supportSubject.trim();
    const message = supportMessage.trim();
    if (!subject || !message) {
      showToast("Add a subject and a message.", "error");
      return;
    }
    setSupportSending(true);
    try {
      await submitSupportRequest({
        userId: user.uid,
        email: profile?.email || user.email || "",
        subject,
        message,
      });
      setSupportSubject("");
      setSupportMessage("");
      showToast("Support request sent. An admin will follow up.");
    } catch {
      showToast("Could not send your request.", "error");
    } finally {
      setSupportSending(false);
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
                  <dt className="font-label text-label-sm cm-muted">Account type</dt>
                  <dd className="font-body text-body-lg cm-text mt-xs">{currentAccountType.label}</dd>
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
                <p className="font-label text-label-sm cm-muted mb-sm">Interests</p>
                {(profile?.interests || []).length ? (
                  <ul className="flex flex-wrap gap-sm">
                    {profile.interests.map((item) => (
                      <li key={item} className="cm-pill">
                        <span className="font-label text-label-md">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-body-md cm-muted">
                    No interests selected yet. Edit your profile to add a few.
                  </p>
                )}
              </div>

              <div className="pt-lg border-t cm-border">
                <div className="flex items-center justify-between gap-sm mb-sm">
                  <p className="font-label text-label-sm cm-muted">Earned skills</p>
                  <span className="font-label text-label-sm cm-muted">
                    Earned from quizzes &amp; courses
                  </span>
                </div>
                {(profile?.skills || []).length ? (
                  <ul className="flex flex-wrap gap-sm">
                    {profile.skills.map((skill) => (
                      <li key={skill} className="cm-pill cm-primary-soft cm-on-primary-soft">
                        <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                          verified
                        </span>
                        <span className="font-label text-label-md">{skill}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-body-md cm-muted">
                    Complete quizzes or certified courses in Learn to earn skills.
                  </p>
                )}
              </div>
            </section>

          </div>

          <aside className="flex flex-col gap-2xl">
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
              {isAdmin && (
                <Link to="/app/admin/courses" className="cm-btn cm-btn-secondary w-full">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    admin_panel_settings
                  </span>
                  <span>Open admin console</span>
                </Link>
              )}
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

            <section className="cm-card p-2xl flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-sm">
                <h2 className="font-headline text-headline-md font-bold cm-text">Networking privacy</h2>
                <span
                  className={`cm-pill font-label text-label-sm ${
                    privacyDiscoverable
                      ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]"
                      : "cm-muted"
                  }`}
                >
                  {privacyDiscoverable ? "Discoverable" : "Private"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-md p-md rounded-sm cm-surface-2 border cm-border">
                <div className="min-w-0">
                  <p className="font-label text-label-md cm-text">
                    Discoverable in Career Mitra Networking
                  </p>
                  <p className="font-body text-body-md cm-muted mt-xs">
                    Opt-in only. Off by default. Lets peers find you in Discover Peers and lets friends view your career milestones, track, and goals.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={privacyDiscoverable}
                  aria-label="Discoverable in Career Mitra Networking"
                  disabled={savingPrivacy}
                  onClick={() => void handleTogglePrivacy()}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                    privacyDiscoverable
                      ? "cm-primary border-[color:var(--primary)]"
                      : "cm-surface cm-border"
                  } ${savingPrivacy ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full transition-transform ${
                      privacyDiscoverable ? "translate-x-6 bg-[color:var(--on-primary)]" : "translate-x-1 bg-[color:var(--muted)]"
                    }`}
                  />
                </button>
              </div>
            </section>

            <section className="cm-card p-2xl flex flex-col gap-lg">
              <h2 className="font-headline text-headline-md font-bold cm-text">Safety &amp; support</h2>

              <div className="flex flex-col gap-sm">
                <p className="font-label text-label-md cm-text">Blocked people</p>
                {blockedPeople.length === 0 ? (
                  <p className="font-body text-body-md cm-muted">
                    You have not blocked anyone. Block a person from Networking to hide
                    their courses, events, and peer profile.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-sm">
                    {blockedPeople.map((person) => (
                      <li
                        key={person.id}
                        className="flex items-center justify-between gap-sm p-sm rounded-sm cm-surface-2 border cm-border"
                      >
                        <span className="font-body text-body-md cm-text truncate">
                          {person.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleUnblock(person.id)}
                          className="cm-btn cm-btn-secondary !min-h-[32px] !py-xs !px-sm shrink-0"
                        >
                          Unblock
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form onSubmit={handleSupport} className="flex flex-col gap-sm pt-lg border-t cm-border">
                <p className="font-label text-label-md cm-text">Contact support</p>
                <input
                  className="cm-input !min-h-[42px]"
                  type="text"
                  maxLength={200}
                  placeholder="Subject"
                  aria-label="Support subject"
                  value={supportSubject}
                  onChange={(e) => setSupportSubject(e.target.value)}
                />
                <textarea
                  className="cm-input"
                  rows={4}
                  maxLength={4000}
                  placeholder="Describe what you need help with…"
                  aria-label="Support message"
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={supportSending}
                  className="cm-btn cm-btn-primary w-full"
                >
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    support_agent
                  </span>
                  <span>{supportSending ? "Sending…" : "Send request"}</span>
                </button>
              </form>
            </section>
          </aside>
        </div>
      ) : (
        /* ── Edit Mode (P-02) ── */
        <div className="max-w-[760px]">
          <form onSubmit={handleSave} className="flex flex-col gap-2xl" noValidate>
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

              <div className="hidden">
                <label className="cm-label">Account type</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
                  {ACCOUNT_TYPES.map((t) => {
                    const active = draft.accountType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, accountType: t.id }))}
                        className={`p-md rounded-md border cm-surface text-left transition-colors ${
                          active ? "cm-primary-soft" : ""
                        }`}
                        style={{
                          borderColor: active ? "var(--primary)" : "var(--border)",
                          borderWidth: active ? "2px" : "1px",
                        }}
                      >
                        <p className="font-headline text-headline-sm font-bold cm-text">{t.label}</p>
                        <p className="font-body text-body-md cm-muted mt-xs">{t.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="cm-label">Your interests</label>
                <InterestPicker
                  interests={draft.interests}
                  onChange={(next) => setDraft((p) => ({ ...p, interests: next }))}
                />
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
        </div>
      )}
    </AppShell>
  );
}
