import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "../context/AuthContext";
import { EASE_OUT, SPRING_DEFAULT, SPRING_SNAPPY } from "../lib/motion";
import Avatar from "./Avatar";

const ADMIN_NAV = [
  { key: "courses", label: "Courses", icon: "school", href: "/app/admin/courses" },
  { key: "opportunities", label: "Opportunities", icon: "event", href: "/app/admin/opportunities" },
  { key: "users", label: "Users", icon: "group", href: "/app/admin/users" },
  { key: "reports", label: "Reports", icon: "flag", href: "/app/admin/reports" },
  { key: "support", label: "Support", icon: "support_agent", href: "/app/admin/support" },
  { key: "roles", label: "Roles", icon: "shield_person", href: "/app/admin/roles", superOnly: true },
];

function AdminNav({ active, onNavigate, showRoles, layoutId }) {
  const items = ADMIN_NAV.filter((item) => !item.superOnly || showRoles);
  return (
    <nav aria-label="Admin sections" className="w-full">
      <ul className="relative isolate flex w-full flex-col gap-xs">
        {items.map((item) => {
          const isCurrent = item.key === active;
          return (
            <li key={item.key} className="relative z-0 w-full">
              <Link
                to={item.href}
                onClick={onNavigate}
                aria-current={isCurrent ? "page" : undefined}
                className={`cm-nav-item cm-nav-motion group relative z-10 w-full transition-transform duration-150 ${
                  isCurrent ? "font-semibold" : ""
                }`}
              >
                {isCurrent && (
                  <motion.span
                    layoutId={layoutId}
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
        })}
      </ul>
    </nav>
  );
}

export default function AdminShell({ active, title, subtitle, children }) {
  const { profile, isSuperAdmin, theme, setTheme, signOut } = useAuth();
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="cm-app-shell min-h-screen flex cm-bg">
      <aside
        aria-label="Admin navigation"
        className="cm-sidebar hidden lg:flex cm-surface border-r cm-border flex-col sticky top-0 h-screen overflow-y-auto"
      >
        <div className="cm-sidebar-top flex w-full flex-col gap-xl">
          <Link to="/app/admin/courses" className="cm-logo-link flex w-full items-center gap-sm px-sm">
            <span className="inline-flex items-center gap-2">
              <img src="/plain logo no bg.png" alt="" className="h-9 w-auto object-contain" />
              <img src="/plain text no bg.png" alt="CareerMitra" className="h-16 -ml-3 w-auto object-contain" />
            </span>
            <span className="font-label text-label-sm cm-muted uppercase tracking-wide">Admin</span>
          </Link>

          <div className="px-sm">
            <p className="font-headline text-headline-sm font-bold cm-text">Admin console</p>
            <p className="font-body text-label-sm cm-muted mt-xs">
              {isSuperAdmin ? "Super admin access" : "Moderator access"}
            </p>
          </div>

          <AdminNav active={active} showRoles={isSuperAdmin} layoutId="admin-sidebar-active-pill" />
        </div>

        <div className="flex w-full flex-col gap-sm">
          <Link
            to="/app/dashboard"
            className="cm-nav-item w-full"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-label-lg">Back to app</span>
          </Link>
          <Link
            to="/app/profile"
            className={`cm-profile-card w-full p-sm rounded-md border cm-border cm-surface flex items-center gap-md ${
              active === "profile" ? "cm-primary-soft" : ""
            }`}
          >
            <Avatar profile={profile} sizeClass="w-10 h-10" />
            <div className="min-w-0">
              <p className="font-label text-label-md cm-text truncate">
                {profile?.displayName || "Admin"}
              </p>
              <p className="font-label text-label-sm cm-muted cm-num">
                {(profile?.xp || 0).toLocaleString("en-IN")} XP
              </p>
            </div>
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="cm-surface border-b cm-border px-lg md:px-3xl py-lg sticky top-0 z-30">
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-lg">
            <div className="flex items-center gap-sm min-w-0">
              <button
                type="button"
                aria-label={navOpen ? "Close admin navigation" : "Open admin navigation"}
                aria-expanded={navOpen}
                onClick={() => setNavOpen((open) => !open)}
                className="cm-mobile-menu cm-theme-toggle cm-surface border cm-border cm-text lg:hidden"
              >
                <span className={`cm-menu-icon material-symbols-outlined ${navOpen ? "is-open" : ""}`} aria-hidden="true">
                  {navOpen ? "close" : "menu"}
                </span>
              </button>
              <div className="min-w-0">
                <h1 className="font-headline text-headline-md md:text-headline-lg font-bold cm-text truncate">
                  {title}
                </h1>
                {subtitle && <p className="font-body text-body-md cm-muted truncate">{subtitle}</p>}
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
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    {theme === "dark" ? "light_mode" : "dark_mode"}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="cm-btn cm-btn-danger !min-h-[40px] !py-xs !px-md hidden sm:inline-flex"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  logout
                </span>
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="flex-1 w-full">
          <div className="max-w-[1200px] mx-auto px-lg md:px-3xl py-2xl pb-3xl flex flex-col gap-2xl">
            {children}
          </div>
        </main>
      </div>

      <AnimatePresence>
        {navOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close admin navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="cm-mobile-drawer-backdrop lg:hidden fixed inset-0 z-40"
              onClick={() => setNavOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="cm-mobile-drawer lg:hidden fixed left-0 top-0 bottom-0 z-50 w-[min(82vw,320px)] cm-surface border-r cm-border overflow-y-auto"
            >
              <div className="flex items-center justify-between p-lg border-b cm-border">
                <Link to="/app/admin/courses" onClick={() => setNavOpen(false)} className="cm-logo-link flex items-center gap-sm">
                  <span className="inline-flex items-center gap-2">
              <img src="/plain logo no bg.png" alt="" className="h-9 w-auto object-contain" />
              <img src="/plain text no bg.png" alt="CareerMitra" className="h-16 -ml-3 w-auto object-contain" />
            </span>
                  <span className="font-label text-label-sm cm-muted uppercase tracking-wide">Admin</span>
                </Link>
                <button
                  type="button"
                  aria-label="Close admin navigation"
                  onClick={() => setNavOpen(false)}
                  className="cm-mobile-menu cm-theme-toggle cm-surface border cm-border cm-text"
                >
                  <span className="cm-menu-icon material-symbols-outlined is-open" aria-hidden="true">close</span>
                </button>
              </div>
              <div className="p-lg flex flex-col gap-lg">
                <AdminNav active={active} showRoles={isSuperAdmin} onNavigate={() => setNavOpen(false)} layoutId="admin-mobile-active-pill" />
                <Link
                  to="/app/dashboard"
                  onClick={() => setNavOpen(false)}
                  className="cm-nav-item w-full"
                >
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">arrow_back</span>
                  <span className="font-label text-label-lg">Back to app</span>
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
