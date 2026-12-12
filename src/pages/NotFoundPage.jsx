import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function NotFoundPage() {
  const { user, theme, setTheme } = useAuth();
  const location = useLocation();
  const requested = `${location.pathname}${location.search}`;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Page not found — CareerMitra";
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <div className="cm-bg cm-text font-body antialiased min-h-screen flex flex-col">
      <header className="cm-surface border-b cm-border">
        <div className="max-w-[1200px] mx-auto px-lg md:px-2xl h-16 flex items-center justify-between gap-lg">
          <Link to="/" className="cm-logo-link flex items-center shrink-0" aria-label="CareerMitra home">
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
            <Link to="/" className="cm-outline-hover cm-btn cm-btn-ghost hidden sm:inline-flex">
              Home
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1 flex items-center">
        <div className="w-full max-w-[1200px] mx-auto px-lg md:px-2xl py-4xl md:py-6xl">
          <div className="mx-auto flex max-w-[640px] flex-col items-center gap-xl text-center">
            <span
              className="flex h-24 w-24 items-center justify-center rounded-full cm-primary-soft border cm-border"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined cm-ink" style={{ fontSize: "44px" }}>
                link_off
              </span>
            </span>

            <h1 className="font-headline font-extrabold cm-text tracking-tight text-[36px] leading-[40px] md:text-[48px] md:leading-[52px]">
              This page doesn&rsquo;t exist.
            </h1>

            <p className="font-body text-body-lg cm-muted max-w-[48ch]">
              The link may be broken, or the page was moved. No dead ends here — head home
              or sign in, and we&rsquo;ll point you in the right direction.
            </p>

            <p className="max-w-full break-all font-mono text-label-sm cm-muted">
              requested: {requested}
            </p>

            <div className="flex w-full flex-col items-stretch justify-center gap-md sm:w-auto sm:flex-row sm:items-center">
              <Link to="/" className="cm-btn cm-btn-primary">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back to home</span>
              </Link>
              <Link
                to={user ? "/app/dashboard" : "/login"}
                className="cm-outline-hover cm-btn cm-btn-secondary"
              >
                <span>{user ? "Open your dashboard" : "Sign in"}</span>
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t cm-border">
        <div className="max-w-[1200px] mx-auto px-lg md:px-2xl py-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-sm">
          <p className="font-body text-label-sm cm-muted">
            CareerMitra — one companion that grows with you.
          </p>
          <p className="font-body text-label-sm cm-muted">
            &copy; {new Date().getFullYear()} CareerMitra
          </p>
        </div>
      </footer>
    </div>
  );
}
