import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { allowRateLimitedAction } from "../lib/rateLimit";

function friendlyError(err) {
  const code = err?.code || "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Sign-in was closed before it finished. Try again when you are ready.";
  }
  if (code === "auth/network-request-failed") {
    return "We could not reach Google. Check your connection and try again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This web address is not allowed to sign in yet. Add it to the authorised domains in your Firebase project.";
  }
  if (code === "auth/operation-not-allowed") {
    return "This sign-in method is switched off in Firebase. Turn it on under Authentication → Sign-in method.";
  }
  if (code === "auth/email-already-in-use") {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Incorrect email or password. Please check and try again.";
  }
  if (code === "auth/weak-password") {
    return "Password should be at least 6 characters.";
  }
  if (code === "auth/invalid-email") {
    return "Please enter a valid email address.";
  }
  return err?.message || "Something went wrong while signing in. Please try again.";
}

export default function LoginPage() {
  const { user, needsOnboarding, theme, setTheme, signIn, signUpEmail, signInEmail } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      navigate(needsOnboarding ? "/onboarding" : "/app/dashboard", { replace: true });
    }
  }, [user, needsOnboarding, navigate]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("login-welcome")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [mode]);

  const handleGoogleSignIn = async () => {
    setError("");
    if (!allowRateLimitedAction("login", 5, 5 * 60_000)) {
      setError("Too many sign-in attempts. Please wait a few minutes and try again.");
      return;
    }
    setBusy(true);
    try {
      await signIn();
    } catch (err) {
      setBusy(false);
      setError(friendlyError(err));
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!allowRateLimitedAction("login", 5, 5 * 60_000)) {
      setError("Too many sign-in attempts. Please wait a few minutes and try again.");
      return;
    }
    if (mode === "signup" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        await signUpEmail(email.trim(), password, name.trim());
      } else {
        await signInEmail(email.trim(), password);
      }
    } catch (err) {
      setBusy(false);
      setError(friendlyError(err));
    }
  };

  return (
    <div className="cm-bg cm-text font-body antialiased min-h-screen flex flex-col">
      {/* Minimal Top Header */}
      <header className="sticky top-0 z-40 w-full h-16 cm-surface border-b cm-border">
        <div className="max-w-[1200px] mx-auto h-full px-lg md:px-2xl flex items-center justify-between">
          <Link to="/" className="cm-logo-link flex items-center">
            <span className="inline-flex items-center gap-0">
              <img src="/plain logo no bg.png" alt="" className="h-10 w-auto object-contain" />
              <img src="/plain text no bg.png" alt="CareerMitra" className="h-24 -ml-11 w-auto object-contain" />
            </span>
          </Link>
          <div className="flex items-center gap-sm">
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
            <Link
              to="/"
              className="inline-flex items-center gap-xs min-h-[48px] px-md rounded-sm font-label text-label-md cm-muted hover:[color:var(--text)] hover:[background-color:var(--surface-2)] transition-colors"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back home</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Centered Calm Sign-In Area */}
      <main id="main" className="flex-1 flex flex-col items-center justify-center px-lg py-4xl">
        <div className="w-full max-w-[440px] flex flex-col items-center">
          <div className="text-center mb-2xl flex flex-col gap-sm">
            <h1 id="login-welcome" className="cm-login-welcome font-headline text-headline-lg md:text-display-lg-mobile font-bold cm-text tracking-tight">
              Welcome to CareerMitra
            </h1>
            <p className="font-body text-body-lg cm-muted">
              {mode === "signup"
                ? "Start your journey in under a minute."
                : "Sign in to pick up where you left off."}
            </p>
          </div>

          <div className="w-full cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
            {/* Mode Switcher */}
            <div role="tablist" aria-label="Account mode" className="relative grid grid-cols-2 p-xs rounded-full cm-surface-2 border cm-border overflow-hidden">
              <span
                aria-hidden="true"
                className={`cm-liquid-thumb ${mode === "signup" ? "cm-liquid-thumb-right" : ""}`}
              />
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => {
                  setMode("signin");
                  setError("");
                }}
                className="relative z-10 min-h-[40px] rounded-full font-label text-label-md cm-text"
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className="relative z-10 min-h-[40px] rounded-full font-label text-label-md cm-text"
              >
                Create account
              </button>
            </div>

            {/* Google OAuth Button */}
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="cm-google-signin cm-btn cm-btn-secondary w-full justify-center gap-md hover:[background-color:var(--surface-2)]"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span className="font-label text-label-lg">
                {busy ? "Please wait…" : "Continue with Google"}
              </span>
            </button>

            <div className="flex items-center gap-md" aria-hidden="true">
              <span className="flex-1 h-px" style={{ backgroundColor: "var(--border)" }} />
              <span className="font-label text-label-sm cm-muted">or</span>
              <span className="flex-1 h-px" style={{ backgroundColor: "var(--border)" }} />
            </div>

            {/* Email + Password Form */}
            <form onSubmit={handleEmailSubmit} className="flex flex-col gap-md" noValidate>
              {mode === "signup" && (
                <div>
                  <label className="cm-label" htmlFor="login-name">
                    Your name
                  </label>
                  <input
                    id="login-name"
                    type="text"
                    className="cm-input"
                    placeholder="e.g. John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label className="cm-label" htmlFor="login-email">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  className="cm-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="cm-label" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className="cm-input"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" disabled={busy} className="cm-btn cm-btn-primary w-full mt-xs">
                {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
              </button>
            </form>

            {error && (
              <p role="alert" className="font-body text-body-md cm-danger-ink text-center">
                {error}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
