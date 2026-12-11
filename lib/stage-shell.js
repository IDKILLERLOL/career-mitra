/**
 * Shared Navigation, Mobile Bar, Reset Demo Data & Global Life Stage Switcher Binder
 * Enhances the Stitch sidebar rail across all pages while keeping existing Tailwind tokens intact.
 */
import {
  LIFE_STAGES,
  getStageMeta,
  setLifeStage,
  resetStore,
  subscribe,
} from "./store.js";

const STAGE_DOT_CLASSES = [
  "bg-stage-child",
  "bg-stage-student",
  "bg-stage-young-pro",
  "bg-stage-adult",
];

const ROUTE_MAP = {
  "#home": "/",
  "#learn": "/stitch_careermitra_ui_ux_design_system/l_02_learn_answer_view_desktop/code.html",
  "#goals": "/stitch_careermitra_ui_ux_design_system/g_01_goals_desktop/code.html",
  "#feed": "/stitch_careermitra_ui_ux_design_system/f_01_feed_desktop/code.html",
  "#world": "/stitch_careermitra_ui_ux_design_system/w_01_world_desktop/code.html",
  "#money": "/stitch_careermitra_ui_ux_design_system/m_01_money_desktop/code.html",
  "#profile": "/stitch_careermitra_ui_ux_design_system/p_01_profile_stage_switcher_desktop/code.html",
};

function normalizeLinks() {
  document.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href");
    if (ROUTE_MAP[href]) {
      a.setAttribute("href", ROUTE_MAP[href]);
    } else if (href && href.startsWith("../")) {
      a.setAttribute("href", `/stitch_careermitra_ui_ux_design_system/${href.slice(3)}`);
    }
  });
}

function ensureNavItems() {
  const navList = document.querySelector('aside nav[aria-label="Primary navigation"] ul');
  if (!navList) return;

  const hasFeed = [...navList.querySelectorAll("a")].some((a) =>
    (a.getAttribute("href") || "").includes("f_01_feed_desktop")
  );
  if (!hasFeed) {
    const worldLi = [...navList.querySelectorAll("li")].find((li) =>
      (li.querySelector("a")?.getAttribute("href") || "").includes("w_01_world_desktop")
    );
    const li = document.createElement("li");
    li.innerHTML = `
      <a href="/stitch_careermitra_ui_ux_design_system/f_01_feed_desktop/code.html" class="min-h-5xl px-md rounded-sm text-light-text-muted hover:bg-light-surface-2 hover:text-light-text flex items-center gap-md">
        <span class="material-symbols-outlined text-headline-md" aria-hidden="true">dynamic_feed</span>
        <span class="font-label text-label-lg">Feed</span>
      </a>
    `;
    if (worldLi) navList.insertBefore(li, worldLi);
    else navList.appendChild(li);
  }

  const hasMoney = [...navList.querySelectorAll("a")].some((a) =>
    (a.getAttribute("href") || "").includes("m_01_money_desktop")
  );
  if (!hasMoney) {
    const li = document.createElement("li");
    li.innerHTML = `
      <a href="/stitch_careermitra_ui_ux_design_system/m_01_money_desktop/code.html" class="min-h-5xl px-md rounded-sm text-light-text-muted hover:bg-light-surface-2 hover:text-light-text flex items-center gap-md">
        <span class="material-symbols-outlined text-headline-md" aria-hidden="true">account_balance_wallet</span>
        <span class="font-label text-label-lg">Money</span>
      </a>
    `;
    navList.appendChild(li);
  }
}

function ensureMobileNavBar() {
  const aside = document.querySelector("aside");
  if (!aside || document.getElementById("cm-mobile-nav")) return;
  aside.classList.add("hidden", "md:flex");

  const mainCol = aside.nextElementSibling;
  if (!mainCol) return;

  const currentPath = window.location.pathname;
  const links = [
    { label: "Home", href: "/", key: "h_01_dashboard" },
    { label: "Learn", href: "/stitch_careermitra_ui_ux_design_system/l_02_learn_answer_view_desktop/code.html", key: "l_02_learn" },
    { label: "Goals", href: "/stitch_careermitra_ui_ux_design_system/g_01_goals_desktop/code.html", key: "g_01_goals" },
    { label: "Feed", href: "/stitch_careermitra_ui_ux_design_system/f_01_feed_desktop/code.html", key: "f_01_feed" },
    { label: "World", href: "/stitch_careermitra_ui_ux_design_system/w_01_world_desktop/code.html", key: "w_01_world" },
    { label: "Money", href: "/stitch_careermitra_ui_ux_design_system/m_01_money_desktop/code.html", key: "m_01_money" },
    { label: "Profile", href: "/stitch_careermitra_ui_ux_design_system/p_01_profile_stage_switcher_desktop/code.html", key: "p_01_profile" },
  ];

  const bar = document.createElement("div");
  bar.id = "cm-mobile-nav";
  bar.className = "md:hidden bg-light-surface border-b border-light-border px-lg py-sm flex flex-col gap-sm";
  bar.innerHTML = `
    <div class="flex items-center justify-between gap-sm">
      <span class="font-headline text-headline-sm text-light-text">CareerMitra</span>
      <div class="inline-flex items-center gap-xs px-md py-xs rounded-full bg-light-surface-2 border border-light-border">
        <span data-stage-dot-mobile class="w-sm h-sm rounded-full bg-stage-student shrink-0" aria-hidden="true"></span>
        <select id="mobile-life-stage-select" aria-label="Life Stage" class="bg-transparent border-none p-0 pr-lg font-label text-label-sm text-light-text focus:ring-0">
          ${LIFE_STAGES.map((s) => `<option value="${s}">${s}</option>`).join("")}
        </select>
      </div>
    </div>
    <nav aria-label="Mobile navigation" class="flex items-center gap-xs overflow-x-auto pb-xs">
      ${links
        .map((l) => {
          const active = (l.href === "/" && currentPath === "/") || currentPath.includes(l.key);
          return `<a href="${l.href}" class="shrink-0 px-md py-xs rounded-full font-label text-label-sm ${
            active
              ? "bg-light-primary text-light-on-primary"
              : "bg-light-surface-2 text-light-text-muted hover:text-light-text"
          }">${l.label}</a>`;
        })
        .join("")}
    </nav>
  `;
  mainCol.insertBefore(bar, mainCol.firstChild);

  const mobileSelect = bar.querySelector("#mobile-life-stage-select");
  mobileSelect.addEventListener("change", (e) => setLifeStage(e.target.value));
}

function ensureResetDemoButton() {
  const aside = document.querySelector("aside");
  if (!aside || document.getElementById("cm-reset-demo-btn")) return;

  const footerProfile = aside.querySelector('a[href*="p_01_profile_stage_switcher_desktop"]');
  if (!footerProfile) return;

  const wrap = document.createElement("div");
  wrap.className = "flex flex-col gap-sm";
  footerProfile.parentNode.insertBefore(wrap, footerProfile);
  wrap.appendChild(footerProfile);

  const btn = document.createElement("button");
  btn.id = "cm-reset-demo-btn";
  btn.type = "button";
  btn.className =
    "w-full px-md py-xs rounded-sm border border-light-border bg-light-bg hover:border-light-primary font-label text-label-sm text-light-text-muted hover:text-light-text inline-flex items-center justify-center gap-xs transition-colors";
  btn.innerHTML = `
    <span class="material-symbols-outlined text-label-md" aria-hidden="true">restart_alt</span>
    <span>Reset Demo Data</span>
  `;
  btn.addEventListener("click", () => {
    resetStore();
    btn.querySelector("span:last-child").textContent = "Demo Reset ✓";
    setTimeout(() => {
      btn.querySelector("span:last-child").textContent = "Reset Demo Data";
    }, 1500);
  });
  wrap.appendChild(btn);
}

export function mountStageShell() {
  normalizeLinks();
  ensureNavItems();
  ensureMobileNavBar();
  ensureResetDemoButton();

  let stageBadgeContainer = document.querySelector("[data-stage-switcher]");
  if (!stageBadgeContainer) {
    const statusPill = document.querySelector('aside span[role="status"]');
    if (statusPill && statusPill.parentElement) {
      stageBadgeContainer = statusPill.parentElement;
    }
  }

  const profileNameEl =
    document.querySelector("[data-profile-name]") ||
    document.querySelector('aside a[href*="p_01_profile"] p:first-of-type');
  const profileXpEl =
    document.querySelector("[data-profile-xp]") ||
    document.querySelector('aside a[href*="p_01_profile"] p:last-of-type');

  if (stageBadgeContainer) {
    stageBadgeContainer.innerHTML = `
      <label class="sr-only" for="global-life-stage-select">Life Stage</label>
      <div class="inline-flex items-center gap-sm px-md py-xs rounded-full bg-light-surface-2 border border-light-border text-light-text">
        <span data-stage-dot class="w-sm h-sm rounded-full bg-stage-student shrink-0" aria-hidden="true"></span>
        <select id="global-life-stage-select" class="bg-transparent border-none p-0 pr-lg font-label text-label-md text-light-text focus:ring-0 cursor-pointer">
          ${LIFE_STAGES.map((s) => `<option value="${s}">${s}</option>`).join("")}
        </select>
      </div>
    `;
    const select = stageBadgeContainer.querySelector("#global-life-stage-select");
    select.addEventListener("change", (e) => {
      setLifeStage(e.target.value);
    });
  }

  return subscribe((state) => {
    const meta = getStageMeta(state.lifeStage);
    const dot = document.querySelector("[data-stage-dot]");
    const mobileDot = document.querySelector("[data-stage-dot-mobile]");
    const select = document.querySelector("#global-life-stage-select");
    const mobileSelect = document.querySelector("#mobile-life-stage-select");

    [dot, mobileDot].forEach((d) => {
      if (!d) return;
      STAGE_DOT_CLASSES.forEach((cls) => d.classList.remove(cls));
      d.classList.add(meta.dotClass);
    });
    if (select && select.value !== state.lifeStage) {
      select.value = state.lifeStage;
    }
    if (mobileSelect && mobileSelect.value !== state.lifeStage) {
      mobileSelect.value = state.lifeStage;
    }
    if (profileNameEl) {
      profileNameEl.textContent = meta.personaName;
    }
    if (profileXpEl) {
      profileXpEl.textContent = `${state.userStats.xp.toLocaleString("en-IN")} XP · ${state.userStats.streak}d streak`;
    }
  });
}
