import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "../context/AuthContext";
import { ACCOUNT_TYPES } from "../lib/stages";
import { unblockUser } from "../lib/blocks";
import { processAvatarFile } from "../lib/avatarUpload";
import { getPrivacySettings, savePrivacySettings } from "../features/network/services/networkStore";
import { EASE_OUT } from "../lib/motion";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";
import LocationSelect from "../components/LocationSelect";
import InterestPicker from "../components/InterestPicker";
import SupportSection from "../components/SupportSection";

export default function ProfilePage({ view = "profile" }) {
  const { profile, saveProfile, showToast, user, blockedPeople, refreshBlocks } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isSupportView = view === "support" || view === "privacy";
  const [editing, setEditing] = useState(!isSupportView && searchParams.get("edit") === "1");
  const [saving, setSaving] = useState(false);

  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const avatarInputRef = useRef(null);
  const editAvatarInputRef = useRef(null);

  const [privacyDiscoverable, setPrivacyDiscoverable] = useState(Boolean(profile?.communityDiscoverable));
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const [draft, setDraft] = useState({
    displayName: "",
    accountType: "learner",
    country: "",
    state: "",
    city: "",
    subRole: "",
    headline: "",
    education: "",
    experience: "",
    bio: "",
    interests: [],
    stage: "student",
  });

  useEffect(() => {
    if (isSupportView) {
      setEditing(false);
      return;
    }
    setEditing(searchParams.get("edit") === "1");
  }, [isSupportView, searchParams]);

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
      headline: profile.headline || "",
      education: profile.education || "",
      experience: profile.experience || "",
      bio: profile.bio || "",
      interests: (profile.interests || []).slice(),
      stage: profile.stage || "student",
    });
  }, [profile]);

  const currentAccountType =
    ACCOUNT_TYPES.find((t) => t.id === (profile?.accountType || "learner")) || ACCOUNT_TYPES[0];

  const saveAvatarValue = async (avatarData) => {
    try {
      await saveProfile({ photoURL: avatarData.primaryDataUrl });
    } catch (err) {
      const code = String(err?.code || err?.message || "").toLowerCase();
      if (
        code.includes("permission") &&
        avatarData.compactDataUrl &&
        avatarData.compactDataUrl !== avatarData.primaryDataUrl
      ) {
        await saveProfile({ photoURL: avatarData.compactDataUrl });
        return;
      }
      throw err;
    }
  };

  const handleSelectAvatarFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const processed = await processAvatarFile(file);
      setAvatarPreview(processed);
      setAvatarRemoved(false);
    } catch (err) {
      showToast(err?.message || "Could not process that image file.", "error");
    }
  };

  const handleSaveAvatar = async () => {
    if (!avatarPreview || savingAvatar) return;
    setSavingAvatar(true);
    try {
      await saveAvatarValue(avatarPreview);
      setAvatarPreview(null);
      setAvatarRemoved(false);
      showToast("Profile picture updated!");
    } catch (err) {
      console.error("Avatar upload failed:", err);
      const detail = err?.code || err?.message || "Unknown error";
      showToast(`Could not upload profile picture (${detail}).`, "error");
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (savingAvatar) return;
    if (editing) {
      setAvatarPreview(null);
      setAvatarRemoved(true);
      return;
    }
    setSavingAvatar(true);
    try {
      await saveProfile({ photoURL: "" });
      setAvatarPreview(null);
      setAvatarRemoved(false);
      showToast("Profile picture removed.");
    } catch (err) {
      console.error("Avatar remove failed:", err);
      showToast("Could not remove profile picture.", "error");
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleCancelAvatarPreview = () => {
    setAvatarPreview(null);
    setAvatarRemoved(false);
  };

  const enterEdit = () => {
    if (!profile) return;
    setAvatarPreview(null);
    setAvatarRemoved(false);
    setDraft({
      displayName: profile.displayName || "",
      accountType: profile.accountType || "learner",
      country: profile.country || "",
      state: profile.state || "",
      city: profile.city || "",
      subRole: profile.subRole || "",
      headline: profile.headline || "",
      education: profile.education || "",
      experience: profile.experience || "",
      bio: profile.bio || "",
      interests: (profile.interests || []).slice(),
      stage: profile.stage || "student",
    });
    setEditing(true);
  };

  const exitEdit = () => {
    setEditing(false);
    setAvatarPreview(null);
    setAvatarRemoved(false);
    if (searchParams.get("edit") === "1") {
      navigate("/app/profile", { replace: true });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const name = draft.displayName.trim();
    if (!name) {
      showToast("Please add your name first.", "error");
      return;
    }
    if (name.toLowerCase().includes("admin")) {
      showToast("Name cannot contain 'admin'.", "error");
      return;
    }

    setSaving(true);
    try {
      const profilePatch = {
        displayName: name,
        accountType: "learner",
        country: draft.country,
        state: draft.state,
        city: draft.city,
        subRole: draft.subRole.trim(),
        headline: draft.headline.trim(),
        education: draft.education.trim(),
        experience: draft.experience.trim(),
        bio: draft.bio.trim(),
        interests: draft.interests.slice(0, 20),
        stage: draft.stage,
      };

      if (avatarPreview) {
        try {
          await saveProfile({ ...profilePatch, photoURL: avatarPreview.primaryDataUrl });
        } catch (err) {
          const code = String(err?.code || err?.message || "").toLowerCase();
          if (
            code.includes("permission") &&
            avatarPreview.compactDataUrl &&
            avatarPreview.compactDataUrl !== avatarPreview.primaryDataUrl
          ) {
            await saveProfile({ ...profilePatch, photoURL: avatarPreview.compactDataUrl });
          } else {
            throw err;
          }
        }
      } else {
        if (avatarRemoved) {
          profilePatch.photoURL = "";
        }
        await saveProfile(profilePatch);
      }
      exitEdit();
      showToast("Saved. Your profile is up to date.");
    } catch (err) {
      console.error("Profile save failed:", err);
      const detail = err?.code || err?.message || "Unknown error";
      showToast(`Could not save to Firestore (${detail}).`, "error");
    } finally {
      setSaving(false);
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

  const effectiveAvatarProfile = {
    ...profile,
    displayName: editing ? draft.displayName || profile?.displayName : profile?.displayName,
    photoURL: avatarPreview
      ? avatarPreview.primaryDataUrl
      : avatarRemoved
      ? ""
      : profile?.photoURL || "",
  };

  const activeViewKey = isSupportView ? "support" : editing ? "edit" : "profile";

  return (
    <AppShell
      active="profile"
      headerTitle={isSupportView ? "Support" : "My Profile"}
      headerSubtitle={
        isSupportView
          ? "Submit a ticket, explore quick actions, or browse answers to common questions"
          : "Your details, photo, networking privacy, and earned skills"
      }
      headerRight={
        isSupportView ? null : (
          <button
            type="button"
            onClick={() => (editing ? exitEdit() : enterEdit())}
            className={editing ? "cm-btn cm-btn-secondary" : "cm-btn cm-btn-primary"}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              {editing ? "close" : "edit"}
            </span>
            <span>{editing ? "Cancel" : "Edit profile"}</span>
          </button>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeViewKey}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16, ease: EASE_OUT }}
        >
          {isSupportView ? (
            /* ── Dedicated Support View ── */
            <SupportSection
              user={user}
              profile={profile}
              showToast={showToast}
              initialCategory={searchParams.get("category") || undefined}
            />
          ) : !editing ? (
            /* ── View Profile (Core User Profile + Networking Privacy) ── */
            <div className="max-w-[840px] flex flex-col gap-2xl">
              {/* Identity & Profile Picture Card */}
              <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-lg">
                  <div className="flex items-center gap-lg min-w-0">
                    <div className="relative shrink-0">
                      <Avatar profile={effectiveAvatarProfile} sizeClass="w-16 h-16" />
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        aria-label="Change profile picture"
                        title="Change profile picture"
                        disabled={savingAvatar}
                        className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full cm-surface border cm-border cm-text hover:border-[color:var(--primary)] flex items-center justify-center cm-shadow-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          photo_camera
                        </span>
                      </button>
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        aria-label="Upload profile picture"
                        onChange={handleSelectAvatarFile}
                        className="hidden"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-headline text-headline-md font-bold cm-text truncate">
                        {profile?.displayName || "Add your name"}
                      </h2>
                      <p className="font-body text-body-md cm-muted truncate">
                        {[profile?.subRole, profile?.city].filter(Boolean).join(" · ") ||
                          "Tell us what you are working on"}
                      </p>
                      <div className="flex flex-wrap items-center gap-sm mt-xs">
                        <button
                          type="button"
                          onClick={() => avatarInputRef.current?.click()}
                          disabled={savingAvatar}
                          className="font-label text-label-sm cm-ink hover:underline cursor-pointer"
                        >
                          {avatarPreview ? "Choose another photo" : "Change photo"}
                        </button>
                        {profile?.photoURL && !avatarPreview && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveAvatar()}
                            disabled={savingAvatar}
                            className="font-label text-label-sm cm-muted hover:[color:var(--danger)] cursor-pointer"
                          >
                            Remove photo
                          </button>
                        )}
                      </div>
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

                {avatarPreview && (
                  <div className="pt-md border-t cm-border flex flex-wrap items-center justify-between gap-md">
                    <p className="font-body text-body-md cm-muted">
                      Preview ready. Save your new profile picture to update it everywhere.
                    </p>
                    <div className="flex items-center gap-sm">
                      <button
                        type="button"
                        onClick={handleCancelAvatarPreview}
                        disabled={savingAvatar}
                        className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveAvatar()}
                        disabled={savingAvatar}
                        className="cm-btn cm-btn-primary !min-h-[38px] !py-xs !px-md"
                      >
                        {savingAvatar ? "Saving…" : "Save photo"}
                      </button>
                    </div>
                  </div>
                )}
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
                    <dt className="font-label text-label-sm cm-muted">Headline</dt>
                    <dd className="font-body text-body-lg cm-text mt-xs">
                      {profile?.headline || "Not added yet"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm cm-muted">Education</dt>
                    <dd className="font-body text-body-lg cm-text mt-xs">
                      {profile?.education || "Not added yet"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm cm-muted">Experience</dt>
                    <dd className="font-body text-body-lg cm-text mt-xs">
                      {profile?.experience || "Not added yet"}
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

                <div className="pt-lg border-t cm-border flex items-center gap-md">
                  <span className="material-symbols-outlined text-headline-md cm-ink shrink-0" aria-hidden="true">
                    verified_user
                  </span>
                  <p className="font-body text-body-md cm-muted">
                    Signed in as {profile?.email || "your account"}. Saved to Firestore.
                  </p>
                </div>
              </section>

              {/* Networking Privacy & Safety Card (Relocated onto Profile) */}
              <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
                <div className="flex items-center justify-between gap-sm">
                  <div>
                    <h2 className="font-headline text-headline-md font-bold cm-text">Networking privacy</h2>
                    <p className="font-body text-body-md cm-muted mt-xs">
                      Control whether peers can discover your profile and view your public progress.
                    </p>
                  </div>
                  <span
                    className={`cm-pill font-label text-label-sm shrink-0 ${
                      privacyDiscoverable
                        ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]"
                        : "cm-muted"
                    }`}
                  >
                    {privacyDiscoverable ? "Discoverable" : "Private"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-md p-lg rounded-sm cm-surface-2 border cm-border">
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

                <div className="pt-lg border-t cm-border flex flex-col gap-sm">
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
              </section>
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

                  {/* Profile Picture Upload in Edit Mode */}
                  <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-wrap items-center justify-between gap-md">
                    <div className="flex items-center gap-md min-w-0">
                      <Avatar profile={effectiveAvatarProfile} sizeClass="w-14 h-14" />
                      <div className="min-w-0">
                        <p className="font-label text-label-md cm-text">Profile picture</p>
                        <p className="font-body text-body-md cm-muted">
                          {avatarPreview
                            ? "New photo preview ready — save changes to apply."
                            : avatarRemoved
                            ? "Photo will be removed when you save."
                            : "PNG, JPG, or WebP under 5 MB."}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-sm">
                      <input
                        ref={editAvatarInputRef}
                        type="file"
                        accept="image/*"
                        aria-label="Choose profile picture"
                        onChange={handleSelectAvatarFile}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => editAvatarInputRef.current?.click()}
                        className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md"
                      >
                        <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                          upload
                        </span>
                        <span>Upload photo</span>
                      </button>
                      {(avatarPreview || (profile?.photoURL && !avatarRemoved)) && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveAvatar()}
                          className="cm-btn cm-btn-danger !min-h-[38px] !py-xs !px-md"
                        >
                          Remove
                        </button>
                      )}
                    </div>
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
                    <label className="cm-label" htmlFor="field-headline">
                      Headline
                    </label>
                    <input
                      className="cm-input"
                      id="field-headline"
                      type="text"
                      maxLength={140}
                      placeholder="e.g. Final-year CS student building accessible web apps"
                      value={draft.headline}
                      onChange={(e) => setDraft((p) => ({ ...p, headline: e.target.value }))}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                    <div>
                      <label className="cm-label" htmlFor="field-education">
                        Education
                      </label>
                      <input
                        className="cm-input"
                        id="field-education"
                        type="text"
                        maxLength={200}
                        placeholder="e.g. B.Tech CSE, Pune University"
                        value={draft.education}
                        onChange={(e) => setDraft((p) => ({ ...p, education: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="cm-label" htmlFor="field-experience">
                        Experience
                      </label>
                      <input
                        className="cm-input"
                        id="field-experience"
                        type="text"
                        maxLength={300}
                        placeholder="e.g. Software Intern, Open Source Contributor"
                        value={draft.experience}
                        onChange={(e) => setDraft((p) => ({ ...p, experience: e.target.value }))}
                      />
                    </div>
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
                      onClick={exitEdit}
                      className="cm-btn cm-btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </section>
              </form>
            </div>
          )}
          {!isSupportView && Array.isArray(profile?.participatedEvents) && profile.participatedEvents.length > 0 && (
            <section className="cm-card cm-shadow-1 p-2xl mt-lg flex flex-col gap-md">
              <h2 className="font-headline text-headline-sm font-bold cm-text">
                Participated Events &amp; Competitions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                {profile.participatedEvents.map((ev, idx) => {
                  const isCompetition = ev.type === "competition" || ev.isCompetition || typeof ev.rank === "number";
                  const multiDivision = Number(ev.divisionsCount || 1) > 1 && ev.division;
                  return (
                    <div key={ev.id || idx} className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                      <div className="flex items-center justify-between gap-sm">
                        <span className="font-label text-label-md font-semibold cm-text">{ev.title}</span>
                        {ev.category && <span className="cm-pill font-label text-label-xs">{ev.category}</span>}
                      </div>
                      {ev.date && <p className="font-body text-body-xs cm-muted">{ev.date}</p>}
                      {isCompetition && typeof ev.rank === "number" && (
                        <p className="font-label text-label-sm cm-ink mt-xs">
                          {multiDivision
                            ? `Rank #${ev.rank} of ${ev.divisionTotal || ev.totalParticipants || "?"} in ${ev.division}`
                            : `Rank #${ev.rank} of ${ev.totalParticipants || "?"} participants`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {!isSupportView && Array.isArray(profile?.completedOpportunities) && profile.completedOpportunities.length > 0 && (
            <section className="cm-card cm-shadow-1 p-2xl mt-lg flex flex-col gap-md">
              <h2 className="font-headline text-headline-sm font-bold cm-text">
                Completed Opportunities
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                {profile.completedOpportunities.map((opp, idx) => (
                  <div key={opp.id || idx} className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="font-label text-label-md font-semibold cm-text">{opp.title}</span>
                      {opp.category && <span className="cm-pill font-label text-label-xs">{opp.category}</span>}
                    </div>
                    {opp.provider && <p className="font-body text-body-xs cm-muted">{opp.provider}</p>}
                    {opp.completedAt && <p className="font-body text-body-xs cm-muted">Completed: {opp.completedAt}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {!isSupportView && Array.isArray(profile?.publicGoals) &&
            profile.publicGoals.some((g) => (Number(g.progress) || 0) >= 100) && (
              <section className="cm-card cm-shadow-1 p-2xl mt-lg flex flex-col gap-md">
                <h2 className="font-headline text-headline-sm font-bold cm-text">
                  Completed Public Goals
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                  {profile.publicGoals
                    .filter((g) => (Number(g.progress) || 0) >= 100)
                    .map((g, idx) => (
                      <div key={g.id || idx} className="p-md rounded-sm cm-surface-2 border cm-border flex items-center justify-between gap-sm">
                        <div>
                          <p className="font-label text-label-md font-semibold cm-text">{g.title}</p>
                          {g.category && <p className="font-body text-body-xs cm-muted">{g.category}</p>}
                        </div>
                        <span className="cm-pill font-label text-label-xs cm-success-ink">100%</span>
                      </div>
                    ))}
                </div>
              </section>
            )}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}
