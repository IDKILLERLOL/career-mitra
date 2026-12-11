import { Link } from "react-router-dom";
import { BUILT, NAV_META, getStage } from "../lib/stages";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";

export default function AppShell({ active, headerTitle, headerSubtitle, headerRight, children }) {
  const { profile, theme, setTheme, showToast } = useAuth();
  const stage = getStage(profile?.stage);

  const items = stage.nav.map((key) => {
    const meta = NAV_META[key];
    return {
      key,
      label: meta.label,
      icon: meta.icon,
      href: meta.href,
      built: BUILT.includes(key),
    };
  });

  return (
    <div className="min-h-screen flex cm-bg">
      <a className="cm-skip" href="#main">
        Skip to content
      </a>

      {/* Left Navigation Rail (Desktop) */}
      <aside
        aria-label="Navigation"
        className="hidden lg:flex w-60 shrink-0 cm-surface border-r cm-border flex-col justify-between p-lg sticky top-0 h-screen overflow-y-auto"
      >
        <div className="flex flex-col gap-2xl">
          <Link to="/" className="flex items-center gap-sm px-sm">
            <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
              explore
            </span>
            <span className="font-headline text-headline-md font-bold cm-text">CareerMitra</span>
          </Link>

          <nav aria-label="Primary">
            <ul className="flex flex-col gap-xs">
              {items.map((item) => {
                const isCurrent = item.key === active;
                if (item.built) {
                  return (
                    <li key={item.key}>
                      <Link
                        to={item.href}
                        aria-current={isCurrent ? "page" : undefined}
                        className="cm-nav-item"
                      >
                        <span
                          className="material-symbols-outlined text-headline-md"
                          data-fill={isCurrent ? "1" : undefined}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                        <span className="font-label text-label-lg">{item.label}</span>
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => showToast(`${item.label} is coming in the next build.`)}
                      className="cm-nav-item w-full text-left opacity-60"
                    >
                      <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="font-label text-label-lg">{item.label}</span>
                      <span className="ml-auto font-label text-label-sm cm-muted">Soon</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <Link
          to="/app/profile"
          aria-current={active === "profile" ? "page" : undefined}
          className={`min-h-5xl p-sm rounded-md border cm-border cm-surface hover:border-[color:var(--primary)] flex items-center gap-md ${
            active === "profile" ? "cm-primary-soft" : ""
          }`}
        >
          <Avatar profile={profile} sizeClass="w-10 h-10" />
          <div className="min-w-0">
            <p className="font-label text-label-md cm-text truncate">
              {profile?.displayName || "Your profile"}
            </p>
            <p className="font-label text-label-sm cm-muted cm-num">
              {(profile?.xp || 0).toLocaleString("en-IN")} XP
            </p>
          </div>
        </Link>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="cm-surface border-b cm-border px-lg md:px-3xl py-lg sticky top-0 z-30">
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-lg">
            <div className="min-w-0">
              <h1 className="font-headline text-headline-md md:text-headline-lg font-bold cm-text truncate">
                {headerTitle}
              </h1>
              {headerSubtitle && (
                <p className="font-body text-body-md cm-muted truncate">{headerSubtitle}</p>
              )}
            </div>
            <div className="flex items-center gap-sm shrink-0">
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="inline-flex items-center justify-center min-h-5xl min-w-5xl rounded-full cm-surface border cm-border cm-text hover:[background-color:var(--surface-2)]"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  {theme === "dark" ? "light_mode" : "dark_mode"}
                </span>
              </button>
              {headerRight}
            </div>
          </div>
        </header>

        <main id="main" className="flex-1 w-full">
          <div className="max-w-[1200px] mx-auto px-lg md:px-3xl py-2xl pb-28 lg:pb-3xl flex flex-col gap-2xl">
            {children}
          </div>
        </main>
      </div>

      {/* Bottom Tab Bar (Mobile) */}
      <nav
        aria-label="Primary"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 cm-surface border-t cm-border cm-safe-bottom"
      >
        <ul className="flex items-stretch w-full">
          {items.map((item) => {
            const isCurrent = item.key === active;
            const tone = isCurrent ? "cm-ink" : "cm-muted";
            const cls = `flex flex-col items-center justify-center gap-xs min-h-[56px] px-xs rounded-sm w-full ${
              isCurrent ? "cm-primary-soft " : ""
            }${tone}`;

            return (
              <li key={item.key} className="flex-1 min-w-0">
                {item.built ? (
                  <Link
                    to={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cls}
                  >
                    <span
                      className="material-symbols-outlined text-headline-md"
                      data-fill={isCurrent ? "1" : undefined}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="font-label text-label-sm truncate">{item.label}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => showToast(`${item.label} is coming in the next build.`)}
                    className={cls}
                  >
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="font-label text-label-sm truncate">{item.label}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
