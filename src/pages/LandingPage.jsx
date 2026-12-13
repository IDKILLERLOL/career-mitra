import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Magnetic } from "../components/Magnetic";

export default function LandingPage() {
  const { user, profile, theme, setTheme } = useAuth();
  const [activeNav, setActiveNav] = useState(null);
  const [pinnedStages, setPinnedStages] = useState({});
  const [hoveredStage, setHoveredStage] = useState(null);

  const scrollTo = (id) => (e) => {
    e.preventDefault();
    setActiveNav(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="cm-landing-root cm-bg cm-text font-body antialiased min-h-screen flex flex-col">
      <header className="cm-landing-header z-40 w-full cm-surface border-b cm-border">
        <div className="max-w-[1200px] mx-auto px-lg md:px-2xl h-16 flex items-center justify-between gap-lg">
          <Link to="/" className="cm-logo-link flex items-center shrink-0">
            <span className="inline-flex items-center gap-0">
              <img src="/plain logo no bg.png" alt="" className="h-10 w-auto object-contain" />
              <img src="/plain text no bg.png" alt="CareerMitra" className="h-24 -ml-11 w-auto object-contain" />
            </span>
          </Link>

          <div className="flex items-center gap-sm shrink-0">
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="cm-theme-toggle cm-surface border cm-border cm-text"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
            {user ? (
              <Link
                to="/app/dashboard"
                className="flex items-center gap-sm px-md py-xs rounded-md cm-surface border cm-border hover:[border-color:var(--primary)] transition-colors"
              >
                {profile?.photoURL || user.photoURL ? (
                  <img
                    src={profile?.photoURL || user.photoURL}
                    alt=""
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-8 h-8 rounded-full cm-primary-soft cm-on-primary-soft flex items-center justify-center font-label text-label-sm font-bold shrink-0">
                    {(profile?.displayName || user.displayName || user.email || "U")
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase() || "")
                      .join("")}
                  </span>
                )}
                <div className="flex flex-col leading-tight">
                  <span className="font-label text-label-md font-semibold cm-text">
                    {profile?.displayName || user.displayName || user.email?.split("@")[0] || "Member"}
                  </span>
                  <span className="font-mono text-label-xs cm-muted">
                    {Number(profile?.xp) || 0} XP
                  </span>
                </div>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="cm-outline-hover hidden sm:inline-flex cm-btn cm-btn-ghost"
                >
                  Sign in
                </Link>
                <Link to="/login" className="cm-btn cm-btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* 2. Hero Section */}
        <section className="cm-surface border-b cm-border">
          <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
            <div className="max-w-[68ch] flex flex-col gap-xl">
              <h1 className="font-headline text-display-lg-mobile md:text-[64px] md:leading-[68px] font-extrabold cm-text tracking-tight">
                <span className="block">CareerMitra</span>
                <span className="block mt-sm">grows with you.</span>
              </h1>

              <p className="font-body text-body-lg cm-muted max-w-[54ch]">
                From picking your first stream in school to planning your career and money,
                CareerMitra gives you clear steps, honest facts, and zero noise — and changes
                what it offers as you grow.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-md pt-xs">
                <Magnetic className="inline-flex w-full sm:w-auto">
                  <Link to={user ? "/app/dashboard" : "/login"} className="group cm-btn cm-btn-primary w-full sm:w-auto">
                    <span>{user ? "Open your dashboard" : "Get started free"}</span>
                    <span
                      className="material-symbols-outlined text-headline-md transition-transform duration-150 group-hover:translate-x-1"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </Link>
                </Magnetic>
                <a href="#how" onClick={scrollTo("how")} className="cm-outline-hover cm-btn cm-btn-secondary">
                  See how it works
                </a>
              </div>

            </div>
          </div>
        </section>

        {/* 3. Four Life Stages Section */}
        <section id="stages" className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
          <div className="max-w-[60ch] flex flex-col gap-md mb-3xl">
            <h2 className="font-headline text-headline-lg md:text-display-lg-mobile cm-text">
              It changes as you change.
            </h2>
            <p className="font-body text-body-lg cm-muted">
              Your needs at 10 are not your needs at 30. Pick the stage you are in today —
              CareerMitra shifts its tools to match where you are, and keeps everything you have
              already done.
            </p>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
            {[
              {
                name: "Student",
                tagline: "School & College",
                icon: "school",
                image: "/Student.png",
                varName: "--stage-student",
                borderCls: "cm-stage-border-student",
                blurb: "Stay on top of board exams, entrance tests, and stream choices.",
                items: [
                  "Syllabus & quiz streaks",
                  "Scholarships & roadmaps",
                  "Explore & doubt solver",
                  "Peer & mentor discovery",
                ],
                featured: false,
              },
              {
                name: "Young Pro",
                tagline: "First Job & Early Career",
                icon: "work",
                image: "/youngpro.png",
                varName: "--stage-young-pro",
                borderCls: "cm-stage-border-young-pro",
                blurb: "Land your first job, grow your skills, and manage your first salary.",
                items: [
                  "Mentors & job matching",
                  "Simple ₹ budgeting",
                  "Career & skill goals",
                  "Tax & bill reminders",
                ],
                featured: false,
              },
              {
                name: "Adult",
                tagline: "Long-Term Growth",
                icon: "account_balance",
                image: "/adult.png",
                varName: "--stage-adult",
                borderCls: "cm-stage-border-adult",
                blurb: "Plan career pivots, family goals, and long-term financial security.",
                items: [
                  "Calm net worth tracking",
                  "Better financial products",
                  "Long-term goal planner",
                  "Industry network",
                ],
                featured: false,
              },
            ].map((s) => {
              const isPinned = Boolean(pinnedStages[s.name]);
              const isExpanded = isPinned || hoveredStage === s.name;
              return (
              <li
                key={s.name}
                onMouseEnter={() => setHoveredStage(s.name)}
                onMouseLeave={() => setHoveredStage((prev) => (prev === s.name ? null : prev))}
                className={`cm-card cm-shadow-1 p-xl flex flex-col justify-between gap-md border-t-[3px] transition-all duration-200 ${s.borderCls} ${
                  s.featured ? "ring-2 ring-[color:var(--primary)]" : ""
                }`}
              >
                <div className="flex flex-col gap-md">
                  {isExpanded && (
                    <div className="w-full h-36 rounded-sm overflow-hidden border cm-border cm-surface-2">
                      <img src={s.image} alt={s.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-sm">
                    <div className="w-10 h-10 rounded-sm cm-surface-2 border cm-border flex items-center justify-center">
                      <span
                        className="material-symbols-outlined text-headline-md"
                        style={{ color: `var(${s.varName})` }}
                        aria-hidden="true"
                      >
                        {s.icon}
                      </span>
                    </div>
                    {s.featured && (
                      <span className="cm-pill cm-primary-soft cm-on-primary-soft font-label text-label-sm">
                        Popular
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="font-label text-label-sm uppercase tracking-wider cm-muted">
                      {s.tagline}
                    </p>
                    <h3 className="font-headline text-headline-lg font-bold cm-text mt-xs">
                      {s.name}
                    </h3>
                  </div>

                  <p className="font-body text-body-md cm-muted">{s.blurb}</p>

                  {isExpanded && (
                    <ul className="font-body text-body-md cm-text flex flex-col gap-sm pt-lg border-t cm-border">
                      {s.items.map((item) => (
                        <li key={item} className="flex items-start gap-sm">
                          <span
                            className="material-symbols-outlined text-headline-md cm-success-ink shrink-0"
                            aria-hidden="true"
                          >
                            check_circle
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-col gap-sm mt-md">
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedStages((prev) => ({ ...prev, [s.name]: !prev[s.name] }))
                    }
                    className="cm-btn cm-btn-ghost !min-h-[36px] !py-xs !px-sm font-label text-label-sm self-start"
                  >
                    {isPinned ? "Fewer details" : "More details"}
                  </button>
                  <Link
                    to={user ? "/app/dashboard" : "/login"}
                    className={`w-full ${
                      s.featured ? "cm-btn cm-btn-primary" : "cm-btn cm-btn-secondary"
                    }`}
                  >
                    Start as {s.name}
                  </Link>
                </div>
              </li>
              );
            })}
          </ul>
        </section>

        {/* 4. Seven Spaces. Everything you need. */}
        <section id="how" className="cm-surface-2 border-y cm-border">
          <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
            <div className="max-w-[60ch] flex flex-col gap-md mb-3xl">
              <h2 className="font-headline text-headline-lg md:text-display-lg-mobile cm-text">
                Seven spaces. Everything you need.
              </h2>
              <p className="font-body text-body-lg cm-muted">
                No cluttered menus or hidden tabs. Everything you do lives in seven focused spaces,
                working together from learning to career execution.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-xl">
              {[
                {
                  icon: "dynamic_feed",
                  title: "Feed",
                  desc: "Personalized updates, daily momentum, and curated signals tailored to your life stage and interests.",
                },
                {
                  icon: "school",
                  title: "Learn",
                  desc: "AI-generated syllabus study plans, concept roadmaps, and adaptive quizzes with equal-length options and clear explanations.",
                },
                {
                  icon: "flag",
                  title: "Goals",
                  desc: "Choose your feasible route, validate each step with AI, and track AI-monitored progress with relevant opportunity recommendations.",
                },
                {
                  icon: "work",
                  title: "Opportunities",
                  desc: "Scholarships, internships, jobs, hackathons, and financial/investment opportunities — every listing explains why it matched you.",
                },
                {
                  icon: "group",
                  title: "Network",
                  desc: "Discover peers across Science, Commerce, Arts, and Law who share your interests, skills, and goals.",
                },
                {
                  icon: "public",
                  title: "World",
                  desc: "Live events, competitions, and workshops across every field — with closed events automatically filtered out.",
                },
                {
                  icon: "person",
                  title: "Profile",
                  desc: "Showcase your skills, streaks, and participated events — including division-level competition rankings.",
                },
              ].map((card) => (
                <article key={card.title} className="cm-card p-2xl flex items-start gap-lg">
                  <span
                    className="w-12 h-12 rounded-sm cm-primary-soft cm-on-primary-soft flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-headline-md">{card.icon}</span>
                  </span>
                  <div className="flex flex-col gap-sm">
                    <h3 className="font-headline text-headline-md cm-text">{card.title}</h3>
                    <p className="font-body text-body-lg cm-muted">{card.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. 4-Column Values Strip */}
        <section className="cm-surface border-y cm-border">
          <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl">
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2xl">
              {[
                {
                  icon: "lock",
                  title: "Your data stays yours",
                  desc: "We never sell your profile or show it to other members.",
                },
                {
                  icon: "cloud_off",
                  title: "Works offline",
                  desc: "Keep studying and checking goals even on slow networks.",
                },
                {
                  icon: "translate",
                  title: "In your language",
                  desc: "English and Hindi first, with more Indian languages next.",
                },
                {
                  icon: "chat_bubble_outline",
                  title: "Plain words only",
                  desc: "No confusing jargon. Clear steps anyone can follow.",
                },
              ].map((val) => (
                <li key={val.title} className="flex items-start gap-md">
                  <span className="material-symbols-outlined text-headline-lg cm-ink shrink-0" aria-hidden="true">
                    {val.icon}
                  </span>
                  <div>
                    <h3 className="font-headline text-headline-sm cm-text mb-xs">{val.title}</h3>
                    <p className="font-body text-body-md cm-muted">{val.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 7. Centered Final CTA Card */}
        <section className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
          <div className="cm-card cm-shadow-1 p-3xl md:p-5xl flex flex-col items-center text-center gap-xl max-w-[720px] mx-auto">
            <h2 className="font-headline text-headline-lg md:text-display-lg-mobile cm-text">
              Start where you are today.
            </h2>
            <p className="font-body text-body-lg cm-muted max-w-[48ch]">
              Pick your current stage in under a minute. You can switch stages any time —
              everything you do is kept safely in your account.
            </p>
            <Magnetic className="inline-flex w-full sm:w-auto">
              <Link to={user ? "/app/dashboard" : "/login"} className="group cm-btn cm-btn-primary w-full sm:w-auto">
                <span>{user ? "Go to your dashboard" : "Continue with Google"}</span>
                <span
                  className="material-symbols-outlined text-headline-md transition-transform duration-150 group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </Link>
            </Magnetic>
            <p className="font-body text-body-md cm-muted">Free to start. No card needed.</p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="cm-surface-2 border-t cm-border">
        <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-3xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-lg">
            <div className="flex items-center gap-md">
              <span className="inline-flex items-center gap-0">
                <img src="/plain logo no bg.png" alt="" className="h-9 w-auto object-contain" />
                <img src="/plain text no bg.png" alt="CareerMitra" className="h-24 -ml-11 w-auto object-contain" />
              </span>
              <span className="font-body text-body-md cm-muted">Made for India.</span>
            </div>
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-xl">
                <li>
                  <Link to={user ? "/app/dashboard" : "/login"} className="cm-nav-link font-label text-label-md cm-muted hover:[color:var(--text)]">
                    {user ? "Dashboard" : "Sign in"}
                  </Link>
                </li>
                <li>
                  <Link to={user ? "/app/profile" : "/login"} className="cm-nav-link font-label text-label-md cm-muted hover:[color:var(--text)]">
                    Support
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
