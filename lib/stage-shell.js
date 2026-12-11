/**
 * Shared Navigation & Global Life Stage Switcher Binder
 * Enhances the Stitch sidebar rail in Learn, Goals, and Feed
 * while keeping all existing Tailwind design tokens intact.
 */
import {
  LIFE_STAGES,
  getStageMeta,
  setLifeStage,
  subscribe,
} from "./store.js";

const STAGE_DOT_CLASSES = [
  "bg-stage-child",
  "bg-stage-student",
  "bg-stage-young-pro",
  "bg-stage-adult",
];

export function mountStageShell() {
  const stageBadgeContainer = document.querySelector("[data-stage-switcher]");
  const profileNameEl = document.querySelector("[data-profile-name]");
  const profileXpEl = document.querySelector("[data-profile-xp]");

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
    const select = document.querySelector("#global-life-stage-select");

    if (dot) {
      STAGE_DOT_CLASSES.forEach((cls) => dot.classList.remove(cls));
      dot.classList.add(meta.dotClass);
    }
    if (select && select.value !== state.lifeStage) {
      select.value = state.lifeStage;
    }
    if (profileNameEl) {
      profileNameEl.textContent = meta.personaName;
    }
    if (profileXpEl) {
      profileXpEl.textContent = `${state.userStats.xp.toLocaleString("en-IN")} XP · ${state.userStats.streak}d streak`;
    }
  });
}
