/* CareerMitra — dashboard (H-01). */
(function () {
  var el = function (id) {
    return document.getElementById(id);
  };

  var profile = null;

  /* ---- Rendering ----------------------------------------------------------- */

  function renderHeader() {
    var stage = CMStore.getStage(profile.stage);
    var name = (profile.displayName || "").trim();
    var first = name ? name.split(/\s+/)[0] : "there";

    el("greeting").textContent = CMUI.timeGreeting() + ", " + first;

    var sub = [stage.label];
    if (profile.subRole) sub.push(profile.subRole);
    if (profile.city) sub.push(profile.city);
    el("greeting-sub").textContent = sub.join(" · ");

    el("header-avatar").innerHTML = CMUI.avatar(profile, "w-10 h-10");
  }

  function renderStats() {
    el("stat-streak").textContent = (profile.streak || 0).toLocaleString("en-IN");
    el("stat-xp").textContent = (profile.xp || 0).toLocaleString("en-IN");
    /* Goals and opportunities arrive with their sections; zero is the truth today. */
    el("stat-goals").textContent = "0";
    el("stat-opps").textContent = "0";
  }

  function renderSummary() {
    var stage = CMStore.getStage(profile.stage);
    el("summary-sub").textContent = "Nothing scheduled yet";

    el("summary-body").innerHTML =
      '<div class="flex flex-col items-center text-center gap-md py-xl">' +
        '<span class="material-symbols-outlined text-[40px] cm-muted" aria-hidden="true">event_available</span>' +
        '<div>' +
          '<p class="font-body text-body-lg cm-text">Your day is clear</p>' +
          '<p class="font-body text-body-md cm-muted max-w-[46ch] mx-auto mt-xs">' +
            "Once you set a goal or start a lesson, what is due today shows up right here — " +
            "lessons, quizzes and bills, all in one place." +
          "</p>" +
        "</div>" +
        '<button type="button" class="cm-btn cm-btn-primary mt-sm" data-soon="Goals">Create your first goal</button>' +
      "</div>" +
      '<p class="font-label text-label-sm cm-muted text-center mt-md">' +
        "You are on the " + CMUI.escapeHtml(stage.label) + " plan. " +
        CMUI.escapeHtml(stage.blurb) +
      "</p>";

    wireSoon(el("summary-body"));
  }

  function renderGoalProgress() {
    el("goal-progress").innerHTML =
      '<div class="flex flex-col gap-md">' +
        '<div class="flex items-center gap-md">' +
          '<span class="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">flag</span>' +
          '<p class="font-body text-body-lg cm-text">No goals yet</p>' +
        "</div>" +
        '<p class="font-body text-body-md cm-muted">' +
          "Pick one thing you want in the next three months. CareerMitra will break it into " +
          "weekly steps and track the progress for you." +
        "</p>" +
        '<div class="w-full h-2 rounded-full cm-surface-2 overflow-hidden" role="progressbar" ' +
          'aria-valuenow="0" aria-valuemin="0" aria-valuemax="100" aria-label="No goals yet">' +
          '<div class="h-full rounded-full cm-primary" style="width:0%"></div>' +
        "</div>" +
        '<button type="button" class="cm-btn cm-btn-secondary self-start" data-soon="Goals">Add a goal</button>' +
      "</div>";

    wireSoon(el("goal-progress"));
  }

  /* Profile completeness is computed from the real document — no invented score. */
  function renderCompleteness() {
    var checks = [
      { label: "Add your name", done: Boolean((profile.displayName || "").trim()) },
      { label: "Choose your life stage", done: Boolean(profile.stage) },
      { label: "Add what you are studying or doing", done: Boolean((profile.subRole || "").trim()) },
      { label: "Add your city", done: Boolean((profile.city || "").trim()) },
      { label: "List at least 3 skills", done: (profile.skills || []).length >= 3 },
    ];

    var done = checks.filter(function (c) {
      return c.done;
    }).length;
    var pct = Math.round((done / checks.length) * 100);
    var complete = pct === 100;

    /* The heading has to agree with the card's own contents. */
    el("setup-title").textContent = complete ? "Profile complete" : "Finish setting up";

    var listMarkup = complete
      ? ""
      : '<ul class="flex flex-col gap-sm mt-xs">' +
        checks
          .map(function (c) {
            return (
              '<li class="flex items-start gap-sm font-body text-body-md ' +
              (c.done ? "cm-muted" : "cm-text") + '">' +
                '<span class="material-symbols-outlined text-headline-md ' +
                (c.done ? "cm-success-ink" : "cm-muted") + '" aria-hidden="true">' +
                (c.done ? "check_circle" : "radio_button_unchecked") +
                "</span>" +
                "<span>" + CMUI.escapeHtml(c.label) + "</span>" +
              "</li>"
            );
          })
          .join("") +
        "</ul>";

    var footerMarkup = complete
      ? '<p class="font-body text-body-md cm-success-ink flex items-center gap-sm mt-xs">' +
          '<span class="material-symbols-outlined text-headline-md" aria-hidden="true">check_circle</span>' +
          "Everything is filled in." +
        "</p>"
      : '<a href="profile.html" class="cm-btn cm-btn-secondary w-full mt-xs">Complete profile</a>';

    el("completeness").innerHTML =
      '<div class="flex items-center justify-between gap-md">' +
        '<p class="font-label text-label-lg cm-text">Profile ' + pct + "%</p>" +
        '<p class="font-label text-label-md cm-ink cm-num">' + done + " of " + checks.length + "</p>" +
      "</div>" +
      '<div class="w-full h-2 rounded-full cm-surface-2 overflow-hidden" role="progressbar" ' +
        'aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Profile completeness">' +
        '<div class="h-full rounded-full cm-primary" style="width:' + pct + '%"></div>' +
      "</div>" +
      listMarkup +
      footerMarkup;
  }

  function renderSkills() {
    var skills = profile.skills || [];
    if (!skills.length) {
      el("skills").innerHTML =
        '<p class="font-body text-body-md cm-muted">' +
          'No skills added yet. Add them so CareerMitra can match you to the right opportunities.' +
        "</p>";
      return;
    }
    el("skills").innerHTML =
      '<ul class="flex flex-wrap gap-sm">' +
        skills
          .map(function (skill) {
            return (
              '<li class="cm-pill"><span class="font-label text-label-md">' +
              CMUI.escapeHtml(skill) +
              "</span></li>"
            );
          })
          .join("") +
      "</ul>";
  }

  function renderActivity() {
    var items = [];

    if (profile.updatedAt) {
      items.push({ icon: "edit", text: "Updated your profile", when: CMUI.relative(profile.updatedAt) });
    }
    if ((profile.skills || []).length) {
      items.push({
        icon: "workspace_premium",
        text: "Listed " + profile.skills.length + " skills",
        when: profile.updatedAt ? CMUI.relative(profile.updatedAt) : "Recently",
      });
    }
    if (profile.createdAt) {
      items.push({ icon: "person_add", text: "Joined CareerMitra", when: CMUI.relative(profile.createdAt) });
    } else {
      items.push({ icon: "person_add", text: "Preview profile loaded", when: "Just now" });
    }

    el("activity-list").innerHTML = items
      .map(function (item) {
        return (
          '<div class="p-lg flex items-center justify-between gap-md">' +
            '<div class="flex items-center gap-md min-w-0">' +
              '<span class="material-symbols-outlined text-headline-md cm-ink shrink-0" aria-hidden="true">' +
              item.icon +
              "</span>" +
              '<span class="font-body text-body-md cm-text truncate">' +
              CMUI.escapeHtml(item.text) +
              "</span>" +
            "</div>" +
            '<span class="font-label text-label-sm cm-muted shrink-0">' +
            CMUI.escapeHtml(item.when) +
            "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  /* ---- Wiring -------------------------------------------------------------- */

  function wireSoon(scope) {
    (scope || document).querySelectorAll("[data-soon]").forEach(function (button) {
      if (button.dataset.wired) return;
      button.dataset.wired = "1";
      button.addEventListener("click", function () {
        CMUI.toast(button.getAttribute("data-soon") + " is coming in the next build.");
      });
    });
  }

  function wireTabs() {
    var tabs = [
      { tab: el("tab-today"), panel: el("panel-today") },
      { tab: el("tab-for-you"), panel: el("panel-for-you") },
    ];

    function select(index) {
      tabs.forEach(function (item, i) {
        var active = i === index;
        item.tab.setAttribute("aria-selected", active ? "true" : "false");
        item.tab.tabIndex = active ? 0 : -1;
        item.panel.hidden = !active;
        item.tab.className =
          "min-h-5xl rounded-full font-label text-label-lg " +
          (active
            ? "cm-surface cm-text border cm-border cm-shadow-1"
            : "cm-muted");
      });
    }

    tabs.forEach(function (item, i) {
      item.tab.addEventListener("click", function () {
        select(i);
      });
      item.tab.addEventListener("keydown", function (event) {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          var next = event.key === "ArrowRight" ? (i + 1) % tabs.length : (i - 1 + tabs.length) % tabs.length;
          select(next);
          tabs[next].tab.focus();
        }
      });
    });
  }

  function wireHeaderActions() {
    el("search-btn").addEventListener("click", function () {
      CMUI.toast("Search arrives with the Learn build.");
    });
    el("notif-btn").addEventListener("click", function () {
      CMUI.toast("No new notifications.");
    });
  }

  /* ---- Boot ---------------------------------------------------------------- */

  async function boot() {
    var state = await CMStore.ready();

    /* Signed out with Firebase live: go to the sign-in page. */
    if (!state.preview && !state.user) {
      window.location.replace("../login.html");
      return;
    }

    profile = state.profile || CMStore.emptyProfile();

    renderHeader();
    renderStats();
    renderSummary();
    renderGoalProgress();
    renderCompleteness();
    renderSkills();
    renderActivity();
    wireTabs();
    wireHeaderActions();

    CMShell.mount({ profile: profile, active: "home" });
    wireSoon();
  }

  document.addEventListener("DOMContentLoaded", function () {
    boot().catch(function (err) {
      console.error(err);
      CMUI.toast("Something went wrong loading your home screen.", "error");
    });
  });
})();
