import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { user } = useAuth();

  const scrollTo = (id) => (e) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="cm-bg cm-text font-body antialiased min-h-screen flex flex-col">
      <a className="cm-skip" href="#main">
        Skip to content
      </a>

      {/* 1. Sticky Top Header */}
      <header className="sticky top-0 z-40 w-full cm-surface border-b cm-border">
        <div className="max-w-[1200px] mx-auto px-lg md:px-2xl h-16 flex items-center justify-between gap-lg">
          <Link to="/" className="flex items-center gap-sm shrink-0">
            <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
              explore
            </span>
            <span className="font-headline text-headline-md font-bold cm-text tracking-tight">
              CareerMitra
            </span>
          </Link>

          <nav aria-label="Main" className="hidden md:flex items-center gap-3xl">
            <a
              href="#stages"
              onClick={scrollTo("stages")}
              className="font-label text-label-lg font-medium cm-muted hover:[color:var(--primary)] py-sm transition-colors"
            >
              Life stages
            </a>
            <a
              href="#how"
              onClick={scrollTo("how")}
              className="font-label text-label-lg font-medium cm-muted hover:[color:var(--primary)] py-sm transition-colors"
            >
              How it works
            </a>
            <a
              href="#trust"
              onClick={scrollTo("trust")}
              className="font-label text-label-lg font-medium cm-muted hover:[color:var(--primary)] py-sm transition-colors"
            >
              Sources
            </a>
          </nav>

          <div className="flex items-center gap-md shrink-0">
            <Link
              to={user ? "/app/profile" : "/login"}
              className="hidden sm:inline-flex cm-btn cm-btn-ghost"
            >
              {user ? "Profile" : "Sign in"}
            </Link>
            <Link to={user ? "/app/dashboard" : "/login"} className="cm-btn cm-btn-primary">
              {user ? "Open app" : "Get started"}
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* 2. Hero Section */}
        <section className="cm-surface border-b cm-border">
          <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
            <div className="max-w-[68ch] flex flex-col gap-xl">
              <span className="cm-pill self-start">
                <span className="cm-dot cm-stage-student" aria-hidden="true" />
                <span className="font-label text-label-md font-semibold cm-text">
                  Built for every stage of life
                </span>
              </span>

              <h1 className="font-headline text-display-lg-mobile md:text-[44px] md:leading-[50px] font-extrabold cm-text tracking-tight">
                One companion that grows with you.
              </h1>

              <p className="font-body text-body-lg cm-muted max-w-[54ch]">
                From picking your first stream in school to planning your career and money,
                CareerMitra gives you clear steps, honest facts, and zero noise — and changes
                what it offers as you grow.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-md pt-xs">
                <Link to={user ? "/app/dashboard" : "/login"} className="cm-btn cm-btn-primary">
                  <span>{user ? "Open your dashboard" : "Get started free"}</span>
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
                <a href="#how" onClick={scrollTo("how")} className="cm-btn cm-btn-secondary">
                  See how it works
                </a>
              </div>

              <p className="font-body text-body-md cm-muted flex items-center gap-sm">
                <span className="material-symbols-outlined text-headline-md cm-success-ink" aria-hidden="true">
                  verified_user
                </span>
                <span>Sign in with Google. No card, no ads, nothing to install.</span>
              </p>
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

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
            {[
              {
                name: "Child",
                icon: "child_care",
                varName: "--stage-child",
                borderCls: "cm-stage-border-child",
                blurb: "Build curiosity through simple daily habits and fun discovery.",
                items: ["Safe, ad-free learning space", "Simple daily goals"],
              },
              {
                name: "Student",
                icon: "school",
                varName: "--stage-student",
                borderCls: "cm-stage-border-student",
                blurb: "Stay on top of board exams, entrance tests, and stream choices.",
                items: ["Syllabus & quiz streaks", "Scholarships & roadmaps"],
              },
              {
                name: "Young Pro",
                icon: "work",
                varName: "--stage-young-pro",
                borderCls: "cm-stage-border-young-pro",
                blurb: "Land your first job, grow your skills, and manage your first salary.",
                items: ["Mentors & job matching", "Simple ₹ budgeting"],
              },
              {
                name: "Adult",
                icon: "account_balance",
                varName: "--stage-adult",
                borderCls: "cm-stage-border-adult",
                blurb: "Plan career pivots, family goals, and long-term financial security.",
                items: ["Calm net worth tracking", "Better financial products"],
              },
            ].map((s) => (
              <li
                key={s.name}
                className={`cm-card p-2xl flex flex-col justify-between gap-lg border-t-[3px] ${s.borderCls}`}
              >
                <div>
                  <div className="w-10 h-10 rounded-sm cm-surface-2 border cm-border flex items-center justify-center mb-lg">
                    <span
                      className="material-symbols-outlined text-headline-md"
                      style={{ color: `var(${s.varName})` }}
                      aria-hidden="true"
                    >
                      {s.icon}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-md cm-text mb-sm">{s.name}</h3>
                  <p className="font-body text-body-md cm-muted">{s.blurb}</p>
                </div>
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
              </li>
            ))}
          </ul>
        </section>

        {/* 4. Four Places. That is the whole app. */}
        <section id="how" className="cm-surface-2 border-y cm-border">
          <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
            <div className="max-w-[60ch] flex flex-col gap-md mb-3xl">
              <h2 className="font-headline text-headline-lg md:text-display-lg-mobile cm-text">
                Four places. That is the whole app.
              </h2>
              <p className="font-body text-body-lg cm-muted">
                No cluttered menus or hidden tabs. Everything you do lives in four simple rooms, and
                the ones you do not need yet stay out of your way.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
              {[
                {
                  icon: "school",
                  title: "Learn",
                  desc: "Short daily lessons, syllabus study plans, and quizzes on what you are about to forget. Every answer shows where it came from.",
                },
                {
                  icon: "flag",
                  title: "Goals",
                  desc: "Break big milestones like NEET 2027 or a job switch into small, calm weekly steps and check in without nagging.",
                },
                {
                  icon: "public",
                  title: "World",
                  desc: "Scholarships, internships, courses, and people who can open doors — every listing explains clearly why it matched you.",
                },
                {
                  icon: "payments",
                  title: "Money",
                  desc: "Track expenses, bills, and monthly ₹ savings pace with clear numbers — without connecting your bank.",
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

        {/* 5. Answers you can check. */}
        <section id="trust" className="max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3xl items-start">
            <div className="lg:col-span-5 flex flex-col gap-md">
              <h2 className="font-headline text-headline-lg md:text-display-lg-mobile cm-text">
                Answers you can check.
              </h2>
              <p className="font-body text-body-lg cm-muted">
                We never guess when it comes to your future. Every exam date, salary range, and
                rule shows where it came from, ranked by how reliable it is.
              </p>
              <p className="font-body text-body-lg cm-muted">
                If CareerMitra cannot find a trustworthy source, it tells you plainly instead of
                making something up.
              </p>
            </div>

            <ul className="lg:col-span-7 flex flex-col gap-lg">
              <li className="cm-card p-xl flex items-start gap-lg">
                <span className="material-symbols-outlined text-headline-lg cm-success-ink shrink-0" aria-hidden="true">
                  verified
                </span>
                <div>
                  <h3 className="font-headline text-headline-sm cm-text mb-xs">Highest trust</h3>
                  <p className="font-body text-body-md cm-muted">
                    Official government portals, NCERT, NTA, RBI, and university notifications.
                  </p>
                </div>
              </li>
              <li className="cm-card p-xl flex items-start gap-lg">
                <span
                  className="material-symbols-outlined text-headline-lg shrink-0"
                  style={{ color: "var(--stage-student)" }}
                  aria-hidden="true"
                >
                  fact_check
                </span>
                <div>
                  <h3 className="font-headline text-headline-sm cm-text mb-xs">Well established</h3>
                  <p className="font-body text-body-md cm-muted">
                    Peer-reviewed research, encyclopaedias, and major newsrooms with a correction
                    policy.
                  </p>
                </div>
              </li>
              <li className="cm-card p-xl flex items-start gap-lg">
                <span className="material-symbols-outlined text-headline-lg cm-accent-ink shrink-0" aria-hidden="true">
                  info
                </span>
                <div>
                  <h3 className="font-headline text-headline-sm cm-text mb-xs">
                    Useful, but check it
                  </h3>
                  <p className="font-body text-body-md cm-muted">
                    Community experiences and specialist write-ups, clearly labelled so you know it is
                    personal advice.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* 6. 4-Column Values Strip */}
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
            <Link to={user ? "/app/dashboard" : "/login"} className="cm-btn cm-btn-primary w-full sm:w-auto">
              <span>{user ? "Go to your dashboard" : "Continue with Google"}</span>
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
            <p className="font-body text-body-md cm-muted">Free to start. No card needed.</p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="cm-surface-2 border-t cm-border">
        <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-3xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-lg">
            <div className="flex items-center gap-md">
              <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
                explore
              </span>
              <span className="font-headline text-headline-md font-bold cm-text">CareerMitra</span>
              <span className="font-body text-body-md cm-muted">Made for India.</span>
            </div>
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-xl">
                <li>
                  <a href="#stages" onClick={scrollTo("stages")} className="font-label text-label-md cm-muted hover:[color:var(--text)]">
                    Life stages
                  </a>
                </li>
                <li>
                  <a href="#how" onClick={scrollTo("how")} className="font-label text-label-md cm-muted hover:[color:var(--text)]">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#trust" onClick={scrollTo("trust")} className="font-label text-label-md cm-muted hover:[color:var(--text)]">
                    Sources
                  </a>
                </li>
                <li>
                  <Link to={user ? "/app/dashboard" : "/login"} className="font-label text-label-md cm-muted hover:[color:var(--text)]">
                    {user ? "Dashboard" : "Sign in"}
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
