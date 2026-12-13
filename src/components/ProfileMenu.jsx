import { useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "../context/AuthContext";
import { EASE_OUT } from "../lib/motion";
import Avatar from "./Avatar";

export default function ProfileMenu({ active, inDrawer = false, onNavigate }) {
  const { profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  const isViewProfileActive = location.pathname === "/app/profile";
  const isSupportActive =
    location.pathname === "/app/profile/support" || location.pathname === "/app/profile/privacy";
  const isAdminActive = location.pathname.startsWith("/app/admin");
  const isProfileTriggerHighlighted = active === "profile" || isViewProfileActive || isSupportActive;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const goTo = (path) => {
    setOpen(false);
    onNavigate?.();
    navigate(path);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      setOpen(false);
      onNavigate?.();
    } finally {
      setSigningOut(false);
      navigate("/login");
    }
  };

  return (
    <div ref={containerRef} className="relative w-full shrink-0">
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="My Profile options"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className={`absolute bottom-[calc(100%+8px)] left-0 z-50 cm-surface border cm-border cm-shadow-2 rounded-md p-xs flex flex-col gap-xs ${
              inDrawer ? "w-full" : "min-w-full w-[264px]"
            }`}
          >
            <button
              type="button"
              role="menuitem"
              aria-current={isViewProfileActive ? "page" : undefined}
              onClick={() => goTo("/app/profile")}
              className={`cm-nav-item w-full text-left !min-h-[42px] !px-sm ${
                isViewProfileActive ? "font-semibold" : ""
              }`}
            >
              <span
                className="material-symbols-outlined text-headline-sm shrink-0"
                data-fill={isViewProfileActive ? "1" : undefined}
                aria-hidden="true"
              >
                person
              </span>
              <span className="font-label text-label-md leading-snug">View Profile</span>
            </button>

            <button
              type="button"
              role="menuitem"
              aria-current={isSupportActive ? "page" : undefined}
              onClick={() => goTo("/app/profile/support")}
              className={`cm-nav-item w-full text-left !min-h-[42px] !px-sm ${
                isSupportActive ? "font-semibold" : ""
              }`}
            >
              <span
                className="material-symbols-outlined text-headline-sm shrink-0"
                data-fill={isSupportActive ? "1" : undefined}
                aria-hidden="true"
              >
                support_agent
              </span>
              <span className="font-label text-label-md leading-snug">
                Support
              </span>
            </button>

            <div className="border-t cm-border my-xs" role="separator" />

            {isAdmin && (
              <button
                type="button"
                role="menuitem"
                aria-current={isAdminActive ? "page" : undefined}
                onClick={() => goTo("/app/admin/courses")}
                className={`cm-nav-item w-full text-left !min-h-[42px] !px-sm ${
                  isAdminActive ? "font-semibold" : ""
                }`}
              >
                <span
                  className="material-symbols-outlined text-headline-sm shrink-0"
                  data-fill={isAdminActive ? "1" : undefined}
                  aria-hidden="true"
                >
                  admin_panel_settings
                </span>
                <span className="font-label text-label-md leading-snug">Admin Controls</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="cm-nav-item w-full text-left !min-h-[42px] !px-sm ![color:var(--danger)] hover:!bg-[color:var(--danger)] hover:!text-white disabled:opacity-55 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-headline-sm shrink-0" aria-hidden="true">
                logout
              </span>
              <span className="font-label text-label-md leading-snug">
                {signingOut ? "Signing out…" : "Sign Out"}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label="My Profile"
        onClick={() => setOpen((prev) => !prev)}
        className={`cm-profile-card w-full p-sm rounded-md border cm-border cm-surface flex items-center justify-between gap-sm text-left cursor-pointer ${
          isProfileTriggerHighlighted || open ? "cm-primary-soft" : ""
        }`}
      >
        <div className="flex items-center gap-md min-w-0">
          <Avatar profile={profile} sizeClass="w-10 h-10" />
          <div className="min-w-0">
            <p className="font-label text-label-md cm-text truncate">
              {profile?.displayName || "My Profile"}
            </p>
            <p className="font-label text-label-sm cm-muted cm-num">
              {(profile?.xp || 0).toLocaleString("en-IN")} XP
            </p>
          </div>
        </div>
        <span
          className={`material-symbols-outlined text-headline-sm cm-muted shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          expand_less
        </span>
      </button>
    </div>
  );
}
