import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { BUILT, NAV_META, getStage } from "../lib/stages";
import { useAuth } from "../context/AuthContext";
import { EASE_OUT, SPRING_DEFAULT, SPRING_SNAPPY } from "../lib/motion";
import Avatar from "./Avatar";

export default function AppShell({ active, headerTitle, headerSubtitle, headerRight, children }) {
  const { profile, theme, setTheme, showToast } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [longPressHint, setLongPressHint] = useState(null);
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

  useEffect(() => {
    let timer;
    let pressedButton;

    const clearHint = () => {
      window.clearTimeout(timer);
      timer = undefined;
      pressedButton = undefined;
      setLongPressHint(null);
    };

    const getButtonLabel = (button) => {
      const ariaLabel = button.getAttribute("aria-label");
      if (ariaLabel) return ariaLabel;
      const text = Array.from(button.childNodes)
        .map((node) => (node.nodeType === Node.TEXT_NODE ? node.textContent : node.textContent))
        .join(" ")
        .replace(/\b(menu|close|dark_mode|light_mode|arrow_forward|download|add|edit|delete)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim();
      return text || button.title || "Action";
    };

    const handlePointerDown = (event) => {
      if (window.matchMedia("(min-width: 768px)").matches) return;
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      clearHint();
      pressedButton = button;
      timer = window.setTimeout(() => {
        if (!pressedButton) return;
        const rect = pressedButton.getBoundingClientRect();
        setLongPressHint({
          text: getButtonLabel(pressedButton),
          top: Math.min(window.innerHeight - 56, rect.bottom + 8),
          left: Math.max(8, Math.min(window.innerWidth - 208, rect.left + rect.width / 2 - 104)),
        });
      }, 550);
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("pointerup", clearHint, true);
    document.addEventListener("pointercancel", clearHint, true);
    document.addEventListener("pointerleave", clearHint, true);
    return () => {
      clearHint();
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("pointerup", clearHint, true);
      document.removeEventListener("pointercancel", clearHint, true);
      document.removeEventListener("pointerleave", clearHint, true);
    };
  }, []);

  return (
    <div
      className="cm-app-shell min-h-screen flex cm-bg"
    >
      {/* Left Navigation Rail (Desktop) */}
      <aside
        aria-label="Navigation"
        className="cm-sidebar hidden lg:flex cm-surface border-r cm-border flex-col sticky top-0 h-screen overflow-y-auto"
      >
        <div className="cm-sidebar-top flex w-full flex-col gap-2xl">
          <Link to="/" className="cm-logo-link flex w-full items-center px-sm">
            <span className="inline-flex items-center gap-2">
              <img src="/plain logo no bg.png" alt="" className="h-9 w-auto object-contain" />
              <img src="/plain text no bg.png" alt="CareerMitra" className="h-16 -ml-3 w-auto object-contain" />
            </span>
          </Link>

          <nav aria-label="Primary" className="w-full">
            <ul className="relative isolate flex w-full flex-col gap-xs">
              {items.map((item) => {
                const isCurrent = item.key === active;
                if (item.built) {
                  return (
                    <li key={item.key} className="relative z-0 w-full">
                      <Link
                        to={item.href}
                        aria-current={isCurrent ? "page" : undefined}
                        className={`cm-nav-item cm-nav-motion group relative z-10 w-full transition-transform duration-150 ${
                          isCurrent ? "font-semibold" : ""
                        }`}
                      >
                        {isCurrent && (
                          <motion.span
                            layoutId="sidebar-active-pill"
                            transition={SPRING_DEFAULT}
                            className="absolute inset-0 rounded-sm cm-primary-soft -z-10"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className="material-symbols-outlined text-headline-md transition-transform duration-150 group-hover:scale-110"
                          data-fill={isCurrent ? "1" : undefined}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                        <span className="font-label text-label-lg transition-transform duration-150 group-hover:translate-x-0.5">
                          {item.label}
                        </span>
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
          className={`cm-profile-card w-full p-sm rounded-md border cm-border cm-surface flex items-center gap-md ${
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
            <div className="flex items-center gap-sm min-w-0">
              <button
                type="button"
                aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen((open) => !open)}
                className="cm-mobile-menu cm-theme-toggle cm-surface border cm-border cm-text lg:hidden"
              >
                <span className={`cm-menu-icon material-symbols-outlined ${mobileNavOpen ? "is-open" : ""}`} aria-hidden="true">
                  {mobileNavOpen ? "close" : "menu"}
                </span>
              </button>
              <div className="min-w-0">
              <h1 className="font-headline text-headline-md md:text-headline-lg font-bold cm-text truncate">
                {headerTitle}
              </h1>
              {headerSubtitle && (
                <p className="font-body text-body-md cm-muted truncate">{headerSubtitle}</p>
              )}
              </div>
            </div>
            <div className="flex items-center gap-sm shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="cm-theme-toggle cm-surface border cm-border cm-text hover:[background-color:var(--surface-2)] overflow-hidden"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                    transition={SPRING_SNAPPY}
                    className="material-symbols-outlined text-headline-md"
                    aria-hidden="true"
                  >
                    {theme === "dark" ? "light_mode" : "dark_mode"}
                  </motion.span>
                </AnimatePresence>
                <span className="sr-only">{theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}</span>
              </motion.button>
              {headerRight && (
                <>
                  <div className="cm-desktop-header-actions hidden lg:flex items-center gap-sm">
                    {headerRight}
                  </div>
                  <div className="cm-mobile-more-wrap lg:hidden">
                    <button
                      type="button"
                      aria-label={moreOpen ? "Close more actions" : "Show more actions"}
                      aria-expanded={moreOpen}
                      onClick={() => setMoreOpen((open) => !open)}
                      className="cm-mobile-more-toggle cm-btn cm-btn-secondary !min-h-[44px] !px-md !py-sm"
                    >
                      <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                        {moreOpen ? "close" : "more_horiz"}
                      </span>
                      <span className="font-label text-label-md">More</span>
                    </button>
                    {moreOpen && <div className="cm-mobile-more-menu">{headerRight}</div>}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main id="main" className="flex-1 w-full">
          <div className="max-w-[1200px] mx-auto px-lg md:px-3xl py-2xl pb-2xl lg:pb-3xl flex flex-col gap-2xl">
            {children}
          </div>
        </main>
      </div>

      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="cm-mobile-drawer-backdrop lg:hidden fixed inset-0 z-40"
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="cm-mobile-drawer lg:hidden fixed left-0 top-0 bottom-0 z-50 w-[min(82vw,320px)] cm-surface border-r cm-border overflow-y-auto"
            >
              <div className="flex items-center justify-between p-lg border-b cm-border">
                <Link to="/" className="cm-logo-link flex items-center" onClick={() => setMobileNavOpen(false)}>
                  <span className="inline-flex items-center gap-2">
              <img src="/plain logo no bg.png" alt="" className="h-9 w-auto object-contain" />
              <img src="/plain text no bg.png" alt="CareerMitra" className="h-16 -ml-3 w-auto object-contain" />
            </span>
                </Link>
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileNavOpen(false)}
                  className="cm-mobile-menu cm-theme-toggle cm-surface border cm-border cm-text"
                >
                  <span className="cm-menu-icon material-symbols-outlined is-open" aria-hidden="true">close</span>
                </button>
              </div>
              <nav aria-label="Primary" className="p-lg">
                <ul className="flex flex-col gap-xs">
                  {items.map((item) => {
                    const isCurrent = item.key === active;
                    const cls = `cm-nav-item group w-full ${isCurrent ? "cm-primary-soft font-semibold" : ""}`;
                    return (
                      <li key={item.key}>
                        {item.built ? (
                          <Link to={item.href} aria-current={isCurrent ? "page" : undefined} className={cls} onClick={() => setMobileNavOpen(false)}>
                            <span className="material-symbols-outlined text-headline-md transition-transform duration-150 group-hover:scale-110" data-fill={isCurrent ? "1" : undefined} aria-hidden="true">{item.icon}</span>
                            <span className="font-label text-label-lg transition-transform duration-150 group-hover:translate-x-0.5">{item.label}</span>
                          </Link>
                        ) : (
                          <button type="button" onClick={() => showToast(`${item.label} is coming in the next build.`)} className={`${cls} text-left opacity-60`}>
                            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">{item.icon}</span>
                            <span className="font-label text-label-lg">{item.label}</span>
                            <span className="ml-auto font-label text-label-sm cm-muted">Soon</span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {longPressHint && (
        <div className="cm-long-press-hint" style={{ top: longPressHint.top, left: longPressHint.left }} role="status">
          {longPressHint.text}
        </div>
      )}
    </div>
  );
}
