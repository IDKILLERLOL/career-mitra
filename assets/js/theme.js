/* CareerMitra — shared Tailwind theme.
   Mirrors careermitra_design_system.md. Load AFTER the Play CDN script. */
(function () {
  if (typeof tailwind === "undefined") return;

  tailwind.config = {
    darkMode: "class",
    theme: {
      extend: {
        colors: {
          accent: "#F59E0B",
          success: "#059669",
          warning: "#D97706",
          danger: "#DC2626",
          "stage-child": "#EC4899",
          "stage-student": "#3B82F6",
          "stage-young-pro": "#8B5CF6",
          "stage-adult": "#0D9488",
        },
        borderRadius: {
          DEFAULT: "8px",
          sm: "8px",
          md: "12px",
          lg: "16px",
          xl: "24px",
          full: "9999px",
        },
        spacing: {
          xs: "4px",
          sm: "8px",
          md: "12px",
          lg: "16px",
          xl: "20px",
          "2xl": "24px",
          "3xl": "32px",
          "4xl": "40px",
          "5xl": "48px",
          "6xl": "64px",
        },
        fontFamily: {
          display: ['"Manrope"', "sans-serif"],
          headline: ['"Manrope"', "sans-serif"],
          body: ['"Manrope"', "sans-serif"],
          label: ['"Manrope"', "sans-serif"],
          mono: ['"JetBrains Mono"', "monospace"],
        },
        fontSize: {
          "display-lg": ["36px", { lineHeight: "40px", letterSpacing: "-0.5px", fontWeight: "700" }],
          "display-lg-mobile": ["32px", { lineHeight: "36px", letterSpacing: "-0.25px", fontWeight: "700" }],
          "headline-lg": ["28px", { lineHeight: "35px", letterSpacing: "-0.25px", fontWeight: "700" }],
          "headline-md": ["20px", { lineHeight: "26px", fontWeight: "600" }],
          "headline-sm": ["17px", { lineHeight: "24px", fontWeight: "600" }],
          "body-lg": ["16px", { lineHeight: "26px", fontWeight: "400" }],
          "body-md": ["14px", { lineHeight: "21px", fontWeight: "400" }],
          "label-lg": ["16px", { lineHeight: "16px", fontWeight: "600" }],
          "label-md": ["14px", { lineHeight: "20px", fontWeight: "500" }],
          "label-sm": ["12px", { lineHeight: "17px", fontWeight: "500" }],
          "mono-md": ["16px", { lineHeight: "24px", fontWeight: "500" }],
        },
        transitionDuration: {
          "state-change": "120ms",
          "page-transition": "200ms",
          "surface-enter": "260ms",
          "progress-fill": "600ms",
        },
        transitionTimingFunction: {
          "state-change": "ease-out",
          "page-transition": "ease-out",
          "surface-enter": "cubic-bezier(0.32, 0.72, 0, 1)",
          "progress-fill": "ease-out",
        },
      },
    },
  };

  /* ---- Theme bootstrap -------------------------------------------------------
     Applied before first paint so the page never flashes the wrong theme. */
  var KEY = "careermitra:theme";

  function readTheme() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch (e) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.classList.toggle("dark", theme === "dark");
  }

  applyTheme(readTheme());

  window.CMTheme = {
    get: function () {
      return document.documentElement.getAttribute("data-theme") || "light";
    },
    set: function (theme) {
      applyTheme(theme);
      try {
        localStorage.setItem(KEY, theme);
      } catch (e) {}
    },
  };
})();
