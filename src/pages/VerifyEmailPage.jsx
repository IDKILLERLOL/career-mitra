import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { sendVerificationEmail } from "../lib/firebase";

const RESEND_SECONDS = 60;

export default function VerifyEmailPage() {
  const { user, loading, needsOnboarding, theme, setTheme, signOut } = useAuth();
  const [cooldown, setCooldown] = useState(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Verify your email — CareerMitra";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  if (loading) {
    return (
      <div className="min-h-screen cm-bg cm-text flex items-center justify-center">
        <p className="font-body text-body-lg cm-muted">Loading…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const isPasswordUser = user.providerData?.some((provider) => provider.providerId === "password");
  if (!isPasswordUser || user.emailVerified) {
    return <Navigate to={needsOnboarding ? "/onboarding" : "/app/dashboard"} replace />;
  }

  const handleResend = async () => {
    setBusy(true);
    setStatus("");
    try {
      await sendVerificationEmail();
      setCooldown(RESEND_SECONDS);
      setStatus("Verification email sent. Check your inbox and spam folder.");
    } catch {
      setStatus("Could not send the email. Wait a moment and try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleCheck = async () => {
    setBusy(true);
    setStatus("");
    try {
      await user.reload();
      setTick((value) => value + 1);
      if (!user.emailVerified) {
        setStatus("Not verified yet. Open the link in your inbox, then try again.");
      }
    } catch {
      setStatus("Could not check your status. Try again.");
    } finally {
      setBusy(false);
    }
  };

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
          <div className="mx-auto flex max-w-[560px] flex-col items-center gap-xl text-center">
            <span
              className="flex h-24 w-24 items-center justify-center rounded-full cm-primary-soft border cm-border"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined cm-ink" style={{ fontSize: "44px" }}>
                mark_email_unread
              </span>
            </span>

            <h1 className="font-headline font-extrabold cm-text tracking-tight text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">
              Verify your email.
            </h1>

            <p className="font-body text-body-lg cm-muted max-w-[44ch]">
              We sent a verification link to{" "}
              <span className="cm-text font-medium break-all">{user.email}</span>. Open it, then
              come back here.
            </p>

            {status && (
              <p role="status" aria-live="polite" className="font-body text-body-md cm-muted">
                {status}
              </p>
            )}

            <div className="flex w-full flex-col items-stretch justify-center gap-md sm:w-auto sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleCheck}
                disabled={busy}
                className="cm-btn cm-btn-primary"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  verified
                </span>
                <span>I&rsquo;ve verified</span>
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={busy || cooldown > 0}
                className="cm-outline-hover cm-btn cm-btn-secondary"
              >
                <span>
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="font-label text-label-md cm-muted underline underline-offset-4 hover:[color:var(--text)]"
            >
              Use a different account
            </button>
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
