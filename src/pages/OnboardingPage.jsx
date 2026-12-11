import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { STAGES } from "../lib/stages";
import LocationSelect from "../components/LocationSelect";

export default function OnboardingPage() {
  const { user, profile, theme, setTheme, saveProfile, showToast } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("");
  const [stateName, setStateName] = useState("");
  const [city, setCity] = useState("");
  const [subRole, setSubRole] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || user?.displayName || "");
      setCountry(profile.country || "");
      setStateName(profile.state || "");
      setCity(profile.city || "");
      setSubRole(profile.subRole || "");
      setSkills(profile.skills || []);
    }
  }, [profile, user]);

  const addSkill = () => {
    const parts = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setSkills((prev) => {
      const next = prev.slice();
      parts.forEach((p) => {
        if (next.length < 20 && !next.some((s) => s.toLowerCase() === p.toLowerCase())) {
          next.push(p);
        }
      });
      return next;
    });
    setSkillInput("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = displayName.trim();
    if (!name) {
      showToast("Please enter your name to continue.", "error");
      return;
    }

    let finalSkills = skills.slice();
    if (skillInput.trim()) {
      skillInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((p) => {
          if (finalSkills.length < 20 && !finalSkills.some((s) => s.toLowerCase() === p.toLowerCase())) {
            finalSkills.push(p);
          }
        });
    }

    setSaving(true);
    try {
      await saveProfile({
        displayName: name,
        country,
        state: stateName,
        city,
        subRole: subRole.trim(),
        stage: profile?.stage || "student",
        skills: finalSkills,
        onboardingComplete: true,
      });
      showToast("Welcome to CareerMitra!");
      navigate("/app/dashboard", { replace: true });
    } catch (err) {
      console.error(err);
      showToast("Could not save your setup. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cm-bg cm-text font-body antialiased min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 w-full h-16 cm-surface border-b cm-border">
        <div className="max-w-[1200px] mx-auto h-full px-lg md:px-2xl flex items-center justify-between">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
              explore
            </span>
            <span className="font-headline text-headline-md font-bold cm-text tracking-tight">
              CareerMitra
            </span>
          </div>
          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] rounded-sm cm-surface border cm-border cm-text hover:[background-color:var(--surface-2)]"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
            <span className="font-label text-label-md cm-muted">Account setup</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[720px] w-full mx-auto px-lg py-3xl md:py-4xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2xl" noValidate>
          <div className="flex flex-col gap-sm">
            <h1 className="font-headline text-headline-lg md:text-display-lg-mobile font-bold cm-text">
              Set up your profile
            </h1>
            <p className="font-body text-body-lg cm-muted">
              Pick your current life stage and tell us a little about yourself. You can change any of
              this later.
            </p>
          </div>

          {/* About You */}
          <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
            <h2 className="font-headline text-headline-md font-bold cm-text">About you</h2>

            <div>
              <label className="cm-label" htmlFor="onboard-name">
                Your name
              </label>
              <input
                id="onboard-name"
                className="cm-input"
                type="text"
                maxLength={60}
                placeholder="e.g. John Doe"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <LocationSelect
              country={country}
              state={stateName}
              city={city}
              onChange={(loc) => {
                setCountry(loc.country);
                setStateName(loc.state);
                setCity(loc.city);
              }}
            />

            <div>
              <label className="cm-label" htmlFor="onboard-subrole">
                Studying or working on
              </label>
              <input
                id="onboard-subrole"
                className="cm-input"
                type="text"
                maxLength={80}
                placeholder="e.g. B.Tech CSE, Class 12, or Software Engineer"
                value={subRole}
                onChange={(e) => setSubRole(e.target.value)}
              />
            </div>

            <div>
              <label className="cm-label" htmlFor="onboard-skill">
                Skills or interests (optional)
              </label>
              <div className="flex gap-sm">
                <input
                  id="onboard-skill"
                  className="cm-input flex-1"
                  type="text"
                  maxLength={40}
                  placeholder="Add a skill and press Enter"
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
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-sm mt-md">
                  {skills.map((skill, idx) => (
                    <span key={`${skill}-${idx}`} className="cm-pill !pr-sm">
                      <span className="font-label text-label-md cm-text">{skill}</span>
                      <button
                        type="button"
                        onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${skill}`}
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full cm-muted hover:[color:var(--text)]"
                      >
                        <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="cm-btn cm-btn-primary w-full sm:w-auto">
              <span>{saving ? "Saving…" : "Finish setup"}</span>
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
